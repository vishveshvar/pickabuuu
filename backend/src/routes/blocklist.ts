import { Router, Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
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

router.get("/:wishlist_id", requireAuth, async (req: Request, res: Response) => {
  try {
    if (!await ownsWishlist(req.user!.user_id, req.params.wishlist_id)) return forbidden(res);
    const [rows] = await db.query("SELECT * FROM gifter_blocklist WHERE wishlist_id = ? ORDER BY created_at DESC", [req.params.wishlist_id]);
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

router.post("/", requireAuth, async (req: Request, res: Response) => {
  const parsed = z.object({
    wishlist_id: z.string().uuid(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    reason: z.string().optional(),
  }).safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    const { wishlist_id, email, phone, reason } = parsed.data;
    if (!await ownsWishlist(req.user!.user_id, wishlist_id)) return forbidden(res);

    const id = uuidv4();
    await db.query(
      "INSERT INTO gifter_blocklist (id, wishlist_id, email, phone, reason) VALUES (?,?,?,?,?)",
      [id, wishlist_id, email || null, phone || null, reason || null]
    );

    // If this person was a co-host, remove them
    if (email) {
      await db.query("DELETE FROM wishlist_collaborators WHERE wishlist_id = ? AND LOWER(invited_email) = LOWER(?)", [wishlist_id, email]);
    }

    const [newRows] = await db.query("SELECT * FROM gifter_blocklist WHERE id = ?", [id]);
    return created(res, (newRows as any[])[0]);
  } catch (e) { return serverError(res, e); }
});

router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT b.*, w.user_id AS owner FROM gifter_blocklist b JOIN wishlists w ON w.id = b.wishlist_id WHERE b.id = ?",
      [req.params.id]
    );
    const entry = (rows as any[])[0];
    if (!entry) return notFound(res);
    if (!await ownsWishlist(req.user!.user_id, entry.wishlist_id)) return forbidden(res);
    await db.query("DELETE FROM gifter_blocklist WHERE id = ?", [req.params.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

export default router;
