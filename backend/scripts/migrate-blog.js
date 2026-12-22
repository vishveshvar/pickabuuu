// Creates the blog_posts table (admin-authored blog). Idempotent.
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");

(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER, password: process.env.DB_PASS, database: process.env.DB_NAME,
  });

  await c.query(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id           VARCHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
      slug         VARCHAR(180) NOT NULL,
      title        VARCHAR(255) NOT NULL,
      excerpt      VARCHAR(500) NULL DEFAULT NULL,
      content      MEDIUMTEXT   NOT NULL,
      category     VARCHAR(60)  NULL DEFAULT NULL,
      image_url    TEXT         NULL DEFAULT NULL,
      author       VARCHAR(120) NOT NULL DEFAULT 'Pickabuuu Editorial',
      read_time    INT          NOT NULL DEFAULT 5,
      is_published TINYINT(1)   NOT NULL DEFAULT 1,
      created_at   DATETIME     NOT NULL DEFAULT NOW(),
      updated_at   DATETIME     NOT NULL DEFAULT NOW() ON UPDATE NOW(),
      UNIQUE KEY uq_blog_slug (slug)
    )`);
  console.log("= ensured table blog_posts");

  await c.end();
  console.log("Done.");
})().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
