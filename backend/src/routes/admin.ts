import { Router, Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import db from "../db";
import { requireAuth, signToken } from "../middleware/auth";
import { adminOnly } from "../middleware/adminOnly";
import { ok, created, badRequest, notFound, serverError, noContent, unauthorized } from "../utils/response";
import { upload as uploadMiddleware } from "../middleware/upload";
import { sendEmail, sendVendorRejectedEmail, sendVendorApprovedEmail } from "../utils/email";
import { comparePassword } from "../utils/hash";
import crypto from "crypto";
import { getSetting, clearSettingsCache } from "../utils/settings";
import { jsonToCsv } from "../utils/csv";
import { moveToTrash, getHistory, restoreFromTrash, deletePermanently } from "../utils/trashService";

const router = Router();

// ── Admin login (PUBLIC — must be before the adminOnly gate below) ───────────
// The platform admin is a dedicated env credential, NOT a normal user. On a
// correct email + password match it gets a `platform_admin` token; that token
// is the ONLY thing adminOnly accepts.
router.post("/auth/login", async (req: Request, res: Response) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH ?? "";
  const plain = process.env.ADMIN_PASSWORD ?? "";

  if (!adminEmail || (!hash && !plain)) {
    return serverError(res, new Error("Admin login is not configured (set ADMIN_EMAIL and ADMIN_PASSWORD_HASH)."));
  }
  if (!email || !password) return badRequest(res, "Email and password are required");

  const emailOk = email === adminEmail;
  let passOk = false;
  if (emailOk) {
    if (hash) {
      passOk = await comparePassword(password, hash);
    } else {
      const a = Buffer.from(password);
      const b = Buffer.from(plain);
      passOk = a.length === b.length && crypto.timingSafeEqual(a, b);
    }
  }

  // 1. If it's the Super Admin from .env
  if (emailOk && passOk) {
    const token = signToken({
      user_id: "platform-admin",
      email: adminEmail,
      is_admin: true,
      admin_role: "super_admin",
      platform_admin: true,
    });
    return ok(res, { token, email: adminEmail });
  }

  // 2. Otherwise, check if it's a team member (moderator/support) in the database
  try {
    const [uRows] = await db.query("SELECT id, email, password_hash FROM users WHERE email = ?", [email]);
    const user = (uRows as any[])[0];
    if (!user) return unauthorized(res, "Invalid admin credentials");

    const userPassOk = await comparePassword(password, user.password_hash);
    if (!userPassOk) return unauthorized(res, "Invalid admin credentials");

    const [pRows] = await db.query("SELECT is_admin, admin_role FROM profiles WHERE id = ?", [user.id]);
    const profile = (pRows as any[])[0];

    if (!profile?.is_admin) {
      return unauthorized(res, "You do not have admin privileges");
    }

    const token = signToken({
      user_id: user.id,
      email: user.email,
      is_admin: true,
      admin_role: profile.admin_role,
      platform_admin: false,
    });
    return ok(res, { token, email: user.email });
  } catch (e) {
    return serverError(res, e);
  }
});

// Everything below requires the platform-admin token.
router.use(requireAuth, adminOnly);

// Block all mutation requests for "support" role
router.use((req, res, next) => {
  if (["POST", "PUT", "DELETE"].includes(req.method)) {
    if (req.user?.admin_role === "support") {
      return badRequest(res, "Support role has view-only access");
    }
  }
  next();
});

// ── Admin Notifications ────────────────────────────────────────────────────────

router.get("/notifications", async (req: Request, res: Response) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const [rows] = await db.query(
      `SELECT id, type, title, body, link, entity_id, is_read, created_at
       FROM notifications WHERE user_id = ?
       ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      [req.user!.user_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// ── Users ──────────────────────────────────────────────────────────────────────

router.get("/users", async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 10));
  const offset = (page - 1) * limit;
  const search = req.query.search as string;
  const role = req.query.role as string;
  const dateRange = req.query.date_range as string;
  const city = req.query.city as string;
  const status = req.query.status as string;

  try {
    const wheres: string[] = ["1=1"];
    const params: any[] = [];

    if (search) {
      wheres.push("(LOWER(u.email) LIKE ? OR LOWER(u.name) LIKE ?)");
      const term = `%${search.toLowerCase()}%`;
      params.push(term, term);
    }
    
    if (role === "admin") wheres.push("p.is_admin = 1");
    else if (role === "regular") wheres.push("p.is_admin = 0");

    if (city && city !== "all") {
      wheres.push("p.city = ?");
      params.push(city);
    }

    if (status && status !== "all") {
      wheres.push("u.status = ?");
      params.push(status);
    }

    if (dateRange) {
      if (dateRange === "today") wheres.push("DATE(u.created_at) = CURDATE()");
      else if (dateRange === "week") wheres.push("u.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
      else if (dateRange === "month") wheres.push("u.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)");
    }

    const whereStr = wheres.join(" AND ");

    const [countRows]: any = await db.query(
      `SELECT COUNT(*) as total FROM users u JOIN profiles p ON p.id = u.id WHERE ${whereStr}`,
      params
    );
    const total = countRows[0]?.total || 0;

    const query = `
      SELECT u.id, u.email, u.name, u.created_at, u.status,
             p.city, p.free_uses_remaining, p.credits_balance, p.is_admin, p.admin_role,
             (SELECT COUNT(*) FROM wishlists w WHERE w.user_id = u.id) AS list_count,
             (SELECT COUNT(*) FROM wishlists w WHERE w.user_id = u.id AND w.credit_awarded = 1) AS earned_count
      FROM users u JOIN profiles p ON p.id = u.id
      WHERE ${whereStr}
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const [rows] = await db.query(query, [...params, limit, offset]);
    return ok(res, { data: rows, total, page, limit, totalPages: Math.ceil(total / limit) || 1 });
  } catch (e) { return serverError(res, e); }
});

router.get("/users/:id/activity", async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const [wishlists] = await db.query(
      `SELECT id, slug, event_type, event_name, event_date, status, created_at,
              (SELECT COUNT(*) FROM commitments c WHERE c.wishlist_id = w.id) AS commitment_count
       FROM wishlists w WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`,
      [id]
    );
    const [credits] = await db.query(
      `SELECT * FROM credit_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`,
      [id]
    );
    return ok(res, { wishlists, credits });
  } catch (e) { return serverError(res, e); }
});

router.patch("/users/:id/status", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!["active", "suspended", "banned"].includes(status)) return badRequest(res, "Invalid status");
  try {
    await db.query("UPDATE users SET status = ? WHERE id = ?", [status, id]);
    
    if (status === "suspended" || status === "banned") {
      const { pushToUser } = require("../utils/sse");
      pushToUser(id, "account_terminated", { status });
    }

    return ok(res, { status });
  } catch (e) { return serverError(res, e); }
});

router.delete("/users/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  if (req.user?.user_id === id) return badRequest(res, "Cannot delete yourself");
  try {
    const adminId = (req as any).user?.user_id ?? "unknown";
    const [uRows] = await db.query("SELECT * FROM users WHERE id = ?", [id]) as any;
    const [pRows] = await db.query("SELECT * FROM profiles WHERE id = ?", [id]) as any;
    
    if (uRows.length) {
      const userRow = uRows[0];
      const profileRow = pRows.length ? pRows[0] : null;
      await moveToTrash("user", id, {
        name: userRow.name || (profileRow ? profileRow.name : ""),
        email: userRow.email,
        user: userRow,
        profile: profileRow
      }, adminId);
    }

    // Delete profile and user
    await db.query("DELETE FROM profiles WHERE id = ?", [id]);
    await db.query("DELETE FROM users WHERE id = ?", [id]);
    return ok(res, { deleted: true });
  } catch (e) { return serverError(res, e); }
});

router.get("/commitments", async (req: Request, res: Response) => {
  const search = req.query.search as string;
  const status = req.query.status as string;
  const dateRange = req.query.date_range as string;
  const amount = req.query.amount as string;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 50;
  const offset = (page - 1) * limit;

  try {
    const wheres: string[] = ["1=1"];
    const params: any[] = [];

    if (search) {
      wheres.push("(c.gifter_name LIKE ? OR c.gifter_email LIKE ? OR wi.name LIKE ? OR u.name LIKE ?)");
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }
    
    if (status && status !== "all") {
      if (status === "pending") wheres.push("c.received_at IS NULL");
      else if (status === "completed") wheres.push("c.received_at IS NOT NULL");
    }

    if (dateRange && dateRange !== "all") {
      if (dateRange === "today") wheres.push("DATE(c.committed_at) = CURDATE()");
      else if (dateRange === "week") wheres.push("c.committed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
      else if (dateRange === "month") wheres.push("c.committed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)");
    }

    if (amount && amount !== "all") {
      if (amount === "0-500") wheres.push("c.pledge_amount <= 500");
      else if (amount === "500-2000") wheres.push("c.pledge_amount > 500 AND c.pledge_amount <= 2000");
      else if (amount === "2000-5000") wheres.push("c.pledge_amount > 2000 AND c.pledge_amount <= 5000");
      else if (amount === "5000+") wheres.push("c.pledge_amount > 5000");
    }

    const baseSql = `
      FROM commitments c
      JOIN wish_items wi ON c.wish_item_id = wi.id
      JOIN wishlists w ON c.wishlist_id = w.id
      JOIN users u ON w.user_id = u.id
    `;
    const whereStr = wheres.join(" AND ");

    const [rows] = await db.query(
      `SELECT c.id, c.committed_at, c.committed_at AS created_at, c.received_at, c.gifter_name, c.gifter_email, c.pledge_amount, c.gift_message,
              wi.name AS item_name, wi.cost AS item_cost,
              w.slug, w.slug AS wishlist_slug, w.event_name, w.event_type, w.event_type_custom,
              u.email AS creator_email, u.name AS owner_name
       ${baseSql}
       WHERE ${whereStr}
       ORDER BY c.committed_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countRows] = await db.query(`SELECT COUNT(*) as total ${baseSql} WHERE ${whereStr}`, params);
    const total = (countRows as any[])[0].total;

    return ok(res, { commitments: rows, total, page, limit });
  } catch (e) { return serverError(res, e); }
});

router.post("/credits", async (req: Request, res: Response) => {
  const { user_id, type, amount, reason } = req.body;
  if (!user_id || !amount || amount < 1) return badRequest(res, "user_id and amount required");
  try {
    if (type === "free") {
      await db.query("UPDATE profiles SET free_uses_remaining = free_uses_remaining + ? WHERE id = ?", [amount, user_id]);
    } else {
      await db.query("UPDATE profiles SET credits_balance = credits_balance + ? WHERE id = ?", [amount, user_id]);
    }
    const [balRows] = await db.query(
      "SELECT free_uses_remaining, credits_balance FROM profiles WHERE id = ?",
      [user_id]
    );
    const bal = (balRows as any[])[0];
    const txType = type === "free" ? "admin_free_grant" : "admin_grant";
    await db.query(
      `INSERT INTO credit_transactions
        (id, user_id, type, amount, free_balance_after, paid_balance_after, reason)
       VALUES (UUID(), ?, ?, ?, ?, ?, ?)`,
      [user_id, txType, amount, bal.free_uses_remaining, bal.credits_balance,
       reason || `Admin granted ${amount} ${type === "free" ? "free" : "paid"} credit(s)`]
    );
    return ok(res, { granted: true });
  } catch (e) { return serverError(res, e); }
});

// GET /api/admin/credit-history?user_id=xxx&page=1
router.get("/credit-history", async (req: Request, res: Response) => {
  const { user_id, page: p } = req.query;
  const page = Math.max(1, Number(p) || 1);
  const limit = 50;
  const offset = (page - 1) * limit;
  try {
    const [rows] = user_id
      ? await db.query(
          `SELECT ct.*, u.email, u.name
           FROM credit_transactions ct
           JOIN users u ON u.id = ct.user_id
           WHERE ct.user_id = ?
           ORDER BY ct.created_at DESC LIMIT ? OFFSET ?`,
          [user_id, limit, offset]
        )
      : await db.query(
          `SELECT ct.*, u.email, u.name
           FROM credit_transactions ct
           JOIN users u ON u.id = ct.user_id
           ORDER BY ct.created_at DESC LIMIT ? OFFSET ?`,
          [limit, offset]
        );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// ── Wishlists ──────────────────────────────────────────────────────────────────

router.get("/wishlists", async (req: Request, res: Response) => {
  const search = req.query.search as string;
  const visibility = req.query.visibility as string;
  const dateRange = req.query.date_range as string;
  const status = req.query.status as string;
  const eventType = req.query.event_type as string;

  try {
    const wheres: string[] = ["1=1"];
    const params: any[] = [];

    if (search) {
      wheres.push("(LOWER(w.event_name) LIKE ? OR LOWER(u.email) LIKE ?)");
      const term = `%${search.toLowerCase()}%`;
      params.push(term, term);
    }
    
    if (visibility === "public") wheres.push("w.is_public = 1");
    else if (visibility === "private") wheres.push("w.is_public = 0");

    if (status && status !== "all") {
      wheres.push("w.status = ?");
      params.push(status);
    }

    if (eventType && eventType !== "all") {
      wheres.push("w.event_type = ?");
      params.push(eventType);
    }

    if (dateRange) {
      if (dateRange === "today") wheres.push("DATE(w.created_at) = CURDATE()");
      else if (dateRange === "week") wheres.push("w.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
      else if (dateRange === "month") wheres.push("w.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)");
    }

    const whereStr = wheres.join(" AND ");

    const query = `
      SELECT w.*, u.email AS creator_email,
             (SELECT COUNT(*) FROM wish_items wi WHERE wi.wishlist_id = w.id) AS items_count
      FROM wishlists w JOIN users u ON u.id = w.user_id
      WHERE ${whereStr}
      ORDER BY w.created_at DESC LIMIT 100
    `;
    const [rows] = await db.query(query, params);
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

router.get("/wishlists/:id", async (req: Request, res: Response) => {
  try {
    const [wRows] = await db.query(
      `SELECT w.*, u.email AS creator_email, u.name AS creator_name
       FROM wishlists w JOIN users u ON u.id = w.user_id
       WHERE w.id = ?`,
      [req.params.id]
    ) as any;
    if (!wRows.length) return notFound(res, "Wishlist not found");
    const wishlist = wRows[0];

    const [items] = await db.query("SELECT * FROM wish_items WHERE wishlist_id = ?", [req.params.id]);
    const [commitments] = await db.query("SELECT * FROM commitments WHERE wishlist_id = ?", [req.params.id]);

    return ok(res, { wishlist, items, commitments });
  } catch (e) {
    return serverError(res, e);
  }
});

router.delete("/wishlists/:id", async (req: Request, res: Response) => {
  try {
    const [wRows] = await db.query("SELECT * FROM wishlists WHERE id = ?", [req.params.id]) as any;
    if (!wRows.length) return notFound(res, "Wishlist not found");
    const adminId = (req as any).user?.user_id ?? "unknown";
    // Soft-delete: mark as deleted instead of hard purge
    await db.query(
      "UPDATE wishlists SET deleted_at = NOW(), deleted_by = ? WHERE id = ?",
      [adminId, req.params.id]
    );
    // Audit log
    await db.query(
      "INSERT INTO admin_audit_log (admin_id, action, target_type, target_id, target_data) VALUES (?,?,?,?,?)",
      [adminId, "delete", "wishlist", req.params.id, JSON.stringify({ slug: wRows[0].slug, event_name: wRows[0].event_name })]
    );
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

router.put("/wishlists/:id/testimonial/publish", async (req: Request, res: Response) => {
  const { published } = req.body;
  if (typeof published !== "boolean") return badRequest(res, "published must be a boolean");

  try {
    const [wRows] = await db.query("SELECT id FROM wishlists WHERE id = ?", [req.params.id]) as any;
    if (!wRows.length) return notFound(res, "Wishlist not found");

    await db.query(
      "UPDATE wishlists SET testimonial_published = ?, testimonial_private = 0 WHERE id = ?",
      [published ? 1 : 0, req.params.id]
    );

    return ok(res, { success: true, published });
  } catch (e) {
    return serverError(res, e);
  }
});

router.put("/wishlists/:id/testimonial/private", async (req: Request, res: Response) => {
  const { is_private } = req.body;
  if (typeof is_private !== "boolean") return badRequest(res, "is_private must be a boolean");

  try {
    const [wRows] = await db.query("SELECT id FROM wishlists WHERE id = ?", [req.params.id]) as any;
    if (!wRows.length) return notFound(res, "Wishlist not found");

    await db.query(
      "UPDATE wishlists SET testimonial_private = ?, testimonial_published = 0 WHERE id = ?",
      [is_private ? 1 : 0, req.params.id]
    );

    return ok(res, { success: true, is_private });
  } catch (e) {
    return serverError(res, e);
  }
});

// ── Occasions ──────────────────────────────────────────────────────────────────

router.get("/occasions", async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM occasions ORDER BY name ASC");
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

router.post("/occasions", async (req: Request, res: Response) => {
  const parsed = z.object({
    slug: z.string().min(1).max(100),
    name: z.string().min(1).max(100),
    is_active: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    const id = uuidv4();
    const d = parsed.data;
    await db.query(
      "INSERT INTO occasions (id, slug, name, is_active) VALUES (?,?,?,?)",
      [id, d.slug, d.name, d.is_active !== false ? 1 : 0]
    );
    const [newRows] = await db.query("SELECT * FROM occasions WHERE id = ?", [id]);
    return created(res, (newRows as any[])[0]);
  } catch (e) { return serverError(res, e); }
});

router.put("/occasions/:id", async (req: Request, res: Response) => {
  const allowed = ["slug","name","is_active","editorial_content"];
  const fields: Record<string, any> = {};
  for (const k of allowed) { if (req.body[k] !== undefined) fields[k] = req.body[k]; }
  if (!Object.keys(fields).length) return badRequest(res, "Nothing to update");
  try {
    const sets = Object.keys(fields).map(k => `${k} = ?`).join(", ");
    await db.query(`UPDATE occasions SET ${sets} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    const [rows] = await db.query("SELECT * FROM occasions WHERE id = ?", [req.params.id]);
    return ok(res, (rows as any[])[0]);
  } catch (e) { return serverError(res, e); }
});

router.delete("/occasions/:id", async (req: Request, res: Response) => {
  try {
    await db.query("DELETE FROM occasions WHERE id = ?", [req.params.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

// ── Moderation ─────────────────────────────────────────────────────────────────

router.get("/moderation", async (req: Request, res: Response) => {
  const search = (req.query.search as string || "").toLowerCase();
  const type = req.query.type as string;
  const dateRange = req.query.date_range as string;

  try {
    const [itemRows] = await db.query(
      `SELECT wi.id, wi.name, wi.description, wi.image_url, wi.cost, wi.flagged_reason, wi.flagged_at, w.event_name, w.slug, u.email AS owner_email, 'item' as item_type
       FROM wish_items wi
       JOIN wishlists w ON w.id = wi.wishlist_id
       JOIN users u ON u.id = w.user_id
       WHERE wi.flagged = 1`
    );
    const [cheerRows] = await db.query(
      `SELECT c.id, CONCAT('Cheer from ', c.guest_name) as name, c.message as description, NULL as image_url, NULL as cost, c.flagged_reason, c.flagged_at, w.event_name, w.slug, u.email AS owner_email, 'cheer' as item_type
       FROM cheers c
       JOIN wishlists w ON w.id = c.wishlist_id
       JOIN users u ON u.id = w.user_id
       WHERE c.flagged = 1`
    );
    const [wishlistRows] = await db.query(
      `SELECT w.id, w.event_name as name, w.wishmaker_message as description, w.hero_image_url as image_url, NULL as cost, w.flagged_reason, w.flagged_at, w.event_name, w.slug, u.email AS owner_email, 'wishlist' as item_type
       FROM wishlists w
       JOIN users u ON u.id = w.user_id
       WHERE w.flagged = 1`
    );
    let all = [...(itemRows as any[]), ...(cheerRows as any[]), ...(wishlistRows as any[])];
    all.sort((a, b) => new Date(b.flagged_at).getTime() - new Date(a.flagged_at).getTime());

    if (type && type !== "all") {
      all = all.filter(x => x.item_type === type);
    }
    
    if (dateRange && dateRange !== "all") {
      const now = new Date();
      all = all.filter(x => {
        const d = new Date(x.flagged_at);
        if (dateRange === "today") return d.toDateString() === now.toDateString();
        if (dateRange === "week") return now.getTime() - d.getTime() <= 7 * 24 * 60 * 60 * 1000;
        if (dateRange === "month") return now.getTime() - d.getTime() <= 30 * 24 * 60 * 60 * 1000;
        return true;
      });
    }

    if (search) {
      all = all.filter(x => 
        (x.name && x.name.toLowerCase().includes(search)) ||
        (x.flagged_reason && x.flagged_reason.toLowerCase().includes(search)) ||
        (x.owner_email && x.owner_email.toLowerCase().includes(search)) ||
        (x.event_name && x.event_name.toLowerCase().includes(search))
      );
    }

    return ok(res, all);
  } catch (e) { return serverError(res, e); }
});

router.post("/moderation/dismiss/:id", async (req: Request, res: Response) => {
  try {
    const [r1] = await db.query("UPDATE wish_items SET flagged = 0, flagged_reason = NULL, flagged_at = NULL WHERE id = ?", [req.params.id]) as any[];
    if (r1.affectedRows === 0) {
      const [r2] = await db.query("UPDATE cheers SET flagged = 0, flagged_reason = NULL, flagged_at = NULL WHERE id = ?", [req.params.id]) as any[];
      if (r2.affectedRows === 0) {
        await db.query("UPDATE wishlists SET flagged = 0, flagged_reason = NULL, flagged_at = NULL WHERE id = ?", [req.params.id]);
      }
    }
    return ok(res, { dismissed: true });
  } catch (e) { return serverError(res, e); }
});

router.delete("/moderation/:id", async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const deletedBy = (req.user as any)?.email || "System";

    // Try wish_items
    const [wi] = await db.query("SELECT * FROM wish_items WHERE id = ?", [id]) as any[];
    if (wi.length > 0) {
      await moveToTrash("wish_item", id, wi[0], deletedBy);
      await db.query("DELETE FROM wish_items WHERE id = ?", [id]);
      return noContent(res);
    }

    // Try cheers
    const [ch] = await db.query("SELECT * FROM cheers WHERE id = ?", [id]) as any[];
    if (ch.length > 0) {
      await moveToTrash("cheer", id, ch[0], deletedBy);
      await db.query("DELETE FROM cheers WHERE id = ?", [id]);
      return noContent(res);
    }

    // Try wishlists
    const [wl] = await db.query("SELECT * FROM wishlists WHERE id = ?", [id]) as any[];
    if (wl.length > 0) {
      await moveToTrash("wishlist", id, wl[0], deletedBy);
      await db.query("DELETE FROM wishlists WHERE id = ?", [id]);
      return noContent(res);
    }

    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

// ── Payments ───────────────────────────────────────────────────────────────────

router.get("/payments", async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT id, user_email, amount, payment_method, status, created_at
       FROM payment_logs
       ORDER BY created_at DESC`
    );
    return ok(res, rows);
  } catch (e: any) {
    // The payment_logs table isn't created yet (payments/Razorpay pending) —
    // show an empty log instead of a 500 until that's wired up.
    if (e?.code === "ER_NO_SUCH_TABLE") return ok(res, []);
    return serverError(res, e);
  }
});


// ── Notification count (for header bell — any authed user) ────────────────────
// Note: override the adminOnly middleware for this one endpoint by mounting it separately in index.ts
// This is called before adminOnly so we export a helper for use in wishlists route

// ── Stats ──────────────────────────────────────────────────────────────────────

router.get("/stats", async (_req: Request, res: Response) => {
  try {
    const [[usersRow], [wishlistsRow], [creditsRow]] = await Promise.all([
      db.query("SELECT COUNT(*) AS total FROM users"),
      db.query("SELECT COUNT(*) AS total FROM wishlists"),
      db.query("SELECT SUM(free_uses_remaining + credits_balance) AS total FROM profiles"),
    ]) as any[];

    return ok(res, {
      users: (usersRow as any[])[0]?.total || 0,
      wishlists: (wishlistsRow as any[])[0]?.total || 0,
      credits: (creditsRow as any[])[0]?.total || 0,
    });
  } catch (e) { return serverError(res, e); }
});

// ── Analytics ──────────────────────────────────────────────────────────────────

router.get("/analytics", async (_req: Request, res: Response) => {
  try {
    const [
      [dailySignups], [dailyWishlists], [dailyViews],
      [topOccasions], [wishlistStatuses], [totalStats],
    ] = await Promise.all([
      db.query(
        `SELECT DATE(created_at) AS date, COUNT(*) AS count
         FROM users
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY DATE(created_at) ORDER BY date ASC`
      ),
      db.query(
        `SELECT DATE(created_at) AS date, COUNT(*) AS count
         FROM wishlists
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY DATE(created_at) ORDER BY date ASC`
      ),
      db.query(
        `SELECT DATE(created_at) AS date, COUNT(*) AS count
         FROM page_views
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
         GROUP BY DATE(created_at) ORDER BY date ASC`
      ),
      db.query(
        `SELECT event_type, COUNT(*) AS count FROM wishlists
         GROUP BY event_type ORDER BY count DESC LIMIT 8`
      ),
      db.query(
        `SELECT status, COUNT(*) AS count FROM wishlists GROUP BY status`
      ),
      db.query(
        `SELECT
           (SELECT COUNT(*) FROM users) AS total_users,
           (SELECT COUNT(*) FROM wishlists) AS total_wishlists,
           (SELECT COUNT(*) FROM commitments) AS total_commitments,
           (SELECT COUNT(*) FROM wish_items) AS total_items,
           (SELECT COUNT(*) FROM wish_items WHERE status IN ('committed','received')) AS fulfilled_items,
           (SELECT ROUND(AVG(cnt),1) FROM (SELECT COUNT(*) AS cnt FROM wish_items GROUP BY wishlist_id) t) AS avg_items`
      ),
    ]) as any[][];

    const stats = (totalStats as any[])[0] || {};
    const fulfillmentRate = stats.total_items > 0
      ? Math.round((stats.fulfilled_items / stats.total_items) * 100) : 0;

    // Helper to fill in missing days with 0 counts for time-series charts
    const fillMissingDates = (data: any[], days: number = 30) => {
      const result = [];
      const today = new Date();
      for (let i = days; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        // Format as YYYY-MM-DD in local time
        const dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        const existing = data.find(x => {
          const xd = new Date(x.date);
          const xDateStr = xd.getFullYear() + '-' + String(xd.getMonth() + 1).padStart(2, '0') + '-' + String(xd.getDate()).padStart(2, '0');
          return xDateStr === dateStr;
        });
        result.push({ date: dateStr, count: existing ? Number(existing.count) : 0 });
      }
      return result;
    };

    return ok(res, {
      daily_signups: fillMissingDates(dailySignups as any[]),
      daily_wishlists: fillMissingDates(dailyWishlists as any[]),
      daily_views: fillMissingDates(dailyViews as any[]),
      top_occasions: topOccasions,
      wishlist_statuses: wishlistStatuses,
      totals: {
        total_users: stats.total_users || 0,
        total_wishlists: stats.total_wishlists || 0,
        total_commitments: stats.total_commitments || 0,
        total_items: stats.total_items || 0,
        fulfilled_items: stats.fulfilled_items || 0,
        avg_items: stats.avg_items || 0,
        fulfillment_rate: fulfillmentRate,
      },
    });
  } catch (e) { return serverError(res, e); }
});

// ── Server Health ──────────────────────────────────────────────────────────────

router.get("/health", async (_req: Request, res: Response) => {
  let db_ok = false;
  let db_latency_ms = 0;
  try {
    const t0 = Date.now();
    await db.query("SELECT 1");
    db_latency_ms = Date.now() - t0;
    db_ok = true;
  } catch { /* db_ok stays false */ }

  const mem = process.memoryUsage();
  return ok(res, {
    db_ok,
    db_latency_ms,
    uptime_seconds: Math.floor(process.uptime()),
    node_version: process.version,
    memory: {
      used_mb: Math.round(mem.heapUsed / 1024 / 1024),
      total_mb: Math.round(mem.heapTotal / 1024 / 1024),
      rss_mb: Math.round(mem.rss / 1024 / 1024),
    },
    env: {
      NODE_ENV: process.env.NODE_ENV || "development",
    },
  });
});

// ── Reports / CSV exports (paginated — max 5,000 rows per export) ─────────────

const REPORT_LIMIT = 5000;

function buildCsv(rows: any[], headers: string[]): string {
  return [
    headers.join(","),
    ...(rows as any[]).map(r => headers.map(h => JSON.stringify(r[h] ?? "")).join(",")),
  ].join("\n");
}

router.get("/reports/users", async (req: Request, res: Response) => {
  const since = req.query.since as string | undefined;
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.email, u.name, u.created_at,
              p.city, p.phone, p.free_uses_remaining, p.credits_balance, p.is_admin
       FROM users u JOIN profiles p ON p.id = u.id
       ${since ? "WHERE u.created_at >= ?" : ""}
       ORDER BY u.created_at DESC LIMIT ${REPORT_LIMIT}`,
      since ? [since] : []
    );
    const headers = ["id","email","name","created_at","city","phone","free_credits","paid_credits","is_admin"];
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="pickabuuu-users-${Date.now()}.csv"`);
    return res.send(buildCsv(rows as any[], headers));
  } catch (e) { return serverError(res, e); }
});

router.get("/reports/wishlists", async (req: Request, res: Response) => {
  const since = req.query.since as string | undefined;
  try {
    const [rows] = await db.query(
      `SELECT w.id, w.slug, w.event_type, w.event_name, w.event_date, w.status,
              w.created_at, u.email AS creator_email,
              (SELECT COUNT(*) FROM wish_items wi WHERE wi.wishlist_id = w.id) AS items_count,
              (SELECT COUNT(*) FROM commitments c WHERE c.wishlist_id = w.id) AS commitments_count
       FROM wishlists w JOIN users u ON u.id = w.user_id
       ${since ? "WHERE w.created_at >= ?" : ""}
       ORDER BY w.created_at DESC LIMIT ${REPORT_LIMIT}`,
      since ? [since] : []
    );
    const headers = ["id","slug","event_type","event_name","event_date","status","created_at","creator_email","items_count","commitments_count"];
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="pickabuuu-wishlists-${Date.now()}.csv"`);
    return res.send(buildCsv(rows as any[], headers));
  } catch (e) { return serverError(res, e); }
});

router.get("/reports/commitments", async (req: Request, res: Response) => {
  const since = req.query.since as string | undefined;
  try {
    const [rows] = await db.query(
      `SELECT c.id, c.gifter_name, c.gifter_email, c.committed_at, c.received_at,
              c.pledge_amount, c.reveal_name, c.thank_you_sent_at,
              wi.name AS item_name, w.event_name, w.event_type, w.slug
       FROM commitments c
       JOIN wish_items wi ON wi.id = c.wish_item_id
       JOIN wishlists w ON w.id = c.wishlist_id
       ${since ? "WHERE c.committed_at >= ?" : ""}
       ORDER BY c.committed_at DESC LIMIT ${REPORT_LIMIT}`,
      since ? [since] : []
    );
    const headers = ["id","gifter_name","gifter_email","committed_at","received_at","pledge_amount","reveal_name","thank_you_sent_at","item_name","event_name","event_type","slug"];
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="pickabuuu-commitments-${Date.now()}.csv"`);
    return res.send(buildCsv(rows as any[], headers));
  } catch (e) { return serverError(res, e); }
});

router.get("/reports/audit", async (req: Request, res: Response) => {
  const since = req.query.since as string | undefined;
  try {
    const [rows] = await db.query(
      `SELECT a.id, a.action, a.target_type, a.target_id, a.created_at,
              COALESCE(u.email, 'platform admin') AS admin_email
       FROM admin_audit_log a LEFT JOIN users u ON u.id = a.admin_id
       ${since ? "WHERE a.created_at >= ?" : ""}
       ORDER BY a.created_at DESC LIMIT ${REPORT_LIMIT}`,
      since ? [since] : []
    );
    const headers = ["id","action","target_type","target_id","created_at","admin_email"];
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="pickabuuu-audit-${Date.now()}.csv"`);
    return res.send(buildCsv(rows as any[], headers));
  } catch (e) { return serverError(res, e); }
});

router.get("/reports/credit_logs", async (req: Request, res: Response) => {
  const since = req.query.since as string | undefined;
  try {
    const [rows] = await db.query(
      `SELECT ct.id, u.email, ct.type, ct.amount, ct.free_balance_after, ct.paid_balance_after, ct.reason, ct.created_at
       FROM credit_transactions ct JOIN users u ON u.id = ct.user_id
       ${since ? "WHERE ct.created_at >= ?" : ""}
       ORDER BY ct.created_at DESC LIMIT ${REPORT_LIMIT}`,
      since ? [since] : []
    );
    const headers = ["id","email","type","amount","free_balance_after","paid_balance_after","reason","created_at"];
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="pickabuuu-credit-logs-${Date.now()}.csv"`);
    return res.send(buildCsv(rows as any[], headers));
  } catch (e) { return serverError(res, e); }
});

router.get("/commitments", async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 50;
  const offset = (page - 1) * limit;
  try {
    const [rows] = await db.query(
      `SELECT c.id, c.gifter_name, c.gifter_email, c.committed_at, c.received_at, c.pledge_amount,
              wi.name AS item_name, w.event_name, w.slug, u.email as creator_email
       FROM commitments c
       LEFT JOIN wish_items wi ON wi.id = c.wish_item_id
       LEFT JOIN wishlists w ON w.id = c.wishlist_id
       LEFT JOIN users u ON u.id = w.user_id
       ORDER BY c.committed_at DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

router.get("/audit", async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT a.id, a.action, a.target_type, a.target_id, a.target_data, a.created_at,
              COALESCE(u.email, 'platform admin') AS admin_email,
              COALESCE(u.name, 'Platform Admin')  AS admin_name
       FROM admin_audit_log a
       LEFT JOIN users u ON u.id = a.admin_id
       ORDER BY a.created_at DESC
       LIMIT 100`
    );
    return ok(res, rows);
  } catch (e) {
    return serverError(res, e);
  }
});

// ── VENDOR ADMIN ROUTES ───────────────────────────────────────────────────────

const SERVER_URL_ADMIN = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 4000}`;

function vendorSlugFrom(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-");
}

async function uniqueVendorSlug(base: string, excludeId?: number): Promise<string> {
  let slug = base;
  let suffix = 2;
  while (true) {
    const q = excludeId
      ? "SELECT id FROM vendors WHERE slug = ? AND id != ?"
      : "SELECT id FROM vendors WHERE slug = ?";
    const p = excludeId ? [slug, excludeId] : [slug];
    const [rows] = await db.query(q, p);
    if ((rows as any[]).length === 0) return slug;
    slug = `${base}-${suffix++}`;
  }
}

// GET /api/admin/vendors
router.get("/vendors", async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const search = req.query.search as string;
    const category = req.query.category as string;
    const city = req.query.city as string;
    const status = req.query.status as string;
    const dateRange = req.query.date_range as string;
    const offset = (page - 1) * limit;

    const wheres: string[] = ["deleted_at IS NULL"];
    const params: any[] = [];
    
    if (category && category !== "all") {
      wheres.push("category = ?");
      params.push(category);
    }

    if (city && city !== "all") {
      wheres.push("city = ?");
      params.push(city);
    }

    if (status === "active") {
      wheres.push("is_active = 1");
    } else if (status === "inactive") {
      wheres.push("is_active = 0");
    }

    if (dateRange) {
      if (dateRange === "today") wheres.push("DATE(created_at) = CURDATE()");
      else if (dateRange === "week") wheres.push("created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
      else if (dateRange === "month") wheres.push("created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)");
    }
    
    if (search) {
      wheres.push("(LOWER(business_name) LIKE ? OR LOWER(contact_email) LIKE ? OR LOWER(city) LIKE ?)");
      const term = `%${search.toLowerCase()}%`;
      params.push(term, term, term);
    }
    
    const whereStr = wheres.join(" AND ");

    const [countRows] = await db.query(`SELECT COUNT(*) as total FROM vendors WHERE ${whereStr}`, params) as any;
    const total = countRows[0].total;

    const [rows] = await db.query(
      `SELECT id, slug, business_name, category, subcategory, city, banner_url,
              is_active, is_featured, is_verified, total_leads, contact_name, contact_email, created_at
       FROM vendors WHERE ${whereStr} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return ok(res, { data: rows, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (e) { return serverError(res, e); }
});

// POST /api/admin/vendors (with banner upload)
router.post("/vendors", uploadMiddleware.single("banner"), async (req, res) => {
  const { business_name, category, subcategory, city, areas_served, about,
          website_url, whatsapp_number, instagram_url, contact_name, contact_email,
          is_active, is_featured, is_verified } = req.body;
  if (!business_name || !category || !city) return badRequest(res, "business_name, category, city required");

  const banner_url = (req as any).file
    ? `${SERVER_URL_ADMIN}/uploads/${(req as any).file.filename}`
    : (req.body.banner_url ?? null);

  try {
    const slug = await uniqueVendorSlug(vendorSlugFrom(business_name));
    const [ins] = await db.query(
      `INSERT INTO vendors (slug, business_name, category, subcategory, city, areas_served, about,
          website_url, whatsapp_number, instagram_url, contact_name, contact_email,
          banner_url, is_active, is_featured, is_verified)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [slug, business_name, category, subcategory ?? null, city, areas_served ?? null,
       about ?? null, website_url ?? null, whatsapp_number ?? null, instagram_url ?? null,
       contact_name ?? null, contact_email ?? null, banner_url,
       is_active === "true" || is_active === true ? 1 : 0,
       is_featured === "true" || is_featured === true ? 1 : 0,
       is_verified === "true" || is_verified === true ? 1 : 0]
    );
    return created(res, { id: (ins as any).insertId, slug });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/admin/vendors/:id
router.put("/vendors/:id", uploadMiddleware.single("banner"), async (req, res) => {
  const { id } = req.params;
  const { business_name, category, subcategory, city, areas_served, about,
          website_url, whatsapp_number, instagram_url, contact_name, contact_email,
          is_active, is_featured, is_verified } = req.body;

  const banner_url = (req as any).file
    ? `${SERVER_URL_ADMIN}/uploads/${(req as any).file.filename}`
    : (req.body.banner_url ?? null);

  try {
    await db.query(
      `UPDATE vendors SET business_name=COALESCE(?,business_name), category=COALESCE(?,category),
          subcategory=?, city=COALESCE(?,city), areas_served=?, about=?,
          website_url=?, whatsapp_number=?, instagram_url=?, contact_name=?, contact_email=?,
          banner_url=COALESCE(?,banner_url),
          is_active=COALESCE(?,is_active), is_featured=COALESCE(?,is_featured), is_verified=COALESCE(?,is_verified)
       WHERE id=?`,
      [business_name ?? null, category ?? null, subcategory ?? null, city ?? null,
       areas_served ?? null, about ?? null, website_url ?? null, whatsapp_number ?? null,
       instagram_url ?? null, contact_name ?? null, contact_email ?? null,
       banner_url,
       is_active !== undefined ? (is_active === "true" || is_active === true ? 1 : 0) : null,
       is_featured !== undefined ? (is_featured === "true" || is_featured === true ? 1 : 0) : null,
       is_verified !== undefined ? (is_verified === "true" || is_verified === true ? 1 : 0) : null,
       id]
    );
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/admin/vendors/:id - Moved to rejected list
router.delete("/vendors/:id", async (req: Request, res: Response) => {
  try {
    const [vRows] = await db.query("SELECT id, business_name, slug, contact_email FROM vendors WHERE id = ?", [req.params.id]) as any;
    if (!vRows.length) return notFound(res, "Vendor not found");
    const adminId = (req as any).user?.user_id ?? "unknown";
    
    // Check if they have an email, mark all their registrations as rejected
    if (vRows[0].contact_email) {
      await db.query("UPDATE vendor_registrations SET status = 'rejected' WHERE contact_email = ?", [vRows[0].contact_email]);
    }

    await db.query(
      "UPDATE vendors SET deleted_at = NOW(), deleted_by = ?, is_active = 0 WHERE id = ?",
      [adminId, req.params.id]
    );
    await db.query(
      "INSERT INTO admin_audit_log (admin_id, action, target_type, target_id, target_data) VALUES (?,?,?,?,?)",
      [adminId, "delete", "vendor", req.params.id, JSON.stringify({ business_name: vRows[0].business_name, slug: vRows[0].slug })]
    );
    return ok(res, { deleted: true });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/admin/vendors/:id/toggle-active
router.put("/vendors/:id/toggle-active", async (req, res) => {
  try {
    await db.query("UPDATE vendors SET is_active = NOT is_active WHERE id = ?", [req.params.id]);
    return ok(res, { toggled: true });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/admin/vendors/:id/toggle-featured
router.put("/vendors/:id/toggle-featured", async (req, res) => {
  try {
    await db.query("UPDATE vendors SET is_featured = NOT is_featured WHERE id = ?", [req.params.id]);
    return ok(res, { toggled: true });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/admin/vendors/:id/toggle-verified
router.put("/vendors/:id/toggle-verified", async (req, res) => {
  try {
    await db.query("UPDATE vendors SET is_verified = NOT is_verified WHERE id = ?", [req.params.id]);
    return ok(res, { toggled: true });
  } catch (e) { return serverError(res, e); }
});

// GET /api/admin/vendors/:id/leads
router.get("/vendors/:id/leads", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT user_name, user_phone, user_email, whatsapp_sent, email_sent, created_at
       FROM vendor_leads WHERE vendor_id = ? ORDER BY created_at DESC`,
      [req.params.id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// ── Vendor pay-per-lead: pricing + wallet admin (see VENDOR_MONETIZATION_PLAN.md)
// GET /api/admin/vendor-pricing — free leads quota and subscription price
router.get("/vendor-pricing", async (_req: Request, res: Response) => {
  try {
    const freeLeads = await getSetting("vendor_free_leads_quota", 10);
    const subPrice = await getSetting("vendor_subscription_base_price_paise", 199900);
    return ok(res, {
      vendor_free_leads_quota: Number(freeLeads),
      vendor_subscription_base_price_paise: Number(subPrice),
    });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/admin/vendor-pricing — update free leads and subscription settings
router.put("/vendor-pricing", async (req: Request, res: Response) => {
  const freeLeads = Math.round(Number(req.body?.vendor_free_leads_quota));
  const subPrice = Math.round(Number(req.body?.vendor_subscription_base_price_paise));
  
  if (!Number.isFinite(freeLeads) || freeLeads < 0) return badRequest(res, "vendor_free_leads_quota must be a non-negative integer");
  if (!Number.isFinite(subPrice) || subPrice < 0) return badRequest(res, "vendor_subscription_base_price_paise must be a non-negative integer");
  
  try {
    await db.query(
      `INSERT INTO platform_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      ["vendor_free_leads_quota", freeLeads]
    );
    await db.query(
      `INSERT INTO platform_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      ["vendor_subscription_base_price_paise", subPrice]
    );
    clearSettingsCache();
    return ok(res, { message: "Vendor pricing settings updated" });
  } catch (e) { return serverError(res, e); }
});

// GET /api/admin/vendor-registrations
router.get("/vendor-registrations", async (req, res) => {
  const { status } = req.query;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const search = req.query.search as string;
  const category = req.query.category as string;
  const city = req.query.city as string;
  const dateRange = req.query.date_range as string;
  const offset = (page - 1) * limit;

  const wheres: string[] = [];
  const params: any[] = [];
  
  if (status && status !== "all") { wheres.push("status = ?"); params.push(status); }
  
  if (category && category !== "all") {
    wheres.push("category = ?");
    params.push(category);
  }

  if (city && city !== "all") {
    wheres.push("city = ?");
    params.push(city);
  }

  if (dateRange) {
    if (dateRange === "today") wheres.push("DATE(created_at) = CURDATE()");
    else if (dateRange === "week") wheres.push("created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
    else if (dateRange === "month") wheres.push("created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)");
  }
  
  if (search) {
    wheres.push("(LOWER(business_name) LIKE ? OR LOWER(contact_email) LIKE ? OR LOWER(city) LIKE ?)");
    const term = `%${search.toLowerCase()}%`;
    params.push(term, term, term);
  }
  
  const where = wheres.length ? `WHERE ${wheres.join(" AND ")}` : "";
  
  try {
    const [countRows] = await db.query(`SELECT COUNT(*) as total FROM vendor_registrations ${where}`, params) as any;
    const total = countRows[0].total;

    const [rows] = await db.query(
      `SELECT * FROM vendor_registrations ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return ok(res, { data: rows, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/admin/vendor-registrations/:id/approve
router.put("/vendor-registrations/:id/approve", async (req, res) => {
  try {
    const [regRows] = await db.query(
      "SELECT * FROM vendor_registrations WHERE id = ?", [req.params.id]
    ) as any;
    if (!regRows.length) return notFound(res, "Registration not found");
    const reg = regRows[0];

    // Mark registration approved
    await db.query("UPDATE vendor_registrations SET status = 'approved' WHERE id = ?", [req.params.id]);

    // Bug Fix: Prevent multiple vendors with the same email to avoid the login LIMIT 1 trap
    if (reg.contact_email) {
      const [existingEmail] = await db.query(
        "SELECT id FROM vendors WHERE LOWER(contact_email) = ? AND deleted_at IS NULL LIMIT 1",
        [reg.contact_email.toLowerCase()]
      ) as any;

      if (existingEmail.length > 0) {
        return ok(res, { message: "Registration approved. (Existing vendor found, duplicate creation skipped)." });
      }
    }

    // Auto-create vendor record if not already present
    const [existing] = await db.query(
      "SELECT id FROM vendors WHERE business_name = ? AND city = ? LIMIT 1",
      [reg.business_name, reg.city]
    ) as any;

    if (!existing.length) {
      const slugBase = reg.business_name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
      const suffix = Math.random().toString(36).slice(2, 7);
      const slug = `${slugBase}-${suffix}`;
      await db.query(
        `INSERT INTO vendors (slug, business_name, category, subcategory, city, areas_served, about,
            banner_url, website_url, whatsapp_number, instagram_url, contact_name, contact_email,
            password_hash, business_type, years_in_business, price_band, willing_to_travel, travel_details,
            portfolio_samples, gallery_urls, preferred_contact, gstin, role_in_business, marketing_opt_in,
            utm_source, utm_medium, utm_campaign, is_active, is_featured, is_verified)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,0,0)`,
        [slug, reg.business_name, reg.category, reg.subcategory ?? null, reg.city,
         reg.areas_served ?? null, reg.about ?? null, reg.banner_url ?? null,
         reg.website_url ?? null, reg.whatsapp_number ?? null,
         reg.instagram_url ?? null, reg.contact_name ?? null, reg.contact_email ?? null,
         reg.password_hash ?? null, reg.business_type ?? null, reg.years_in_business ?? null,
         reg.price_band ?? null, reg.willing_to_travel ?? 0, reg.travel_details ?? null,
         reg.portfolio_samples ? JSON.stringify(reg.portfolio_samples) : null, 
         reg.portfolio_samples ? JSON.stringify(reg.portfolio_samples) : null, 
         reg.preferred_contact ? JSON.stringify(reg.preferred_contact) : null, 
         reg.gstin ?? null,
         reg.role_in_business ?? null, reg.marketing_opt_in ?? 0,
         reg.utm_source ?? null, reg.utm_medium ?? null, reg.utm_campaign ?? null]
      );
    }

    // Let the applicant know they're live (best-effort).
    if (reg.contact_email) {
      sendVendorApprovedEmail({
        to: reg.contact_email,
        contactName: reg.contact_name,
        businessName: reg.business_name,
      }).catch(() => {});
    }

    return ok(res, { approved: true });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/admin/vendor-registrations/:id/reject
router.put("/vendor-registrations/:id/reject", async (req, res) => {
  try {
    const [regRows] = await db.query(
      "SELECT * FROM vendor_registrations WHERE id = ?", [req.params.id]
    ) as any;
    if (!regRows.length) return notFound(res, "Registration not found");
    const reg = regRows[0];

    await db.query("UPDATE vendor_registrations SET status = 'rejected' WHERE id = ?", [req.params.id]);

    if (reg.contact_email) {
      sendVendorRejectedEmail({
        to: reg.contact_email,
        contactName: reg.contact_name,
        businessName: reg.business_name,
      }).catch(() => {});
    }

    return ok(res, { rejected: true });
  } catch (e) { return serverError(res, e); }
});

// ── Platform Settings ─────────────────────────────────────────────────────────

router.get("/settings", async (req: Request, res: Response) => {
  if ((req.user as any)?.admin_role !== "super_admin" && (req.user as any)?.email !== process.env.SUPER_ADMIN_EMAIL) {
     return badRequest(res, "Only super admins can view settings");
  }
  try {
    const [rows] = await db.query("SELECT setting_key, setting_value, setting_type FROM platform_settings");
    const settings = (rows as any[]).reduce((acc, row) => {
      let val: any = row.setting_value;
      if (row.setting_type === 'number') val = Number(val);
      if (row.setting_type === 'boolean') val = val === 'true';
      if (row.setting_type === 'json') val = JSON.parse(val);
      acc[row.setting_key] = val;
      return acc;
    }, {});
    return ok(res, settings);
  } catch (e) { return serverError(res, e); }
});

router.put("/settings", async (req: Request, res: Response) => {
  if ((req.user as any)?.admin_role !== "super_admin" && (req.user as any)?.email !== process.env.SUPER_ADMIN_EMAIL) {
     return badRequest(res, "Only super admins can update settings");
  }
  const updates = req.body; // Expects an object { free_tier_credits: 5, maintenance_mode: true, etc }
  if (!updates || typeof updates !== "object") return badRequest(res, "Invalid payload");

  try {
    for (const [key, value] of Object.entries(updates)) {
      let strVal = String(value);
      if (typeof value === "boolean") strVal = value ? "true" : "false";
      if (typeof value === "object") strVal = JSON.stringify(value);
      
      await db.query(
        "INSERT INTO platform_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?",
        [key, strVal, strVal]
      );
    }
    clearSettingsCache();
    return ok(res, { success: true });
  } catch (e) { return serverError(res, e); }
});

// ── Admin Team ─────────────────────────────────────────────────────────────────

router.get("/team", async (req: Request, res: Response) => {
  try {
    const [admins] = await db.query(
      `SELECT u.id, u.email, u.name, p.admin_role, p.is_admin, 'active' as status
       FROM users u
       JOIN profiles p ON p.id = u.id
       WHERE p.is_admin = 1`
    );
    const [invites] = await db.query(
      `SELECT id, email, role as admin_role, status, created_at
       FROM admin_invites WHERE status = 'pending'`
    );
    return ok(res, [...(admins as any[]), ...(invites as any[])]);
  } catch (e) { return serverError(res, e); }
});

router.post("/team/invite", async (req: Request, res: Response) => {
  const parsed = z.object({
    email: z.string().email(),
    role: z.enum(["super_admin", "moderator", "support"]),
  }).safeParse(req.body);
  
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);
  
  // Only super admins can invite
  if ((req.user as any)?.admin_role !== "super_admin" && (req.user as any)?.email !== process.env.SUPER_ADMIN_EMAIL) {
     return badRequest(res, "Only super admins can invite team members");
  }

  const { email, role } = parsed.data;
  
  try {
    // Check if already admin
    const [existing] = await db.query(
      "SELECT id FROM profiles WHERE email = ? AND is_admin = 1", [email]
    ) as any;
    if (existing.length) return badRequest(res, "User is already an admin");

    const [userRows] = await db.query("SELECT id FROM users WHERE email = ?", [email]) as any;

    // Clean up any old pending invites for this email to prevent duplicates
    await db.query("DELETE FROM admin_invites WHERE email = ? AND status = 'pending'", [email]);
    if (userRows.length > 0) {
      await db.query("DELETE FROM notifications WHERE user_id = ? AND type = 'admin_invite' AND is_read = 0", [userRows[0].id]);
    }

    const id = uuidv4();
    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await db.query(
      `INSERT INTO admin_invites (id, email, role, token, invited_by, expires_at)
       VALUES (?,?,?,?,?,?)`,
      [id, email, role, token, req.user!.user_id, expires]
    );

    // Dynamic import for email to avoid circular deps or just regular import if available
    const { sendAdminInviteEmail } = require("../utils/email");
    await sendAdminInviteEmail(email, role, token);

    // If the user already has an account, send them an in-app notification
    if (userRows.length > 0) {
      const { createNotification } = require("../utils/notify");
      const roleName = role === "super_admin" ? "Super Admin" : role === "moderator" ? "Moderator" : "Support";
      await createNotification({
        userId: userRows[0].id,
        type: "admin_invite",
        title: "Admin Invitation",
        body: `You have been invited to join the admin team as a ${roleName}.`,
        link: `/?admin_invite_token=${token}`
      });
    }

    return ok(res, { success: true });
  } catch (e) { return serverError(res, e); }
});

router.delete("/team/invite/:id", async (req: Request, res: Response) => {
  if ((req.user as any)?.admin_role !== "super_admin" && (req.user as any)?.email !== process.env.SUPER_ADMIN_EMAIL) {
     return badRequest(res, "Only super admins can revoke invites");
  }
  try {
    await db.query("DELETE FROM admin_invites WHERE id = ?", [req.params.id]);
    return ok(res, { success: true });
  } catch (e) { return serverError(res, e); }
});

router.put("/team/:id", async (req: Request, res: Response) => {
  if ((req.user as any)?.admin_role !== "super_admin" && (req.user as any)?.email !== process.env.SUPER_ADMIN_EMAIL) {
     return badRequest(res, "Only super admins can update team members");
  }
  const { admin_role } = req.body;
  if (!admin_role) return badRequest(res, "admin_role required");
  try {
    const [rows] = await db.query("SELECT email, admin_role FROM profiles WHERE id = ?", [req.params.id]);
    const target = (rows as any[])[0];
    if (target && (target.admin_role === "super_admin" || target.email === process.env.SUPER_ADMIN_EMAIL)) {
       return badRequest(res, "Cannot change the role of a super admin");
    }

    await db.query("UPDATE profiles SET admin_role = ? WHERE id = ?", [admin_role, req.params.id]);
    const { pushToUser } = require("../utils/sse");
    pushToUser(req.params.id, "logout", {});
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

router.delete("/team/:id", async (req: Request, res: Response) => {
  if ((req.user as any)?.admin_role !== "super_admin" && (req.user as any)?.email !== process.env.SUPER_ADMIN_EMAIL) {
     return badRequest(res, "Only super admins can remove team members");
  }
  try {
    const [rows] = await db.query("SELECT email, admin_role FROM profiles WHERE id = ?", [req.params.id]);
    const target = (rows as any[])[0];
    if (target && (target.admin_role === "super_admin" || target.email === process.env.SUPER_ADMIN_EMAIL)) {
       return badRequest(res, "Cannot remove a super admin");
    }

    await db.query("UPDATE profiles SET is_admin = 0, admin_role = NULL WHERE id = ?", [req.params.id]);
    const { pushToUser } = require("../utils/sse");
    pushToUser(req.params.id, "logout", {});
    return ok(res, { success: true });
  } catch (e) { return serverError(res, e); }
});

// GET /api/admin/history
router.get("/history", async (req, res) => {
  if (req.user?.admin_role !== "super_admin") return badRequest(res, "Only super admins can view history");
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 10));
    const search = req.query.search as string;
    const type = req.query.type as string;
    const dateRange = req.query.date_range as string;
    const deletedBy = req.query.deleted_by as string;
    const history = await getHistory(search, type, dateRange, deletedBy, page, limit);
    return ok(res, history);
  } catch (e) { return serverError(res, e); }
});

// POST /api/admin/history/:id/restore
router.post("/history/:id/restore", async (req, res) => {
  if (req.user?.admin_role !== "super_admin") return badRequest(res, "Only super admins can restore items");
  try {
    await restoreFromTrash(parseInt(req.params.id));
    return ok(res, { restored: true });
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/admin/history/:id
router.delete("/history/:id", async (req, res) => {
  if (req.user?.admin_role !== "super_admin") return badRequest(res, "Only super admins can permanently delete items");
  try {
    await deletePermanently(parseInt(req.params.id));
    return ok(res, { deleted: true });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/admin/vendor-registrations/:id/pending
router.put("/vendor-registrations/:id/pending", async (req, res) => {
  try {
    const [regRows] = await db.query(
      "SELECT * FROM vendor_registrations WHERE id = ?", [req.params.id]
    ) as any;
    if (!regRows.length) return notFound(res, "Registration not found");

    await db.query("UPDATE vendor_registrations SET status = 'pending' WHERE id = ?", [req.params.id]);

    return ok(res, { pending: true });
  } catch (e) { return serverError(res, e); }
});

// ── Phase 5: Featured Curation ──────────────────────────────────────────────

// GET /api/admin/featured — list all featured slots
router.get("/featured", async (_req: Request, res: Response) => {
  try {
    const [slots] = await db.query(`
      SELECT fs.*, w.display_name, w.event_type, w.slug as wishlist_slug,
             w.cover_image_url, w.cover_variants
      FROM featured_slots fs
      JOIN wishlists w ON fs.wishlist_id = w.id
      WHERE fs.expires_at IS NULL OR fs.expires_at > NOW()
      ORDER BY fs.scope, fs.position ASC
    `);
    return ok(res, slots);
  } catch (e) { return serverError(res, e); }
});

// POST /api/admin/featured — create a featured slot
router.post("/featured", async (req: Request, res: Response) => {
  try {
    const { wishlist_id, scope = "homepage", scope_value, position = 0, expires_at } = req.body;
    if (!wishlist_id) return badRequest(res, "wishlist_id is required");

    const id = uuidv4();
    await db.query(
      `INSERT INTO featured_slots (id, wishlist_id, scope, scope_value, position, expires_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, wishlist_id, scope, scope_value || null, position, expires_at || null, req.user?.user_id || "platform-admin"]
    );

    // Also mark the wishlist as featured
    await db.query("UPDATE wishlists SET is_featured = 1 WHERE id = ?", [wishlist_id]);

    return created(res, { id });
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/admin/featured/:id — remove a featured slot
router.delete("/featured/:id", async (req: Request, res: Response) => {
  try {
    const [slots] = await db.query("SELECT wishlist_id FROM featured_slots WHERE id = ?", [req.params.id]);
    const slot = (slots as any[])[0];
    if (!slot) return notFound(res, "Featured slot not found");

    await db.query("DELETE FROM featured_slots WHERE id = ?", [req.params.id]);

    // Check if there are any remaining slots for this wishlist
    const [remaining] = await db.query(
      "SELECT id FROM featured_slots WHERE wishlist_id = ?",
      [slot.wishlist_id]
    );
    if ((remaining as any[]).length === 0) {
      await db.query("UPDATE wishlists SET is_featured = 0 WHERE id = ?", [slot.wishlist_id]);
    }

    return ok(res, { deleted: true });
  } catch (e) { return serverError(res, e); }
});

// PATCH /api/admin/featured/:id — update position or expiry
router.patch("/featured/:id", async (req: Request, res: Response) => {
  try {
    const { position, expires_at } = req.body;
    const sets: string[] = [];
    const params: any[] = [];

    if (position !== undefined) { sets.push("position = ?"); params.push(position); }
    if (expires_at !== undefined) { sets.push("expires_at = ?"); params.push(expires_at); }

    if (sets.length === 0) return badRequest(res, "Nothing to update");

    params.push(req.params.id);
    await db.query(`UPDATE featured_slots SET ${sets.join(", ")} WHERE id = ?`, params);

    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

// ── Phase 5: Feature Flags ──────────────────────────────────────────────────

// GET /api/admin/flags — list all feature flags
router.get("/flags", async (_req: Request, res: Response) => {
  try {
    const [flags] = await db.query(
      "SELECT * FROM feature_flags ORDER BY flag_key, scope"
    );
    return ok(res, flags);
  } catch (e) { return serverError(res, e); }
});

// POST /api/admin/flags — create or update a feature flag
router.post("/flags", async (req: Request, res: Response) => {
  try {
    const { flag_key, flag_value, scope } = req.body;
    if (!flag_key) return badRequest(res, "flag_key is required");

    const id = uuidv4();
    await db.query(
      `INSERT INTO feature_flags (id, flag_key, flag_value, scope, updated_by)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE flag_value = VALUES(flag_value), updated_by = VALUES(updated_by)`,
      [id, flag_key, flag_value ? 1 : 0, scope || null, req.user?.user_id || "platform-admin"]
    );

    return ok(res, { flag_key, flag_value, scope });
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/admin/flags/:id — delete a feature flag
router.delete("/flags/:id", async (req: Request, res: Response) => {
  try {
    await db.query("DELETE FROM feature_flags WHERE id = ?", [req.params.id]);
    return ok(res, { deleted: true });
  } catch (e) { return serverError(res, e); }
});

// POST /api/admin/wishlists/:id/feature — quick feature toggle
router.post("/wishlists/:id/feature", async (req: Request, res: Response) => {
  try {
    const { scope = "homepage", scope_value, expires_at } = req.body;
    const wishlistId = req.params.id;

    // Check the wishlist exists and is public
    const [wishlists] = await db.query(
      "SELECT id, display_name FROM wishlists WHERE id = ? AND is_public = 1",
      [wishlistId]
    );
    if ((wishlists as any[]).length === 0) {
      return notFound(res, "Wishlist not found or not public");
    }

    // Create featured slot
    const id = uuidv4();
    await db.query(
      `INSERT INTO featured_slots (id, wishlist_id, scope, scope_value, position, expires_at, created_by)
       VALUES (?, ?, ?, ?, 0, ?, ?)`,
      [id, wishlistId, scope, scope_value || null, expires_at || null, req.user?.user_id || "platform-admin"]
    );
    await db.query("UPDATE wishlists SET is_featured = 1 WHERE id = ?", [wishlistId]);

    return ok(res, { featured: true, slot_id: id });
  } catch (e) { return serverError(res, e); }
});
// ── System Health ────────────────────────────────────────────────────────────
router.get("/health", async (_req: Request, res: Response) => {
  try {
    const start = Date.now();
    await db.query("SELECT 1");
    const db_latency_ms = Date.now() - start;

    const mem = process.memoryUsage();
    const memory = {
      used_mb: Math.round(mem.heapUsed / 1024 / 1024),
      total_mb: Math.round(mem.heapTotal / 1024 / 1024),
      rss_mb: Math.round(mem.rss / 1024 / 1024),
    };

    return ok(res, {
      db_ok: true,
      db_latency_ms,
      uptime_seconds: Math.floor(process.uptime()),
      node_version: process.version,
      memory,
      env: { NODE_ENV: process.env.NODE_ENV || "development" },
    });
  } catch (e) { return serverError(res, e); }
});

// ── Platform Settings ────────────────────────────────────────────────────────
router.get("/settings", async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT setting_key, setting_value, setting_type FROM platform_settings") as any;
    const settings: Record<string, any> = {
      free_tier_credits: 3,
      platform_email: "hello@pickabuuu.com",
      maintenance_mode: false,
    };
    for (const row of rows) {
      if (row.setting_type === 'number') settings[row.setting_key] = Number(row.setting_value);
      else if (row.setting_type === 'boolean') settings[row.setting_key] = row.setting_value === 'true';
      else if (row.setting_type === 'json') {
        try { settings[row.setting_key] = JSON.parse(row.setting_value); } catch { settings[row.setting_key] = row.setting_value; }
      } else settings[row.setting_key] = row.setting_value;
    }
    return ok(res, settings);
  } catch (e) { return serverError(res, e); }
});

router.put("/settings", async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    for (const [k, v] of Object.entries(body)) {
      const type = typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : typeof v === 'object' ? 'json' : 'string';
      const valStr = typeof v === 'object' ? JSON.stringify(v) : String(v);
      await db.query(
        `INSERT INTO platform_settings (setting_key, setting_value, setting_type)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), setting_type = VALUES(setting_type), updated_at = NOW()`,
        [k, valStr, type]
      );
    }
    clearSettingsCache();
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

// ── Trash & History ─────────────────────────────────────────────────────────
router.get("/history", async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string;
    const type = req.query.type as string;
    const dateRange = req.query.date_range as string;
    const deletedBy = req.query.deleted_by as string;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);

    const history = await getHistory(search, type, dateRange, deletedBy, page, limit);
    return ok(res, history);
  } catch (e) { return serverError(res, e); }
});

router.post("/history/restore/:id", async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    await restoreFromTrash(id);
    return ok(res, { restored: true });
  } catch (e) { return serverError(res, e); }
});

router.delete("/history/:id", async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    await deletePermanently(id);
    return ok(res, { deleted: true });
  } catch (e) { return serverError(res, e); }
});

export default router;


