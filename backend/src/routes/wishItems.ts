import { Router, Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { pushToTopic } from "../utils/sse";
import { ok, created, badRequest, forbidden, notFound, serverError, noContent } from "../utils/response";

const router = Router();

// Optional fields use .nullish() (accept null OR undefined) because the client
// sends explicit null for empty fields; .optional() alone rejects null → 400.
const itemSchema = z.object({
  wishlist_id: z.string().uuid(),
  name: z.string().min(1).max(255),
  category: z.string().max(60).nullish(),
  description: z.string().max(500).nullish(),
  item_story: z.string().max(500).nullish(),
  image_url: z.string().nullish(),
  external_link: z.string().nullish(),
  external_platform: z.string().max(60).nullish(),
  cost: z.number().nonnegative().nullish(),
  priority: z.enum(["most_wanted","would_love","nice_to_have"]).nullish(),
  quantity: z.number().int().min(1).max(99).nullish(),
  is_group_gift: z.boolean().nullish(),
  group_gift_target_amount: z.number().nonnegative().nullish(),
  position: z.number().int().nullish(),
  already_owned: z.boolean().nullish(),
  link_preview_data: z.any().optional(),
});

const updateSchema = itemSchema.partial().omit({ wishlist_id: true }).extend({
  status: z.enum(["open","partial","committed","received","not_received"]).optional(),
  group_gift_pledged_amount: z.number().optional(),
  quantity_committed: z.number().int().optional(),
  flagged: z.boolean().optional(),
  flagged_reason: z.string().optional(),
});

async function ownsWishlist(userId: string, wishlistId: string): Promise<boolean> {
  const [rows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [wishlistId]);
  if ((rows as any[])[0]?.user_id === userId) return true;
  
  const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [wishlistId, userId]);
  return (collabRows as any[]).length > 0;
}

// GET /api/wish-items?wishlist_id=
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const { wishlist_id } = req.query;
  if (!wishlist_id) return badRequest(res, "wishlist_id required");
  try {
    // Owner can read their own items; admins can read any wishlist's items (read-only).
    if (!req.user!.is_admin && !await ownsWishlist(req.user!.user_id, String(wishlist_id))) {
      return forbidden(res);
    }
    const [rows] = await db.query(
      "SELECT * FROM wish_items WHERE wishlist_id = ? ORDER BY position ASC, created_at ASC",
      [wishlist_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// POST /api/wish-items
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const parsed = itemSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    if (!await ownsWishlist(req.user!.user_id, parsed.data.wishlist_id)) return forbidden(res);

    const id = uuidv4();
    const d = parsed.data;
    await db.query(
      `INSERT INTO wish_items
        (id, wishlist_id, name, category, description, item_story, image_url,
         external_link, external_platform, cost, priority, quantity,
         is_group_gift, group_gift_target_amount, position, already_owned, link_preview_data)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, d.wishlist_id, d.name, d.category||null, d.description||null, d.item_story||null,
       d.image_url||null, d.external_link||null, d.external_platform||null,
       d.cost??null, d.priority||"would_love", d.quantity||1,
       d.is_group_gift?1:0, d.group_gift_target_amount??null,
       d.position??0, d.already_owned?1:0,
       d.link_preview_data ? JSON.stringify(d.link_preview_data) : null]
    );
    const [newRows] = await db.query("SELECT * FROM wish_items WHERE id = ?", [id]);
    const [slugRows] = await db.query("SELECT slug FROM wishlists WHERE id = ?", [d.wishlist_id]);
    if ((slugRows as any[])[0]) pushToTopic("wishlist_" + (slugRows as any[])[0].slug, "refresh", { itemId: id });
    return created(res, (newRows as any[])[0]);
  } catch (e) { return serverError(res, e); }
});

// POST /api/wish-items/:id/reserve — 24h soft hold for logged-in gifter
router.post("/:id/reserve", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM wish_items WHERE id = ?", [req.params.id]);
    const item = (rows as any[])[0];
    if (!item) return notFound(res);
    if (item.is_group_gift || item.status === "committed" || item.status === "received" || item.already_owned) {
      return ok(res, { success: false });
    }
    if (item.reserved_until && new Date(item.reserved_until) > new Date() &&
        item.reserved_by && item.reserved_by !== req.user!.user_id) {
      return ok(res, { success: false });
    }
    
    // Check blocklist
    const [blockRows] = await db.query(
      "SELECT id FROM gifter_blocklist WHERE wishlist_id = ? AND LOWER(email) = ?",
      [item.wishlist_id, req.user!.email?.toLowerCase() || ""]
    );
    if ((blockRows as any[]).length > 0) {
      return ok(res, { success: false }); // Silently fail reserve for blocked users
    }
    const reservedUntil = new Date(Date.now() + 10 * 60 * 1000)
      .toISOString().slice(0, 19).replace("T", " ");
    await db.query(
      "UPDATE wish_items SET reserved_until = ?, reserved_by = ? WHERE id = ?",
      [reservedUntil, req.user!.user_id, req.params.id]
    );
    const [slugRows] = await db.query("SELECT slug FROM wishlists WHERE id = ?", [item.wishlist_id]);
    if ((slugRows as any[])[0]) pushToTopic("wishlist_" + (slugRows as any[])[0].slug, "refresh", { itemId: req.params.id });
    return ok(res, { success: true });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/wish-items/:id
router.put("/:id", requireAuth, async (req: Request, res: Response) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    const [rows] = await db.query("SELECT * FROM wish_items WHERE id = ?", [req.params.id]);
    const item = (rows as any[])[0];
    if (!item) return notFound(res);
    if (!await ownsWishlist(req.user!.user_id, item.wishlist_id)) return forbidden(res);

    const fields = { ...parsed.data } as Record<string, any>;
    if (fields.link_preview_data) fields.link_preview_data = JSON.stringify(fields.link_preview_data);

    const sets = Object.keys(fields).map(k => `${k} = ?`).join(", ");
    const vals = [...Object.values(fields), req.params.id];
    if (sets) await db.query(`UPDATE wish_items SET ${sets} WHERE id = ?`, vals);

    const [updated] = await db.query("SELECT * FROM wish_items WHERE id = ?", [req.params.id]);
    const [slugRows] = await db.query("SELECT slug FROM wishlists WHERE id = ?", [item.wishlist_id]);
    if ((slugRows as any[])[0]) pushToTopic("wishlist_" + (slugRows as any[])[0].slug, "refresh", { itemId: req.params.id });
    return ok(res, (updated as any[])[0]);
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/wish-items/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT wishlist_id FROM wish_items WHERE id = ?", [req.params.id]);
    const item = (rows as any[])[0];
    if (!item) return notFound(res);
    if (!await ownsWishlist(req.user!.user_id, item.wishlist_id)) return forbidden(res);
    await db.query("DELETE FROM wish_items WHERE id = ?", [req.params.id]);
    const [slugRows] = await db.query("SELECT slug FROM wishlists WHERE id = ?", [item.wishlist_id]);
    if ((slugRows as any[])[0]) pushToTopic("wishlist_" + (slugRows as any[])[0].slug, "refresh", { itemId: req.params.id });
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

// POST /api/wish-items/:id/flag
router.post("/:id/flag", async (req: Request, res: Response) => {
  const { reason } = req.body;
  if (!reason) return badRequest(res, "Reason required");
  try {
    const [rows] = await db.query("SELECT id FROM wish_items WHERE id = ?", [req.params.id]);
    const item = (rows as any[])[0];
    if (!item) return notFound(res);
    await db.query(
      "UPDATE wish_items SET flagged = 1, flagged_reason = ?, flagged_at = NOW() WHERE id = ?",
      [reason.substring(0, 255), req.params.id]
    );
    return ok(res, { flagged: true });
  } catch (e) { return serverError(res, e); }
});

export default router;
