import { Router, Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import db from "../db";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { ok, created, badRequest, forbidden, notFound, serverError } from "../utils/response";
import { sendCommitmentAlert, sendThankYouEmail, sendGifterConfirmationEmail, sendResendCancelLinksEmail, layout, heading, para, gold_rule, btn } from "../utils/email";
import { createNotification } from "../utils/notify";
import { pushToTopic } from "../utils/sse";
import { makeCancelToken, verifyCancelToken } from "../utils/emailPrefs";

const router = Router();

const commitSchema = z.object({
  wish_item_id: z.string().min(1, "Missing item reference"),
  wishlist_id: z.string().min(1, "Missing wishlist reference"),
  gifter_name: z.string().min(1, "Your name is required").max(100),
  gifter_email: z.string().email("Enter a valid email address").max(255),
  gifter_phone: z.string().min(6, "Enter a valid phone number").max(30),
  gifter_city: z.string().max(100).optional().nullable(),
  pledge_amount: z.number().nonnegative().optional().nullable(),
  quantity_committed: z.number().int().min(1).optional().nullable(),
  // Privacy flag is fail-closed: if a client omits it, the gifter stays anonymous.
  reveal_name: z.boolean().optional().default(false),
  wants_suggestions: z.boolean().optional(),
  gift_message: z.string().max(500).optional().nullable(),
  custom_reminder_date: z.string().optional().nullable(),
  status: z.enum(["pending", "completed"]).optional().default("completed"),
});

const updateSchema = z.object({
  thank_you_message: z.string().optional(),
  thank_you_sent_at: z.string().optional(),
  received_at: z.string().optional(),
  address_request_status: z.string().optional(),
  pledge_amount: z.number().nonnegative().optional(),
});

// GET /api/commitments?wishlist_id= — owner view
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const { wishlist_id } = req.query;
  if (!wishlist_id) return badRequest(res, "wishlist_id required");
  try {
    const [wl] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [wishlist_id]);
    let hasAccess = (wl as any[])[0]?.user_id === req.user!.user_id;
    if (!hasAccess) {
      const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [wishlist_id, req.user!.user_id]);
      if ((collabRows as any[]).length > 0) hasAccess = true;
    }
    if (!hasAccess) return forbidden(res);

    const [rows] = await db.query(
      `SELECT c.*, wi.name AS item_name, wi.image_url AS item_image
       FROM commitments c
       JOIN wish_items wi ON wi.id = c.wish_item_id
       WHERE c.wishlist_id = ? AND c.status = 'completed'
       ORDER BY c.committed_at DESC`,
      [wishlist_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// GET /api/commitments/mine — gifter's own commitments
router.get("/mine", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, wi.name AS item_name, wi.image_url AS item_image,
              wi.cost AS item_cost, wi.category AS item_category,
              wi.external_link AS item_external_link,
              wi.external_platform AS item_external_platform,
              w.event_type, w.event_name, w.event_date, w.slug,
              w.address_visibility,
              CASE 
                WHEN w.address_visibility = 'hidden' THEN NULL
                WHEN w.address_visibility = 'on_request' AND c.address_request_status != 'approved' THEN NULL
                ELSE w.shipping_address
              END AS shipping_address
       FROM commitments c
       JOIN wish_items wi ON wi.id = c.wish_item_id
       JOIN wishlists w ON w.id = c.wishlist_id
       WHERE (c.gifter_user_id = ? OR (c.gifter_user_id IS NULL AND LOWER(c.gifter_email) = LOWER(?)))
         AND c.status = 'completed'
       ORDER BY c.committed_at DESC`,
      [req.user!.user_id, req.user!.email]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// GET /api/commitments/public/:wishlist_id — public names for public wishlist
router.get("/public/:wishlist_id", async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT c.id, c.wish_item_id, c.quantity_committed, c.pledge_amount,
              IF(c.reveal_name = 1, c.gifter_name, 'Anonymous') AS display_name
       FROM commitments c
       WHERE c.wishlist_id = ? AND c.status = 'completed'`,
      [req.params.wishlist_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// POST /api/commitments — gifter commits
router.post("/", optionalAuth, async (req: Request, res: Response) => {
  const parsed = commitSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  const conn = await db.getConnection();
  try {
    const d = parsed.data;

    // A closed wishlist no longer accepts gifts (server-side guard so the UI
    // lock can't be bypassed by calling the API directly).
    const [wlRows] = await conn.query("SELECT status, shipping_address, address_visibility FROM wishlists WHERE id = ?", [d.wishlist_id]);
    const wishlist = (wlRows as any[])[0];
    if (!wishlist) return notFound(res, "Wishlist not found");
    if (wishlist.status === "closed") {
      return badRequest(res, "This wishlist is closed and no longer accepting gifts");
    }

    // Check blocklist
    const [blockRows] = await conn.query(
      "SELECT id FROM gifter_blocklist WHERE wishlist_id = ? AND (LOWER(email) = ? OR phone = ?)",
      [d.wishlist_id, d.gifter_email?.toLowerCase() || "", d.gifter_phone || ""]
    );
    if ((blockRows as any[]).length > 0) {
      return badRequest(res, "You are not authorized to commit gifts to this wishlist.");
    }

    // Check item exists and is open
    const [itemRows] = await conn.query("SELECT * FROM wish_items WHERE id = ?", [d.wish_item_id]);
    const item = (itemRows as any[])[0];
    if (!item) return notFound(res, "Item not found");
    if (item.status === "committed" || item.status === "received") {
      return badRequest(res, "This item is already fully committed");
    }

    // For individual gifts: check if user already committed
    // For group gifts: multiple contributions from the same user or email are allowed
    let existingCommitment: any = null;
    if (!item.is_group_gift) {
      if (req.user?.user_id) {
        const [existingRows] = await conn.query(
          "SELECT id, status FROM commitments WHERE wish_item_id = ? AND gifter_user_id = ?",
          [d.wish_item_id, req.user.user_id]
        );
        existingCommitment = (existingRows as any[])[0];
      } else if (d.gifter_email) {
        const [existingRows] = await conn.query(
          "SELECT id, status FROM commitments WHERE wish_item_id = ? AND gifter_email = ? AND gifter_user_id IS NULL",
          [d.wish_item_id, d.gifter_email]
        );
        existingCommitment = (existingRows as any[])[0];
      }

      if (existingCommitment && existingCommitment.status === 'completed') {
        return badRequest(res, "You have already gifted this item");
      }
    }

    const isGroup = !!item.is_group_gift;
    const shouldReuseCommitment = !isGroup && existingCommitment && existingCommitment.status !== 'completed';
    const id = shouldReuseCommitment ? existingCommitment.id : uuidv4();
    const qty = d.quantity_committed || 1;

    await conn.beginTransaction();

    if (shouldReuseCommitment) {
      await conn.query(
        `UPDATE commitments SET
           gifter_name = ?, gifter_email = ?, gifter_phone = ?, gifter_city = ?,
           pledge_amount = ?, quantity_committed = ?, reveal_name = ?,
           wants_suggestions = ?, gift_message = ?, custom_reminder_date = ?, status = 'completed'
         WHERE id = ?`,
        [d.gifter_name, d.gifter_email, d.gifter_phone, d.gifter_city || null,
         d.pledge_amount || null, qty, d.reveal_name ? 1 : 0,
         d.wants_suggestions ? 1 : 0, d.gift_message || null,
         d.custom_reminder_date ? new Date(d.custom_reminder_date) : null,
         id]
      );
    } else {
      await conn.query(
        `INSERT INTO commitments
          (id, wish_item_id, wishlist_id, gifter_user_id, gifter_name, gifter_email,
           gifter_phone, gifter_city, pledge_amount, quantity_committed,
           reveal_name, wants_suggestions, gift_message, custom_reminder_date, status)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'completed')`,
        [id, d.wish_item_id, d.wishlist_id, req.user?.user_id || null,
         d.gifter_name, d.gifter_email, d.gifter_phone, d.gifter_city || null,
         d.pledge_amount || null, qty, d.reveal_name ? 1 : 0,
         d.wants_suggestions ? 1 : 0, d.gift_message || null,
         d.custom_reminder_date ? new Date(d.custom_reminder_date) : null]
      );
    }

    // Update item immediately to committed
    if (item.is_group_gift) {
      const newPledged = Number(item.group_gift_pledged_amount) + Number(d.pledge_amount || 0);
      const newStatus = newPledged >= Number(item.group_gift_target_amount) ? "committed" : "partial";
      await conn.query(
        "UPDATE wish_items SET group_gift_pledged_amount = ?, status = ?, reserved_until = NULL, reserved_by = NULL WHERE id = ?",
        [newPledged, newStatus, item.id]
      );
    } else {
      const newQtyCommitted = Number(item.quantity_committed) + qty;
      const newStatus = newQtyCommitted >= Number(item.quantity) ? "committed" : "partial";
      await conn.query(
        "UPDATE wish_items SET quantity_committed = ?, status = ?, reserved_until = NULL, reserved_by = NULL WHERE id = ?",
        [newQtyCommitted, newStatus, item.id]
      );
    }

    await conn.commit();
    const [newRows] = await conn.query("SELECT * FROM commitments WHERE id = ?", [id]);
    const commitment = (newRows as any[])[0];

    let returnedAddress = null;
    if (wishlist.shipping_address && wishlist.address_visibility === "auto_share") {
      returnedAddress = wishlist.shipping_address;
    }

    // Fire-and-forget: alert wishlist owner (email + in-app notification)
    db.query(
      `SELECT w.user_id AS owner_id, w.event_name, w.event_type, w.event_date, w.slug, p.email AS owner_email, p.name AS owner_name
       FROM wishlists w JOIN profiles p ON p.id = w.user_id WHERE w.id = ?`,
      [d.wishlist_id]
    ).then(([wlRows]) => {
      const wl = (wlRows as any[])[0];
      if (wl) {
        const gifterDisplay = d.reveal_name ? d.gifter_name : "Someone";
        sendCommitmentAlert({
          ownerEmail: wl.owner_email,
          ownerName: wl.owner_name || "there",
          gifterName: d.gifter_name,
          itemName: item.name,
          itemPrice: item.cost ? Number(item.cost) : undefined,
          pledgeAmount: d.pledge_amount ?? undefined,
          wishlistTitle: wl.event_name || wl.event_type,
          wishlistSlug: wl.slug,
          revealName: d.reveal_name,
          giftMessage: d.gift_message ?? undefined,
        }).catch(() => {});
        // Confirmation to the gifter themselves (guest or logged-in)
        if (d.gifter_email) {
          sendGifterConfirmationEmail({
            gifterEmail: d.gifter_email,
            gifterName: d.gifter_name,
            ownerName: wl.owner_name || "the host",
            itemName: item.name,
            itemPrice: item.cost ? Number(item.cost) : undefined,
            pledgeAmount: d.pledge_amount ?? undefined,
            eventTitle: wl.event_name || wl.event_type,
            eventDate: wl.event_date ?? undefined,
            revealName: d.reveal_name,
            wishlistSlug: wl.slug,
            cancelToken: makeCancelToken(id),
            shippingAddress: returnedAddress || undefined,
          }).catch(() => {});
        }
        createNotification({
          userId: wl.owner_id,
          type: "commitment",
          title: `${gifterDisplay} is gifting "${item.name}"`,
          body: d.gift_message || null,
          link: `/dashboard/list/${d.wishlist_id}`,
          entityId: id,
        });
      }
    }).catch(() => {});

    // Fire event to public wishlist topic
    db.query("SELECT slug FROM wishlists WHERE id = ?", [d.wishlist_id]).then(([wRows]) => {
      if ((wRows as any[])[0]?.slug) pushToTopic("wishlist_" + (wRows as any[])[0].slug, "refresh", { itemId: d.wish_item_id });
    }).catch(() => {});

    return created(res, { 
      ...commitment, 
      cancel_token: makeCancelToken(id), 
      shipping_address: returnedAddress,
      address_visibility: wishlist.address_visibility,
      has_shipping_address: !!wishlist.shipping_address
    });
  } catch (e) {
    await conn.rollback();
    return serverError(res, e);
  } finally {
    conn.release();
  }
});

// POST /api/commitments/finish — guest finishes a pending commitment
router.post("/finish", async (req: Request, res: Response) => {
  const { cancel_token } = req.body;
  if (!cancel_token || !cancel_token.includes(".")) {
    return badRequest(res, "Invalid token format");
  }
  
  const id = verifyCancelToken(cancel_token);
  if (!id) {
    return forbidden(res, "Invalid token signature");
  }

  const conn = await db.getConnection();
  try {
    const [cRows] = await conn.query("SELECT * FROM commitments WHERE id = ?", [id]);
    const commitment = (cRows as any[])[0];
    if (!commitment) return notFound(res, "Commitment not found");
    if (commitment.status !== 'pending') return badRequest(res, "Commitment is not pending");

    const [itemRows] = await conn.query("SELECT * FROM wish_items WHERE id = ?", [commitment.wish_item_id]);
    const item = (itemRows as any[])[0];
    if (!item) return notFound(res, "Item not found");
    if (item.status === 'committed' || item.status === 'received') {
      return badRequest(res, "This item has already been fully gifted by another person.");
    }

    await conn.beginTransaction();

    await conn.query("UPDATE commitments SET status = 'completed' WHERE id = ?", [id]);

    // Update item status
    const qty = commitment.quantity_committed || 1;
    if (item.is_group_gift) {
      const newPledged = Number(item.group_gift_pledged_amount) + Number(commitment.pledge_amount || 0);
      const newStatus = newPledged >= Number(item.group_gift_target_amount) ? "committed" : "partial";
      await conn.query(
        "UPDATE wish_items SET group_gift_pledged_amount = ?, status = ?, reserved_until = NULL, reserved_by = NULL WHERE id = ?",
        [newPledged, newStatus, item.id]
      );
    } else {
      const newQtyCommitted = Number(item.quantity_committed) + qty;
      const newStatus = newQtyCommitted >= Number(item.quantity) ? "committed" : "partial";
      await conn.query(
        "UPDATE wish_items SET quantity_committed = ?, status = ?, reserved_until = NULL, reserved_by = NULL WHERE id = ?",
        [newQtyCommitted, newStatus, item.id]
      );
    }

    await conn.commit();

    // Fire-and-forget: alert wishlist owner
    db.query(
      `SELECT w.user_id AS owner_id, w.event_name, w.event_type, w.event_date, w.slug, p.email AS owner_email, p.name AS owner_name
       FROM wishlists w JOIN profiles p ON p.id = w.user_id WHERE w.id = ?`,
      [commitment.wishlist_id]
    ).then(([wlRows]) => {
      const wl = (wlRows as any[])[0];
      if (wl) {
        const gifterDisplay = commitment.reveal_name ? commitment.gifter_name : "Someone";
        sendCommitmentAlert({
          ownerEmail: wl.owner_email,
          ownerName: wl.owner_name || "there",
          gifterName: commitment.gifter_name,
          itemName: item.name,
          itemPrice: item.cost ? Number(item.cost) : undefined,
          pledgeAmount: commitment.pledge_amount ?? undefined,
          wishlistTitle: wl.event_name || wl.event_type,
          wishlistSlug: wl.slug,
          revealName: commitment.reveal_name === 1,
          giftMessage: commitment.gift_message ?? undefined,
        }).catch(() => {});
        // Confirmation to the gifter themselves
        if (commitment.gifter_email) {
          sendGifterConfirmationEmail({
            gifterEmail: commitment.gifter_email,
            gifterName: commitment.gifter_name,
            ownerName: wl.owner_name || "the host",
            itemName: item.name,
            itemPrice: item.cost ? Number(item.cost) : undefined,
            pledgeAmount: commitment.pledge_amount ?? undefined,
            eventTitle: wl.event_name || wl.event_type,
            eventDate: wl.event_date ?? undefined,
            revealName: commitment.reveal_name === 1,
            wishlistSlug: wl.slug,
            cancelToken: makeCancelToken(id),
          }).catch(() => {});
        }
        createNotification({
          userId: wl.owner_id,
          type: "commitment",
          title: `${gifterDisplay} is gifting "${item.name}"`,
          body: commitment.gift_message || null,
          link: `/dashboard/list/${commitment.wishlist_id}`,
          entityId: id,
        });
      }
    }).catch(() => {});

    db.query("SELECT slug FROM wishlists WHERE id = ?", [commitment.wishlist_id]).then(([wRows]) => {
      if ((wRows as any[])[0]?.slug) pushToTopic("wishlist_" + (wRows as any[])[0].slug, "refresh", { itemId: item.id });
    }).catch(() => {});

    return ok(res, { success: true });
  } catch (e) {
    await conn.rollback();
    return serverError(res, e);
  } finally {
    conn.release();
  }
});


// POST /api/commitments/resend-cancel — public wishlist resend cancel link
router.post("/resend-cancel", async (req: Request, res: Response) => {
  const schema = z.object({
    wishlist_id: z.string().min(1),
    email: z.string().email(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    const { wishlist_id, email } = parsed.data;
    
    // Find all active commitments for this email and wishlist
    const [cRows] = await db.query(
      `SELECT c.id, wi.name AS item_name
       FROM commitments c
       JOIN wish_items wi ON wi.id = c.wish_item_id
       WHERE c.wishlist_id = ? AND c.gifter_email = ? AND c.received_at IS NULL`,
      [wishlist_id, email]
    );
    const commitments = cRows as any[];

    if (commitments.length === 0) {
      return badRequest(res, "No active gifts found for this email on this wishlist.");
    }

    const [wRows] = await db.query(
      `SELECT w.event_name, w.event_type, w.slug, p.name AS owner_name
       FROM wishlists w
       JOIN profiles p ON p.id = w.user_id
       WHERE w.id = ?`,
      [wishlist_id]
    );
    const wl = (wRows as any[])[0];
    if (!wl) return notFound(res, "Wishlist not found");

    const links = commitments.map(c => ({
      itemName: c.item_name,
      cancelToken: makeCancelToken(c.id),
    }));

    await sendResendCancelLinksEmail({
      gifterEmail: email,
      ownerName: wl.owner_name || "the host",
      eventTitle: wl.event_name || wl.event_type,
      wishlistSlug: wl.slug,
      commitments: links,
    });

    return ok(res, { success: true });
  } catch (e) {
    return serverError(res, e);
  }
});

// PUT /api/commitments/:id — owner updates (thank-you, received)
router.put("/:id", requireAuth, async (req: Request, res: Response) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    const [rows] = await db.query(
      `SELECT c.*, w.user_id AS wishlist_owner
       FROM commitments c JOIN wishlists w ON w.id = c.wishlist_id
       WHERE c.id = ?`,
      [req.params.id]
    );
    const commitment = (rows as any[])[0];
    if (!commitment) return notFound(res);
    let hasAccess = commitment.wishlist_owner === req.user!.user_id;
    if (!hasAccess) {
      const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [commitment.wishlist_id, req.user!.user_id]);
      if ((collabRows as any[]).length > 0) hasAccess = true;
    }
    if (!hasAccess) return forbidden(res);

    const fields = parsed.data as Record<string, any>;
    // The client sends ISO-8601 strings (new Date().toISOString()); MySQL 8 strict
    // mode rejects those for DATETIME columns. Convert datetime fields to Date
    // objects so mysql2 formats them as 'YYYY-MM-DD HH:MM:SS' (matches the rest of
    // the codebase, which passes Date objects).
    for (const k of ["received_at", "thank_you_sent_at"]) {
      if (typeof fields[k] === "string" && fields[k]) {
        const d = new Date(fields[k]);
        if (!isNaN(d.getTime())) fields[k] = d;
      }
    }
    const sets = Object.keys(fields).map(k => `${k} = ?`).join(", ");
    const vals = [...Object.values(fields), req.params.id];
    if (sets) await db.query(`UPDATE commitments SET ${sets} WHERE id = ?`, vals);

    // If received, update item status + notify the gifter (when they have an account)
    if (fields.received_at) {
      await db.query("UPDATE wish_items SET status = 'received' WHERE id = ?", [commitment.wish_item_id]);
      if (commitment.gifter_user_id) {
        createNotification({
          userId: commitment.gifter_user_id,
          type: "item_received",
          title: "Your gift was received 🎁",
          body: "The wishlist owner just marked your gift as received.",
          link: "/dashboard?tab=commitments",
        });
      }

      // Also broadcast to topic stream so unregistered guests on PublicWishlist receive live celebratory toast!
      const [wlRecRows] = await db.query(
        "SELECT w.slug, p.name AS owner_name FROM wishlists w JOIN profiles p ON p.id = w.user_id WHERE w.id = ?",
        [commitment.wishlist_id]
      );
      const wlRec = (wlRecRows as any[])[0];
      if (wlRec?.slug) {
        pushToTopic("wishlist_" + wlRec.slug, "item_received", {
          commitmentId: commitment.id,
          itemId: commitment.wish_item_id,
          itemName: commitment.item_name,
          gifterEmail: commitment.gifter_email,
          ownerName: wlRec.owner_name || "The host",
        });
        pushToTopic("wishlist_" + wlRec.slug, "refresh", { itemId: commitment.wish_item_id });
      }
    }

    if (fields.pledge_amount !== undefined) {
      const [sumRows] = await db.query(
        "SELECT COALESCE(SUM(pledge_amount), 0) AS total FROM commitments WHERE wish_item_id = ?",
        [commitment.wish_item_id]
      );
      const pledged = Number((sumRows as any[])[0].total);
      const [itemRows] = await db.query("SELECT * FROM wish_items WHERE id = ?", [commitment.wish_item_id]);
      const item = (itemRows as any[])[0];
      if (item && item.is_group_gift) {
        const target = Number(item.group_gift_target_amount || 0);
        const status = target > 0 && pledged >= target ? "committed" : pledged > 0 ? "partial" : "open";
        await db.query("UPDATE wish_items SET group_gift_pledged_amount = ?, status = ? WHERE id = ?", [pledged, status, item.id]);
      }
    }

    const [updated] = await db.query("SELECT * FROM commitments WHERE id = ?", [req.params.id]);
    const updatedCommitment = (updated as any[])[0];

    // Fire-and-forget: send thank-you email to gifter when owner marks thank_you_sent_at or received_at
    if ((fields.thank_you_sent_at || fields.received_at) && fields.thank_you_message && commitment.gifter_email) {
      const [wlRows] = await db.query(
        `SELECT w.slug, p.name AS owner_name
         FROM wishlists w JOIN profiles p ON p.id = w.user_id WHERE w.id = ?`,
        [commitment.wishlist_id]
      );
      const wl = (wlRows as any[])[0];
      if (wl) {
        sendThankYouEmail({
          gifterEmail: commitment.gifter_email,
          gifterName: commitment.gifter_name,
          ownerName: wl.owner_name || "the wishlist creator",
          itemName: commitment.item_name || "your gift",
          thankYouMessage: fields.thank_you_message,
          wishlistSlug: wl.slug,
        }).catch(() => {});

        let gifterUserId = commitment.gifter_user_id;
        if (!gifterUserId && commitment.gifter_email) {
          const [pRows] = await db.query("SELECT id FROM profiles WHERE LOWER(email) = LOWER(?)", [commitment.gifter_email]);
          if ((pRows as any[])[0]?.id) gifterUserId = (pRows as any[])[0].id;
        }

        if (gifterUserId) {
          createNotification({
            userId: gifterUserId,
            type: "thank_you",
            title: `${wl?.owner_name || "The host"} sent you a thank-you note! 💌`,
            body: fields.thank_you_message,
            link: `/dashboard?tab=commitments`,
            entityId: req.params.id,
          }).catch(() => {});
        }

        pushToTopic("wishlist_" + wl.slug, "thank_you", {
          commitmentId: req.params.id,
          itemId: commitment.wish_item_id,
          gifterEmail: commitment.gifter_email,
          gifterName: commitment.gifter_name,
          ownerName: wl.owner_name || "The host",
          message: fields.thank_you_message,
          itemName: commitment.item_name || "your gift",
        });
      }
    }

    db.query("SELECT slug FROM wishlists WHERE id = ?", [commitment.wishlist_id]).then(([wRows]) => {
      if ((wRows as any[])[0]?.slug) pushToTopic("wishlist_" + (wRows as any[])[0].slug, "refresh", { itemId: commitment.wish_item_id });
    }).catch(() => {});

    return ok(res, updatedCommitment);
  } catch (e) { return serverError(res, e); }
});

// Shared reversal: delete the commitment, recompute the item from the REMAINING
// commitments (robust when several gifters share a qty>1 item or a group pool),
// reset its status, and notify the owner or gifter. Used by the authed DELETE and the
// signed email cancel link. Returns the item name (for messaging).
async function reverseCommitment(commitment: any, rejectedByOwner: boolean = false): Promise<string | null> {
  const conn = await db.getConnection();
  try {
    const [itemRows] = await conn.query("SELECT * FROM wish_items WHERE id = ?", [commitment.wish_item_id]);
    const item = (itemRows as any[])[0];

    await conn.beginTransaction();
    await conn.query("DELETE FROM commitments WHERE id = ?", [commitment.id]);

    if (item) {
      if (item.is_group_gift) {
        const [sumRows] = await conn.query(
          "SELECT COALESCE(SUM(pledge_amount), 0) AS total FROM commitments WHERE wish_item_id = ? AND status = 'completed'",
          [item.id]
        );
        const pledged = Number((sumRows as any[])[0].total);
        const target = Number(item.group_gift_target_amount || 0);
        const status = target > 0 && pledged >= target ? "committed" : pledged > 0 ? "partial" : "open";
        await conn.query("UPDATE wish_items SET group_gift_pledged_amount = ?, status = ?, reserved_until = NULL, reserved_by = NULL WHERE id = ?", [pledged, status, item.id]);
      } else {
        const [sumRows] = await conn.query(
          "SELECT COALESCE(SUM(quantity_committed), 0) AS total FROM commitments WHERE wish_item_id = ? AND status = 'completed'",
          [item.id]
        );
        const committed = Number((sumRows as any[])[0].total);
        const status = committed >= Number(item.quantity) ? "committed" : committed > 0 ? "partial" : "open";
        await conn.query("UPDATE wish_items SET quantity_committed = ?, status = ?, reserved_until = NULL, reserved_by = NULL WHERE id = ?", [committed, status, item.id]);
      }
    }

    await conn.commit();

    db.query(
      `SELECT w.user_id, w.slug, p.name AS owner_name 
       FROM wishlists w LEFT JOIN profiles p ON p.id = w.user_id 
       WHERE w.id = ?`, 
      [commitment.wishlist_id]
    )
      .then(async ([wlRows]) => {
        const wl = (wlRows as any[])[0];
        if (rejectedByOwner) {
          // The host rejected the gift — notify the gifter
          let gifterUserId = commitment.gifter_user_id;
          if (!gifterUserId && commitment.gifter_email) {
            const [pRows] = await db.query("SELECT id FROM profiles WHERE LOWER(email) = LOWER(?)", [commitment.gifter_email]);
            if ((pRows as any[])[0]?.id) gifterUserId = (pRows as any[])[0].id;
          }
          if (gifterUserId) {
            createNotification({
              userId: gifterUserId,
              type: "commitment_cancelled",
              title: "Gift commitment declined",
              body: item?.name 
                ? `Your gift commitment for "${item.name}" was declined by the host.` 
                : "Your gift commitment was declined by the host.",
              link: `/dashboard?tab=commitments`,
              entityId: commitment.id,
            });
          }
        } else {
          // The gifter cancelled — notify the host
          if (wl?.user_id) {
            createNotification({
              userId: wl.user_id,
              type: "commitment_cancelled",
              title: "A gift was cancelled",
              body: item?.name ? `"${item.name}" is available again.` : "An item is available again.",
              link: `/dashboard/list/${commitment.wishlist_id}`,
            });
          }
        }
        if (wl?.slug) {
          pushToTopic("wishlist_" + wl.slug, "refresh", { itemId: item?.id });
          if (rejectedByOwner) {
            pushToTopic("wishlist_" + wl.slug, "commitment_rejected", {
              commitmentId: commitment.id,
              itemId: commitment.wish_item_id,
              gifterEmail: commitment.gifter_email,
              gifterName: commitment.gifter_name,
              ownerName: wl?.owner_name || "The host",
              itemName: item?.name || "your gift",
            });
          }
        }
      }).catch(() => {});

    return item?.name ?? null;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

function cancelPage(message: string, extra = "", backHref?: string, tokenToClear?: string): string {
  const href = backHref || (process.env.FRONTEND_URL || "http://localhost:8080");
  const clearScript = tokenToClear ? `
    <script>
      try {
        var key = "pickabuuu_local_commits";
        var commits = JSON.parse(localStorage.getItem(key) || "[]");
        var updated = commits.filter(function(c) { return c.cancelToken !== "${tokenToClear}"; });
        localStorage.setItem(key, JSON.stringify(updated));
      } catch(e) {}
    </script>
  ` : "";

  const content = `
    <h1 style="font-family:Georgia,serif;font-weight:400;color:#5c1220;margin-top:0;">Pickabuuu</h1>
    <p style="font-size:15px;line-height:1.7;color:#5a3030;margin-bottom:24px;">${message}</p>
    ${extra}
    <div style="margin-top:24px;">
      <a href="${href}" style="display:inline-block;padding:12px 28px;background:#f5efe6;color:#5c1220;border:1px solid #5c1220;font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;text-decoration:none;border-radius:2px;">Back to Pickabuuu</a>
    </div>
    ${clearScript}
  `;
  return layout(content);
}

// GET /api/commitments/cancel?token=... — confirmation page (from the email link).
router.get("/cancel", async (req: Request, res: Response) => {
  const id = verifyCancelToken(String(req.query.token || ""));
  if (!id) return res.status(400).send(cancelPage("This cancel link is invalid or has expired."));
  const [rows] = await db.query(
    "SELECT c.received_at, wi.name AS item_name, w.slug FROM commitments c LEFT JOIN wish_items wi ON wi.id = c.wish_item_id LEFT JOIN wishlists w ON w.id = c.wishlist_id WHERE c.id = ?",
    [id]
  );
  const c = (rows as any[])[0];
  const safeTokenForGet = String(req.query.token || "").replace(/"/g, "&quot;");
  if (!c) return res.status(404).send(cancelPage("This gift commitment no longer exists — it may already be cancelled.", "", undefined, safeTokenForGet));
  
  const href = c.slug ? `${process.env.FRONTEND_URL || "http://localhost:8080"}/w/${c.slug}` : undefined;
  if (c.received_at) return res.send(cancelPage("This gift was already marked received and can't be cancelled.", "", href));
  
  const safeToken = String(req.query.token).replace(/"/g, "&quot;");
  const safeItem = (c.item_name || "your gift").replace(/[<>&]/g, "");
  const form = `<form method="POST" action="/api/commitments/cancel" style="margin-top:20px;">
<input type="hidden" name="token" value="${safeToken}">
<button type="submit" style="background:#5c1220;color:#f5efe6;border:none;padding:12px 28px;border-radius:2px;font-size:13px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;">Cancel my gift</button>
</form>`;
  return res.send(cancelPage(`Are you sure you want to cancel your gift of <strong>${safeItem}</strong>?<br><br>This frees it for other gifters.`, form, href));
});

// POST /api/commitments/cancel — perform the cancel from the email link or API.
router.post("/cancel", async (req: Request, res: Response) => {
  const isJson = req.headers["content-type"]?.includes("application/json") || req.headers.accept?.includes("application/json");
  const id = verifyCancelToken((req.body?.token || "").toString());
  
  if (!id) {
    return isJson ? badRequest(res, "This cancel link is invalid or has expired.") : res.status(400).send(cancelPage("This cancel link is invalid or has expired."));
  }
  
  const [rows] = await db.query(
    "SELECT c.*, w.slug FROM commitments c LEFT JOIN wishlists w ON w.id = c.wishlist_id WHERE c.id = ?", 
    [id]
  );
  const commitment = (rows as any[])[0];
  const safeToken = String(req.body?.token || "").replace(/"/g, "&quot;");
  
  if (!commitment) {
    return isJson ? notFound(res, "This gift commitment no longer exists — it may already be cancelled.") : res.status(404).send(cancelPage("This gift commitment no longer exists — it may already be cancelled.", "", undefined, safeToken));
  }
  
  const href = commitment.slug ? `${process.env.FRONTEND_URL || "http://localhost:8080"}/w/${commitment.slug}` : undefined;
  if (commitment.received_at) {
    return isJson ? badRequest(res, "This gift was already marked received and can't be cancelled.") : res.send(cancelPage("This gift was already marked received and can't be cancelled.", "", href));
  }
  
  try {
    await reverseCommitment(commitment);
    return isJson ? ok(res, { message: "Your gift has been cancelled." }) : res.send(cancelPage("Your gift has been cancelled. The item is available for others again.", "", href, safeToken));
  } catch {
    return isJson ? serverError(res, "Something went wrong cancelling your gift.") : res.status(500).send(cancelPage("Something went wrong cancelling your gift. Please try again later.", "", href));
  }
});

// DELETE /api/commitments/:id — a logged-in gifter cancels their own commitment, or owner rejects.
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT c.*, w.user_id as owner_id FROM commitments c JOIN wishlists w ON w.id = c.wishlist_id WHERE c.id = ?", [req.params.id]);
    const commitment = (rows as any[])[0];
    if (!commitment) return notFound(res, "Commitment not found");
    
    const isOwner = commitment.owner_id === req.user!.user_id;
    const isGifter = commitment.gifter_user_id && commitment.gifter_user_id === req.user!.user_id;

    if (!isOwner && !isGifter) {
      return forbidden(res, "You are not authorized to cancel this gift");
    }
    if (commitment.received_at) {
      return badRequest(res, "This gift was already marked received and can't be cancelled.");
    }
    await reverseCommitment(commitment, isOwner);
    return ok(res, { message: isOwner ? "Gift rejected and removed" : "Gift cancelled" });
  } catch (e) {
    return serverError(res, e);
  }
});

export default router;
