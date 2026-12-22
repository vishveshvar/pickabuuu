import { Router, Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import db from "../db";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { ok, created, badRequest, forbidden, notFound, serverError, noContent, paymentRequired } from "../utils/response";
import { generateSlug } from "../utils/slug";
import { cacheGet, cacheSet, cacheVersion, cacheBump } from "../utils/cache";
import { createNotification } from "../utils/notify";
import { sendWishlistCreatedEmail, sendAddressApprovedEmail } from "../utils/email";
import { hashPasscode } from "../utils/hash";
import { pushToTopic } from "../utils/sse";

const DISCOVER_VER_KEY = "discover:ver";

const router = Router();

const createSchema = z.object({
  event_type: z.string().min(1).max(60),
  event_type_custom: z.string().max(100).nullish(),
  event_name: z.string().max(100).nullish(),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date (YYYY-MM-DD)"),
  closing_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date (YYYY-MM-DD)"),
  wishmaker_message: z.string().max(500).nullish(),
  upi_id: z.string().max(255).nullish(),
  upi_qr_url: z.string().nullish(),
  host_phone: z.string().max(30).nullish(),
  privacy_mode: z.enum(["password", "link_only", "public"]).optional(),
  passcode: z.string().optional(),
  hero_image_url: z.string().nullish(),
  cover_image_url: z.string().nullish(),
  city_id: z.string().max(100).nullish(),
  bio: z.string().max(500).nullish(),
  display_name: z.string().max(100).nullish(),
  shipping_address: z.string().max(1000).nullish(),
});

const updateSchema = z.object({
  // .nullish() on optional strings: the client sends explicit null to clear them.
  event_name: z.string().max(100).nullish(),
  wishmaker_message: z.string().max(500).nullish(),
  event_date: z.string().optional(),
  closing_date: z.string().optional(),
  status: z.enum(["draft","active","closing","closed","unpublished"]).optional(),
  visibility: z.enum(["public","unlisted","private"]).optional(),
  hero_image_url: z.string().nullish(),
  cover_image_url: z.string().nullish(),
  bio: z.string().max(500).nullish(),
  display_name: z.string().max(100).nullish(),
  shipping_address: z.string().nullish(),
  address_visibility: z.enum(["hidden","on_request","auto_share"]).optional(),
  testimonial_text: z.string().nullish(),
  testimonial_rating: z.number().int().min(1).max(5).nullish(),
  upi_id: z.string().max(255).nullish(),
  upi_qr_url: z.string().nullish(),
  host_phone: z.string().max(30).nullish(),
  city_id: z.string().max(100).nullish(),
  passcode: z.string().max(32).nullish(),
});

// (bell-badge count moved to GET /api/notifications/unread-count)

// GET /api/wishlists — own wishlists with pre-aggregated stats (no N+1)
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT w.*,
        (SELECT COUNT(*) FROM wish_items wi WHERE wi.wishlist_id = w.id) AS items_count,
        (SELECT COUNT(*) FROM wish_items wi WHERE wi.wishlist_id = w.id AND wi.status = 'received') AS fulfilled_count,
        (SELECT COUNT(*) FROM wish_items wi WHERE wi.wishlist_id = w.id AND wi.status = 'committed') AS committed_count,
        w.view_count AS views_count,
        w.share_count,
        COALESCE(t.score, 0) AS trending_score
       FROM wishlists w 
       LEFT JOIN trending_scores t ON w.id = t.wishlist_id
       WHERE w.user_id = ? OR w.id IN (SELECT wishlist_id FROM wishlist_collaborators WHERE collaborator_user_id = ? AND status = 'accepted') 
       ORDER BY w.created_at DESC`,
      [req.user!.user_id, req.user!.user_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// POST /api/wishlists — create
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  const userId = req.user!.user_id;
  const conn = await db.getConnection();
  try {
    const [profileRows] = await conn.query(
      "SELECT free_uses_remaining, credits_balance, unlimited_expires_at, city FROM profiles WHERE id = ?",
      [userId]
    );
    const profile = (profileRows as any[])[0];

    // Step 1 — Unlimited plan active?
    const isUnlimited = profile?.unlimited_expires_at && new Date(profile.unlimited_expires_at) > new Date();

    let deductType: "unlimited" | "free" | "paid" | null = null;
    if (isUnlimited) {
      deductType = "unlimited";
    } else if ((profile?.free_uses_remaining || 0) > 0) {
      // Step 2 — free credits first
      deductType = "free";
    } else if ((profile?.credits_balance || 0) > 0) {
      // Step 3 — paid credits
      deductType = "paid";
    } else {
      // Step 4 — no credits at all
      return paymentRequired(res, "No credits remaining. Purchase a pack to create more wishlists.");
    }

    await conn.beginTransaction();

    let freeAfter = profile?.free_uses_remaining || 0;
    let paidAfter = profile?.credits_balance || 0;
    let rewardedReferrerId: string | null = null; // set if a referral reward is granted

    if (deductType === "free") {
      await conn.query("UPDATE profiles SET free_uses_remaining = free_uses_remaining - 1 WHERE id = ?", [userId]);
      freeAfter -= 1;
    } else if (deductType === "paid") {
      await conn.query("UPDATE profiles SET credits_balance = GREATEST(0, credits_balance - 1) WHERE id = ?", [userId]);
      paidAfter -= 1;
    }

    const id = uuidv4();
    const slug = generateSlug();
    const { data } = parsed;
    
    const slugify = (text: string) => text ? text.toLowerCase().replace(/[^a-z0-9]+/g, '-') : null;
    const defaultCityId = profile?.city ? slugify(profile.city) : null;
    const finalCityId = data.city_id ? (data.city_id === "all-india" ? null : data.city_id) : defaultCityId;
    const finalCoverImg = data.cover_image_url || data.hero_image_url || null;
    const finalBio = data.bio || data.wishmaker_message || null;
    const finalDisplayName = data.display_name || null;

    let visibility = "public";
    if (data.privacy_mode === "password") visibility = "private";
    else if (data.privacy_mode === "link_only") visibility = "unlisted";

    let passcodeHash: string | null = null;
    if (visibility === "private" && data.passcode) {
      passcodeHash = await hashPasscode(data.passcode);
    }

    const isPublic = visibility === "public" ? 1 : 0;

    const finalShippingAddress = data.shipping_address ? data.shipping_address.trim() : null;

    await conn.query(
      `INSERT INTO wishlists
        (id, user_id, slug, event_type, event_type_custom, event_name, event_date, closing_date, wishmaker_message, status, upi_id, upi_qr_url, host_phone, city_id, is_public, visibility, passcode_hash, address_visibility, cover_image_url, hero_image_url, bio, display_name, shipping_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, 'auto_share', ?, ?, ?, ?, ?)`,
      [id, userId, slug, data.event_type, data.event_type_custom || null,
       data.event_name || null, data.event_date, data.closing_date,
       finalBio, data.upi_id || null, data.upi_qr_url || null, data.host_phone || null, finalCityId, isPublic, visibility, passcodeHash, finalCoverImg, finalCoverImg, finalBio, finalDisplayName, finalShippingAddress]
    );

    // Log the deduction
    if (deductType !== "unlimited") {
      const txType = deductType === "free" ? "free_deduction" : "paid_deduction";
      await conn.query(
        `INSERT INTO credit_transactions
          (user_id, type, amount, free_balance_after, paid_balance_after, reason, related_wishlist_id)
         VALUES (?, ?, -1, ?, ?, 'Wishlist created', ?)`,
        [userId, txType, freeAfter, paidAfter, id]
      );
    }

    // Trigger referral completion if this is the user's first wishlist
    const [countRows] = await conn.query(
      "SELECT COUNT(*) AS cnt FROM wishlists WHERE user_id = ? AND id != ?",
      [userId, id]
    );
    const isFirstWishlist = (countRows as any[])[0].cnt === 0;

    if (isFirstWishlist) {
      const [pendingRef] = await conn.query(
        "SELECT id, referrer_id FROM referrals WHERE referred_id = ? AND status = 'pending' LIMIT 1",
        [userId]
      );
      const ref = (pendingRef as any[])[0];
      if (ref) {
        // Mark referral completed
        await conn.query(
          "UPDATE referrals SET status = 'completed', completed_at = NOW() WHERE id = ?",
          [ref.id]
        );

        // Reward referrer: +1 credits_balance
        await conn.query(
          "UPDATE profiles SET credits_balance = credits_balance + 1 WHERE id = ?",
          [ref.referrer_id]
        );
        const [refBalRow] = await conn.query(
          "SELECT free_uses_remaining, credits_balance FROM profiles WHERE id = ?",
          [ref.referrer_id]
        );
        const refBal = (refBalRow as any[])[0];
        await conn.query(
          `INSERT INTO credit_transactions
            (user_id, type, amount, free_balance_after, paid_balance_after, reason, related_referral_id)
           VALUES (?, 'referral_reward', 1, ?, ?, 'Referral reward — your friend created their first wishlist', ?)`,
          [ref.referrer_id, refBal.free_uses_remaining, refBal.credits_balance, ref.id]
        );
        // Only the referrer is rewarded (the referred friend gets no bonus).
        rewardedReferrerId = ref.referrer_id;
      }
    }

    await conn.commit();

    // Notify after commit so a rollback can't leave phantom notifications.
    if (rewardedReferrerId) {
      createNotification({
        userId: rewardedReferrerId,
        type: "credit_earned",
        title: "You earned 1 credit 🎉",
        body: "A friend you referred just created their first wishlist.",
        link: "/credits",
      });
    }

    // Fire-and-forget: confirm to the owner and hand them their share link.
    db.query("SELECT email, name FROM profiles WHERE id = ?", [userId])
      .then(([pRows]) => {
        const p = (pRows as any[])[0];
        if (p?.email) {
          sendWishlistCreatedEmail({
            ownerEmail: p.email,
            ownerName: p.name || "there",
            eventTitle: data.event_name || data.event_type_custom || data.event_type,
            eventDate: data.event_date,
            wishlistSlug: slug,
            wishlistId: id,
          }).catch(() => {});
        }
      }).catch(() => {});

    const [newRows] = await conn.query("SELECT * FROM wishlists WHERE id = ?", [id]);
    cacheBump(DISCOVER_VER_KEY); // invalidate discover feed cache
    return created(res, (newRows as any[])[0]);
  } catch (e) {
    await conn.rollback();
    return serverError(res, e);
  } finally {
    conn.release();
  }
});

// GET /api/wishlists/discover — public wishlist discovery feed
router.get("/discover", async (req: Request, res: Response) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 24, 48);
    const offset = Number(req.query.offset) || 0;
    const event_type = req.query.event_type as string | undefined;

    // Public, read-heavy, slightly stale-tolerant → cache for 60s (no-op without
    // Redis). The version in the key is bumped on any wishlist create/update/delete,
    // so unpublished/deleted lists drop out of the feed immediately, not after TTL.
    const ver = await cacheVersion(DISCOVER_VER_KEY);
    const cacheKey = `discover:v${ver}:${event_type || "all"}:${limit}:${offset}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return ok(res, cached);

    let sql = `
      SELECT
        w.slug, w.event_type, w.event_name, w.event_date,
        p.name AS owner_name, p.profile_photo_url AS owner_photo_url,
        COUNT(wi.id) AS item_count
      FROM wishlists w
      LEFT JOIN profiles p ON p.id = w.user_id
      LEFT JOIN wish_items wi ON wi.wishlist_id = w.id
      WHERE w.visibility = 'public'
        AND w.status IN ('active','closing')
        AND w.event_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    `;
    const params: any[] = [];
    if (event_type) { sql += " AND w.event_type = ?"; params.push(event_type); }
    sql += " GROUP BY w.id ORDER BY w.event_date ASC LIMIT ? OFFSET ?";
    params.push(limit, offset);

    const [rows] = await db.query(sql, params);
    const payload = { wishlists: rows, limit, offset };
    await cacheSet(cacheKey, payload, 60);
    return ok(res, payload);
  } catch (e) { return serverError(res, e); }
});

// GET /api/wishlists/slug/:slug — public wishlist by slug
router.get("/slug/:slug", optionalAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT w.id, w.user_id, w.slug, w.event_name, w.event_type, w.event_type_custom,
              w.event_date, w.closing_date, w.wishmaker_message, w.visibility, w.status,
              w.hero_image_url, w.cover_image_url, w.bio, w.city_id, w.display_name,
              w.address_visibility, w.shipping_address, w.upi_id, w.upi_qr_url, w.host_phone,
              w.testimonial_text, w.testimonial_rating, w.testimonial_published,
              w.credit_awarded, w.created_at, w.updated_at,
              w.view_count, w.share_count, w.deleted_at,
              p.name AS owner_name, p.profile_photo_url AS owner_photo_url
       FROM wishlists w
       LEFT JOIN profiles p ON p.id = w.user_id
       WHERE w.slug = ?`,
      [req.params.slug]
    );
    const wishlist = (rows as any[])[0];
    if (!wishlist) return notFound(res);
    if (wishlist.deleted_at) {
      return res.status(410).json({ error: "This wishlist has been permanently removed.", code: "WISHLIST_DELETED" });
    }

    // Check blocklist
    if (req.user) {
      const [blockRows] = await db.query(
        `SELECT b.id FROM gifter_blocklist b 
         LEFT JOIN profiles p ON p.email = ?
         WHERE b.wishlist_id = ? 
         AND (LOWER(b.email) = ? OR (p.phone IS NOT NULL AND b.phone = p.phone))`,
        [req.user.email?.toLowerCase() || "", wishlist.id, req.user.email?.toLowerCase() || ""]
      );
      if ((blockRows as any[]).length > 0) {
        return notFound(res, "Wishlist not found or is invalid");
      }
    } else {
      const [blockRows] = await db.query("SELECT id FROM gifter_blocklist WHERE wishlist_id = ? LIMIT 1", [wishlist.id]);
      if ((blockRows as any[]).length > 0) {
        return res.status(401).json({ error: "Login required", message: "Login required to view this wishlist" });
      }
    }

    // Private list — check token or ownership
    if (wishlist.visibility === "private") {
      const isOwner = req.user?.user_id === wishlist.user_id;
      if (!isOwner) return forbidden(res, "This wishlist is private");
    }

    const hasAddress = !!wishlist.shipping_address;
    // Always hide shipping address from public payload unless owner
    if (!req.user || req.user.user_id !== wishlist.user_id) {
      delete wishlist.shipping_address;
    }
    wishlist.has_shipping_address = hasAddress;

    const [items] = await db.query(
      "SELECT * FROM wish_items WHERE wishlist_id = ? ORDER BY position ASC, created_at ASC",
      [wishlist.id]
    );
    return ok(res, { wishlist, items });
  } catch (e) { return serverError(res, e); }
});

// GET /api/wishlists/slug/:slug/address-status
router.get("/slug/:slug/address-status", async (req: Request, res: Response) => {
  const { email } = req.query;

  try {
    const [wRows] = await db.query("SELECT id, shipping_address, address_visibility FROM wishlists WHERE slug = ?", [req.params.slug]);
    const w = (wRows as any[])[0];
    if (!w) return notFound(res);
    
    if (w.address_visibility === "hidden") return ok(res, { status: "hidden" });

    if (w.address_visibility === "auto_share" && w.shipping_address) {
      return ok(res, { status: "granted", shipping_address: w.shipping_address.trim() });
    }

    if (!email || typeof email !== "string") return ok(res, { status: "none" });

    const [pRows] = await db.query("SELECT status FROM address_permissions WHERE wishlist_id = ? AND LOWER(guest_email) = LOWER(?)", [w.id, email.trim()]);
    const perm = (pRows as any[])[0];
    
    if (!perm) return ok(res, { status: "none" });
    
    if (perm.status === "granted") {
      const addr = (w.shipping_address || "").trim();
      return ok(res, { status: "granted", shipping_address: addr });
    }
    
    if (perm.status === "denied") {
      return ok(res, { status: "denied" });
    }
    
    return ok(res, { status: "requested" });
  } catch (e) { return serverError(res, e); }
});

// POST /api/wishlists/slug/:slug/request-address
router.post("/slug/:slug/request-address", async (req: Request, res: Response) => {
  const { email, name } = req.body;
  if (!email || !name) return badRequest(res, "Email and name are required");

  try {
    const [wRows] = await db.query("SELECT id, user_id, event_name, event_type, slug, address_visibility, shipping_address FROM wishlists WHERE slug = ?", [req.params.slug]);
    const w = (wRows as any[])[0];
    if (!w) return notFound(res);
    if (w.address_visibility === "hidden") return forbidden(res, "Address sharing is disabled for this wishlist");

    await db.query(
      "INSERT INTO address_permissions (id, wishlist_id, guest_email, guest_name, status) VALUES (?, ?, ?, ?, 'requested') ON DUPLICATE KEY UPDATE status = 'requested', guest_name = VALUES(guest_name)",
      [uuidv4(), w.id, email.trim().toLowerCase(), name.trim()]
    );

    // Also sync any commitments created by this guest
    await db.query(
      "UPDATE commitments SET address_request_status = 'pending' WHERE wishlist_id = ? AND LOWER(gifter_email) = LOWER(?)",
      [w.id, email.trim().toLowerCase()]
    );

    createNotification({
      userId: w.user_id,
      entityId: w.id,
      type: "address_request",
      title: "Address Request 📍",
      body: `${name.trim()} wants to send you a physical gift and has requested your shipping address.`,
      link: `/dashboard/list/${w.id}?action=view_address_requests`
    }).catch(console.error);

    pushToTopic("wishlist_" + w.slug, "refresh", { address_request: true });
    pushToTopic("wishlist_" + w.slug, "address_requested", {
      guestName: name.trim(),
      guestEmail: email.trim().toLowerCase(),
      wishlistId: w.id,
    });

    return ok(res, { success: true, status: "requested" });
  } catch (e) { return serverError(res, e); }
});

// POST /api/wishlists/slug/:slug/request-payment-details
router.post("/slug/:slug/request-payment-details", async (req: Request, res: Response) => {
  const { name } = req.body;
  if (!name) return badRequest(res, "Name is required");

  try {
    const [wRows] = await db.query("SELECT id, user_id, event_name FROM wishlists WHERE slug = ?", [req.params.slug]);
    const w = (wRows as any[])[0];
    if (!w) return notFound(res);

    createNotification({
      userId: w.user_id,
      entityId: w.id,
      type: "system",
      title: "Payment Details Request",
      body: `${name} wants to send you a cash gift but you haven't added your payment details.`,
      link: `/dashboard/list/${w.id}?action=add_payment`
    }).catch(console.error);

    return ok(res, { success: true });
  } catch (e) { return serverError(res, e); }
});

// GET /api/wishlists/:id
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT w.*, p.name AS owner_name, p.profile_photo_url AS owner_photo_url 
       FROM wishlists w 
       LEFT JOIN profiles p ON p.id = w.user_id 
       WHERE w.id = ?`, 
      [req.params.id]
    );
    const wishlist = (rows as any[])[0];
    if (!wishlist) return notFound(res);
    
    let hasAccess = wishlist.user_id === req.user!.user_id;
    if (!hasAccess) {
      const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [wishlist.id, req.user!.user_id]);
      if ((collabRows as any[]).length > 0) hasAccess = true;
    }
    
    if (!hasAccess) return forbidden(res);
    return ok(res, wishlist);
  } catch (e) { return serverError(res, e); }
});

// GET /api/wishlists/:id/address-requests
router.get("/:id/address-requests", requireAuth, async (req: Request, res: Response) => {
  try {
    const [wRows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [req.params.id]);
    const w = (wRows as any[])[0];
    if (!w) return notFound(res);
    let hasAccess = w.user_id === req.user!.user_id;
    if (!hasAccess) {
      const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [req.params.id, req.user!.user_id]);
      if ((collabRows as any[]).length > 0) hasAccess = true;
    }
    if (!hasAccess) return forbidden(res);

    const [rows] = await db.query(
      "SELECT id, guest_email, guest_name, status, created_at FROM address_permissions WHERE wishlist_id = ? AND status = 'requested' ORDER BY created_at DESC",
      [req.params.id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// POST /api/wishlists/:id/grant-address
router.post("/:id/grant-address", requireAuth, async (req: Request, res: Response) => {
  const { permission_id, shipping_address, action } = req.body;
  if (!permission_id) return badRequest(res, "permission_id is required");

  try {
    const [wRows] = await db.query("SELECT user_id, shipping_address FROM wishlists WHERE id = ?", [req.params.id]);
    const w = (wRows as any[])[0];
    if (!w) return notFound(res);
    
    let hasAccess = w.user_id === req.user!.user_id;
    if (!hasAccess) {
      const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [req.params.id, req.user!.user_id]);
      if ((collabRows as any[]).length > 0) hasAccess = true;
    }
    if (!hasAccess) return forbidden(res);

    if (action === "deny") {
      const [permRows] = await db.query("SELECT guest_email FROM address_permissions WHERE id = ?", [permission_id]);
      const perm = (permRows as any[])[0];
      await db.query("UPDATE address_permissions SET status = 'denied' WHERE id = ? AND wishlist_id = ?", [permission_id, req.params.id]);

      const [wSlugRows] = await db.query("SELECT slug FROM wishlists WHERE id = ?", [req.params.id]);
      const wSlug = (wSlugRows as any[])[0]?.slug;

      if (perm?.guest_email) {
        await db.query("UPDATE commitments SET address_request_status = 'denied' WHERE wishlist_id = ? AND LOWER(gifter_email) = LOWER(?)", [req.params.id, perm.guest_email]);
        const [gUserRows] = await db.query("SELECT id FROM users WHERE LOWER(email) = LOWER(?)", [perm.guest_email]);
        const gUser = (gUserRows as any[])[0];
        if (gUser?.id) {
          createNotification({
            userId: gUser.id,
            entityId: req.params.id,
            type: "system",
            title: "Address Request Update",
            body: "The host prefers to receive gifts in person at the event.",
            link: "/dashboard?tab=commitments"
          }).catch(console.error);
        }
      }

      if (wSlug) {
        pushToTopic("wishlist_" + wSlug, "refresh", { address_denied: true });
        pushToTopic("wishlist_" + wSlug, "address_status_changed", {
          status: "denied",
          guestEmail: perm?.guest_email || null,
        });
        pushToTopic("wishlist_" + wSlug, "address_denied", {
          guestEmail: perm?.guest_email || null,
        });
      }

      return ok(res, { success: true, status: "denied" });
    }

    const finalAddress = (typeof shipping_address === "string" ? shipping_address.trim() : "") || (w.shipping_address || "").trim();
    if (!finalAddress) {
      return badRequest(res, "Please provide your shipping address before granting permission.");
    }

    if (typeof shipping_address === "string" && shipping_address.trim() && shipping_address.trim() !== (w.shipping_address || "").trim()) {
      await db.query("UPDATE wishlists SET shipping_address = ? WHERE id = ?", [shipping_address.trim(), req.params.id]);
    }

    await db.query("UPDATE address_permissions SET status = 'granted' WHERE id = ? AND wishlist_id = ?", [permission_id, req.params.id]);
    const [grantPermRows] = await db.query("SELECT guest_email, guest_name FROM address_permissions WHERE id = ?", [permission_id]);
    const grantedPerm = (grantPermRows as any[])[0];
    if (grantedPerm?.guest_email) {
      await db.query(
        "UPDATE commitments SET address_request_status = 'approved', address_revealed_at = NOW() WHERE wishlist_id = ? AND LOWER(gifter_email) = LOWER(?)",
        [req.params.id, grantedPerm.guest_email]
      );
      const [gUserRows] = await db.query("SELECT id FROM users WHERE LOWER(email) = LOWER(?)", [grantedPerm.guest_email]);
      const gUser = (gUserRows as any[])[0];
      if (gUser?.id) {
        createNotification({
          userId: gUser.id,
          entityId: req.params.id,
          type: "system",
          title: "Address Request Approved 🎉",
          body: "The host approved your request! Their delivery address is now available.",
          link: "/dashboard?tab=commitments"
        }).catch(console.error);
      }

      // Fetch wishlist and owner details for SSE and Email
      const [wlInfoRows] = await db.query(
        `SELECT w.slug, w.event_name, w.event_type, p.name AS host_name
         FROM wishlists w LEFT JOIN profiles p ON p.id = w.user_id WHERE w.id = ?`,
        [req.params.id]
      );
      const wlInfo = (wlInfoRows as any[])[0];
      if (wlInfo) {
        // SSE broadcast so any open guest window reveals the address immediately with celebratory toast!
        pushToTopic("wishlist_" + wlInfo.slug, "address_approved", {
          guestEmail: grantedPerm.guest_email,
          hostName: wlInfo.host_name || "The host",
        });
        pushToTopic("wishlist_" + wlInfo.slug, "refresh", { address_approved: true });

        // Fetch last committed item for this guest to include link in email
        const [commitRows] = await db.query(
          `SELECT wi.name, wi.external_link FROM commitments c
           JOIN wish_items wi ON wi.id = c.wish_item_id
           WHERE c.wishlist_id = ? AND LOWER(c.gifter_email) = LOWER(?)
           ORDER BY c.committed_at DESC LIMIT 1`,
          [req.params.id, grantedPerm.guest_email]
        );
        const lastCommit = (commitRows as any[])[0];

        // Send approval email to guest
        sendAddressApprovedEmail({
          to: grantedPerm.guest_email,
          guestName: grantedPerm.guest_name || "Gifter",
          hostName: wlInfo.host_name || "Host",
          eventName: wlInfo.event_name || wlInfo.event_type || "Event",
          wishlistSlug: wlInfo.slug,
          shippingAddress: finalAddress,
          itemName: lastCommit?.name,
          itemUrl: lastCommit?.external_link,
        }).catch(console.error);
      }
    }
    return ok(res, { success: true, status: "granted", shipping_address: finalAddress });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/wishlists/:id
router.put("/:id", requireAuth, async (req: Request, res: Response) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    const [rows] = await db.query("SELECT * FROM wishlists WHERE id = ?", [req.params.id]);
    const wishlist = (rows as any[])[0];
    if (!wishlist) return notFound(res);
    
    let hasAccess = wishlist.user_id === req.user!.user_id;
    if (!hasAccess) {
      const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [wishlist.id, req.user!.user_id]);
      if ((collabRows as any[]).length > 0) hasAccess = true;
    }
    if (!hasAccess) return forbidden(res);

    const fields = parsed.data as Record<string, any>;
    if (fields.passcode) {
      const hash = await hashPasscode(fields.passcode);
      await db.query("UPDATE wishlists SET passcode_hash = ? WHERE id = ?", [hash, req.params.id]);
      delete fields.passcode;
    } else if (fields.passcode === null) {
      await db.query("UPDATE wishlists SET passcode_hash = NULL WHERE id = ?", [req.params.id]);
      delete fields.passcode;
    }

    if (fields.hero_image_url !== undefined && fields.cover_image_url === undefined) {
      fields.cover_image_url = fields.hero_image_url;
    } else if (fields.cover_image_url !== undefined && fields.hero_image_url === undefined) {
      fields.hero_image_url = fields.cover_image_url;
    }
    if (fields.wishmaker_message !== undefined && fields.bio === undefined) {
      fields.bio = fields.wishmaker_message;
    }
    if (fields.shipping_address !== undefined) {
      fields.shipping_address = (typeof fields.shipping_address === "string" && fields.shipping_address.trim()) ? fields.shipping_address.trim() : null;
    }

    const sets = Object.keys(fields).map(k => `${k} = ?`).join(", ");
    const vals = [...Object.values(fields), req.params.id];

    if (sets) await db.query(`UPDATE wishlists SET ${sets} WHERE id = ?`, vals);

    // Keep is_public in sync with visibility so the discovery engine can query it
    if (fields.visibility !== undefined) {
      const isPublic = fields.visibility === "public" ? 1 : 0;
      await db.query(
        `UPDATE wishlists SET is_public = ?, published_at = IF(? = 1, NOW(), published_at) WHERE id = ?`,
        [isPublic, isPublic, req.params.id]
      );
    }

    // Completion reward — only fires once per wishlist
    if (req.body.credit_awarded === true && !wishlist.credit_awarded) {
      // Security check: ensure they actually have at least one received gift
      const [receivedItems] = await db.query(
        "SELECT id FROM wish_items WHERE wishlist_id = ? AND status = 'received' LIMIT 1",
        [wishlist.id]
      );
      if ((receivedItems as any[]).length > 0) {
        // Mark as awarded to prevent infinite farming
        await db.query("UPDATE wishlists SET credit_awarded = 1 WHERE id = ?", [wishlist.id]);

        // +1 credit for completing this wishlist (the "you get your credit back" reward)
        await db.query("UPDATE profiles SET credits_balance = credits_balance + 1 WHERE id = ?", [wishlist.user_id]);

      // Increment wishlists_marked_complete counter
      await db.query(
        "UPDATE profiles SET wishlists_marked_complete = wishlists_marked_complete + 1 WHERE id = ?",
        [wishlist.user_id]
      );

      const [balRows] = await db.query(
        "SELECT free_uses_remaining, credits_balance, wishlists_marked_complete FROM profiles WHERE id = ?",
        [wishlist.user_id]
      );
      const bal = (balRows as any[])[0];

      await db.query(
        `INSERT INTO credit_transactions
          (user_id, type, amount, free_balance_after, paid_balance_after, reason, related_wishlist_id)
         VALUES (?, 'completion_reward', 1, ?, ?, 'Wishlist marked complete', ?)`,
        [wishlist.user_id, bal.free_uses_remaining, bal.credits_balance, wishlist.id]
      );

      // Every 3rd completion: bonus credit
      if (bal.wishlists_marked_complete % 3 === 0) {
        await db.query(
          "UPDATE profiles SET credits_balance = credits_balance + 1 WHERE id = ?",
          [wishlist.user_id]
        );
        const [bal2Rows] = await db.query(
          "SELECT free_uses_remaining, credits_balance FROM profiles WHERE id = ?",
          [wishlist.user_id]
        );
        const bal2 = (bal2Rows as any[])[0];
        await db.query(
          `INSERT INTO credit_transactions
            (user_id, type, amount, free_balance_after, paid_balance_after, reason, related_wishlist_id)
           VALUES (?, 'completion_bonus', 1, ?, ?, ?, ?)`,
          [wishlist.user_id, bal2.free_uses_remaining, bal2.credits_balance,
           `Milestone bonus — ${bal.wishlists_marked_complete} wishlists completed`, wishlist.id]
        );
      }

      createNotification({
        userId: wishlist.user_id,
        type: "credit_earned",
        title: "You earned a credit back 🎉",
        body: "Completing your wishlist added 1 credit to your balance.",
        link: "/credits",
      });
      }
    }

    const [updated] = await db.query("SELECT * FROM wishlists WHERE id = ?", [req.params.id]);
    const updatedWishlist = (updated as any[])[0];
    if (updatedWishlist?.slug) {
      pushToTopic("wishlist_" + updatedWishlist.slug, "refresh", { wishlist_updated: true, address_updated: true });
      pushToTopic("wishlist_" + updatedWishlist.slug, "address_status_changed", {
        has_shipping_address: !!updatedWishlist.shipping_address,
        address_visibility: updatedWishlist.address_visibility,
      });
    }
    cacheBump(DISCOVER_VER_KEY); // visibility/status may have changed → refresh feed
    return ok(res, updatedWishlist);
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/wishlists/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [req.params.id]);
    const wishlist = (rows as any[])[0];
    if (!wishlist) return notFound(res);
    if (wishlist.user_id !== req.user!.user_id) return forbidden(res);
    await db.query("DELETE FROM wishlists WHERE id = ?", [req.params.id]);
    cacheBump(DISCOVER_VER_KEY); // removed list must leave the feed immediately
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

router.post("/:slug/flag", async (req: Request, res: Response) => {
  const { reason } = req.body;
  if (!reason) return badRequest(res, "Reason required");
  try {
    const [rows] = await db.query("SELECT id FROM wishlists WHERE slug = ?", [req.params.slug]);
    const wl = (rows as any[])[0];
    if (!wl) return notFound(res);
    await db.query(
      "UPDATE wishlists SET flagged = 1, flagged_reason = ?, flagged_at = NOW() WHERE id = ?",
      [reason.substring(0, 255), wl.id]
    );
    return ok(res, { flagged: true });
  } catch (e) { return serverError(res, e); }
});

export default router;
