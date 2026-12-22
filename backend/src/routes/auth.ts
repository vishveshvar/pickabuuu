import { Router, Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";
import db from "../db";
import { getSetting } from "../utils/settings";
import { hashPassword, comparePassword } from "../utils/hash";
import { signToken, requireAuth } from "../middleware/auth";
import { ok, created, badRequest, unauthorized, serverError, notFound } from "../utils/response";
import { sendVerificationEmail, sendPasswordResetEmail, sendWelcomeEmail } from "../utils/email";
import { OAuth2Client } from "google-auth-library";

const router = Router();

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "27452959455-p7mjj4ctem4bk4qjhqs39k7gl27kjf4r.apps.googleusercontent.com";
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

const registerSchema = z.object({
  name: z.string().min(2).max(255),
  email: z.string().email().max(255),
  password: z.string().min(8).max(100).regex(/[0-9]/, "Password must contain at least one number").regex(/[A-Z]/, "Password must contain at least one uppercase letter").regex(/[!@#$%^&*(),.?":{}|<>]/, "Password must contain at least one symbol"),
  // Only name/email/password are collected at signup now — everything else is
  // filled in later on the profile page, so these are optional.
  phone: z.string().min(7).max(20).optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  city: z.string().min(2).max(100).optional(),
  dob: z.string().optional(),
  alt_email: z.string().email().max(255).optional().or(z.literal("")),
  address_line1: z.string().max(255).optional(),
  address_line2: z.string().max(255).optional(),
  state: z.string().max(100).optional(),
  pincode: z.string().max(10).optional(),
  referral_code: z.string().max(20).optional(),
  admin_invite_token: z.string().optional(),
});

function generateReferralCode(): string {
  return crypto.randomBytes(5).toString("hex").toLowerCase(); // 10-char hex
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Link any commitments a user made as a guest (gifter_user_id NULL) to their
// now-authenticated account, matched on the verified email. Best-effort: never
// block or fail auth. This makes the "create an account to track your gifts"
// promise real, so a guest's earlier gift shows up in their dashboard.
async function linkGuestCommitments(userId: string, email: string) {
  try {
    await db.query(
      "UPDATE commitments SET gifter_user_id = ? WHERE LOWER(gifter_email) = ? AND gifter_user_id IS NULL",
      [userId, email.toLowerCase()]
    );
    await db.query(
      "UPDATE wishlist_collaborators SET collaborator_user_id = ? WHERE LOWER(invited_email) = ? AND collaborator_user_id IS NULL",
      [userId, email.toLowerCase()]
    );
  } catch { /* non-fatal */ }
}

// POST /api/auth/register
router.post("/register", async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  const { email, password, name, phone, gender, city, dob, alt_email, address_line1, address_line2, state, pincode, referral_code: incomingRef } = parsed.data;
  const conn = await db.getConnection();
  try {
    const [existing] = await conn.query(
      "SELECT u.id, p.is_verified FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.email = ?",
      [email.toLowerCase()]
    );
    const dup = (existing as any[])[0];
    if (dup) {
      if (dup.is_verified) return badRequest(res, "Email already registered. Please sign in.");
      // Unverified account exists (e.g. an earlier signup whose link expired).
      // Don't dead-end — resend a fresh verification link to the existing account.
      const token = crypto.randomBytes(32).toString("hex");
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await conn.query("UPDATE profiles SET verification_token = ?, verification_expires = ? WHERE id = ?", [token, expires, dup.id]);
      sendVerificationEmail(email.toLowerCase(), name, token).catch(() => {});
      return created(res, { message: "This email is already registered but not yet verified. We've sent you a fresh verification link — please check your inbox." });
    }

    // Resolve referrer (if code provided) — block self-referral by email
    let referrerId: string | null = null;
    if (incomingRef) {
      const [refRows] = await conn.query(
        "SELECT id, email FROM profiles WHERE referral_code = ?",
        [incomingRef.toLowerCase()]
      );
      const referrer = (refRows as any[])[0];
      if (referrer && referrer.email !== email.toLowerCase()) {
        referrerId = referrer.id;
      }
    }

    const id = uuidv4();
    const password_hash = await hashPassword(password);
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const myReferralCode = generateReferralCode();

    let isAdmin = 0;
    let adminRole: string | null = null;
    
    // Process admin invite token if provided
    if (parsed.data.admin_invite_token) {
      const [inviteRows] = await conn.query(
        "SELECT id, role FROM admin_invites WHERE token = ? AND email = ? AND status = 'pending' AND expires_at > ?",
        [parsed.data.admin_invite_token, email.toLowerCase(), new Date()]
      ) as any;
      if (inviteRows.length > 0) {
        isAdmin = 1;
        adminRole = inviteRows[0].role;
        // Mark invite as accepted
        await conn.query("UPDATE admin_invites SET status = 'accepted' WHERE id = ?", [inviteRows[0].id]);
      }
    }

    await conn.beginTransaction();

    await conn.query(
      "INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)",
      [id, name, email.toLowerCase(), password_hash]
    );

    const freeCredits = await getSetting('free_tier_credits', 3);
    
    await conn.query(
      `INSERT INTO profiles
        (id, email, name, phone, gender, city, dob, alt_email, address_line1, address_line2, state, pincode,
         free_uses_remaining, credits_balance, referral_code, wishlists_marked_complete,
         is_verified, verification_token, verification_expires, is_admin, admin_role)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, 0, ?, ?, ?, ?)`,
      [id, email.toLowerCase(), name, phone || null, gender || null, city || null,
       dob || null, alt_email || null, address_line1 || null, address_line2 || null,
       state || null, pincode || null, freeCredits, myReferralCode, verificationToken, verificationExpires, isAdmin, adminRole]
    );

    // Create pending referral row
    if (referrerId) {
      await conn.query(
        "INSERT INTO referrals (id, referrer_id, referred_email, referred_id, status) VALUES (?, ?, ?, ?, 'pending')",
        [uuidv4(), referrerId, email.toLowerCase(), id]
      );
    }

    await conn.commit();
    sendVerificationEmail(email.toLowerCase(), name, verificationToken).catch(() => {});
    return created(res, { message: "Account created. Please check your email to verify your account before signing in." });
  } catch (e) {
    await conn.rollback();
    return serverError(res, e);
  } finally {
    conn.release();
  }
});

// POST /api/auth/resend-verification
router.post("/resend-verification", async (req: Request, res: Response) => {
  const email = (req.body?.email || "").toString().trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return badRequest(res, "A valid email is required");
  }

  try {
    const [rows] = await db.query(
      "SELECT id, name, is_verified FROM profiles WHERE email = ?",
      [email]
    );
    const profile = (rows as any[])[0];

    // Generic response when no account exists — avoids leaking who is registered.
    if (!profile) {
      return ok(res, { message: "If that email is registered and unverified, a new link has been sent." });
    }
    if (profile.is_verified) {
      return ok(res, { message: "This email is already verified. You can sign in." });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await db.query(
      "UPDATE profiles SET verification_token = ?, verification_expires = ? WHERE id = ?",
      [verificationToken, verificationExpires, profile.id]
    );

    sendVerificationEmail(email, profile.name || "there", verificationToken).catch(() => {});
    return ok(res, { message: "A new verification link has been sent. Please check your inbox." });
  } catch (e) {
    return serverError(res, e);
  }
});

// GET /api/auth/verify-email?token=xxx
router.get("/verify-email", async (req: Request, res: Response) => {
  const token = req.query.token as string;
  if (!token) return badRequest(res, "Token is required");

  try {
    const [rows] = await db.query(
      "SELECT id FROM profiles WHERE verification_token = ? AND verification_expires > ?",
      [token, new Date()]
    );
    const profile = (rows as any[])[0];
    if (!profile) return badRequest(res, "Invalid or expired verification link");

    await db.query(
      "UPDATE profiles SET is_verified = 1, verification_token = NULL, verification_expires = NULL WHERE id = ?",
      [profile.id]
    );

    const [userRows] = await db.query("SELECT name, email FROM users WHERE id = ?", [profile.id]);
    const user = (userRows as any[])[0];
    sendWelcomeEmail(user.email, user.name || "there").catch(() => {});

    return ok(res, { message: "Email verified. You can now sign in." });
  } catch (e) {
    return serverError(res, e);
  }
});

// POST /api/auth/forgot-password
router.post("/forgot-password", async (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) return badRequest(res, "Email is required");

  try {
    const [rows] = await db.query("SELECT id, name FROM users WHERE email = ?", [email.toLowerCase()]);
    const user = (rows as any[])[0];
    if (!user) return ok(res, { message: "If that email exists, a reset link has been sent." });

    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await db.query("UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?", [token, expires, user.id]);

    sendPasswordResetEmail(email.toLowerCase(), user.name || "there", token).catch(() => {});
    return ok(res, { message: "If that email exists, a reset link has been sent." });
  } catch (e) {
    return serverError(res, e);
  }
});

// POST /api/auth/reset-password
router.post("/reset-password", async (req: Request, res: Response) => {
  const { token, password } = req.body;
  if (!token || !password) return badRequest(res, "Token and password are required");
  if (password.length < 8) return badRequest(res, "Password must be at least 8 characters");
  if (!/[0-9]/.test(password)) return badRequest(res, "Password must contain at least one number");
  if (!/[A-Z]/.test(password)) return badRequest(res, "Password must contain at least one uppercase letter");
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) return badRequest(res, "Password must contain at least one symbol");

  try {
    const [rows] = await db.query(
      "SELECT id FROM users WHERE reset_token = ? AND reset_token_expires > ?",
      [token, new Date()]
    );
    const user = (rows as any[])[0];
    if (!user) return badRequest(res, "Invalid or expired reset link");

    const password_hash = await hashPassword(password);
    await db.query("UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?",
      [password_hash, user.id]);

    return ok(res, { message: "Password updated. You can now sign in." });
  } catch (e) {
    return serverError(res, e);
  }
});

// POST /api/auth/login
router.post("/login", async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  const { email, password } = parsed.data;
  try {
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email.toLowerCase()]);
    const user = (rows as any[])[0];
    if (!user) return unauthorized(res, "Invalid email or password");

    if (user.status === "banned") return unauthorized(res, "Your account has been permanently banned.");
    if (user.status === "suspended") return unauthorized(res, "Your account is temporarily suspended.");

    const valid = await comparePassword(password, user.password_hash);
    if (!valid) return unauthorized(res, "Invalid email or password");

    const [profileRows] = await db.query(
      "SELECT is_admin, admin_role, is_verified FROM profiles WHERE id = ?",
      [user.id]
    );
    const profile = (profileRows as any[])[0];

    if (!profile?.is_verified) {
      return unauthorized(res, "Please verify your email before signing in. Check your inbox for the verification link.");
    }

    const isAdmin = user.email === process.env.SUPER_ADMIN_EMAIL || !!profile?.is_admin;
    const adminRole = user.email === process.env.SUPER_ADMIN_EMAIL ? "super_admin" : (profile?.admin_role || null);

    const token = signToken({
      user_id: user.id,
      email: user.email,
      is_admin: false, // Force them to be a regular user for this session!
      admin_role: null,
    });

    await linkGuestCommitments(user.id, user.email);
    return ok(res, { token, user: { id: user.id, email: user.email, name: user.name, is_admin: isAdmin, admin_role: adminRole } });
  } catch (e) {
    return serverError(res, e);
  }
});

// POST /api/auth/google — sign in / sign up with a Google ID token
const googleSchema = z.object({
  credential: z.string().min(10),
  referral_code: z.string().max(20).optional(),
});

router.post("/google", async (req: Request, res: Response) => {
  if (!GOOGLE_CLIENT_ID) return badRequest(res, "Google sign-in is not configured on the server.");
  const parsed = googleSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);
  const { credential, referral_code } = parsed.data;

  // Verify the token came from Google and was issued for our app.
  let payload;
  try {
    const audienceList = [
      "27452959455-p7mjj4ctem4bk4qjhqs39k7gl27kjf4r.apps.googleusercontent.com",
      "641699322548-fd8n52tl0ktskfvk2sbl7o7vv3l14nk7.apps.googleusercontent.com"
    ];
    if (process.env.GOOGLE_CLIENT_ID) audienceList.push(process.env.GOOGLE_CLIENT_ID);

    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: audienceList });
    payload = ticket.getPayload();
  } catch {
    return unauthorized(res, "Google sign-in failed. Please try again.");
  }
  if (!payload?.email || !payload.email_verified) {
    return unauthorized(res, "Your Google account email is not verified.");
  }

  const email = payload.email.toLowerCase();
  const name = payload.name || email.split("@")[0];
  const googleId = payload.sub;
  const picture = payload.picture || null;

  const conn = await db.getConnection();
  try {
    const [uRows] = await conn.query("SELECT id, email, name, status FROM users WHERE email = ?", [email]);
    let user = (uRows as any[])[0];

    if (user && user.status === "banned") return unauthorized(res, "Your account has been permanently banned.");
    if (user && user.status === "suspended") return unauthorized(res, "Your account is temporarily suspended.");

    if (!user) {
      // New account via Google: verified by Google, no password needed.
      const id = uuidv4();
      const randomPw = await hashPassword(crypto.randomBytes(24).toString("hex"));
      const refCode = generateReferralCode();

      let referrerId: string | null = null;
      if (referral_code) {
        const [rRows] = await conn.query("SELECT id FROM profiles WHERE referral_code = ?", [referral_code]);
        referrerId = (rRows as any[])[0]?.id ?? null;
      }

      await conn.beginTransaction();
      await conn.query(
        "INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)",
        [id, email, randomPw, name]
      );
      const freeCredits = await getSetting('free_tier_credits', 3);
      
      await conn.query(
        `INSERT INTO profiles
          (id, email, name, profile_photo_url, free_uses_remaining, credits_balance,
           referral_code, wishlists_marked_complete, is_verified, google_id)
         VALUES (?, ?, ?, ?, ?, 0, ?, 0, 1, ?)`,
        [id, email, name, picture, freeCredits, refCode, googleId]
      );
      if (referrerId) {
        await conn.query(
          "INSERT INTO referrals (id, referrer_id, referred_email, referred_id, status) VALUES (?, ?, ?, ?, 'pending')",
          [uuidv4(), referrerId, email, id]
        );
      }
      await conn.commit();
      user = { id, email, name };
      sendWelcomeEmail(email, name).catch(() => {});
    } else {
      // Existing account: link the Google id, mark verified, backfill photo.
      await conn.query(
        "UPDATE profiles SET is_verified = 1, google_id = COALESCE(google_id, ?), profile_photo_url = COALESCE(profile_photo_url, ?) WHERE id = ?",
        [googleId, picture, user.id]
      );
    }

    const [pRows] = await conn.query("SELECT is_admin, admin_role FROM profiles WHERE id = ?", [user.id]);
    const profile = (pRows as any[])[0];
    const isAdmin = user.email === process.env.SUPER_ADMIN_EMAIL || !!profile?.is_admin;
    const adminRole = user.email === process.env.SUPER_ADMIN_EMAIL ? "super_admin" : (profile?.admin_role || null);

    const token = signToken({ user_id: user.id, email: user.email, is_admin: false, admin_role: null });
    await linkGuestCommitments(user.id, user.email);
    return ok(res, { token, user: { id: user.id, email: user.email, name: user.name, is_admin: isAdmin, admin_role: adminRole } });
  } catch (e) {
    await conn.rollback().catch(() => {});
    return serverError(res, e);
  } finally {
    conn.release();
  }
});

// POST /api/auth/admin-invite/accept
router.post("/admin-invite/accept", requireAuth, async (req: Request, res: Response) => {
  const { token } = req.body;
  if (!token) return badRequest(res, "Missing invite token");

  try {
    const [inviteRows] = await db.query(
      "SELECT id, email, role FROM admin_invites WHERE token = ? AND status = 'pending' AND expires_at > ?",
      [token, new Date()]
    ) as any;
    
    if (inviteRows.length === 0) {
      await db.query("DELETE FROM notifications WHERE link LIKE ?", [`%admin_invite_token=${token}%`]);
      return badRequest(res, "Invalid or expired invite token");
    }
    
    const invite = inviteRows[0];
    
    // Ensure the invite is for the currently logged in user
    if (invite.email.toLowerCase() !== req.user!.email.toLowerCase()) {
      return badRequest(res, "This invite is for a different email address");
    }

    await db.query("UPDATE profiles SET is_admin = 1, admin_role = ? WHERE id = ?", [invite.role, req.user!.user_id]);
    await db.query("UPDATE admin_invites SET status = 'accepted' WHERE id = ?", [invite.id]);
    await db.query("DELETE FROM notifications WHERE link LIKE ?", [`%admin_invite_token=${token}%`]);
    
    // Issue a new token with admin privileges
    const newToken = signToken({ user_id: req.user!.user_id, email: req.user!.email, is_admin: true, admin_role: invite.role });
    return ok(res, { token: newToken });
  } catch (e) {
    return serverError(res, e);
  }
});

// POST /api/auth/admin-invite/reject
router.post("/admin-invite/reject", requireAuth, async (req: Request, res: Response) => {
  const { token } = req.body;
  if (!token) return badRequest(res, "Missing invite token");

  try {
    const [inviteRows] = await db.query(
      "SELECT id, email FROM admin_invites WHERE token = ? AND status = 'pending' AND expires_at > ?",
      [token, new Date()]
    ) as any;
    
    if (inviteRows.length === 0) {
      await db.query("DELETE FROM notifications WHERE link LIKE ?", [`%admin_invite_token=${token}%`]);
      return badRequest(res, "Invalid or expired invite token");
    }
    const invite = inviteRows[0];
    
    // Ensure the invite is for the currently logged in user
    if (invite.email.toLowerCase() !== req.user!.email.toLowerCase()) {
      return badRequest(res, "This invite is for a different email address");
    }

    await db.query("UPDATE admin_invites SET status = 'rejected' WHERE id = ?", [invite.id]);
    await db.query("DELETE FROM notifications WHERE link LIKE ?", [`%admin_invite_token=${token}%`]);
    return ok(res, { success: true });
  } catch (e) {
    return serverError(res, e);
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.email, u.name, u.created_at,
              p.phone, p.city, p.gender, p.dob, p.alt_email,
              p.address_line1, p.address_line2, p.state, p.pincode,
              p.profile_photo_url,
              p.free_uses_remaining, p.credits_balance,
              p.referral_code, p.wishlists_marked_complete, p.unlimited_expires_at,
              p.is_admin, p.admin_role
       FROM users u
       JOIN profiles p ON p.id = u.id
       WHERE u.id = ?`,
      [req.user!.user_id]
    );
    const user = (rows as any[])[0];
    if (!user) return unauthorized(res);

    // Override the DB values with the token values, so an admin logged in 
    // via the standard portal acts as a regular user for this session.
    user.is_admin = !!req.user?.is_admin;
    user.admin_role = req.user?.admin_role || null;

    return ok(res, user);
  } catch (e) {
    return serverError(res, e);
  }
});

export default router;
