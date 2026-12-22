import { Router, Request, Response } from "express";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { ok, forbidden, notFound, serverError } from "../utils/response";

const router = Router();

async function ownsWishlist(userId: string, wishlistId: string): Promise<boolean> {
  const [rows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [wishlistId]);
  if ((rows as any[])[0]?.user_id === userId) return true;
  const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [wishlistId, userId]);
  return (collabRows as any[]).length > 0;
}

// GET /api/analytics/wishlist/:id
router.get("/wishlist/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [wlRows] = await db.query("SELECT * FROM wishlists WHERE id = ?", [req.params.id]);
    const wishlist = (wlRows as any[])[0];
    if (!wishlist) return notFound(res);
    if (!await ownsWishlist(req.user!.user_id, req.params.id)) return forbidden(res);

    let total = wishlist.view_count || 0;
    let unique_views = wishlist.view_count || 0;
    let commitments = 0;
    let items = 0;
    let fulfilled = 0;
    let top_referrer: string | null = null;
    let trending_score = 0;
    let global_rank: number | null = null;

    try {
      const [vRows] = await db.query("SELECT COUNT(*) AS total FROM page_views WHERE wishlist_id = ?", [req.params.id]);
      const dbTotal = (vRows as any[])[0]?.total;
      if (dbTotal !== undefined && dbTotal !== null) total = Math.max(total, dbTotal);
    } catch {}

    try {
      const [uRows] = await db.query("SELECT COUNT(DISTINCT COALESCE(viewer_session_id, ip_hash)) AS unique_views FROM page_views WHERE wishlist_id = ?", [req.params.id]);
      const dbUnique = (uRows as any[])[0]?.unique_views;
      if (dbUnique !== undefined && dbUnique !== null) unique_views = dbUnique;
    } catch {}

    try {
      const [cRows] = await db.query("SELECT COUNT(*) AS commitments FROM commitments WHERE wishlist_id = ?", [req.params.id]);
      commitments = (cRows as any[])[0]?.commitments || 0;
    } catch {}

    try {
      const [iRows] = await db.query("SELECT COUNT(*) AS items, SUM(CASE WHEN status = 'committed' OR status = 'received' THEN 1 ELSE 0 END) AS fulfilled FROM wish_items WHERE wishlist_id = ?", [req.params.id]);
      items = (iRows as any[])[0]?.items || 0;
      fulfilled = (iRows as any[])[0]?.fulfilled || 0;
    } catch {}

    try {
      const [rRows] = await db.query("SELECT referrer, COUNT(*) AS cnt FROM page_views WHERE wishlist_id = ? AND referrer IS NOT NULL GROUP BY referrer ORDER BY cnt DESC LIMIT 1", [req.params.id]);
      top_referrer = (rRows as any[])[0]?.referrer || null;
    } catch {}

    try {
      const [tRows] = await db.query("SELECT score, global_rank, city_rank, occasion_rank FROM trending_scores WHERE wishlist_id = ?", [req.params.id]);
      trending_score = Number((tRows as any[])[0]?.score || 0);
      global_rank = (tRows as any[])[0]?.global_rank || null;
    } catch {}

    unique_views = Math.max(unique_views, total > 0 ? 1 : 0);
    const conversion_pct = unique_views > 0 ? Math.round((commitments / unique_views) * 100) : 0;

    return ok(res, {
      total_views: total,
      unique_views,
      commitments,
      items,
      fulfilled,
      conversion_pct,
      top_referrer,
      trending_score,
      global_rank,
      visibility: wishlist.visibility || (wishlist.is_public ? "public" : "unlisted"),
      is_public: !!wishlist.is_public,
    });
  } catch (e) { return serverError(res, e); }
});

export default router;
