// Vendor portal: passwordless login (magic link) + the vendor's own dashboard
// data (their leads + self-service profile). Vendors are the `vendors` rows;
// their contact_email is their login identity. No password stored.
import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import db from "../db";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import Razorpay from "razorpay";
import { ok, badRequest, serverError } from "../utils/response";
import { sendEmail, sendVendorLoginLink } from "../utils/email";
import { sendWhatsApp } from "../utils/whatsapp";
import { getSetting } from "../utils/settings";
import { signVendorMagic, signVendorSession, requireVendor } from "../middleware/vendorAuth";
import { upload as uploadMiddleware } from "../middleware/upload";

// Mask a buyer name on locked leads: "Harish Kumar" → "H••••• K•••••".
function maskName(name?: string | null): string {
  if (!name) return "New lead";
  return name.trim().split(/\s+/).map((w) => (w[0] ?? "") + "•".repeat(Math.max(1, w.length - 1))).join(" ");
}

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:8080";
const SERVER_URL_ADMIN = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 4000}`;

function deleteOrphanedImage(url?: string | null) {
  if (!url) return;
  try {
    const parts = url.split("/");
    const filename = parts[parts.length - 1];
    if (filename) {
      const filepath = path.join(process.env.UPLOAD_DIR || "./uploads", filename);
      if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
    }
  } catch (err) {
    console.error("Failed to delete orphaned image:", err);
  }
}

// ── Auth (public) ────────────────────────────────────────────────────────────
export const vendorAuthRouter = Router();

import bcrypt from "bcryptjs";

// POST /api/vendor-auth/login  { email, password }
vendorAuthRouter.post("/login", async (req: Request, res: Response) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  
  if (!email || !password) return badRequest(res, "Email and password are required.");
  
  try {
    const [rows] = await db.query(
      "SELECT id, password_hash FROM vendors WHERE LOWER(contact_email) = ? AND is_active = 1 AND deleted_at IS NULL ORDER BY id DESC LIMIT 1",
      [email]
    );
    const v = (rows as any[])[0];
    if (!v) return badRequest(res, "Invalid email or password.");
    
    if (!v.password_hash) {
      return badRequest(res, "This account was created without a password. Please contact support.");
    }
    
    const isValid = await bcrypt.compare(password, v.password_hash);
    if (!isValid) return badRequest(res, "Invalid email or password.");
    
    return ok(res, { token: signVendorSession(v.id) });
  } catch (e) { return serverError(res, e); }
});

// POST /api/vendor-auth/forgot-password
vendorAuthRouter.post("/forgot-password", async (req: Request, res: Response) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  if (!email) return badRequest(res, "Email is required.");
  try {
    const [rows] = await db.query(
      "SELECT id, contact_email, whatsapp_number FROM vendors WHERE LOWER(contact_email) = ? AND is_active = 1 AND deleted_at IS NULL",
      [email]
    );
    const v = (rows as any[])[0];
    if (!v) return badRequest(res, "Vendor not found.");
    
    return ok(res, { 
      email: v.contact_email,
      whatsapp: v.whatsapp_number
    });
  } catch (e) { return serverError(res, e); }
});

// POST /api/vendor-auth/send-otp
vendorAuthRouter.post("/send-otp", async (req: Request, res: Response) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const method = String(req.body?.method ?? "");
  if (!email || !["email", "whatsapp"].includes(method)) return badRequest(res, "Invalid request.");
  try {
    const [rows] = await db.query(
      "SELECT id, contact_email, whatsapp_number FROM vendors WHERE LOWER(contact_email) = ? AND is_active = 1 AND deleted_at IS NULL",
      [email]
    );
    const v = (rows as any[])[0];
    if (!v) return badRequest(res, "Vendor not found.");

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins
    
    await db.query("UPDATE vendors SET reset_otp = ?, reset_otp_expires = ? WHERE id = ?", [otp, expires, v.id]);

    if (method === "email") {
      await sendEmail({
        to: v.contact_email,
        subject: "Your Pickabuuu Password Reset OTP",
        html: `Your OTP for password reset is: <b>${otp}</b>. It is valid for 10 minutes.`,
        type: "essential"
      });
    } else if (method === "whatsapp") {
      if (v.whatsapp_number) {
        await sendWhatsApp(v.whatsapp_number, `Your Pickabuuu Password Reset OTP is: ${otp}`);
      }
    }
    
    return ok(res, { message: "OTP sent successfully." });
  } catch (e) { return serverError(res, e); }
});

// POST /api/vendor-auth/reset-password
vendorAuthRouter.post("/reset-password", async (req: Request, res: Response) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const otp = String(req.body?.otp ?? "").trim();
  const newPassword = String(req.body?.newPassword ?? "");
  
  if (!email || !otp || newPassword.length < 8) return badRequest(res, "Invalid request. Password must be at least 8 characters.");
  
  try {
    const [rows] = await db.query(
      "SELECT id, reset_otp, reset_otp_expires FROM vendors WHERE LOWER(contact_email) = ? AND is_active = 1 AND deleted_at IS NULL",
      [email]
    );
    const v = (rows as any[])[0];
    if (!v) return badRequest(res, "Vendor not found.");
    
    if (v.reset_otp !== otp) return badRequest(res, "Invalid OTP.");
    if (new Date() > new Date(v.reset_otp_expires)) return badRequest(res, "OTP has expired.");
    
    const hash = await bcrypt.hash(newPassword, 10);
    await db.query("UPDATE vendors SET password_hash = ?, reset_otp = NULL, reset_otp_expires = NULL WHERE id = ?", [hash, v.id]);
    
    return ok(res, { token: signVendorSession(v.id) });
  } catch (e) { return serverError(res, e); }
});

// GET /api/vendor-auth/me
vendorAuthRouter.get("/me", requireVendor, async (req: Request, res: Response) => {
  try {
    const freeLeadsQuota = await getSetting('vendor_free_leads_quota', 10);
    const subPrice = await getSetting('vendor_subscription_base_price_paise', 199900);
    const [rows] = await db.query(
      `SELECT id, slug, business_name, category, subcategory, city, areas_served, about,
              banner_url, website_url, whatsapp_number, instagram_url,
              is_verified, is_featured, is_active, total_leads, profile_views, gallery_urls, accepting_leads, unavailable_dates,
              subscription_active, subscription_end_date, trial_used, created_at
       FROM vendors WHERE id = ?`,
      [req.vendorId]
    );
    const v = (rows as any[])[0] ?? null;
    if (v) {
      const [leadsRows] = await db.query(`SELECT COUNT(*) as count FROM vendor_leads WHERE vendor_id = ?`, [req.vendorId]);
      v.free_leads_used = (leadsRows as any[])[0]?.count || 0;
      v.free_leads_quota = Number(freeLeadsQuota);
      v.subscription_base_price_paise = Number(subPrice);
    }
    return ok(res, v);
  } catch (e) { return serverError(res, e); }
});

// ── Dashboard data (protected) ───────────────────────────────────────────────
export const vendorPortalRouter = Router();
vendorPortalRouter.use(requireVendor);

// GET /api/vendor/leads — leads outside the free quota are MASKED unless the
// vendor has an active subscription.
vendorPortalRouter.get("/leads", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const [rows] = await db.query(
      `SELECT id, user_name, user_phone, user_email, message, event_type, event_date, end_date,
              price_paise, status, unlocked_at, created_at
       FROM vendor_leads WHERE vendor_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [req.vendorId, limit + 1, offset]
    );

    const allRows = rows as any[];
    const hasMore = allRows.length > limit;
    const rowsToReturn = hasMore ? allRows.slice(0, limit) : allRows;

    const freeLeadsQuota = Number(await getSetting("vendor_free_leads_quota", 10));
    const [allLeadsRows] = await db.query(
      `SELECT id FROM vendor_leads WHERE vendor_id = ? ORDER BY created_at ASC`,
      [req.vendorId]
    );
    const allLeadIds = (allLeadsRows as any[]).map(r => r.id);
    const freeLeadIds = new Set(allLeadIds.slice(0, freeLeadsQuota));

    const [vRows] = await db.query("SELECT subscription_active FROM vendors WHERE id = ?", [req.vendorId]);
    const vInfo = (vRows as any[])[0] || {};
    const isActive = vInfo.subscription_active === 1;

    const leads = rowsToReturn.map((l) => {
      const isFree = freeLeadIds.has(l.id);
      if (isActive || isFree) return { ...l, status: "unlocked" };
      return {
        id: l.id,
        status: "locked",
        price_paise: 0,
        name_masked: maskName(l.user_name),
        event_type: l.event_type,
        event_date: l.event_date,
        end_date: l.end_date,
        has_message: !!l.message,
        created_at: l.created_at,
      };
    });
    return ok(res, { leads, hasMore, total_leads_received: allLeadIds.length, free_leads_quota: freeLeadsQuota });
  } catch (e) { return serverError(res, e); }
});

// ── Subscription ─────────────────────────────────────────────────────────────

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_dummy",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "dummy_secret",
});

// POST /api/vendor/subscription/create-order
vendorPortalRouter.post("/subscription/create-order", async (req: Request, res: Response) => {
  try {
    const basePrice = await getSetting('vendor_subscription_base_price_paise', 29900);
    const amount_paise = Math.round(Number(basePrice) * 1.18); // Base + 18% GST
    const options = {
      amount: amount_paise,
      currency: "INR",
      receipt: `sub_${req.vendorId}_${Date.now()}`,
    };
    const order = await razorpay.orders.create(options);
    
    // Log the subscription order
    await db.query(
      `INSERT INTO vendor_subscriptions (vendor_id, razorpay_order_id, amount_paise) VALUES (?, ?, ?)`,
      [req.vendorId, order.id, amount_paise]
    );

    return ok(res, order);
  } catch (e) {
    console.error("Razorpay error:", e);
    return serverError(res, e);
  }
});

// POST /api/vendor/subscription/verify-payment
vendorPortalRouter.post("/subscription/verify-payment", async (req: Request, res: Response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return badRequest(res, "Missing payment details");
  }

  try {
    const secret = process.env.RAZORPAY_KEY_SECRET || "dummy_secret";
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto.createHmac("sha256", secret).update(body).digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return badRequest(res, "Invalid payment signature");
    }

    // Update the subscription order
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 365); // Add 365 days (Yearly)

    await db.query(
      `UPDATE vendor_subscriptions SET razorpay_payment_id = ?, start_date = CURRENT_TIMESTAMP, end_date = ? WHERE razorpay_order_id = ?`,
      [razorpay_payment_id, endDate, razorpay_order_id]
    );

    // Activate the vendor's subscription
    await db.query(
      `UPDATE vendors SET subscription_active = 1, subscription_end_date = ? WHERE id = ?`,
      [endDate, req.vendorId]
    );

    return ok(res, { success: true });
  } catch (e) {
    return serverError(res, e);
  }
});

// PUT /api/vendor/me  — vendor edits their own profile fields
vendorPortalRouter.put("/me", async (req: Request, res: Response) => {
  const allowed = ["about", "website_url", "whatsapp_number", "instagram_url", "areas_served", "subcategory", "accepting_leads", "unavailable_dates", "gallery_urls"];
  const fields: Record<string, any> = {};
  for (const k of allowed) {
    if (req.body?.[k] !== undefined) {
      if (k === "accepting_leads") {
        fields[k] = Boolean(req.body[k]);
      } else {
        const val = String(req.body[k] ?? "").trim().slice(0, 2000);
        fields[k] = val || null;
      }
    }
  }
  const keys = Object.keys(fields);
  if (!keys.length) return ok(res, { updated: false });
  try {
    const sets = keys.map((k) => `${k} = ?`).join(", ");
    
    // If gallery_urls is being updated, we need to find deleted URLs and clean them up
    if (fields.gallery_urls !== undefined) {
      const [oldRows] = await db.query("SELECT gallery_urls FROM vendors WHERE id = ?", [req.vendorId]);
      const oldJson = (oldRows as any[])[0]?.gallery_urls;
      if (oldJson) {
        try {
          const oldUrls = JSON.parse(oldJson) as string[];
          const newUrls = fields.gallery_urls ? JSON.parse(fields.gallery_urls) as string[] : [];
          const deleted = oldUrls.filter(u => !newUrls.includes(u));
          deleted.forEach(deleteOrphanedImage);
        } catch (e) {}
      }
    }

    await db.query(`UPDATE vendors SET ${sets} WHERE id = ?`, [...keys.map((k) => fields[k]), req.vendorId]);
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/vendor/me/password
vendorPortalRouter.put("/me/password", async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 8) return badRequest(res, "Password must be at least 8 characters.");
  try {
    const [rows] = await db.query("SELECT password_hash FROM vendors WHERE id = ?", [req.vendorId]);
    const v = (rows as any[])[0];
    if (!v) return badRequest(res, "Vendor not found.");
    
    const isValid = await bcrypt.compare(currentPassword, v.password_hash || "");
    if (!isValid) return badRequest(res, "Incorrect current password.");

    const hash = await bcrypt.hash(newPassword, 10);
    await db.query("UPDATE vendors SET password_hash = ? WHERE id = ?", [hash, req.vendorId]);
    return ok(res, { message: "Password updated successfully." });
  } catch (e) { return serverError(res, e); }
});

// POST /api/vendor/me/check-password
vendorPortalRouter.post("/me/check-password", async (req: Request, res: Response) => {
  const { password } = req.body;
  if (!password) return ok(res, { correct: false });
  try {
    const [rows] = await db.query("SELECT password_hash FROM vendors WHERE id = ?", [req.vendorId]);
    const v = (rows as any[])[0];
    if (!v || !v.password_hash) return ok(res, { correct: false });
    
    const isValid = await bcrypt.compare(password, v.password_hash);
    return ok(res, { correct: isValid });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/vendor/me/upload
vendorPortalRouter.put("/me/upload", uploadMiddleware.fields([{ name: "banner", maxCount: 1 }, { name: "gallery", maxCount: 6 }]), async (req: Request, res: Response) => {
  try {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    let updates: string[] = [];
    let values: any[] = [];

    if (files.banner?.[0]) {
      const [rows] = await db.query("SELECT banner_url FROM vendors WHERE id = ?", [req.vendorId]);
      const oldBanner = (rows as any[])[0]?.banner_url;
      if (oldBanner) deleteOrphanedImage(oldBanner);

      updates.push("banner_url = ?");
      values.push(`${SERVER_URL_ADMIN}/uploads/${files.banner[0].filename}`);
    }

    if (files.gallery && files.gallery.length > 0) {
      const [rows] = await db.query("SELECT gallery_urls FROM vendors WHERE id = ?", [req.vendorId]);
      const currentGalleryJson = (rows as any[])[0]?.gallery_urls;
      let existingUrls: string[] = [];
      try { existingUrls = currentGalleryJson ? JSON.parse(currentGalleryJson) : []; } catch (e) {}

      const newUrls = files.gallery.map(f => `${SERVER_URL_ADMIN}/uploads/${f.filename}`);
      const combinedUrls = [...existingUrls, ...newUrls];
      
      // Keep only last 10, delete pushed out ones
      const toKeep = combinedUrls.slice(0, 10);
      const toDelete = combinedUrls.slice(10);
      toDelete.forEach(deleteOrphanedImage);

      updates.push("gallery_urls = ?");
      values.push(JSON.stringify(toKeep));
    }

    if (updates.length > 0) {
      values.push(req.vendorId);
      await db.query(`UPDATE vendors SET ${updates.join(", ")} WHERE id = ?`, values);
    }

    return ok(res, { message: "Media updated successfully" });
  } catch (e) { return serverError(res, e); }
});

// GET /api/vendor/bookings
vendorPortalRouter.get("/bookings", async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT b.id, b.event_date, b.end_date, b.event_time, b.event_type, b.message, b.status, b.created_at,
              p.name as user_name, p.email as user_email, p.phone as user_phone
       FROM vendor_bookings b
       JOIN profiles p ON p.id = b.user_id
       WHERE b.vendor_id = ? ORDER BY b.created_at DESC LIMIT 300`,
      [req.vendorId]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// POST /api/vendor/bookings/:id/accept
vendorPortalRouter.post("/bookings/:id/accept", async (req: Request, res: Response) => {
  const bookingId = Number(req.params.id);
  if (!Number.isInteger(bookingId)) return badRequest(res, "Invalid booking");
  try {
    const [update] = await db.query(
      `UPDATE vendor_bookings SET status = 'accepted' WHERE id = ? AND vendor_id = ?`,
      [bookingId, req.vendorId]
    );
    if ((update as any).affectedRows === 0) return badRequest(res, "Booking not found or not authorized");
    
    // Notify user here if needed (via email/whatsapp) - skipping complex notification for now
    
    return ok(res, { success: true, message: "Booking accepted" });
  } catch (e) { return serverError(res, e); }
});

// POST /api/vendor/bookings/:id/reject
vendorPortalRouter.post("/bookings/:id/reject", async (req: Request, res: Response) => {
  const bookingId = Number(req.params.id);
  if (!Number.isInteger(bookingId)) return badRequest(res, "Invalid booking");
  try {
    const [update] = await db.query(
      `UPDATE vendor_bookings SET status = 'rejected' WHERE id = ? AND vendor_id = ?`,
      [bookingId, req.vendorId]
    );
    if ((update as any).affectedRows === 0) return badRequest(res, "Booking not found or not authorized");
    
    return ok(res, { success: true, message: "Booking rejected" });
  } catch (e) { return serverError(res, e); }
});

// GET /api/vendor/notifications
vendorPortalRouter.get("/notifications", async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT * FROM vendor_notifications WHERE vendor_id = ? ORDER BY created_at DESC LIMIT 50`,
      [req.vendorId]
    );
    return ok(res, { notifications: rows });
  } catch (e) { return serverError(res, e); }
});

// POST /api/vendor/notifications/read
vendorPortalRouter.post("/notifications/read", async (req: Request, res: Response) => {
  try {
    await db.query(
      `UPDATE vendor_notifications SET is_read = TRUE WHERE vendor_id = ? AND is_read = FALSE`,
      [req.vendorId]
    );
    return ok(res, { success: true });
  } catch (e) { return serverError(res, e); }
});
