import { Router, Request, Response } from "express";
import path from "path";
import fs from "fs";
import sharp from "sharp";
import QRCode from "qrcode";
import db from "../db";

const router = Router();
const publicOrigin = (req?: Request) => {
  if (process.env.PUBLIC_ORIGIN) {
    return process.env.PUBLIC_ORIGIN.replace(/\/$/, "");
  }
  const host = req?.get("x-forwarded-host") || req?.get("host");
  if (host && (host.includes("localhost") || host.includes("127.0.0.1") || host.startsWith("192.168.") || host.startsWith("10."))) {
    const proto = req?.get("x-forwarded-proto") || req?.protocol || "http";
    return `${proto}://${host}`.replace(/\/$/, "");
  }
  const url = process.env.FRONTEND_URL || "https://pickabuuu.com";
  if (!url.includes("localhost") && !url.includes("127.0.0.1") && url.startsWith("http://")) {
    return url.replace("http://", "https://").replace(/\/$/, "");
  }
  return url.replace(/\/$/, "");
};

/** Escape special HTML characters to prevent broken meta tags in SSR output */
function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Mirrors renderContent() in BlogPost.tsx so crawlers get the same article a
 * visitor reads: blank-line paragraphs, a paragraph wrapped in ** is a
 * heading, ** inside a paragraph is bold. Content is plain text, so it is
 * escaped first and the markers applied after.
 */
function renderPostBody(content: string): string {
  return String(content || "")
    .split("\n\n")
    .map((para) => {
      const p = para.trim();
      if (!p) return "";
      if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
        return `<h2>${esc(p.slice(2, -2))}</h2>`;
      }
      const inline = esc(p).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      return `<p>${inline}</p>`;
    })
    .filter(Boolean)
    .join("\n  ");
}

// ── Sitemap Index ────────────────────────────────────────────────────────────
// Root sitemap index at /api/sitemap.xml
router.get("/sitemap.xml", async (_req: Request, res: Response) => {
  try {
    const now = new Date().toISOString();
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${publicOrigin()}/sitemap-wishlists.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${publicOrigin()}/sitemap-occasions.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${publicOrigin()}/sitemap-static.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${publicOrigin()}/sitemap-vendors.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${publicOrigin()}/sitemap-blog.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>
</sitemapindex>`;

    res.header("Content-Type", "application/xml");
    res.header("Cache-Control", "public, s-maxage=900, stale-while-revalidate=60");
    res.send(xml);
  } catch (e) {
    console.error("Sitemap index error:", e);
    res.status(500).send("Server Error");
  }
});

// ── Static Pages Sitemap ─────────────────────────────────────────────────────
router.get("/sitemap-static.xml", async (_req: Request, res: Response) => {
  try {
    const origin = publicOrigin();
    const now = new Date().toISOString();

    const staticPages = [
      { loc: "/", changefreq: "daily", priority: "1.0" },
      { loc: "/discover", changefreq: "hourly", priority: "0.9" },
      { loc: "/about", changefreq: "monthly", priority: "0.4" },
      { loc: "/pricing", changefreq: "monthly", priority: "0.5" },
      { loc: "/blog", changefreq: "weekly", priority: "0.6" },
      { loc: "/reviews", changefreq: "weekly", priority: "0.5" },
      { loc: "/vendors", changefreq: "weekly", priority: "0.5" },
      { loc: "/careers", changefreq: "monthly", priority: "0.4" },
      { loc: "/how-it-works", changefreq: "monthly", priority: "0.7" },
      { loc: "/gifting-trends-india", changefreq: "monthly", priority: "0.6" },
      { loc: "/compare", changefreq: "monthly", priority: "0.7" },
      { loc: "/gift-registry-guide", changefreq: "monthly", priority: "0.6" },
      { loc: "/privacy", changefreq: "yearly", priority: "0.2" },
      { loc: "/terms", changefreq: "yearly", priority: "0.2" },
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    for (const page of staticPages) {
      xml += `
  <url>
    <loc>${origin}${page.loc}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
    }

    xml += `\n</urlset>`;
    res.header("Content-Type", "application/xml");
    res.header("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=60");
    res.send(xml);
  } catch (e) {
    console.error("Static sitemap error:", e);
    res.status(500).send("Server Error");
  }
});

// ── Wishlists Sitemap ────────────────────────────────────────────────────────
// All public wishlists, chunked at 40k URLs per file
router.get("/sitemap-wishlists.xml", async (_req: Request, res: Response) => {
  try {
    const origin = publicOrigin();
    const [wishlists] = await db.query(`
      SELECT w.slug, w.updated_at 
      FROM wishlists w
      WHERE w.is_public = 1 AND w.status IN ('active', 'closing', 'closed')
      AND (SELECT COUNT(*) FROM wish_items i WHERE i.wishlist_id = w.id) >= 3
      ORDER BY w.updated_at DESC
      LIMIT 40000
    `);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    for (const w of wishlists as any[]) {
      const date = new Date(w.updated_at || Date.now()).toISOString();
      xml += `
  <url>
    <loc>${origin}/w/${w.slug}</loc>
    <lastmod>${date}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.6</priority>
  </url>`;
    }

    xml += `\n</urlset>`;
    res.header("Content-Type", "application/xml");
    res.header("Cache-Control", "public, s-maxage=900, stale-while-revalidate=60");
    res.send(xml);
  } catch (e) {
    console.error("Wishlists sitemap error:", e);
    res.status(500).send("Server Error");
  }
});

// ── Vendors Sitemap ──────────────────────────────────────────────────────────
router.get("/sitemap-vendors.xml", async (_req: Request, res: Response) => {
  try {
    const origin = publicOrigin();
    const [vendors] = await db.query(`
      SELECT slug, updated_at FROM vendors WHERE is_verified = 1
    `);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    for (const v of vendors as any[]) {
      const date = new Date(v.updated_at || Date.now()).toISOString();
      xml += `
  <url>
    <loc>${origin}/vendors/${v.slug}</loc>
    <lastmod>${date}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    }

    xml += `\n</urlset>`;
    res.header("Content-Type", "application/xml");
    res.header("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=60");
    res.send(xml);
  } catch (e) {
    console.error("Vendors sitemap error:", e);
    res.status(500).send("Server Error");
  }
});

// ── Blog Sitemap ─────────────────────────────────────────────────────────────
router.get("/sitemap-blog.xml", async (_req: Request, res: Response) => {
  try {
    const origin = publicOrigin();
    const [posts] = await db.query(`
      SELECT slug, updated_at FROM blog_posts WHERE is_published = 1
    `);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    for (const p of posts as any[]) {
      const date = new Date(p.updated_at || Date.now()).toISOString();
      xml += `
  <url>
    <loc>${origin}/blog/${p.slug}</loc>
    <lastmod>${date}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`;
    }

    xml += `\n</urlset>`;
    res.header("Content-Type", "application/xml");
    res.header("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=60");
    res.send(xml);
  } catch (e) {
    console.error("Blog sitemap error:", e);
    res.status(500).send("Server Error");
  }
});

// ── robots.txt ───────────────────────────────────────────────────────────────
router.get("/robots.txt", (_req: Request, res: Response) => {
  const origin = publicOrigin();
  const txt = `User-agent: *
Allow: /
Disallow: /account
Allow: /api/seo/og-image/
Disallow: /api/
Disallow: /w/*/edit
Disallow: /internal
Disallow: /admin
Disallow: /dashboard
Disallow: /profile
Disallow: /vendor/dashboard
Disallow: /vendor/my-profile

Sitemap: ${origin}/api/sitemap.xml
`;
  res.header("Content-Type", "text/plain");
  res.header("Cache-Control", "public, s-maxage=86400");
  res.send(txt);
});
// ── In-Memory Cache for Dynamic Wishlist OG Images ────────────────────────────
interface CachedOgImage {
  buffer: Buffer;
  expiresAt: number;
}
const ogImageCache = new Map<string, CachedOgImage>();

export function invalidateOgImageCache(slug: string): void {
  ogImageCache.delete(`og:w:${slug}`);
}

function resolveBannerFilename(eventType?: string | null): string {
  if (!eventType) return "other.jpg";
  const normalized = eventType.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_");

  const map: Record<string, string> = {
    wedding: "wedding.jpg",
    birthday: "birthday.jpg",
    baby_shower: "baby_shower.jpg",
    babyshower: "baby_shower.jpg",
    baby: "baby_shower.jpg",
    anniversary: "anniversary.jpg",
    house_warming: "house_warming.jpg",
    housewarming: "house_warming.jpg",
    graduation: "graduation.jpg",
    retirement: "retirement.jpg",
    festive: "festive.jpg",
    diwali: "diwali.jpg",
    eid: "eid.jpg",
    valentines: "valentines.jpg",
    valentine: "valentines.jpg",
    new_job: "new_job.jpg",
    naming: "naming.jpg",
    seemantham: "seemantham.jpg",
    annaprashan: "annaprashan.jpg",
    trip: "trip.jpg",
    reception: "reception.jpg",
    pre_wedding: "pre_wedding.jpg",
    prewedding: "pre_wedding.jpg",
    just_because: "just_because.jpg",
    christmas: "festive.jpg",
    friendship_day: "just_because.jpg",
    friendship: "just_because.jpg",
    other: "other.jpg",
  };

  return map[normalized] || "other.jpg";
}

async function loadWishlistImageBuffer(w: {
  cover_image_url?: string | null;
  hero_image_url?: string | null;
  event_type?: string | null;
}): Promise<Buffer> {
  const rawUrl = w.cover_image_url || w.hero_image_url;

  if (rawUrl) {
    // 1. If it refers to an uploaded file, look for it on disk first
    if (rawUrl.includes("/uploads/")) {
      const filename = rawUrl.split("/uploads/").pop()?.split("?")[0];
      if (filename) {
        const potentialDirs = [
          process.env.UPLOAD_DIR,
          path.resolve(process.cwd(), "uploads"),
          path.resolve(__dirname, "../../uploads"),
          path.resolve(__dirname, "../../../uploads"),
        ].filter(Boolean) as string[];

        for (const dir of potentialDirs) {
          const filePath = path.join(dir, filename);
          if (fs.existsSync(filePath)) {
            try {
              return await fs.promises.readFile(filePath);
            } catch (err) {
              console.warn(`[OG-Image] Error reading local file ${filePath}:`, err);
            }
          }
        }
      }
    }

    // 2. If it is an absolute HTTP/HTTPS URL, try fetching it with a timeout
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3500);
        const fetchRes = await fetch(rawUrl, { signal: controller.signal });
        clearTimeout(timeout);
        if (fetchRes.ok) {
          const ab = await fetchRes.arrayBuffer();
          return Buffer.from(ab);
        }
      } catch (fetchErr) {
        console.warn(`[OG-Image] Failed to fetch image from ${rawUrl}:`, fetchErr);
      }
    }
  }

  // 3. Fallback to occasion banner
  const bannerFilename = resolveBannerFilename(w.event_type);
  const bannerPaths = [
    path.resolve(__dirname, "../banners", bannerFilename),
    path.resolve(process.cwd(), "src/banners", bannerFilename),
    path.resolve(process.cwd(), "banners", bannerFilename),
    path.resolve(__dirname, "../banners/other.jpg"),
    path.resolve(process.cwd(), "src/banners/other.jpg"),
  ];

  for (const bp of bannerPaths) {
    if (fs.existsSync(bp)) {
      return await fs.promises.readFile(bp);
    }
  }

  throw new Error("No banner image found on disk");
}

/**
 * Text layer for a wishlist's share card.
 *
 * The card is meant to survive being screenshotted and forwarded, which is how
 * links actually travel on WhatsApp here — so the URL is burned into the
 * pixels next to a QR code rather than left to the link preview. Someone can
 * retype it from a screenshot of a screenshot.
 *
 * Rendered by sharp via librsvg, which needs fonts in the image; the Dockerfile
 * installs them. Widths are estimated from character counts, so the wrap is
 * deliberately cautious.
 */
function buildOgOverlay(title: string, dateLabel: string, urlLabel: string): Buffer {
  const xml = (s: string) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");

  // Wrap on word boundaries, at most two lines. Narrower than the full width
  // because the QR sits on the right.
  const MAX = 18;
  const words = String(title || "Wishlist").trim().split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= MAX) cur += " " + w;
    else { lines.push(cur); cur = w; }
    if (lines.length === 2) break;
  }
  if (lines.length < 2 && cur) lines.push(cur);
  if (lines.length === 2 && cur && lines[1] !== cur) {
    lines[1] = (lines[1] + " " + cur).slice(0, MAX - 1) + "…";
  }

  const titleTop = lines.length > 1 ? 396 : 438;
  const titleText = lines
    .map((l, i) => `<tspan x="72" y="${titleTop + i * 68}">${xml(l)}</tspan>`)
    .join("");

  const dateRow = dateLabel
    ? `<text x="72" y="502" font-family="Noto Sans, DejaVu Sans, sans-serif"
             font-size="30" font-weight="500" fill="#F3E9E4">${xml(dateLabel)}</text>`
    : "";

  return Buffer.from(
    `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
       <defs>
         <linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
           <stop offset="0%" stop-color="#000" stop-opacity="0"/>
           <stop offset="45%" stop-color="#000" stop-opacity="0.62"/>
           <stop offset="100%" stop-color="#000" stop-opacity="0.92"/>
         </linearGradient>
       </defs>
       <rect x="0" y="210" width="1200" height="420" fill="url(#scrim)"/>
       <text font-family="Noto Sans, DejaVu Sans, sans-serif" font-size="58"
             font-weight="700" fill="#ffffff">${titleText}</text>
       ${dateRow}
       <text x="72" y="556" font-family="Noto Sans, DejaVu Sans, sans-serif"
             font-size="29" font-weight="600" fill="#FF4F70"
             letter-spacing="1">${xml(urlLabel)}</text>
       <text x="962" y="590" font-family="Noto Sans, DejaVu Sans, sans-serif"
             font-size="19" font-weight="600" fill="#F3E9E4"
             letter-spacing="2" text-anchor="middle">SCAN TO OPEN</text>
     </svg>`
  );
}

// ── Dynamic OG Image Generator for Wishlists (1200x630 JPEG under 300KB) ─────
router.get(["/og-image/w/:slug.jpg", "/og-image/w/:slug", "/og/w/:slug.jpg", "/og/w/:slug"], async (req: Request, res: Response) => {
  try {
    let slug = req.params.slug;
    const origin = publicOrigin();
    if (slug.endsWith(".jpg") || slug.endsWith(".jpeg")) {
      slug = slug.replace(/\.jpe?g$/, "");
    }

    // Fast-path: Check memory cache first
    const cacheKey = `og:w:${slug}`;
    const cached = ogImageCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.setHeader("Content-Type", "image/jpeg");
      res.setHeader("Content-Length", cached.buffer.length);
      res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=3600");
      res.setHeader("X-Cache", "HIT");
      return res.send(cached.buffer);
    }

    const [rows] = await db.query(
      `SELECT w.event_name, w.event_type, w.cover_image_url, w.hero_image_url,
              w.deleted_at, w.event_date, p.name AS owner_name
         FROM wishlists w
         LEFT JOIN profiles p ON p.id = w.user_id
        WHERE w.slug = ?`,
      [slug]
    );
    const w = (rows as any[])[0];

    if (!w || w.deleted_at) {
      return res.status(404).send("Wishlist not found");
    }

    const rawBuffer = await loadWishlistImageBuffer(w);

    // Resize to exact WhatsApp / Facebook OG standard (1200 x 630)
    // and encode as progressive JPEG with quality 82
    const cardTitle =
      w.event_name || (w.owner_name ? `${w.owner_name}'s Wishlist` : "Wishlist");

    // Short enough to retype from a screenshot, which is how these actually
    // spread - a forwarded screenshot has no tappable link left in it.
    const shareUrl = `${origin.replace("https://", "").replace("http://", "")}/w/${slug}`;

    const dateLabel = w.event_date
      ? new Date(w.event_date).toLocaleDateString("en-IN", {
          day: "numeric", month: "long", year: "numeric",
        })
      : "";

    // QR on a white plate so it still scans over a dark photo.
    const qr = await QRCode.toBuffer(`${origin}/w/${slug}`, {
      type: "png",
      margin: 2,
      width: 190,
      color: { dark: "#1A1013", light: "#FFFFFF" },
    });

    let processed = await sharp(rawBuffer)
      .rotate()
      .resize(1200, 630, { fit: "cover", position: "center" })
      .composite([
        { input: buildOgOverlay(cardTitle, dateLabel, shareUrl), top: 0, left: 0 },
        { input: qr, top: 372, left: 867 },
      ])
      .jpeg({ quality: 82, progressive: true })
      .toBuffer();

    // WhatsApp has a strict limit under 300 KB for preview images!
    if (processed.length > 290 * 1024) {
      processed = await sharp(processed)
        .jpeg({ quality: 65, progressive: true })
        .toBuffer();
    }

    // Cache in memory (1 hour TTL, max 500 entries)
    ogImageCache.set(cacheKey, {
      buffer: processed,
      expiresAt: Date.now() + 60 * 60 * 1000,
    });
    if (ogImageCache.size > 500) {
      const oldestKey = ogImageCache.keys().next().value;
      if (oldestKey) ogImageCache.delete(oldestKey);
    }

    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Content-Length", processed.length);
    res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=3600");
    res.setHeader("ETag", `"w-${slug}-${processed.length}"`);
    res.send(processed);
  } catch (err) {
    console.error("[OG-Image] Generation error:", err);
    res.status(500).send("Error generating image");
  }
});

// ── SSR Proxy for Social Media Bots (WhatsApp, Instagram, etc) ───────────────
router.get("/render/w/:slug", async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug;
    const origin = publicOrigin(req);
    
    const [rows] = await db.query(
      `SELECT w.id, w.event_name, w.event_type, w.cover_image_url, w.hero_image_url,
              w.wishmaker_message, w.deleted_at, w.is_public, w.status,
              (SELECT COUNT(*) FROM wish_items i WHERE i.wishlist_id = w.id) AS item_count,
              p.name as owner_name 
       FROM wishlists w 
       LEFT JOIN profiles p ON p.id = w.user_id 
       WHERE w.slug = ?`,
      [slug]
    );
    const w = (rows as any[])[0];
    
    if (!w) {
      return res.status(404).send("Wishlist not found");
    }

    if (w.deleted_at) {
      return res.status(410).send("Wishlist has been permanently deleted");
    }

    const title = w.event_name || `${w.owner_name || "Someone"}'s Wishlist`;
    const description = w.wishmaker_message || `Check out ${w.owner_name || "this"}'s wishlist on Pickabuuu!`;
    // An unlisted wishlist is kept out of the sitemap and the discover feed,
    // and the setup dialog promises it is "completely hidden from search
    // engines". Without a robots tag that was untrue: this route served the
    // owner name and description at 200 to any crawler that found the URL, and
    // not being advertised is not the same as not being indexable. The preview
    // still renders, because sharing the link is the point.
    // Indexable exactly when the wishlist is in sitemap-wishlists.xml: public,
    // live, and holding at least 3 items. Anything else - unlisted, draft,
    // nearly empty - gets noindex. The preview still renders either way,
    // because sharing an unlisted link is the point of one.
    const indexable =
      Boolean(w.is_public) &&
      ["active", "closing", "closed"].includes(String(w.status)) &&
      Number(w.item_count) >= 3;
    const robots = indexable
      ? ""
      : `<meta name="robots" content="noindex,nofollow">`;
    const url = `${origin}/w/${slug}`;

    // Unique 1200x630 JPEG image URL under 300KB so WhatsApp's cache cannot serve the wrong couple's card
    const ogImageUrl = `${origin}/api/seo/og-image/w/${slug}.jpg`;

    const [itemRows] = await db.query(
      `SELECT name, description, cost, external_platform 
       FROM wish_items 
       WHERE wishlist_id = ? AND already_owned = 0 
       ORDER BY created_at ASC 
       LIMIT 30`,
      [w.id]
    );
    const wishItems = (itemRows as any[]) || [];

    // Return HTML with complete OpenGraph tags for bots (WhatsApp, Facebook, Twitter, LinkedIn, Googlebot, etc.)
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  ${robots}
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)} | Pickabuuu</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${url}">

  <!-- Open Graph / WhatsApp / Facebook / LinkedIn -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:site_name" content="Pickabuuu">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${ogImageUrl}">
  <meta property="og:image:secure_url" content="${ogImageUrl}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(title)}">

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@pickabuuugifts">
  <meta name="twitter:url" content="${url}">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${ogImageUrl}">

  <!-- Schema.org JSON-LD -->
  <script type="application/ld+json">
  [
    {
      "@context": "https://schema.org",
      "@type": "Event",
      "name": "${esc(title)}",
      "description": "${esc(description)}",
      "image": "${ogImageUrl}",
      "url": "${url}"
    }${wishItems.length > 0 ? `,
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "${esc(title)} Items",
      "itemListElement": [
        ${wishItems.map((it, idx) => `{
          "@type": "ListItem",
          "position": ${idx + 1},
          "name": "${esc(it.name)}"
        }`).join(",\n        ")}
      ]
    }` : ""}
  ]
  </script>
</head>
<body>
  <h1>${esc(title)}</h1>
  <p>${esc(description)}</p>
  <img src="${ogImageUrl}" alt="${esc(title)}" width="1200" height="630">
  ${wishItems.length > 0 ? `
  <h2>Gifts on this Wishlist</h2>
  <ul>
    ${wishItems.map(it => `<li><strong>${esc(it.name)}</strong>${it.cost ? ` — ₹${Number(it.cost).toLocaleString("en-IN")}` : ""}${it.description ? `: ${esc(it.description)}` : ""}</li>`).join("\n    ")}
  </ul>` : ""}
</body>
</html>`;

    res.header("Content-Type", "text/html; charset=utf-8");
    res.header("Cache-Control", "public, s-maxage=300, stale-while-revalidate=60");
    res.send(html);
  } catch (e) {
    console.error("SEO Render error:", e);
    res.status(500).send("Server Error");
  }
});

// ── SSR Proxy for Vendors ────────────────────────────────────────────────────
router.get("/render/vendors/:slug", async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug;
    const origin = publicOrigin();
    
    const [rows] = await db.query(
      `SELECT business_name, about, banner_url, city, category
       FROM vendors 
       WHERE slug = ?`,
      [slug]
    );
    const v = (rows as any[])[0];
    
    if (!v) {
      return res.status(404).send("Vendor not found");
    }

    const title = `${v.business_name} | Pickabuuu`;
    const description = v.about || `${v.category} in ${v.city}. Discover and connect with ${v.business_name} on Pickabuuu.`;
    let image = v.banner_url || `${origin}/og-image.jpg`;
    
    if (image.includes('localhost')) {
      const parts = image.split('/uploads/');
      if (parts.length > 1) {
        image = `https://pickabuuu.com/uploads/${parts[1]}`;
      }
    }

    const url = `${origin}/vendors/${slug}`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${esc(title)}</title>
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${image}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@pickabuuugifts">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${image}">
</head>
<body>
  <h1>${esc(title)}</h1>
  <p>${esc(description)}</p>
</body>
</html>`;

    res.header("Content-Type", "text/html");
    res.send(html);
  } catch (e) {
    console.error("SEO Render error:", e);
    res.status(500).send("Server Error");
  }
});

// ── SSR Proxy for Blog ───────────────────────────────────────────────────────
router.get("/render/blog/:slug", async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug;
    const origin = publicOrigin();
    
    const [rows] = await db.query(
      `SELECT title, excerpt, content, image_url, author, category,
              created_at, updated_at
         FROM blog_posts
        WHERE slug = ? AND is_published = 1`,
      [slug]
    );
    const p = (rows as any[])[0];
    
    if (!p) {
      return res.status(404).send("Blog post not found");
    }

    const title = `${p.title} | Pickabuuu Blog`;
    const description = p.excerpt || `Read ${p.title} on the Pickabuuu blog.`;
    let image = p.image_url || `${origin}/og-image.jpg`;
    
    if (image.includes('localhost')) {
      const parts = image.split('/uploads/');
      if (parts.length > 1) {
        image = `https://pickabuuu.com/uploads/${parts[1]}`;
      }
    }

    const url = `${origin}/blog/${slug}`;

    const iso = (d: any) => (d ? new Date(d).toISOString() : undefined);
    const body = renderPostBody(p.content);

    // BlogPosting markup - what makes a post eligible for article treatment
    // (author, date, image) in search results. "<" escaped so article text
    // cannot break out of the script tag.
    const schema = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: p.title,
      description,
      image,
      datePublished: iso(p.created_at),
      dateModified: iso(p.updated_at) || iso(p.created_at),
      author: { "@type": "Organization", name: p.author || "Pickabuuu Editorial" },
      publisher: {
        "@type": "Organization",
        name: "Pickabuuu",
        logo: { "@type": "ImageObject", url: `${origin}/og-image.jpg` },
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      ...(p.category ? { articleSection: p.category } : {}),
    }).replace(/</g, "\u003c");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${esc(title)}</title>
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${image}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="article">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@pickabuuugifts">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${image}">
  <script type="application/ld+json">${schema}</script>
</head>
<body>
  <article>
    <h1>${esc(title)}</h1>
    <p>${esc(description)}</p>
    ${body}
  </article>
</body>
</html>`;

    res.header("Content-Type", "text/html");
    res.send(html);
  } catch (e) {
    console.error("SEO Render error:", e);
    res.status(500).send("Server Error");
  }
});

// ── Occasions Sitemap ────────────────────────────────────────────────────────
router.get("/sitemap-occasions.xml", async (_req: Request, res: Response) => {
  try {
    const origin = publicOrigin();
    const now = new Date().toISOString();
    const [occasions] = await db.query(`
      SELECT slug FROM occasions WHERE is_active = 1 ORDER BY name ASC
    `);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    for (const o of occasions as any[]) {
      xml += `
  <url>
    <loc>${origin}/occasions/${o.slug}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    }

    xml += `\n</urlset>`;
    res.header("Content-Type", "application/xml");
    res.header("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=60");
    res.send(xml);
  } catch (e) {
    console.error("Occasions sitemap error:", e);
    res.status(500).send("Server Error");
  }
});

// ── SSR Proxy for Occasions ───────────────────────────────────────────────────
router.get("/render/occasions/:slug", async (req: Request, res: Response) => {
  try {
    const rawSlug = (req.params.slug || "").toLowerCase().trim();
    const origin = publicOrigin(req);

    const [occRows] = await db.query(
      `SELECT slug, name FROM occasions WHERE slug = ? OR slug = ? OR slug = REPLACE(?, '_', '-')`,
      [rawSlug, rawSlug.replace(/-/g, "_"), rawSlug]
    );
    const occ = (occRows as any[])[0];

    const occName = occ?.name || rawSlug.replace(/[-_]/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
    const occSlug = occ?.slug || rawSlug;

    // Fetch top active public wishlists for this occasion
    const [listRows] = await db.query(
      `SELECT w.event_name, w.slug, p.name AS owner_name,
              (SELECT COUNT(*) FROM wish_items i WHERE i.wishlist_id = w.id) AS item_count
       FROM wishlists w
       JOIN profiles p ON p.id = w.user_id
       WHERE (w.event_type = ? OR w.event_type = ? OR w.event_type = REPLACE(?, '_', '-'))
         AND w.is_public = 1 AND w.status = 'active'
       ORDER BY w.view_count DESC, w.created_at DESC
       LIMIT 12`,
      [occSlug, occSlug.replace(/-/g, "_"), occSlug]
    );
    const publicLists = (listRows as any[]) || [];

    const title = `Best ${occName} Gift Registry in India | Pickabuuu`;
    const description = `Create a free online ${occName.toLowerCase()} gift registry and wishlist in India. Add gifts from Amazon, Nykaa, or any store, collect cash funds via UPI with 0% platform fees, and eliminate duplicate gifts.`;
    const url = `${origin}/occasions/${rawSlug}`;
    const ogImageUrl = `${origin}/og-image.jpg`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${url}">

  <!-- Open Graph -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:site_name" content="Pickabuuu">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${ogImageUrl}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@pickabuuugifts">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${ogImageUrl}">

  <!-- Schema.org JSON-LD -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "${url}",
        "url": "${url}",
        "name": "${esc(title)}",
        "description": "${esc(description)}"
      },
      {
        "@type": "CollectionPage",
        "name": "${esc(occName)} Gift Registries in India",
        "description": "${esc(description)}",
        "hasPart": [
          ${publicLists.map((pl) => `{
            "@type": "Event",
            "name": "${esc(pl.event_name || pl.owner_name + "'s " + occName)}",
            "url": "${origin}/w/${pl.slug}"
          }`).join(",\n          ")}
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "How do I create a free ${esc(occName.toLowerCase())} gift registry on Pickabuuu?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Sign up for free, choose ${esc(occName)}, and add items from any online store (Amazon, Nykaa, IKEA) or set up a direct UPI cash fund. Share with guests via WhatsApp or QR code."
            }
          },
          {
            "@type": "Question",
            "name": "Is Pickabuuu free for ${esc(occName.toLowerCase())} registries?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes! Pickabuuu is 100% free with zero platform commission on cash gifts and no charges for creating or sharing wishlists."
            }
          }
        ]
      }
    ]
  }
  </script>
</head>
<body>
  <header>
    <h1>Best ${esc(occName)} Gift Registry in India</h1>
    <p>${esc(description)}</p>
  </header>
  <main>
    <section>
      <h2>Why Create a ${esc(occName)} Registry on Pickabuuu?</h2>
      <ul>
        <li><strong>100% Free Forever:</strong> Zero platform fees for creating and sharing registries.</li>
        <li><strong>Zero Duplicate Gifts:</strong> Items are marked as reserved the moment a guest commits.</li>
        <li><strong>Any Store Link & Direct UPI:</strong> Add gifts from Amazon, Nykaa, Myntra, or collect cash funds directly to your UPI.</li>
        <li><strong>Private Delivery Address:</strong> Your shipping address is securely revealed only to guests you approve.</li>
      </ul>
    </section>
    ${publicLists.length > 0 ? `
    <section>
      <h2>Trending ${esc(occName)} Wishlists on Pickabuuu</h2>
      <ul>
        ${publicLists.map((pl) => `<li><a href="${origin}/w/${pl.slug}"><strong>${esc(pl.event_name || pl.owner_name + "'s " + occName)}</strong></a> (${pl.item_count || 0} wishes)</li>`).join("\n        ")}
      </ul>
    </section>` : ""}
  </main>
</body>
</html>`;

    res.header("Content-Type", "text/html; charset=utf-8");
    res.header("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=60");
    res.send(html);
  } catch (e) {
    console.error("Occasion SEO Render error:", e);
    res.status(500).send("Server Error");
  }
});

// ── SSR Proxy for Homepage ──────────────────────────────────────────────────
router.get("/render/home", async (req: Request, res: Response) => {
  try {
    const origin = publicOrigin(req);
    const title = "Pickabuuu — Wish it. Share it. Receive it. | India's Universal Gift Registry";
    const description = "India's all-occasion wishlist registry. Create a free registry for weddings, birthdays, baby showers, or housewarming. Share one link, collect direct UPI cash gifts with 0% platform fee, and eliminate duplicate gifts.";
    const url = `${origin}/`;
    const ogImageUrl = `${origin}/og-image.jpg`;

    let activeOccasions: any[] = [];
    try {
      const [occRows] = await db.query(
        `SELECT slug, name FROM occasions WHERE is_active = 1 ORDER BY name ASC`
      );
      activeOccasions = (occRows as any[]) || [];
    } catch {
      // fallback
    }

    let publicLists: any[] = [];
    try {
      const [listRows] = await db.query(
        `SELECT w.event_name, w.slug, p.name AS owner_name,
                (SELECT COUNT(*) FROM wish_items i WHERE i.wishlist_id = w.id) AS item_count
         FROM wishlists w
         JOIN profiles p ON p.id = w.user_id
         WHERE w.is_public = 1 AND w.status = 'active'
         ORDER BY w.view_count DESC, w.created_at DESC
         LIMIT 6`
      );
      publicLists = (listRows as any[]) || [];
    } catch {
      // fallback
    }

    const schemaGraph = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "name": "Pickabuuu",
          "alternateName": ["Pickabuuu Gift Registry", "Pickabuuu India"],
          "url": origin,
          "logo": `${origin}/Colored_white.png`,
          "description": "India's premier free multi-occasion online gift registry and universal wishlist platform with direct 0% commission UPI cash funds.",
          "foundingLocation": {
            "@type": "Country",
            "name": "India"
          },
          "sameAs": [
            "https://www.instagram.com/pickabuuugifts/",
            "https://x.com/pickabuuugifts",
            "https://www.facebook.com/pickabuuugifts/",
            "https://www.youtube.com/@pickabuuugifts"
          ]
        },
        {
          "@type": "WebSite",
          "name": "Pickabuuu",
          "url": origin,
          "potentialAction": {
            "@type": "SearchAction",
            "target": `${origin}/discover?q={search_term_string}`,
            "query-input": "required name=search_term_string"
          }
        },
        {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "What is Pickabuuu?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Pickabuuu is India's premier multi-occasion universal gift registry. It allows you to create a curated wishlist for weddings, birthdays, baby showers, housewarmings, or anniversaries, share it with family and friends via WhatsApp, and collect direct cash gifts or physical items with zero duplicate gifts."
              }
            },
            {
              "@type": "Question",
              "name": "How much does it cost to use Pickabuuu?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Creating and sharing a wishlist is 100% free for users. You only pay for the gifts you choose to purchase, with 0% platform commission on direct UPI cash contributions."
              }
            },
            {
              "@type": "Question",
              "name": "Can I add gifts from any website?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes, you can add products from any online e-commerce store (Amazon, Flipkart, Nykaa, IKEA, Myntra) or choose from our curated vendor directory."
              }
            },
            {
              "@type": "Question",
              "name": "How do I share my wishlist with friends?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Once created, you receive a unique, shareable link and printable QR code that you can instantly send via WhatsApp, Instagram, or print on invitations."
              }
            },
            {
              "@type": "Question",
              "name": "Will people buy duplicate gifts?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "No, once a gift is claimed by a guest, it is marked as purchased in real-time to prevent duplicates, while keeping the surprise safe for you!"
              }
            }
          ]
        }
      ]
    };

    const schemaJson = JSON.stringify(schemaGraph, null, 2).replace(/</g, "\\u003c");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${url}">

  <!-- Open Graph -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:site_name" content="Pickabuuu">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${ogImageUrl}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@pickabuuugifts">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${ogImageUrl}">

  <!-- Schema.org JSON-LD -->
  <script type="application/ld+json">
${schemaJson}
  </script>
</head>
<body>
  <header>
    <h1>Pickabuuu — India's Premier Online Gift Registry &amp; Universal Wishlist</h1>
    <p>${esc(description)}</p>
  </header>
  <main>
    <section>
      <h2>Why Choose Pickabuuu?</h2>
      <ul>
        <li><strong>Multi-Occasion Household Registry:</strong> Perfect for weddings, baby showers (Seemantham), housewarming (Griha Pravesh), birthdays, and anniversaries.</li>
        <li><strong>Direct UPI Cash Gifts:</strong> 0% platform fee on cash gifts transferred directly to your bank account via UPI.</li>
        <li><strong>Add Gifts from Any Store:</strong> Curate items from Amazon, Flipkart, Nykaa, Myntra, IKEA, or local artisan shops.</li>
        <li><strong>Eliminate Duplicate Gifts:</strong> Real-time reservation locks prevent duplicate purchases.</li>
        <li><strong>Privacy First:</strong> Your shipping address is kept private and only revealed to gifters you approve.</li>
      </ul>
    </section>

    <section>
      <h2>Popular Celebrations &amp; Occasion Registries</h2>
      <ul>
        ${activeOccasions.length > 0 ? activeOccasions.map((o) => `<li><a href="${origin}/occasions/${o.slug}">${esc(o.name)} Gift Registry</a></li>`).join("\n        ") : `
        <li><a href="${origin}/occasions/wedding">Wedding Registry</a></li>
        <li><a href="${origin}/occasions/baby-shower">Baby Shower Registry</a></li>
        <li><a href="${origin}/occasions/housewarming">Housewarming Registry</a></li>
        <li><a href="${origin}/occasions/birthday">Birthday Wishlist</a></li>
        <li><a href="${origin}/occasions/anniversary">Anniversary Registry</a></li>
        `}
        <li><a href="${origin}/discover">Discover All Occasions</a></li>
        <li><a href="${origin}/vendors">Find Verified Vendors</a></li>
        <li><a href="${origin}/gift-registry-guide">Complete Gift Registry Guide</a></li>
        <li><a href="${origin}/blog">Read the Pickabuuu Blog</a></li>
      </ul>
    </section>

    ${publicLists.length > 0 ? `
    <section>
      <h2>Trending Public Wishlists</h2>
      <ul>
        ${publicLists.map((pl) => `<li><a href="${origin}/w/${pl.slug}"><strong>${esc(pl.event_name || pl.owner_name + "'s Wishlist")}</strong></a> (${pl.item_count || 0} items)</li>`).join("\n        ")}
      </ul>
    </section>` : ""}

    <section>
      <h2>Frequently Asked Questions</h2>
      <dl>
        <dt><strong>What is Pickabuuu?</strong></dt>
        <dd>Pickabuuu is India's premier multi-occasion universal gift registry. It allows you to create a curated wishlist for weddings, birthdays, baby showers, housewarmings, or anniversaries, share it with family and friends via WhatsApp, and collect direct cash gifts or physical items with zero duplicate gifts.</dd>
        
        <dt><strong>How much does it cost to use Pickabuuu?</strong></dt>
        <dd>Creating and sharing a wishlist is 100% free for users. You only pay for the gifts you choose to purchase, with 0% platform commission on direct UPI cash contributions.</dd>
        
        <dt><strong>Can I add gifts from any website?</strong></dt>
        <dd>Yes, you can add products from any online e-commerce store (Amazon, Flipkart, Nykaa, IKEA, Myntra) or choose from our curated vendor directory.</dd>
        
        <dt><strong>How do I share my wishlist with friends?</strong></dt>
        <dd>Once created, you receive a unique, shareable link and printable QR code that you can instantly send via WhatsApp, Instagram, or print on invitations.</dd>
        
        <dt><strong>Will people buy duplicate gifts?</strong></dt>
        <dd>No, once a gift is claimed by a guest, it is marked as purchased in real-time to prevent duplicates, while keeping the surprise safe for you!</dd>
      </dl>
    </section>
  </main>
  <footer>
    <p>&copy; ${new Date().getFullYear()} Pickabuuu &mdash; Crafted in India. Free Universal Gift Registry.</p>
  </footer>
</body>
</html>`;

    res.header("Content-Type", "text/html; charset=utf-8");
    res.header("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=60");
    res.send(html);
  } catch (e) {
    console.error("Home SEO Render error:", e);
    res.status(500).send("Server Error");
  }
});

// ── AI Crawler Manifesto (llms.txt) ──────────────────────────────────────────
router.get("/llms.txt", (req: Request, res: Response) => {
  const origin = publicOrigin(req);
  const txt = `# Pickabuuu (https://pickabuuu.com)

> Pickabuuu is India's leading modern, multi-occasion gift registry and wishlist platform. It allows hosts to curate wishlists from any retailer (Amazon, Flipkart, Nykaa, Myntra, IKEA), collect cash/Moi funds via direct UPI with 0% platform commission, and avoid duplicate gifts.

## Core Capabilities
- **Multi-Occasion Household Registry:** Supports weddings, milestone birthdays, baby showers (Seemantham), housewarming (Griha Pravesh), Diwali, naming ceremonies, anniversaries, and personal celebrations.
- **Universal Gift Bookmarking:** Add gifts from any online store or offline boutique with title, image, price, and direct purchasing links.
- **Zero Platform Fees:** 100% free for hosts and gifters. No deductions on direct UPI transfers.
- **Privacy First:** Host delivery addresses are never exposed publicly; addresses are shared only upon explicit host approval for physical gift senders.
- **Real-Time Coordination:** Live Server-Sent Events (SSE) notify hosts when gifts are claimed and allow 1-click gratitude thank-you notes.

## Key Links & Resources
- Homepage: ${origin}/
- Discover Registries: ${origin}/discover
- Occasion Registries: ${origin}/occasions/wedding, ${origin}/occasions/birthday, ${origin}/occasions/baby_shower, ${origin}/occasions/housewarming
- Gift Registry Guide: ${origin}/gift-registry-guide
- Vendors Directory: ${origin}/vendors
- Blog: ${origin}/blog
- XML Sitemap: ${origin}/api/sitemap.xml
`;
  res.header("Content-Type", "text/plain; charset=utf-8");
  res.header("Cache-Control", "public, s-maxage=86400");
  res.send(txt);
});

export default router;
