import { Router, Request, Response } from "express";
import { z } from "zod";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { ok, badRequest, serverError } from "../utils/response";

const router = Router();

// Columns safe to return to the authenticated profile owner (never return verification_token, passcode_hash, etc.)
const SAFE_PROFILE_COLS = `
  id, email, name, phone, gender, dob, city, state, pincode,
  address_line1, address_line2, alt_email, profile_photo_url,
  referral_code, free_uses_remaining, credits_balance,
  wishlists_marked_complete, unlimited_expires_at,
  is_admin, admin_role, created_at, updated_at
`;

const updateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  phone: z.string().max(30).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  pincode: z.string().max(10).optional().nullable(),
  address_line1: z.string().max(255).optional().nullable(),
  address_line2: z.string().max(255).optional().nullable(),
  gender: z.enum(["male", "female", "other"]).optional().nullable(),
  dob: z.string().optional().nullable(),
  alt_email: z.string().email().max(255).optional().nullable().or(z.literal("")),
  profile_photo_url: z.string().optional().nullable(),
});

// GET /api/profiles/me
router.get("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT ${SAFE_PROFILE_COLS} FROM profiles WHERE id = ?`,
      [req.user!.user_id]
    );
    return ok(res, (rows as any[])[0]);
  } catch (e) { return serverError(res, e); }
});

// PUT /api/profiles/me
router.put("/me", requireAuth, async (req: Request, res: Response) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    const fields = parsed.data as Record<string, any>;
    const sets = Object.keys(fields).map(k => `${k} = ?`).join(", ");
    const vals = [...Object.values(fields), req.user!.user_id];
    if (sets) {
      await db.query(`UPDATE profiles SET ${sets} WHERE id = ?`, vals);
      if (fields.name !== undefined) {
        await db.query("UPDATE users SET name = ? WHERE id = ?", [fields.name, req.user!.user_id]);
      }
    }
    const [updated] = await db.query(
      `SELECT ${SAFE_PROFILE_COLS} FROM profiles WHERE id = ?`,
      [req.user!.user_id]
    );
    return ok(res, (updated as any[])[0]);
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/profiles/me - Self-serve account deletion
router.delete("/me", requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.user_id;
  try {
    // Delete profile and user record (FK constraints cascade wishlists, commitments, etc.)
    await db.query("DELETE FROM profiles WHERE id = ?", [userId]);
    await db.query("DELETE FROM users WHERE id = ?", [userId]);
    return ok(res, { deleted: true, message: "Account deleted successfully." });
  } catch (e) {
    return serverError(res, e);
  }
});

export default router;
