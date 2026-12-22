// Seeds `blog_posts` from blog-seed-data.json — the 20 editorial posts that
// used to live only in frontend/src/data/blogPosts.ts.
//
// Those posts rendered client-side but were invisible to everything that reads
// the database: sitemap-blog.xml listed none of them, and /api/seo/render/blog/
// returned 404, so crawlers were told 20 real articles did not exist.
//
// Runs on every container start via migrate.js. INSERT IGNORE against the UNIQUE
// slug key, so a post already in the table (including anything an admin has since
// edited) is left untouched. Idempotent and safe to re-run.
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const fs = require("fs");
const mysql = require("mysql2/promise");
const { randomUUID } = require("crypto");

(async () => {
  const dataPath = path.resolve(__dirname, "blog-seed-data.json");
  if (!fs.existsSync(dataPath)) {
    console.log("[seed-blogs] blog-seed-data.json not found — skipping");
    return;
  }
  const posts = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  const c = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  });

  try {
    let inserted = 0;
    for (const p of posts) {
      const [r] = await c.execute(
        `INSERT IGNORE INTO blog_posts
           (id, slug, title, excerpt, content, category, image_url, author,
            read_time, is_published, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          randomUUID(), p.slug, p.title, p.excerpt, p.content, p.category,
          p.image_url, p.author, p.read_time, p.date, p.date,
        ]
      );
      if (r.affectedRows > 0) inserted++;
    }
    console.log(
      `[seed-blogs] ${inserted} inserted, ${posts.length - inserted} already present`
    );
  } finally {
    await c.end();
  }
})().catch((e) => {
  console.error("[seed-blogs] FAILED:", e.message);
  process.exit(1);
});
