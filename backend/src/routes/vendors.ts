import { Router, Request, Response } from "express";
import fs from "fs";
import { z } from "zod";
import bcrypt from "bcryptjs";
import db from "../db";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { upload, verifyImageMagicBytes } from "../middleware/upload";
import { ok, created, badRequest, notFound, serverError } from "../utils/response";
import { sendWhatsApp } from "../utils/whatsapp";
import { sendEmail, sendVendorRegisteredEmail } from "../utils/email";
import { getSetting } from "../utils/settings";


const router = Router();
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:8080";

// Build a clean Instagram URL whether the field holds a handle, "@handle", or a full URL.
function instagramUrl(raw: string): string {
  const handle = raw.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/+$/, "");
  return `https://instagram.com/${handle}`;
}

const phoneField = z.string().trim().regex(/^[0-9+\-\s()]{7,20}$/, "Invalid phone number");
const registerSchema = z.object({
  business_name: z.string().trim().min(2).max(200),
  category: z.string().trim().min(1).max(100),
  subcategory: z.string().trim().max(100).optional(),
  city: z.string().trim().min(1).max(100),
  areas_served: z.string().trim().max(2000).optional(),
  about: z.string().trim().max(5000).optional(),
  website_url: z.string().trim().max(500).optional(),
  whatsapp_number: phoneField,
  instagram_url: z.string().trim().max(300).optional(),
  contact_name: z.string().trim().min(2).max(150),
  contact_email: z.string().trim().email("Invalid email").max(200),
  contact_phone: phoneField,
  password: z.string().min(8, "Password must be at least 8 characters"),
  notes: z.string().trim().max(2000).optional(),
  business_type: z.string().trim().max(60).optional(),
  years_in_business: z.string().trim().max(30).optional(),
  price_band: z.string().trim().max(30).optional(),
  willing_to_travel: z.union([z.boolean(), z.string()]).transform(val => val === true || val === "true" || val === "1" ? 1 : 0).optional(),
  travel_details: z.string().trim().max(255).optional(),
  preferred_contact: z.any().optional(), // Expected as JSON string from FormData
  gstin: z.string().trim().max(20).optional(),
  role_in_business: z.string().trim().max(60).optional(),
  marketing_opt_in: z.union([z.boolean(), z.string()]).transform(val => val === true || val === "true" || val === "1" ? 1 : 0).optional(),
  utm_source: z.string().trim().max(255).optional(),
  utm_medium: z.string().trim().max(255).optional(),
  utm_campaign: z.string().trim().max(255).optional(),
});

// Same base the rest of the app uses for served uploads (so prod banners resolve correctly).
const UPLOAD_BASE_URL = process.env.UPLOAD_BASE_URL || `http://localhost:${process.env.PORT || 4000}/uploads`;
const ADMIN_WHATSAPP = process.env.ADMIN_WHATSAPP || "";

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base;
  let suffix = 2;
  while (true) {
    const [rows] = await db.query("SELECT id FROM vendors WHERE slug = ?", [slug]);
    if ((rows as any[]).length === 0) return slug;
    slug = `${base}-${suffix++}`;
  }
}

// ── GET /api/vendors ──────────────────────────────────────────────────────────
// Query: category, city, page, limit, sort
router.get("/", async (req: Request, res: Response) => {
  const { category, city, q, page = "1", limit = "12", sort = "leads" } = req.query as Record<string, string>;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const freeLeadsQuota = await getSetting('vendor_free_leads_quota', 10);
  const wheres: string[] = ["v.is_active = 1", "v.deleted_at IS NULL", "(v.subscription_active = 1 OR v.total_leads < ?)"];
  const params: any[] = [freeLeadsQuota];

  if (category) { wheres.push("v.category = ?"); params.push(category); }
  if (city && city !== "All Cities") { wheres.push("v.city = ?"); params.push(city); }
  if (q) { wheres.push("v.business_name LIKE ?"); params.push(`%${q}%`); }

  const orderMap: Record<string, string> = {
    leads: "v.total_leads DESC, v.id DESC",
    newest: "v.created_at DESC",
    az: "v.business_name ASC",
  };
  const orderBy = orderMap[sort] ?? orderMap.leads;

  params.push(parseInt(limit), offset);

  try {
    const [rows] = await db.query(
      `SELECT v.id, v.slug, v.business_name, v.category, v.subcategory,
              v.city, v.banner_url, v.is_featured, v.is_verified, v.total_leads
       FROM vendors v
       WHERE ${wheres.join(" AND ")}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      params
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total FROM vendors v WHERE ${wheres.join(" AND ")}`,
      params.slice(0, -2)
    );
    const total = (countRows as any[])[0].total;

    return ok(res, { vendors: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (e) { return serverError(res, e); }
});

// ── GET /api/vendors/featured ─────────────────────────────────────────────────
router.get("/featured", async (_req: Request, res: Response) => {
  try {
    const freeLeadsQuota = await getSetting('vendor_free_leads_quota', 10);
    const [rows] = await db.query(
      `SELECT id, slug, business_name, category, subcategory, city, banner_url, is_featured, is_verified, total_leads
       FROM vendors WHERE is_featured = 1 AND is_active = 1 AND deleted_at IS NULL AND (subscription_active = 1 OR total_leads < ?) ORDER BY total_leads DESC LIMIT 6`,
       [freeLeadsQuota]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// ── GET /api/vendors/categories ───────────────────────────────────────────────
router.get("/categories", async (_req: Request, res: Response) => {
  try {
    const freeLeadsQuota = await getSetting('vendor_free_leads_quota', 10);
    const [rows] = await db.query(
      `SELECT category, COUNT(*) AS count FROM vendors WHERE is_active = 1 AND deleted_at IS NULL AND (subscription_active = 1 OR total_leads < ?) GROUP BY category ORDER BY count DESC`,
      [freeLeadsQuota]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// ── GET /api/vendors/:slug ────────────────────────────────────────────────────
router.get("/:slug", async (req: Request, res: Response) => {
  const { slug } = req.params;
  try {
    const freeLeadsQuota = await getSetting('vendor_free_leads_quota', 10);
    const [rows] = await db.query(
      `SELECT id, slug, business_name, category, subcategory, city, areas_served, about,
              banner_url, website_url, whatsapp_number, instagram_url, is_featured, is_verified, total_leads, gallery_urls, accepting_leads, unavailable_dates
       FROM vendors WHERE slug = ? AND is_active = 1 AND deleted_at IS NULL AND (subscription_active = 1 OR total_leads < ?)`,
      [slug, freeLeadsQuota]
    );
    const v = (rows as any[])[0];
    if (!v) return notFound(res, "Vendor not found");

    // Increment profile views asynchronously (fire and forget)
    db.query(`UPDATE vendors SET profile_views = profile_views + 1 WHERE slug = ?`, [slug]).catch(console.error);

    return ok(res, v);
  } catch (e) { return serverError(res, e); }
});

// ── GET /api/vendors/registration-status ──────────────────────────────────────
router.get("/registration-status", async (req: Request, res: Response) => {
  try {
    const email = req.query.email as string;
    if (!email || !email.includes("@")) return badRequest(res, "Valid email required");
    
    // Check if the vendor is approved and active in vendors table
    const [vRows] = await db.query(
      "SELECT id FROM vendors WHERE LOWER(contact_email) = ? AND deleted_at IS NULL LIMIT 1",
      [email.toLowerCase()]
    ) as any;

    if (vRows.length > 0) {
      return ok(res, { status: "approved" });
    }

    // Otherwise check registrations table
    const [rRows] = await db.query(
      "SELECT status FROM vendor_registrations WHERE LOWER(contact_email) = ? ORDER BY id DESC LIMIT 1",
      [email.toLowerCase()]
    ) as any;

    if (rRows.length > 0) {
      return ok(res, { status: rRows[0].status });
    }

    return ok(res, { status: "not_found" });
  } catch (e) { return serverError(res, e); }
});

// ── POST /api/vendors/register ────────────────────────────────────────────────
router.post("/register", upload.fields([{ name: "banner", maxCount: 1 }, { name: "portfolio", maxCount: 8 }]), verifyImageMagicBytes, async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
  
  if (!parsed.success) {
    if (files?.banner) fs.unlink(files.banner[0].path, () => {});
    if (files?.portfolio) files.portfolio.forEach(f => fs.unlink(f.path, () => {}));
    return badRequest(res, parsed.error.errors[0].message);
  }
  const d = parsed.data;
  const nn = (s?: string) => (s && s.trim() ? s.trim() : null); // empty optional -> null

  const banner_url = files?.banner?.[0]
    ? `${UPLOAD_BASE_URL}/${files.banner[0].filename}`
    : null;
    
  const portfolio_samples = files?.portfolio?.length
    ? JSON.stringify(files.portfolio.map(f => `${UPLOAD_BASE_URL}/${f.filename}`))
    : null;
    
  let preferred_contact = null;
  try {
    if (d.preferred_contact) {
      preferred_contact = typeof d.preferred_contact === "string" ? d.preferred_contact : JSON.stringify(d.preferred_contact);
    }
  } catch (e) {}

  try {
    // Check if the email is already registered (either approved or pending)
    const [existingVendor] = await db.query(
      "SELECT id FROM vendors WHERE LOWER(contact_email) = ? AND deleted_at IS NULL LIMIT 1",
      [d.contact_email.trim().toLowerCase()]
    ) as any;
    
    if (existingVendor.length > 0) {
      return badRequest(res, "This email is already registered as an active vendor.");
    }

    const [existingPending] = await db.query(
      "SELECT id FROM vendor_registrations WHERE LOWER(contact_email) = ? AND status = 'pending' LIMIT 1",
      [d.contact_email.trim().toLowerCase()]
    ) as any;

    if (existingPending.length > 0) {
      return badRequest(res, "A registration with this email is already pending approval.");
    }

    const passwordHash = await bcrypt.hash(d.password, 10);

    await db.query(
      `INSERT INTO vendor_registrations
         (business_name, category, subcategory, city, areas_served, about, website_url,
          whatsapp_number, instagram_url, contact_name, contact_email, contact_phone, password_hash, banner_url, notes,
          business_type, years_in_business, price_band, willing_to_travel, travel_details,
          portfolio_samples, preferred_contact, gstin, role_in_business, marketing_opt_in,
          utm_source, utm_medium, utm_campaign)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [d.business_name, d.category, nn(d.subcategory), d.city, nn(d.areas_served),
       nn(d.about), nn(d.website_url), d.whatsapp_number, nn(d.instagram_url),
       d.contact_name, d.contact_email.trim().toLowerCase(), d.contact_phone, passwordHash, banner_url, nn(d.notes),
       nn(d.business_type), nn(d.years_in_business), nn(d.price_band), d.willing_to_travel ?? 0, nn(d.travel_details),
       portfolio_samples, preferred_contact, nn(d.gstin), nn(d.role_in_business), d.marketing_opt_in ?? 0,
       nn(d.utm_source), nn(d.utm_medium), nn(d.utm_campaign)]
    );
    const business_name = d.business_name, category = d.category, city = d.city;
    const contact_name = d.contact_name, contact_phone = d.contact_phone, contact_email = d.contact_email;

    // Notify EyeLevel admin via WhatsApp
    if (ADMIN_WHATSAPP) {
      sendWhatsApp(
        ADMIN_WHATSAPP,
        `New vendor registration on Pickabuuu:\n${business_name} | ${category} | ${city}\nContact: ${contact_name} ${contact_phone}\nEmail: ${contact_email}`
      ).catch(() => {});
    }

    // Send confirmation email to the vendor
    sendVendorRegisteredEmail({
      to: contact_email,
      contactName: contact_name,
      businessName: business_name,
    }).catch(() => {});

    return created(res, { message: "Registration received. We will review and respond within 48 hours." });
  } catch (e) { return serverError(res, e); }
});

// ── POST /api/vendors/:id/contact (protected) ─────────────────────────────────
router.post("/:id/contact", requireAuth, async (req: Request, res: Response) => {
  const vendorId = parseInt(req.params.id);
  const userId = req.user!.user_id;

  try {
    // Get vendor details (incl. the vendor's own contact, to notify THEM)
    const [vRows] = await db.query(
      `SELECT id, business_name, category, subcategory, city, whatsapp_number, contact_name, contact_email FROM vendors WHERE id = ? AND is_active = 1 AND deleted_at IS NULL`,
      [vendorId]
    );
    const vendor = (vRows as any[])[0];
    if (!vendor) return notFound(res, "Vendor not found");

    // Get user (buyer) profile
    const [uRows] = await db.query(
      `SELECT name, phone, email FROM profiles WHERE id = ?`,
      [userId]
    );
    const user = (uRows as any[])[0];
    if (!user) return notFound(res, "User not found");

    // Optional intent the buyer added (pay-per-lead: richer leads convert better).
    const message = typeof req.body?.message === "string" ? req.body.message.trim().slice(0, 1000) : null;
    const eventType = typeof req.body?.event_type === "string" ? req.body.event_type.trim().slice(0, 60) : null;
    const eventDate = typeof req.body?.event_date === "string" ? req.body.event_date.trim().slice(0, 20) : null;
    const endDate = typeof req.body?.end_date === "string" ? req.body.end_date.trim().slice(0, 20) : null;

    // Monthly Subscription: all leads are instantly unlocked.
    const pricePaise = 0;
    const priceRupees = 0;

    const [ins] = await db.query(
      `INSERT INTO vendor_leads (vendor_id, user_id, user_name, user_phone, user_email, message, event_type, event_date, end_date, price_paise, status)
       VALUES (?,?,?,?,?,?,?,?,?,?, 'unlocked')`,
      [vendorId, userId, user.name ?? null, user.phone ?? null, user.email, message, eventType, eventDate, endDate, pricePaise]
    );
    const leadId = (ins as any).insertId;

    // Trigger New Lead Notification
    await db.query(
      `INSERT INTO vendor_notifications (vendor_id, type, message) VALUES (?, 'lead', 'You have a new inquiry! Check your dashboard for their contact details.')`,
      [vendorId]
    );
    
    // ── Notify the VENDOR of a new UNLOCKED lead.
    const intentLine = [eventType && `Event: ${eventType}`, eventDate && `Date: ${eventDate}`, vendor.city && `City: ${vendor.city}`]
      .filter(Boolean).join(" · ");
    const waMsg =
      `New lead on Pickabuuu 🎁\nSomeone is interested in ${vendor.business_name}.\n` +
      (intentLine ? `${intentLine}\n` : "") +
      `View their contact details in your vendor dashboard.`;

    let waOk = false;
    let emailOk = false;

    if (vendor.whatsapp_number) {
      try { await sendWhatsApp(vendor.whatsapp_number, waMsg); waOk = true; } catch {}
    }
    if (vendor.contact_email) {
      const html = `<body><p>Hi ${vendor.contact_name?.split(" ")[0] ?? "there"},</p>
<p>You have a new lead on <strong>Pickabuuu</strong> for <strong>${vendor.business_name}</strong>.</p>
<ul>
${eventType ? `<li><strong>Event:</strong> ${eventType}</li>` : ""}
${eventDate ? `<li><strong>Date:</strong> ${eventDate}</li>` : ""}
${vendor.city ? `<li><strong>City:</strong> ${vendor.city}</li>` : ""}
${message ? `<li><strong>Message:</strong> ${message}</li>` : ""}
</ul>
<p><strong>Login to your vendor dashboard to view the customer's phone &amp; email.</strong> Quick responses win more bookings!</p>
<p><a href="${FRONTEND_URL}/vendor/login" style="display:inline-block;background:#5E0E1B;color:#fff;padding:10px 18px;border-radius:24px;text-decoration:none">Open my dashboard</a></p></body>`;
      emailOk = await sendEmail({
        to: vendor.contact_email,
        subject: `New lead for ${vendor.business_name}`,
        html,
        type: "vendor_lead",
      });
    }

    await db.query(`UPDATE vendor_leads SET whatsapp_sent = ?, email_sent = ? WHERE id = ?`, [waOk, emailOk, leadId]);
    await db.query(`UPDATE vendors SET total_leads = total_leads + 1 WHERE id = ?`, [vendorId]);

    return ok(res, {
      success: true,
      message: `Your request has been sent to ${vendor.business_name} — they'll reach out to you shortly.`,
      delivered: { whatsapp: waOk, email: emailOk },
    });
  } catch (e) { return serverError(res, e); }
});

// ── POST /api/vendors/:id/book (protected) ────────────────────────────────────
router.post("/:id/book", requireAuth, async (req: Request, res: Response) => {
  const vendorId = parseInt(req.params.id);
  const userId = req.user!.user_id;

  try {
    const [vRows] = await db.query(
      `SELECT id, business_name, whatsapp_number, contact_email FROM vendors WHERE id = ? AND is_active = 1`,
      [vendorId]
    );
    const vendor = (vRows as any[])[0];
    if (!vendor) return notFound(res, "Vendor not found");

    const eventDate = typeof req.body?.event_date === "string" ? req.body.event_date.trim() : null;
    const endDate = typeof req.body?.end_date === "string" ? req.body.end_date.trim() : null;
    const eventTime = typeof req.body?.event_time === "string" ? req.body.event_time.trim() : null;
    const eventType = typeof req.body?.event_type === "string" ? req.body.event_type.trim() : null;
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : null;

    if (!eventDate) return badRequest(res, "Event start date is required for booking");

    const [ins] = await db.query(
      `INSERT INTO vendor_bookings (vendor_id, user_id, event_date, end_date, event_time, event_type, message, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [vendorId, userId, eventDate, endDate || null, eventTime || null, eventType, message]
    );
    const bookingId = (ins as any).insertId;

    // Notify vendor
    const waMsg = `New booking request on Pickabuuu! 📅\nSomeone wants to book ${vendor.business_name} for ${eventDate}.\nCheck your dashboard to accept or reject!`;
    if (vendor.whatsapp_number) {
      try { await sendWhatsApp(vendor.whatsapp_number, waMsg); } catch {}
    }

    return ok(res, {
      success: true,
      booking_id: bookingId,
      message: "Booking request sent successfully. Waiting for vendor approval.",
    });
  } catch (e) { return serverError(res, e); }
});

export default router;
