// Creates the job_posts table (admin-authored careers/jobs). Idempotent.
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");

(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER, password: process.env.DB_PASS, database: process.env.DB_NAME,
  });

  await c.query(`
    CREATE TABLE IF NOT EXISTS job_posts (
      id           VARCHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
      title        VARCHAR(180) NOT NULL,
      type         VARCHAR(80)  NULL DEFAULT NULL,
      location     VARCHAR(120) NULL DEFAULT NULL,
      team         VARCHAR(80)  NULL DEFAULT NULL,
      description  TEXT         NOT NULL,
      requirements TEXT         NULL DEFAULT NULL,
      apply_email  VARCHAR(160) NULL DEFAULT NULL,
      is_published TINYINT(1)   NOT NULL DEFAULT 1,
      created_at   DATETIME     NOT NULL DEFAULT NOW(),
      updated_at   DATETIME     NOT NULL DEFAULT NOW() ON UPDATE NOW()
    )`);
  console.log("= ensured table job_posts");

  await c.end();
  console.log("Done.");
})().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
