// Adds secondary indexes to vendors for the directory filter/sort queries. Idempotent.
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");

(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER, password: process.env.DB_PASS, database: process.env.DB_NAME,
  });

  async function ensureIndex(table, name, cols) {
    const [rows] = await c.query(
      `SELECT COUNT(*) AS n FROM information_schema.statistics
       WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?`,
      [table, name]
    );
    if (rows[0].n > 0) { console.log(`= index ${name} already exists`); return; }
    await c.query(`CREATE INDEX ${name} ON ${table} (${cols})`);
    console.log(`+ created index ${name} on ${table} (${cols})`);
  }

  // Skip gracefully if the vendors table isn't there yet.
  const [t] = await c.query(
    "SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'vendors'"
  );
  if (t[0].n === 0) { console.log("= vendors table not present, skipping"); await c.end(); return; }

  await ensureIndex("vendors", "idx_vendors_active_category", "is_active, category");
  await ensureIndex("vendors", "idx_vendors_active_city", "is_active, city");
  await ensureIndex("vendors", "idx_vendors_active_featured", "is_active, is_featured");

  await c.end();
  console.log("Done.");
})().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
