import "dotenv/config";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

async function main() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASS || "",
    database: process.env.DB_NAME || "pickabuuu",
  });

  const email = "rohan@royalmoments.in";
  const password = "Vendor@123";
  const hash = await bcrypt.hash(password, 12);

  await pool.query("UPDATE vendors SET password_hash = ? WHERE contact_email = ?", [hash, email]);
  console.log(`Password set for ${email}. You can now login with password: ${password}`);
  process.exit(0);
}

main().catch(console.error);
