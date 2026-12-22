/**
 * Creates a dummy (regular) account you can sign in with for testing.
 * Run once: npx tsx scripts/seed-dummy.ts
 *
 * Credentials:
 *   Email:    test@pickabuuu.com
 *   Password: Test@1234
 *
 * The account is created already-verified so it can log in immediately
 * (the login route blocks unverified profiles).
 */

import "dotenv/config";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";
import mysql from "mysql2/promise";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "pickabuuu",
  multipleStatements: true,
});

const EMAIL = "test@pickabuuu.com";
const PASSWORD = "Test@1234";
const NAME = "Test User";

async function main() {
  const conn = await pool.getConnection();
  try {
    // Make sure the columns the login flow depends on actually exist.
    // (These are added by the app's migrations; we guard here so the seed
    //  works on a fresh schema.sql-only database. MySQL has no
    //  "ADD COLUMN IF NOT EXISTS", so we check information_schema first.)
    const required: Record<string, string> = {
      is_verified: "TINYINT(1) NOT NULL DEFAULT 0",
      verification_token: "VARCHAR(64) NULL DEFAULT NULL",
      verification_expires: "DATETIME NULL DEFAULT NULL",
      referral_code: "VARCHAR(12) NOT NULL DEFAULT ''",
      phone: "VARCHAR(30) NULL",
      gender: "VARCHAR(10) NULL",
      city: "VARCHAR(100) NULL",
    };
    const [colRows] = await conn.query(
      "SELECT column_name FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'profiles'"
    );
    const existingCols = new Set(
      (colRows as any[]).map((r) => String(Object.values(r)[0]).toLowerCase())
    );
    for (const [col, def] of Object.entries(required)) {
      if (!existingCols.has(col.toLowerCase())) {
        await conn.query(`ALTER TABLE profiles ADD COLUMN ${col} ${def}`);
        console.log(`  + added missing column profiles.${col}`);
      }
    }

    const referralCode = crypto.randomBytes(5).toString("hex").toLowerCase();

    const [existing] = await conn.query("SELECT id FROM users WHERE email = ?", [EMAIL]);
    if ((existing as any[]).length > 0) {
      const id = (existing as any[])[0].id;
      const hash = await bcrypt.hash(PASSWORD, 12);
      await conn.query("UPDATE users SET password_hash = ?, name = ? WHERE id = ?", [hash, NAME, id]);
      await conn.query(
        "UPDATE profiles SET is_verified = 1, verification_token = NULL, verification_expires = NULL WHERE id = ?",
        [id]
      );
      console.log(`Dummy account already existed (id: ${id}) — password reset and marked verified.`);
      console.log(`  Email:    ${EMAIL}`);
      console.log(`  Password: ${PASSWORD}`);
      return;
    }

    const id = uuidv4();
    const hash = await bcrypt.hash(PASSWORD, 12);

    await conn.beginTransaction();
    await conn.query(
      "INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)",
      [id, EMAIL, NAME, hash]
    );
    await conn.query(
      `INSERT INTO profiles
         (id, email, name, phone, gender, city,
          free_uses_remaining, credits_balance, referral_code, is_verified, is_admin)
       VALUES (?, ?, ?, ?, ?, ?, 3, 0, ?, 1, 0)`,
      [id, EMAIL, NAME, "+91 90000 00000", "other", "Mumbai", referralCode]
    );
    await conn.commit();

    console.log("✓ Dummy account created successfully");
    console.log(`  Email:    ${EMAIL}`);
    console.log(`  Password: ${PASSWORD}`);
    console.log(`  Verified: yes (can sign in immediately)`);
  } catch (e) {
    await conn.rollback().catch(() => {});
    console.error("Error:", e);
    process.exit(1);
  } finally {
    conn.release();
    await pool.end();
  }
}

main();
