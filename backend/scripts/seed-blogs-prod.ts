// Seed the built-in editorial blog posts into ANY environment via the admin API
// (works against production — no direct DB access needed).
//
// Run from the backend folder:
//   ADMIN_EMAIL=admin@pickabuuu.com ADMIN_PASSWORD=yourpassword \
//     npx tsx scripts/seed-blogs-prod.ts
//
// Defaults to production. Override with API_BASE=http://localhost:4000/api for local.
import { BLOG_POSTS } from "../../frontend/src/data/blogPosts";

const API = process.env.API_BASE || "https://pickabuuu.com/api";
const EMAIL = process.env.ADMIN_EMAIL || "";
const PASSWORD = process.env.ADMIN_PASSWORD || "";

async function main() {
  if (!EMAIL || !PASSWORD) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables.");
    process.exit(1);
  }
  console.log(`Seeding ${BLOG_POSTS.length} posts → ${API}\n`);

  // 1. Log in as admin to get a token.
  const loginRes = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!loginRes.ok) {
    console.error("Login failed:", loginRes.status, await loginRes.text());
    process.exit(1);
  }
  const token = (((await loginRes.json()) as any).data || {}).token;
  if (!token) { console.error("No token in login response."); process.exit(1); }

  // 2. Create each post (the API rejects duplicate slugs, which we treat as "skip").
  let inserted = 0, skipped = 0, failed = 0;
  for (const p of BLOG_POSTS) {
    const res = await fetch(`${API}/blog`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        content: p.content,
        category: p.category,
        image_url: p.image,
        author: p.author,
        read_time: p.readTime,
        is_published: true,
      }),
    });
    if (res.ok) { inserted++; console.log(`+ inserted  ${p.slug}`); }
    else {
      const txt = await res.text();
      if (txt.includes("already exists")) { skipped++; console.log(`= skipped   ${p.slug}`); }
      else { failed++; console.log(`x FAILED    ${p.slug} → ${res.status} ${txt.slice(0, 140)}`); }
    }
  }

  console.log(`\nDone. inserted=${inserted}  skipped=${skipped}  failed=${failed}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
