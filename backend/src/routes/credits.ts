import { Router, Request, Response } from "express";
import crypto from "crypto";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { ok, serverError } from "../utils/response";

const router = Router();
router.use(requireAuth);

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:8080";

// Guarantee the profile has a referral code (older accounts may have none),
// so the referral link/share buttons always render.
async function ensureReferralCode(userId: string, existing: string | null): Promise<string> {
  if (existing) return existing;
  for (let i = 0; i < 5; i++) {
    const code = crypto.randomBytes(5).toString("hex");
    try {
      await db.query("UPDATE profiles SET referral_code = ? WHERE id = ?", [code, userId]);
      return code;
    } catch (e: any) {
      if (e.code === "ER_DUP_ENTRY") continue; // collision — try again
      throw e;
    }
  }
  const fallback = crypto.randomBytes(6).toString("hex");
  await db.query("UPDATE profiles SET referral_code = ? WHERE id = ?", [fallback, userId]);
  return fallback;
}

// GET /api/credits/summary
// Returns full credit picture: balances, unlimited status, referral code/stats, recent transactions
router.get("/summary", async (req: Request, res: Response) => {
  const userId = req.user!.user_id;
  try {
    const [profRows] = await db.query(
      `SELECT free_uses_remaining, credits_balance, referral_code,
              wishlists_marked_complete, unlimited_expires_at
       FROM profiles WHERE id = ?`,
      [userId]
    );
    const p = (profRows as any[])[0];
    if (!p) return ok(res, null);

    const isUnlimited = p.unlimited_expires_at && new Date(p.unlimited_expires_at) > new Date();
    const referralCode = await ensureReferralCode(userId, p.referral_code);

    // Referral stats
    const [refRows] = await db.query(
      `SELECT
         COUNT(*) AS total,
         SUM(status = 'pending') AS pending,
         SUM(status = 'completed') AS completed
       FROM referrals WHERE referrer_id = ?`,
      [userId]
    );
    const refStats = (refRows as any[])[0];

    // Recent 20 transactions
    const [txRows] = await db.query(
      `SELECT id, type, amount, free_balance_after, paid_balance_after, reason,
              related_wishlist_id, related_referral_id, created_at
       FROM credit_transactions WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 20`,
      [userId]
    );

    return ok(res, {
      free: p.free_uses_remaining,
      paid: p.credits_balance,
      total: p.free_uses_remaining + p.credits_balance,
      is_unlimited: isUnlimited,
      unlimited_expires_at: p.unlimited_expires_at,
      wishlists_marked_complete: p.wishlists_marked_complete,
      next_bonus_in: p.wishlists_marked_complete > 0
        ? 3 - (p.wishlists_marked_complete % 3)
        : 3,
      referral_code: referralCode,
      referral_link: `${FRONTEND_URL}/auth?mode=signup&ref=${referralCode}`,
      referrals: {
        total: Number(refStats.total),
        pending: Number(refStats.pending),
        completed: Number(refStats.completed),
      },
      recent_transactions: txRows,
    });
  } catch (e) {
    return serverError(res, e);
  }
});

// GET /api/credits/history?page=1&limit=30
router.get("/history", async (req: Request, res: Response) => {
  const userId = req.user!.user_id;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 30));
  const offset = (page - 1) * limit;
  try {
    const [rows] = await db.query(
      `SELECT id, type, amount, free_balance_after, paid_balance_after, reason,
              related_wishlist_id, related_referral_id, created_at
       FROM credit_transactions WHERE user_id = ?
       ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    const [countRows] = await db.query(
      "SELECT COUNT(*) AS total FROM credit_transactions WHERE user_id = ?",
      [userId]
    );
    return ok(res, {
      transactions: rows,
      total: ((countRows as any[])[0])?.total ?? 0,
      page,
      limit,
    });
  } catch (e) {
    return serverError(res, e);
  }
});

// GET /api/credits/referrals
router.get("/referrals", async (req: Request, res: Response) => {
  const userId = req.user!.user_id;
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.referred_email, r.status, r.created_at, r.completed_at,
              p.name AS referred_name
       FROM referrals r
       LEFT JOIN profiles p ON p.id = r.referred_id
       WHERE r.referrer_id = ?
       ORDER BY r.created_at DESC`,
      [userId]
    );
    return ok(res, rows);
  } catch (e) {
    return serverError(res, e);
  }
});

export default router;
