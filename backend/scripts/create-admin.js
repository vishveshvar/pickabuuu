// Creates (or resets) a static super-admin account with a fixed email + password.
// No signup or email verification needed. Idempotent — re-run to change the password.
//
// Run inside the backend container:
//   docker compose exec -T -e ADMIN_EMAIL=admin@pickabuuu.com -e ADMIN_PASSWORD='YourPass123' backend node scripts/create-admin.js
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const crypto = require("crypto");

const email = (process.env.ADMIN_EMAIL || process.argv[2] || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || process.argv[3] || "";
const name = process.env.ADMIN_NAME || "Admin";

if (!email || !password) {
  console.error("Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='secret' node scripts/create-admin.js");
  process.exit(1);
}
if (password.length < 6) { console.error("Password must be at least 6 characters."); process.exit(1); }

(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER, password: process.env.DB_PASS, database: process.env.DB_NAME,
  });

  const hash = await bcrypt.hash(password, 12);
  const [existing] = await c.query("SELECT id FROM users WHERE email = ?", [email]);

  if (existing.length) {
    const id = existing[0].id;
    await c.query("UPDATE users SET password_hash = ?, name = ? WHERE id = ?", [hash, name, id]);
    const [prof] = await c.query("SELECT id FROM profiles WHERE id = ?", [id]);
    if (prof.length) {
      await c.query("UPDATE profiles SET is_admin = 1, admin_role = 'super_admin', is_verified = 1 WHERE id = ?", [id]);
    } else {
      await c.query(
        "INSERT INTO profiles (id, email, name, is_admin, admin_role, is_verified, free_uses_remaining, credits_balance, referral_code) VALUES (?, ?, ?, 1, 'super_admin', 1, 3, 0, ?)",
        [id, email, name, crypto.randomBytes(5).toString("hex")]
      );
    }
    console.log(`✓ Updated existing account → super_admin: ${email}`);
  } else {
    const id = uuidv4();
    await c.query("INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)", [id, email, hash, name]);
    await c.query(
      "INSERT INTO profiles (id, email, name, is_admin, admin_role, is_verified, free_uses_remaining, credits_balance, referral_code) VALUES (?, ?, ?, 1, 'super_admin', 1, 3, 0, ?)",
      [id, email, name, crypto.randomBytes(5).toString("hex")]
    );
    console.log(`✓ Created super_admin: ${email}`);
  }

  await c.end();
  console.log("Done. Log in at /admin/login with that email + password.");
})().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
