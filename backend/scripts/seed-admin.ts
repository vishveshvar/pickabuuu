/**
 * Creates the super-admin account for testing.
 * Run once: npx ts-node scripts/seed-admin.ts
 *
 * Credentials:
 *   Email:    admin@pickabuuu.com
 *   Password: Admin@Pickabuuu1
 */

import "dotenv/config";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import mysql from "mysql2/promise";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "pickabuuu",
});

const EMAIL = "admin@pickabuuu.com";
const PASSWORD = "Admin@Pickabuuu1";
const NAME = "Pickabuuu Admin";

async function main() {
  const conn = await pool.getConnection();
  try {
    // Check if already exists
    const [existing] = await conn.query("SELECT id FROM users WHERE email = ?", [EMAIL]);
    if ((existing as any[]).length > 0) {
      const id = (existing as any[])[0].id;
      // Ensure admin flags are set
      await conn.query(
        "UPDATE profiles SET is_admin = 1, admin_role = 'super_admin' WHERE id = ?",
        [id]
      );
      console.log(`Admin account already exists (id: ${id}) — admin flags refreshed.`);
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
      `INSERT INTO profiles (id, email, name, free_uses_remaining, credits_balance, is_admin, admin_role)
       VALUES (?, ?, ?, 999, 999, 1, 'super_admin')`,
      [id, EMAIL, NAME]
    );

    await conn.commit();

    console.log("✓ Admin account created successfully");
    console.log(`  Email:    ${EMAIL}`);
    console.log(`  Password: ${PASSWORD}`);
    console.log(`  Role:     super_admin`);
    console.log(`  Credits:  999 free + 999 paid (unlimited for testing)`);
  } catch (e) {
    await conn.rollback();
    console.error("Error:", e);
    process.exit(1);
  } finally {
    conn.release();
    await pool.end();
  }
}

main();
