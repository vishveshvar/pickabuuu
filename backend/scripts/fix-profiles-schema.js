// Idempotent schema repair: adds profile columns + tables the app code expects
// but that were never migrated. Safe to run multiple times. MySQL 8 compatible.
const mysql = require("mysql2/promise");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const COLUMNS = [
  ["dob", "DATE NULL DEFAULT NULL"],
  ["alt_email", "VARCHAR(255) NULL DEFAULT NULL"],
  ["address_line1", "VARCHAR(255) NULL DEFAULT NULL"],
  ["address_line2", "VARCHAR(255) NULL DEFAULT NULL"],
  ["state", "VARCHAR(100) NULL DEFAULT NULL"],
  ["pincode", "VARCHAR(10) NULL DEFAULT NULL"],
  ["wishlists_marked_complete", "INT NOT NULL DEFAULT 0"],
  ["unlimited_expires_at", "DATETIME NULL DEFAULT NULL"],
];

(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    multipleStatements: true,
  });

  const [existing] = await c.query("SHOW COLUMNS FROM profiles");
  const have = new Set(existing.map((r) => r.Field));

  for (const [name, def] of COLUMNS) {
    if (have.has(name)) {
      console.log(`= profiles.${name} already exists`);
      continue;
    }
    await c.query(`ALTER TABLE profiles ADD COLUMN ${name} ${def}`);
    console.log(`+ added profiles.${name}`);
  }

  await c.query(`
    CREATE TABLE IF NOT EXISTS referrals (
      id            VARCHAR(36)  NOT NULL PRIMARY KEY,
      referrer_id   VARCHAR(36)  NOT NULL,
      referred_email VARCHAR(255) NOT NULL,
      referred_id   VARCHAR(36)  NULL DEFAULT NULL,
      status        ENUM('pending','completed') NOT NULL DEFAULT 'pending',
      created_at    DATETIME     NOT NULL DEFAULT NOW(),
      completed_at  DATETIME     NULL DEFAULT NULL,
      CONSTRAINT fk_referrals_referrer FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_referrals_referrer (referrer_id),
      INDEX idx_referrals_referred_email (referred_email),
      INDEX idx_referrals_referred_id (referred_id)
    )`);
  console.log("= ensured table referrals");

  await c.query(`
    CREATE TABLE IF NOT EXISTS credit_transactions (
      id                  VARCHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
      user_id             VARCHAR(36)  NOT NULL,
      type                ENUM('free_deduction','paid_deduction','completion_reward','completion_bonus','referral_reward','admin_grant','admin_free_grant','purchase') NOT NULL,
      amount              INT          NOT NULL,
      free_balance_after  INT          NOT NULL DEFAULT 0,
      paid_balance_after  INT          NOT NULL DEFAULT 0,
      reason              VARCHAR(255) NOT NULL,
      related_wishlist_id VARCHAR(36)  NULL DEFAULT NULL,
      related_referral_id VARCHAR(36)  NULL DEFAULT NULL,
      created_at          DATETIME     NOT NULL DEFAULT NOW(),
      CONSTRAINT fk_ct_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_ct_user (user_id),
      INDEX idx_ct_created (created_at)
    )`);
  console.log("= ensured table credit_transactions");

  await c.end();
  console.log("\nSchema repair complete.");
})().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
