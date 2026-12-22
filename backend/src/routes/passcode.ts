import { Router, Request, Response } from "express";
import { createHash } from "crypto";
import { v4 as uuidv4 } from "uuid";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { ok, badRequest, forbidden, notFound, serverError } from "../utils/response";
import { hashPasscode, comparePasscode } from "../utils/hash";

const router = Router();

const MAX_ATTEMPTS = 5;

// POST /api/passcode/verify
router.post("/verify", async (req: Request, res: Response) => {
  const { slug, passcode } = req.body;
  if (!slug || !passcode) return badRequest(res, "slug and passcode required");

  const ip = (req.headers["x-forwarded-for"] as string || req.ip || "");
  const ip_hash = createHash("sha256").update(ip).digest("hex").slice(0, 16);

  try {
    const [wlRows] = await db.query("SELECT * FROM wishlists WHERE slug = ?", [slug]);
    const wishlist = (wlRows as any[])[0];
    if (!wishlist) return notFound(res);
    if (!wishlist.passcode_hash) return badRequest(res, "No passcode set");

    // Rate limit
    const [attemptRows] = await db.query(
      "SELECT * FROM passcode_attempts WHERE wishlist_id = ? AND ip_hash = ?",
      [wishlist.id, ip_hash]
    );
    const attempt = (attemptRows as any[])[0];
    if (attempt && attempt.attempts >= MAX_ATTEMPTS) {
      return forbidden(res, "Too many attempts. Try again later.");
    }

    const valid = await comparePasscode(passcode, wishlist.passcode_hash);
    if (!valid) {
      if (attempt) {
        await db.query(
          "UPDATE passcode_attempts SET attempts = attempts + 1, last_attempt = NOW() WHERE id = ?",
          [attempt.id]
        );
      } else {
        await db.query(
          "INSERT INTO passcode_attempts (id, wishlist_id, ip_hash, attempts) VALUES (?,?,?,1)",
          [uuidv4(), wishlist.id, ip_hash]
        );
      }
      return forbidden(res, "Incorrect passcode");
    }

    // Success — clear attempts
    if (attempt) await db.query("DELETE FROM passcode_attempts WHERE id = ?", [attempt.id]);
    const [items] = await db.query("SELECT * FROM wish_items WHERE wishlist_id = ? ORDER BY position ASC", [wishlist.id]);
    return ok(res, { wishlist, items });
  } catch (e) { return serverError(res, e); }
});

async function ownsWishlist(userId: string, wishlistId: string): Promise<boolean> {
  const [rows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [wishlistId]);
  if ((rows as any[])[0]?.user_id === userId) return true;
  const [collabRows] = await db.query("SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", [wishlistId, userId]);
  return (collabRows as any[]).length > 0;
}

// POST /api/passcode/verify-current
router.post("/verify-current", requireAuth, async (req: Request, res: Response) => {
  const { wishlist_id, current_passcode } = req.body;
  if (!wishlist_id || !current_passcode) return badRequest(res, "wishlist_id and current_passcode required");

  try {
    const [rows] = await db.query("SELECT user_id, passcode_hash FROM wishlists WHERE id = ?", [wishlist_id]);
    const wl = (rows as any[])[0];
    if (!wl) return notFound(res);
    if (!await ownsWishlist(req.user!.user_id, wishlist_id)) return forbidden(res);

    if (!wl.passcode_hash) return badRequest(res, "No passcode set");

    const valid = await comparePasscode(current_passcode, wl.passcode_hash);
    return ok(res, { valid });
  } catch (e) { return serverError(res, e); }
});

// POST /api/passcode/set
router.post("/set", requireAuth, async (req: Request, res: Response) => {
  const { wishlist_id, passcode, current_passcode } = req.body;
  if (!wishlist_id) return badRequest(res, "wishlist_id required");

  try {
    const [rows] = await db.query("SELECT user_id, passcode_hash FROM wishlists WHERE id = ?", [wishlist_id]);
    const wl = (rows as any[])[0];
    if (!wl) return notFound(res);
    if (!await ownsWishlist(req.user!.user_id, wishlist_id)) return forbidden(res);

    if (wl.passcode_hash && passcode) {
      if (!current_passcode) return badRequest(res, "Current passcode is required to set a new one");
      const valid = await comparePasscode(current_passcode, wl.passcode_hash);
      if (!valid) return forbidden(res, "Incorrect current passcode");
    }

    if (!passcode) {
      await db.query("UPDATE wishlists SET passcode_hash = NULL WHERE id = ?", [wishlist_id]);
    } else {
      const hash = await hashPasscode(passcode);
      await db.query("UPDATE wishlists SET passcode_hash = ? WHERE id = ?", [hash, wishlist_id]);
    }
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

// POST /api/passcode/owner-reset (allows authenticated owner to reset forgotten passcode)
router.post("/owner-reset", requireAuth, async (req: Request, res: Response) => {
  const { wishlist_id, new_passcode } = req.body;
  if (!wishlist_id || !new_passcode || new_passcode.length < 4) {
    return badRequest(res, "wishlist_id and new_passcode (min 4 chars) required");
  }

  try {
    const [rows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [wishlist_id]);
    const wl = (rows as any[])[0];
    if (!wl) return notFound(res);
    if (!await ownsWishlist(req.user!.user_id, wishlist_id)) return forbidden(res);

    const hash = await hashPasscode(new_passcode);
    await db.query("UPDATE wishlists SET passcode_hash = ? WHERE id = ?", [hash, wishlist_id]);
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

export default router;
