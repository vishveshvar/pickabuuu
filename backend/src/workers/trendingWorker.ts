import db from "../db";
import { v4 as uuidv4 } from "uuid";

/**
 * Trending Algorithm (FR-07)
 * Recomputed hourly via a cron worker (or manually invoked).
 *
 * trending_score =
 *     1.0 * views_last_24h_normalized
 *   + 3.5 * gift_commits_last_24h
 *   + 2.0 * shares_lifetime (proxy for shares_last_24h for now)
 *   - 0.4 * age_penalty(hours_since_publish)
 */

export async function calculateTrendingScores() {
  console.log("[Trending] Starting trending score calculation...");

  try {
    // 1. Fetch all public wishlists
    const [wishlists]: any = await db.query(`
      SELECT 
        w.id,
        w.published_at,
        w.share_count,
        w.city_id,
        w.occasion_id
      FROM wishlists w
      WHERE w.is_public = 1
    `);

    if (!wishlists || wishlists.length === 0) {
      console.log("[Trending] No public wishlists found.");
      return;
    }

    // Prepare arrays for bulk upsert
    const scores = [];

    for (const w of wishlists) {
      const wishlistId = w.id;

      // 2. Get views in last 24h
      const [viewsResult]: any = await db.query(`
        SELECT COUNT(*) as viewCount
        FROM wishlist_view_analytics
        WHERE wishlist_id = ? AND created_at >= NOW() - INTERVAL 1 DAY
      `, [wishlistId]);
      const viewsLast24h = viewsResult[0]?.viewCount || 0;

      // Normalize views slightly (e.g. log scale if we expect huge numbers, but for V1 we just use raw / 10 to scale it down)
      const viewsNormalized = viewsLast24h / 10.0;

      // 3. Get gift commits in last 24h
      const [giftsResult]: any = await db.query(`
        SELECT COUNT(*) as giftCount
        FROM commitments c
        JOIN wish_items wi ON c.wish_item_id = wi.id
        WHERE wi.wishlist_id = ? AND c.committed_at >= NOW() - INTERVAL 1 DAY
      `, [wishlistId]);
      const giftsLast24h = giftsResult[0]?.giftCount || 0;

      // 4. Shares (using lifetime for V1)
      const shares = w.share_count || 0;

      // 5. Age penalty (hours since publish)
      let agePenalty = 0;
      if (w.published_at) {
        const publishDate = new Date(w.published_at).getTime();
        const now = Date.now();
        const hoursSincePublish = (now - publishDate) / (1000 * 60 * 60);
        // Cap the penalty so very old lists don't go to negative infinity, or just let it decay
        agePenalty = Math.max(0, hoursSincePublish);
      }

      // 6. Calculate Score
      const baseScore = (1.0 * viewsNormalized) + (3.5 * giftsLast24h) + (2.0 * shares);
      let finalScore = baseScore - (0.4 * agePenalty);
      
      // Prevent negative scores
      finalScore = Math.max(0, finalScore);

      scores.push({
        id: uuidv4(),
        wishlist_id: wishlistId,
        score: finalScore,
      });
    }

    // 7. Bulk Upsert into trending_scores table
    // For MySQL, we can use ON DUPLICATE KEY UPDATE
    if (scores.length > 0) {
      const values = scores.map(s => `('${s.id}', '${s.wishlist_id}', ${s.score}, NOW())`).join(',');
      
      await db.query(`
        INSERT INTO trending_scores (id, wishlist_id, score, calculated_at)
        VALUES ${values}
        ON DUPLICATE KEY UPDATE
          score = VALUES(score),
          calculated_at = VALUES(calculated_at)
      `);
    }

    console.log(`[Trending] Successfully updated scores for ${scores.length} wishlists.`);
  } catch (error) {
    console.error("[Trending] Error calculating trending scores:", error);
  }
}
