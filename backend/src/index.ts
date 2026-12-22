import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import cron from "node-cron";
import path from "path";
// Load .env from the backend root regardless of the launch directory.
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

import authRoutes from "./routes/auth";
import usersRoutes from "./routes/users";
import wishlistRoutes from "./routes/wishlists";
import wishItemRoutes from "./routes/wishItems";
import commitmentRoutes from "./routes/commitments";
import profileRoutes from "./routes/profiles";
import pageViewRoutes from "./routes/pageViews";
import cheerRoutes from "./routes/cheers";
import passcodeRoutes from "./routes/passcode";
import tokenRoutes from "./routes/tokens";
import addressRoutes from "./routes/address";
import blocklistRoutes from "./routes/blocklist";
import productRoutes from "./routes/products";
import analyticsRoutes from "./routes/analytics";
import giftSuggestRoutes from "./routes/giftSuggest";
import linkPreviewRoutes from "./routes/linkPreview";
import uploadRoutes from "./routes/upload";
import coHostRoutes from "./routes/cohosts";
import adminRoutes from "./routes/admin";
import creditsRoutes from "./routes/credits";
import vendorRoutes from "./routes/vendors";
import { vendorAuthRouter, vendorPortalRouter } from "./routes/vendorPortal";
import planRoutes from "./routes/plans";
import notificationRoutes from "./routes/notifications";
import reviewRoutes from "./routes/reviews";
import blogRoutes from "./routes/blog";
import jobRoutes from "./routes/jobs";

import occasionRoutes from "./routes/occasions";
import discoverRoutes from "./routes/discover";
import seoRoutes from "./routes/seo";
import db from "./db";
import { sendClosingReminderEmail, sendGifterEventReminderEmail, sendCustomGifterReminderEmail } from "./utils/email";
import { initNotificationBus } from "./utils/sse";
import { createNotification } from "./utils/notify";
import { getSetting } from "./utils/settings";
import { autoMigrate } from "./migrate";
import { calculateTrendingScores } from "./workers/trendingWorker";

const app = express();
const PORT = Number(process.env.PORT) || 4000;

// Behind the host Apache reverse proxy: trust the first proxy so req.ip reflects
// the real client (X-Forwarded-For) and express-rate-limit works correctly.
app.set("trust proxy", 1);

const isProd = process.env.NODE_ENV === "production";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:8080";
// The admin console runs on its own subdomain and calls the same API, so its
// origin must be allowed too. Defaults to the admin.* of FRONTEND_URL.
const ADMIN_URL = process.env.ADMIN_URL || FRONTEND_URL.replace(/:\/\//, "://admin.");
// Visitors can reach the site on either the apex or the www host, and the browser
// sends whichever one they're on as the Origin. Allowing only FRONTEND_URL meant
// requests from www were rejected — surfacing as a 500 (e.g. Google sign-in).
const WWW_URL = FRONTEND_URL.replace(/^(https?:\/\/)(?!www\.)/, "$1www.");

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    // Local dev origins: localhost, 127.0.0.1, and any *.localhost subdomain
    // (e.g. admin.localhost) — any port, http or https.
    if (/^https?:\/\/([a-z0-9-]+\.)*(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
    if (origin === FRONTEND_URL || origin === ADMIN_URL || origin === WWW_URL) return cb(null, true);
    // Allow any private-LAN origin during local dev (phone/other device on the
    // same network hitting the dev server via 192.168.x / 10.x / 172.16-31.x).
    if (/^https?:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(origin))
      return cb(null, true);
    console.warn(`[cors] blocked origin: ${origin}  (FRONTEND_URL=${FRONTEND_URL}, ADMIN_URL=${ADMIN_URL})`);
    cb(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use((_req, res, next) => {
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  next();
});

const skipLocalAndDev = (req: any) => {
  const ip = req.ip || req.socket?.remoteAddress || "";
  if (ip.includes("127.0.0.1") || ip.includes("::1") || ip.startsWith("192.168.") || ip.startsWith("10.") || ip === "localhost") {
    return true;
  }
  return false;
};

// Rate limiting on auth routes
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false, skip: skipLocalAndDev, message: { error: "Too many attempts. Please try again later." } });
const forgotLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, skip: skipLocalAndDev, message: { error: "Too many reset requests. Please try again in an hour." } });
const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false, skipFailedRequests: true, skip: skipLocalAndDev, message: { error: "Too many registrations from this IP." } });
const resendLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, skip: skipLocalAndDev, message: { error: "Too many verification email requests. Please try again later." } });
const vendorRegisterLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 15, standardHeaders: true, legacyHeaders: false, skipFailedRequests: true, skip: skipLocalAndDev, message: { error: "Too many vendor registrations from this IP. Please try again later." } });
const vendorLoginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false, skip: skipLocalAndDev, message: { error: "Too many vendor login attempts. Please try again later." } });
const vendorForgotLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, skip: skipLocalAndDev, message: { error: "Too many vendor reset requests. Please try again in an hour." } });

const adminLoginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 15, standardHeaders: true, legacyHeaders: false, skip: skipLocalAndDev, message: { error: "Too many admin login attempts. Please try again later." } });

// Global safety rate limiter for general API routes (protects against DDoS / aggressive scrapers)
const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "production" ? 5000 : 50000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for local dev/testing IPs, health check, and SSE streams
    if (skipLocalAndDev(req)) return true;
    if (req.path === "/health" || req.path.startsWith("/sse/")) return true;
    return false;
  },
  message: { error: "Too many requests. Please try again shortly." },
});

// Serve uploaded images as static files
app.use("/uploads", express.static(process.env.UPLOAD_DIR || "./uploads"));

// ── Maintenance Mode Middleware ─────────────────────────────────────────────
app.use(async (req, res, next) => {
  if (req.path.startsWith("/api/")) {
    const isMaintenance = await getSetting('maintenance_mode', false);
    if (isMaintenance) {
      // Allow auth and admin routes so admins can still login and turn it off!
      if (!req.path.startsWith("/api/auth") && !req.path.startsWith("/api/admin")) {
        return res.status(503).json({ error: "The platform is currently undergoing maintenance. Please try again later." });
      }
    }
  }
  next();
});

// AI Crawler Hit Logger Middleware
app.use((req, _res, next) => {
  const ua = req.headers["user-agent"] || "";
  if (/GPTBot|ClaudeBot|PerplexityBot|Google-Extended|CCBot|Bytespider/i.test(ua)) {
    console.log(`[AI-CRAWLER-HIT] ${new Date().toISOString()} | Agent: ${ua} | Path: ${req.originalUrl || req.url}`);
  }
  next();
});

// Global API Rate Limiting (All /api endpoints)
app.use("/api", globalApiLimiter);

// Routes — auth routes have stricter rate limiters applied at the router level below
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth/register", registerLimiter);
app.use("/api/auth/forgot-password", forgotLimiter);
app.use("/api/auth/resend-verification", resendLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/wishlists", wishlistRoutes);
app.use("/api/wish-items", wishItemRoutes);
app.use("/api/commitments", commitmentRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/page-views", pageViewRoutes);
app.use("/api/cheers", cheerRoutes);
app.use("/api/passcode", passcodeRoutes);
app.use("/api/tokens", tokenRoutes);
app.use("/api/address", addressRoutes);
app.use("/api/blocklist", blocklistRoutes);
app.use("/api/cohosts", coHostRoutes);
app.use("/api/products", productRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/gift-suggest", giftSuggestRoutes);
app.use("/api/link-preview", linkPreviewRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/admin/auth/login", adminLoginLimiter);
app.use("/api/admin", adminRoutes);
app.use("/api/credits", creditsRoutes);
app.use("/api/vendors/register", vendorRegisterLimiter);
app.use("/api/vendor-auth/login", vendorLoginLimiter);
app.use("/api/vendor-auth/forgot-password", vendorForgotLimiter);
app.use("/api/vendor-auth/reset-password", vendorForgotLimiter);
app.use("/api/vendor-auth", vendorAuthRouter);
app.use("/api/vendor", vendorPortalRouter);
app.use("/api/vendors", vendorRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/blog", blogRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/occasions", occasionRoutes);
app.use("/api/discover", discoverRoutes);
app.use("/api", seoRoutes); // Not /api/seo because we want /api/sitemap.xml to be easy, wait the frontend could reverse proxy /sitemap.xml to /api/sitemap.xml
app.use("/api/seo", seoRoutes); // Supports Apache rewrite rule to /api/seo/render/...

app.get("/api/health", (_req, res) => res.json({ status: "ok", ts: new Date() }));

// Closing-date reminder (7 days and 1 day before closing) — runs every day at 9 AM IST (3:30 AM UTC)
cron.schedule("30 3 * * *", async () => {
  try {
    const [rows] = await db.query(
      `SELECT w.id, w.user_id, w.event_name, w.event_type, w.slug, w.closing_date,
              w.reminder_7d_sent, w.reminder_1d_sent,
              p.email AS owner_email, p.name AS owner_name,
              COUNT(c.id) AS commitment_count,
              DATEDIFF(w.closing_date, NOW()) AS days_left
       FROM wishlists w
       JOIN profiles p ON p.id = w.user_id
       LEFT JOIN commitments c ON c.wishlist_id = w.id
       WHERE w.status = 'active'
         AND (
           (DATEDIFF(w.closing_date, NOW()) <= 7 AND DATEDIFF(w.closing_date, NOW()) > 1 AND w.reminder_7d_sent = 0) OR
           (DATEDIFF(w.closing_date, NOW()) <= 1 AND w.reminder_1d_sent = 0)
         )
       GROUP BY w.id`
    );
    for (const wl of rows as any[]) {
      const title = wl.event_name || wl.event_type;
      const is1Day = wl.days_left <= 1;

      await sendClosingReminderEmail({
        ownerEmail: wl.owner_email,
        ownerName: wl.owner_name || "there",
        wishlistTitle: title,
        wishlistSlug: wl.slug,
        closingDate: wl.closing_date,
        commitmentCount: Number(wl.commitment_count),
      }).catch(() => {});

      createNotification({
        userId: wl.user_id,
        type: "closing_soon",
        title: `"${title}" closes in ${is1Day ? "1 day" : "7 days"}`,
        body: "Share your list with anyone who hasn't seen it yet.",
        link: `/dashboard/list/${wl.id}`,
        entityId: wl.id,
      });

      if (is1Day) {
        await db.query("UPDATE wishlists SET reminder_1d_sent = 1 WHERE id = ?", [wl.id]);
      } else {
        await db.query("UPDATE wishlists SET reminder_7d_sent = 1 WHERE id = ?", [wl.id]);
      }
    }
  } catch (e) {
    console.error("Closing reminder cron error:", e);
  }
});

// Event reminder to gifters — runs every day at 9:30 AM IST (4:00 AM UTC)
cron.schedule("0 4 * * *", async () => {
  try {
    const [wishlists] = await db.query(
      `SELECT id, event_name, event_type, slug, event_date
       FROM wishlists
       WHERE status = 'active'
         AND DATE(event_date) = DATE(DATE_ADD(NOW(), INTERVAL 7 DAY))`
    );

    for (const wl of wishlists as any[]) {
      const title = wl.event_name || wl.event_type;
      
      const [commitments] = await db.query(
        `SELECT DISTINCT gifter_email, gifter_name 
         FROM commitments 
         WHERE wishlist_id = ?`,
        [wl.id]
      );

      for (const c of commitments as any[]) {
        await sendGifterEventReminderEmail({
          gifterEmail: c.gifter_email,
          gifterName: c.gifter_name,
          wishlistTitle: title,
          wishlistSlug: wl.slug,
          eventDate: wl.event_date,
        }).catch(() => {});
      }
    }
  } catch (e) {
    console.error("Gifter event reminder cron error:", e);
  }
});


// Public Discovery Trending Recompute — runs every 5 minutes
cron.schedule("*/5 * * * *", async () => {
  await calculateTrendingScores();
});

// Custom gifter reminder — runs every hour
cron.schedule("0 * * * *", async () => {
  try {
    const [commits] = await db.query(
      `SELECT c.id, c.gifter_email, c.gifter_name, wi.name AS item_name,
              w.event_name, w.event_type, w.slug, w.event_date
       FROM commitments c
       JOIN wishlists w ON w.id = c.wishlist_id
       JOIN wish_items wi ON wi.id = c.wish_item_id
       WHERE c.custom_reminder_date <= NOW() 
         AND c.custom_reminder_sent = 0`
    );

    for (const c of commits as any[]) {
      const title = c.event_name || c.event_type;
      await sendCustomGifterReminderEmail({
        gifterEmail: c.gifter_email,
        gifterName: c.gifter_name,
        wishlistTitle: title,
        wishlistSlug: c.slug,
        itemName: c.item_name,
      }).catch(() => {});

      await db.query("UPDATE commitments SET custom_reminder_sent = 1 WHERE id = ?", [c.id]);
    }
  } catch (e) {
    console.error("Custom gifter reminder cron error:", e);
  }
});

// ── Phase 4: Milestone Notifications ────────────────────────────────────────
// Runs daily at 10:00 AM IST (4:30 AM UTC)
const VIEW_MILESTONES = [100, 500, 1000, 5000];
cron.schedule("30 4 * * *", async () => {
  try {
    console.log("[Cron] Running milestone notifications...");

    // 1. View milestones
    const [publicWishlists] = await db.query(`
      SELECT w.id, w.user_id, w.event_name, w.event_type, w.slug, w.view_count,
             w.milestone_views_sent, w.milestone_first_gift_sent, w.gifted_count,
             w.published_at, w.last_still_public_reminder, w.event_date
      FROM wishlists w
      WHERE w.is_public = 1 AND w.status = 'active'
    `);

    for (const w of publicWishlists as any[]) {
      const title = w.event_name || w.event_type;
      let sentMilestones: number[] = [];
      try {
        sentMilestones = typeof w.milestone_views_sent === 'string'
          ? JSON.parse(w.milestone_views_sent || '[]')
          : (w.milestone_views_sent || []);
      } catch { sentMilestones = []; }

      // Check view milestones
      for (const milestone of VIEW_MILESTONES) {
        if (w.view_count >= milestone && !sentMilestones.includes(milestone)) {
          createNotification({
            userId: w.user_id,
            type: "milestone",
            title: `🎉 "${title}" just hit ${milestone.toLocaleString()} views!`,
            body: milestone >= 1000
              ? "Your wishlist is getting serious attention. Share it even more!"
              : "People are discovering your wishlist. Keep sharing!",
            link: `/dashboard/list/${w.id}`,
            entityId: w.id,
          });
          sentMilestones.push(milestone);
          await db.query(
            "UPDATE wishlists SET milestone_views_sent = ? WHERE id = ?",
            [JSON.stringify(sentMilestones), w.id]
          );
        }
      }

      // Check first gift committed after publish
      if (w.gifted_count > 0 && !w.milestone_first_gift_sent) {
        createNotification({
          userId: w.user_id,
          type: "milestone",
          title: `🎁 First gift committed on "${title}"!`,
          body: "Someone has committed to gifting from your public wishlist. The magic is working!",
          link: `/dashboard/list/${w.id}`,
          entityId: w.id,
        });
        await db.query(
          "UPDATE wishlists SET milestone_first_gift_sent = 1 WHERE id = ?",
          [w.id]
        );
      }

      // Quarterly "still public?" reminder
      if (w.published_at) {
        const lastReminder = w.last_still_public_reminder ? new Date(w.last_still_public_reminder) : new Date(w.published_at);
        const daysSinceReminder = (Date.now() - lastReminder.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceReminder >= 90) {
          createNotification({
            userId: w.user_id,
            type: "reminder",
            title: `Is "${title}" still meant to be public?`,
            body: "It's been a while since you published this wishlist. You can flip it private anytime from Settings.",
            link: `/dashboard/list/${w.id}`,
            entityId: w.id,
          });
          await db.query(
            "UPDATE wishlists SET last_still_public_reminder = NOW() WHERE id = ?",
            [w.id]
          );
        }
      }

      // Event date passed > 30 days — suggest archive
      if (w.event_date) {
        const daysSinceEvent = (Date.now() - new Date(w.event_date).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceEvent > 30 && daysSinceEvent < 35) {
          createNotification({
            userId: w.user_id,
            type: "reminder",
            title: `"${title}" — time to archive?`,
            body: "Your event date has passed. Consider flipping your wishlist to private or archiving it.",
            link: `/dashboard/list/${w.id}`,
            entityId: w.id,
          });
        }
      }
    }

    // 2. Trending milestone — check top 50
    const [trendingTop] = await db.query(`
      SELECT t.wishlist_id, w.user_id, w.event_name, w.event_type, w.milestone_trending_sent
      FROM trending_scores t
      JOIN wishlists w ON t.wishlist_id = w.id
      WHERE w.is_public = 1 AND w.status = 'active'
      ORDER BY t.score DESC
      LIMIT 50
    `);

    for (const tw of trendingTop as any[]) {
      if (!tw.milestone_trending_sent) {
        const title = tw.event_name || tw.event_type;
        createNotification({
          userId: tw.user_id,
          type: "milestone",
          title: `🔥 "${title}" is trending!`,
          body: "Your wishlist has made it to the top 50 trending wishlists on Pickabuuu!",
          link: `/dashboard/list/${tw.wishlist_id}`,
          entityId: tw.wishlist_id,
        });
        await db.query(
          "UPDATE wishlists SET milestone_trending_sent = 1 WHERE id = ?",
          [tw.wishlist_id]
        );
      }
    }

    console.log("[Cron] Milestone notifications complete.");
  } catch (e) {
    console.error("[Cron] Milestone notifications error:", e);
  }
});

// Serve robots.txt at root for SEO crawlers
app.get("/robots.txt", (_req, res) => {
  const origin = process.env.FRONTEND_URL || "https://pickabuuu.com";
  res.header("Content-Type", "text/plain");
  res.header("Cache-Control", "public, s-maxage=86400");
  res.send(`User-agent: *
Allow: /
Disallow: /account/
Disallow: /api/
Disallow: /w/*/edit
Disallow: /internal/
Disallow: /admin/
Disallow: /dashboard/
Disallow: /profile
Disallow: /vendor/dashboard
Disallow: /vendor/my-profile

Sitemap: ${origin}/api/sitemap.xml
Sitemap: ${origin}/api/sitemap-occasions.xml
`);
});

// Serve llms.txt at root for AI crawlers (GPTBot, ClaudeBot, Perplexity)
app.get("/llms.txt", (_req, res) => {
  const origin = process.env.FRONTEND_URL || "https://pickabuuu.com";
  res.header("Content-Type", "text/plain; charset=utf-8");
  res.header("Cache-Control", "public, s-maxage=86400");
  res.send(`# Pickabuuu (https://pickabuuu.com)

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
`);
});

app.listen(PORT, () => {
  console.log(`Pickabuuu API running on port ${PORT}`);
  autoMigrate().then(() => console.log("Auto-migrations checked."));
  initNotificationBus();
});

export default app;
