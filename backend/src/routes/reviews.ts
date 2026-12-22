import { Router, Request, Response } from "express";
import { z } from "zod";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { ok, created, badRequest, serverError, noContent } from "../utils/response";

const router = Router();

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(20).max(1000),
  event_type: z.string().max(60).nullish(),
});

// GET /api/reviews — public list (newest first)
router.get("/", async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.rating, r.body, r.event_type, r.created_at,
              p.name, p.city, p.profile_photo_url
       FROM reviews r JOIN profiles p ON p.id = r.user_id
       ORDER BY r.created_at DESC LIMIT 10`
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// GET /api/reviews/mine — the logged-in user's own review (or null)
router.get("/mine", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT id, rating, body, event_type FROM reviews WHERE user_id = ?",
      [req.user!.user_id]
    );
    return ok(res, (rows as any[])[0] ?? null);
  } catch (e) { return serverError(res, e); }
});

// POST /api/reviews — create or update your review (one per user). Auth required.
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);
  const { rating, body, event_type } = parsed.data;
  try {
    await db.query(
      `INSERT INTO reviews (user_id, rating, body, event_type) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), body = VALUES(body), event_type = VALUES(event_type)`,
      [req.user!.user_id, rating, body, event_type ?? null]
    );
    return created(res, { message: "Review saved" });
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/reviews/mine — remove your own review
router.delete("/mine", requireAuth, async (req: Request, res: Response) => {
  try {
    await db.query("DELETE FROM reviews WHERE user_id = ?", [req.user!.user_id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

export default router;
