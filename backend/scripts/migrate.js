// Consolidated, idempotent migration runner — invoked by docker-entrypoint.sh
// on every container start. Safe to run repeatedly.
//
//   1. Wait for the database to accept connections.
//   2. Apply schema.sql (base tables — all CREATE TABLE IF NOT EXISTS).
//   3. Run the incremental repair/migration scripts (each idempotent).
const path = require("path");
const fs = require("fs");
const { execFileSync } = require("child_process");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");

const cfg = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDb() {
  for (let i = 1; i <= 30; i++) {
    try {
      const c = await mysql.createConnection(cfg);
      await c.query("SELECT 1");
      await c.end();
      console.log("[migrate] database ready");
      return;
    } catch (e) {
      console.log(`[migrate] waiting for database (${i}/30): ${e.code || e.message}`);
      await sleep(2000);
    }
  }
  throw new Error("database not reachable after 60s");
}

async function applyBaseSchema() {
  const file = path.resolve(__dirname, "../schema.sql");
  if (!fs.existsSync(file)) { console.log("[migrate] schema.sql not found, skipping base schema"); return; }
  const sql = fs.readFileSync(file, "utf8");
  const c = await mysql.createConnection({ ...cfg, multipleStatements: true });
  await c.query(sql); // idempotent — all statements are CREATE TABLE IF NOT EXISTS
  await c.end();
  console.log("[migrate] base schema applied");
}

(async () => {
  await waitForDb();
  await applyBaseSchema();
  const steps = ["fix-profiles-schema.js", "apply-pending-migrations.js", "migrate-notifications.js", "migrate-email.js", "migrate-reviews.js", "migrate-blog.js", "migrate-jobs.js", "migrate-vendor-indexes.js", "seed-occasions.js", "seed-blogs.js"];
  for (const s of steps) {
    console.log(`\n[migrate] >> ${s}`);
    execFileSync(process.execPath, [path.resolve(__dirname, s)], { stdio: "inherit" });
  }
  console.log("\n[migrate] all migrations complete.");
})().catch((e) => { console.error("[migrate] FAILED:", e.message); process.exit(1); });
