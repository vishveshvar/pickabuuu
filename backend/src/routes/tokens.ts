import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { randomBytes } from "crypto";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { ok, created, badRequest, forbidden, notFound, serverError, noContent } from "../utils/response";

const router = Router();

async function ownsWishlist(userId: string, wishlistId: string): Promise<boolean> {
  const [rows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [wishlistId]);
  if ((rows as any[])[0]?.user_id === userId) return true;
  const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [wishlistId, userId]);
  return (collabRows as any[]).length > 0;
}

// POST /api/tokens — create share token
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const { wishlist_id, label } = req.body;
  if (!wishlist_id) return badRequest(res, "wishlist_id required");
  try {
    const [rows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [wishlist_id]);
    const wl = (rows as any[])[0];
    if (!wl) return notFound(res);
    if (!await ownsWishlist(req.user!.user_id, wishlist_id)) return forbidden(res);

    const token = randomBytes(24).toString("hex");
    const id = uuidv4();
    await db.query(
      "INSERT INTO wishlist_share_tokens (id, wishlist_id, token, label) VALUES (?,?,?,?)",
      [id, wishlist_id, token, label || null]
    );
    const [newRows] = await db.query("SELECT * FROM wishlist_share_tokens WHERE id = ?", [id]);
    return created(res, (newRows as any[])[0]);
  } catch (e) { return serverError(res, e); }
});

// GET /api/tokens/resolve/:token — resolve token → return wishlist + items (must be before /:wishlist_id)
router.get("/resolve/:token", async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM wishlist_share_tokens WHERE token = ? AND revoked = 0",
      [req.params.token]
    );
    const tok = (rows as any[])[0];
    if (!tok) return notFound(res, "Invalid or revoked token");
    if (tok.expires_at && new Date(tok.expires_at) < new Date()) return notFound(res, "Token expired");

    const [wlRows] = await db.query("SELECT * FROM wishlists WHERE id = ?", [tok.wishlist_id]);
    const wishlist = (wlRows as any[])[0];
    const [items] = await db.query("SELECT * FROM wish_items WHERE wishlist_id = ? ORDER BY position ASC", [tok.wishlist_id]);
    return ok(res, { wishlist, items });
  } catch (e) { return serverError(res, e); }
});

// GET /api/tokens/:wishlist_id — list tokens for a wishlist
router.get("/:wishlist_id", requireAuth, async (req: Request, res: Response) => {
  try {
    if (!await ownsWishlist(req.user!.user_id, req.params.wishlist_id)) return forbidden(res);
    const [rows] = await db.query(
      "SELECT * FROM wishlist_share_tokens WHERE wishlist_id = ? AND revoked = 0 ORDER BY created_at DESC",
      [req.params.wishlist_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/tokens/:id — revoke token
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT t.*, w.user_id FROM wishlist_share_tokens t JOIN wishlists w ON w.id = t.wishlist_id WHERE t.id = ?",
      [req.params.id]
    );
    const tok = (rows as any[])[0];
    if (!tok) return notFound(res);
    if (!await ownsWishlist(req.user!.user_id, tok.wishlist_id)) return forbidden(res);
    await db.query("UPDATE wishlist_share_tokens SET revoked = 1 WHERE id = ?", [req.params.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

export default router;
