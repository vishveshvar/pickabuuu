const mysql = require('mysql2/promise');
require('dotenv').config({ path: './backend/.env' });

async function run() {
  const db = await mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  const [vendors] = await db.query("SELECT id, is_active, deleted_at FROM vendors WHERE business_name = 'tester'");
  console.log("VENDORS:", vendors);
  const [regs] = await db.query("SELECT id, status FROM vendor_registrations WHERE business_name = 'tester'");
  console.log("REGS:", regs);
  process.exit(0);
}
run();
