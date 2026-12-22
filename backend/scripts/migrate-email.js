// Adds the email delivery log + per-user notification preferences. Idempotent.
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");

(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  });

  await c.query(`
    CREATE TABLE IF NOT EXISTS email_log (
      id         VARCHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
      recipient  VARCHAR(255) NOT NULL,
      type       VARCHAR(50)  NOT NULL,
      subject    VARCHAR(255) NOT NULL,
      status     ENUM('sent','failed','skipped') NOT NULL,
      error      TEXT         NULL DEFAULT NULL,
      attempts   INT          NOT NULL DEFAULT 0,
      created_at DATETIME     NOT NULL DEFAULT NOW(),
      INDEX idx_email_log_recipient (recipient, created_at),
      INDEX idx_email_log_status (status, created_at)
    )`);
  console.log("= ensured table email_log");

  // Global email opt-out keyed by address — works for non-registered gifters
  // (who have no profiles row), unlike per-user notification_prefs.
  await c.query(`
    CREATE TABLE IF NOT EXISTS email_optouts (
      email      VARCHAR(255) NOT NULL PRIMARY KEY,
      created_at DATETIME     NOT NULL DEFAULT NOW()
    )`);
  console.log("= ensured table email_optouts");

  // notification_prefs: JSON map of per-category opt-outs, e.g.
  // {"closing_reminder": false}. NULL/absent = everything enabled.
  const [cols] = await c.query("SHOW COLUMNS FROM profiles LIKE 'notification_prefs'");
  if (cols.length === 0) {
    await c.query("ALTER TABLE profiles ADD COLUMN notification_prefs JSON NULL DEFAULT NULL");
    console.log("+ added profiles.notification_prefs");
  } else {
    console.log("= profiles.notification_prefs exists");
  }

  await c.end();
  console.log("Done.");
})().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
