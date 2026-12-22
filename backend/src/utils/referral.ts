import db from "../db";
import { createNotification } from "./notify";

/**
 * Reward the referrer with +1 credit the FIRST time their referred friend makes
 * a paid purchase. One-time per referral, race-safe (the flag is flipped before
 * crediting, so concurrent purchases can't double-reward).
 *
 * ⚠️ Call this ONLY after a payment is CONFIRMED (e.g. from the Razorpay
 * webhook / verified payment handler) — never from an unpaid stub.
 *
 *   import { rewardReferrerOnFirstPurchase } from "../utils/referral";
 *   // ... after crediting the buyer for a confirmed purchase:
 *   rewardReferrerOnFirstPurchase(buyerUserId).catch(() => {});
 *
 * Best-effort: never throws into the caller (a reward failure must not break the
 * purchase). The referrer reward is separate from the existing first-wishlist
 * activation reward, so both can apply to the same referral.
 */
export async function rewardReferrerOnFirstPurchase(buyerUserId: string): Promise<void> {
  try {
    // Find a referral for this buyer that hasn't been purchase-rewarded yet.
    const [rows] = await db.query(
      "SELECT id, referrer_id FROM referrals WHERE referred_id = ? AND purchase_rewarded = 0 LIMIT 1",
      [buyerUserId]
    );
    const ref = (rows as any[])[0];
    if (!ref) return; // not referred, or already rewarded

    // Claim the reward atomically — only one purchase can flip 0 -> 1.
    const [upd]: any = await db.query(
      "UPDATE referrals SET purchase_rewarded = 1 WHERE id = ? AND purchase_rewarded = 0",
      [ref.id]
    );
    if (upd.affectedRows === 0) return; // a concurrent purchase already claimed it

    await db.query("UPDATE profiles SET credits_balance = credits_balance + 1 WHERE id = ?", [ref.referrer_id]);
    const [balRows] = await db.query(
      "SELECT free_uses_remaining, credits_balance FROM profiles WHERE id = ?",
      [ref.referrer_id]
    );
    const bal = (balRows as any[])[0];
    await db.query(
      `INSERT INTO credit_transactions
        (user_id, type, amount, free_balance_after, paid_balance_after, reason, related_referral_id)
       VALUES (?, 'referral_reward', 1, ?, ?, 'Referral reward — your friend purchased a credit pack', ?)`,
      [ref.referrer_id, bal.free_uses_remaining, bal.credits_balance, ref.id]
    );

    createNotification({
      userId: ref.referrer_id,
      type: "credit_earned",
      title: "You earned 1 credit 🎉",
      body: "A friend you referred just bought a credit pack.",
      link: "/credits",
    });
  } catch (e) {
    console.error("rewardReferrerOnFirstPurchase failed:", (e as Error).message);
  }
}
