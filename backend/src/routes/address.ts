import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { ok, forbidden, notFound, serverError } from "../utils/response";
import { createNotification } from "../utils/notify";

const router = Router();

async function ownsWishlist(userId: string, wishlistId: string): Promise<boolean> {
  const [rows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [wishlistId]);
  if ((rows as any[])[0]?.user_id === userId) return true;
  const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [wishlistId, userId]);
  return (collabRows as any[]).length > 0;
}

// GET /api/address/pending/:wishlist_id — owner lists pending address requests
router.get("/pending/:wishlist_id", requireAuth, async (req: Request, res: Response) => {
  try {
    if (!await ownsWishlist(req.user!.user_id, req.params.wishlist_id)) return forbidden(res);
    const [rows] = await db.query(
      `SELECT c.id, c.gifter_name, c.reveal_name,
              (SELECT wi.name FROM wish_items wi WHERE wi.id = c.wish_item_id LIMIT 1) AS wish_item_name
       FROM commitments c
       WHERE c.wishlist_id = ? AND c.address_request_status = 'pending'`,
      [req.params.wishlist_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// POST /api/address/request/:commitment_id — gifter requests address
router.post("/request/:commitment_id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, w.user_id AS host_user_id, w.shipping_address, w.address_visibility
       FROM commitments c JOIN wishlists w ON w.id = c.wishlist_id
       WHERE c.id = ?`,
      [req.params.commitment_id]
    );
    const c = (rows as any[])[0];
    if (!c) return notFound(res);
    if (c.gifter_user_id !== req.user!.user_id && c.gifter_email !== req.user!.email) return forbidden(res);

    if (c.address_visibility === "auto_share" && c.shipping_address) {
      await db.query("UPDATE commitments SET address_request_status = 'approved' WHERE id = ?", [req.params.commitment_id]);
      return ok(res, { status: "approved", address: c.shipping_address });
    }

    await db.query("UPDATE commitments SET address_request_status = 'pending' WHERE id = ?", [req.params.commitment_id]);

    const guestEmail = c.gifter_email || req.user!.email;
    const guestName = c.gifter_name || "A Gifter";

    await db.query(
      `INSERT INTO address_permissions (id, wishlist_id, guest_email, guest_name, status)
       VALUES (?, ?, ?, ?, 'requested')
       ON DUPLICATE KEY UPDATE status = 'requested', guest_name = VALUES(guest_name)`,
      [uuidv4(), c.wishlist_id, guestEmail, guestName]
    );

    createNotification({
      userId: c.host_user_id,
      entityId: c.wishlist_id,
      type: "system",
      title: "Address Request",
      body: `${guestName} wants to send you a physical gift and has requested your shipping address.`,
      link: `/dashboard/list/${c.wishlist_id}?action=view_address_requests`
    }).catch(console.error);

    return ok(res, { status: "pending", address: null });
  } catch (e) { return serverError(res, e); }
});

// GET /api/address/:commitment_id — gifter gets address if approved
router.get("/:commitment_id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT c.address_request_status, w.shipping_address, w.address_visibility
       FROM commitments c JOIN wishlists w ON w.id = c.wishlist_id
       WHERE c.id = ?`,
      [req.params.commitment_id]
    );
    const row = (rows as any[])[0];
    if (!row) return notFound(res);
    if (row.address_request_status !== "approved" && row.address_visibility !== "auto_share") {
      return ok(res, { address: null, status: row.address_request_status });
    }
    return ok(res, { address: row.shipping_address, status: row.address_request_status });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/address/respond/:commitment_id — owner approves/denies
router.put("/respond/:commitment_id", requireAuth, async (req: Request, res: Response) => {
  const { action } = req.body; // "approve" | "deny"
  if (!["approve","deny"].includes(action)) return ok(res, null);
  try {
    const [rows] = await db.query(
      "SELECT c.*, w.user_id AS owner FROM commitments c JOIN wishlists w ON w.id = c.wishlist_id WHERE c.id = ?",
      [req.params.commitment_id]
    );
    const c = (rows as any[])[0];
    if (!c) return notFound(res);
    if (c.owner !== req.user!.user_id) return forbidden(res);
    const status = action === "approve" ? "approved" : "denied";
    const revealedAt = action === "approve" ? new Date() : null;
    await db.query(
      "UPDATE commitments SET address_request_status = ?, address_revealed_at = ? WHERE id = ?",
      [status, revealedAt, req.params.commitment_id]
    );
    return ok(res, { status });
  } catch (e) { return serverError(res, e); }
});

export default router;
