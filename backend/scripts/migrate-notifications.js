// Creates the `notifications` table (in-app notification feed). Idempotent.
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
    CREATE TABLE IF NOT EXISTS notifications (
      id         VARCHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
      user_id    VARCHAR(36)  NOT NULL,
      type       VARCHAR(50)  NOT NULL,
      title      VARCHAR(255) NOT NULL,
      body       TEXT         NULL DEFAULT NULL,
      link       VARCHAR(500) NULL DEFAULT NULL,
      entity_id  VARCHAR(36)  NULL DEFAULT NULL,
      is_read    TINYINT(1)   NOT NULL DEFAULT 0,
      created_at DATETIME     NOT NULL DEFAULT NOW(),
      INDEX idx_notif_user_unread (user_id, is_read, created_at),
      CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
  console.log("= ensured table notifications");

  await c.end();
  console.log("Done.");
})().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
