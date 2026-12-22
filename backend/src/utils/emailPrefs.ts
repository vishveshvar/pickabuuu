import crypto from "crypto";
import db from "../db";

// Transactional emails that must always send: account security/access, plus
// vendor_contact (a direct response to the user clicking "get contact details").
const ESSENTIAL = new Set(["verification", "password_reset", "vendor_contact", "address_approved"]);

export function isEssential(type: string): boolean {
  return ESSENTIAL.has(type);
}

/**
 * Whether an email of `type` may be sent to `email`. Essential types always
 * pass. Otherwise: blocked if the address has a global opt-out (email_optouts,
 * works for non-registered gifters too), else respects the registered user's
 * per-category notification_prefs. Fails open — a lookup error never blocks.
 */
export async function emailAllowed(email: string, type: string): Promise<boolean> {
  if (isEssential(type)) return true;
  const addr = email.toLowerCase();
  try {
    if (await isGloballyOptedOut(addr)) return false;
    const [rows] = await db.query("SELECT notification_prefs FROM profiles WHERE email = ?", [addr]);
    const row = (rows as any[])[0];
    if (!row || !row.notification_prefs) return true;
    const prefs = typeof row.notification_prefs === "string"
      ? JSON.parse(row.notification_prefs)
      : row.notification_prefs;
    return prefs[type] !== false;
  } catch {
    return true;
  }
}

export async function isGloballyOptedOut(email: string): Promise<boolean> {
  const [rows] = await db.query("SELECT 1 FROM email_optouts WHERE email = ? LIMIT 1", [email.toLowerCase()]);
  return (rows as any[]).length > 0;
}

export async function addGlobalOptOut(email: string): Promise<void> {
  await db.query("INSERT IGNORE INTO email_optouts (email) VALUES (?)", [email.toLowerCase()]);
}

export async function removeGlobalOptOut(email: string): Promise<void> {
  await db.query("DELETE FROM email_optouts WHERE email = ?", [email.toLowerCase()]);
}

// ── Signed unsubscribe token (HMAC; no DB lookup needed to verify) ───────────

function sign(email: string): string {
  return crypto
    .createHmac("sha256", process.env.JWT_SECRET || "dev-secret")
    .update(email.toLowerCase())
    .digest("hex")
    .slice(0, 32);
}

export function makeUnsubToken(email: string): string {
  return Buffer.from(email.toLowerCase()).toString("base64url") + "." + sign(email);
}

export function verifyUnsubToken(token: string): string | null {
  const [b64, sig] = (token || "").split(".");
  if (!b64 || !sig) return null;
  let email: string;
  try { email = Buffer.from(b64, "base64url").toString("utf8"); } catch { return null; }
  return sign(email) === sig ? email : null;
}

// ── Signed cancel token for a commitment (lets a guest cancel from their email
//    without an account; the signature is the auth) ───────────────────────────

function signId(id: string): string {
  return crypto
    .createHmac("sha256", process.env.JWT_SECRET || "dev-secret")
    .update(`cancel:${id}`)
    .digest("hex")
    .slice(0, 32);
}

export function makeCancelToken(commitmentId: string): string {
  return Buffer.from(commitmentId).toString("base64url") + "." + signId(commitmentId);
}

export function verifyCancelToken(token: string): string | null {
  const [b64, sig] = (token || "").split(".");
  if (!b64 || !sig) return null;
  let id: string;
  try { id = Buffer.from(b64, "base64url").toString("utf8"); } catch { return null; }
  return signId(id) === sig ? id : null;
}
