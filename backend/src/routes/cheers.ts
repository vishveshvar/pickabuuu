import { Router, Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import db from "../db";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { ok, created, badRequest, forbidden, notFound, serverError, noContent } from "../utils/response";
import { createNotification } from "../utils/notify";
import { sendCheerReceivedEmail } from "../utils/email";
import jwt from "jsonwebtoken";

const router = Router();

// GET /api/cheers/pending — pending cheers + flagged items across owner's wishlists
router.get("/pending", requireAuth, async (req: Request, res: Response) => {
  try {
    const [lists] = await db.query("SELECT id FROM wishlists WHERE user_id = ?", [req.user!.user_id]);
    const ids = (lists as any[]).map((l: any) => l.id);
    if (ids.length === 0) return ok(res, { cheers: [], flagged: [] });
    const ph = ids.map(() => "?").join(",");
    const [[cheers], [flagged]] = await Promise.all([
      db.query(
        `SELECT id, guest_name, message, wishlist_id, created_at FROM cheers WHERE wishlist_id IN (${ph}) AND approval_status = 'pending' ORDER BY created_at DESC`,
        ids
      ),
      db.query(
        `SELECT id, name, flagged_reason, wishlist_id FROM wish_items WHERE wishlist_id IN (${ph}) AND flagged = 1`,
        ids
      ),
    ]);
    return ok(res, { cheers, flagged });
  } catch (e) { return serverError(res, e); }
});

router.get("/:wishlist_id", async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM cheers WHERE wishlist_id = ? AND approval_status = 'approved' ORDER BY created_at DESC",
      [req.params.wishlist_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// Cheers are open to guests (like gifting) — they're held for the host's approval,
// so an account isn't required. Logged-in users are linked via gifter_user_id.
router.post("/", optionalAuth, async (req: Request, res: Response) => {
  const parsed = z.object({
    wishlist_id: z.string().uuid(),
    guest_name: z.string().min(1, "Please enter your name").max(60),
    message: z.string().min(1, "Please write a message").max(280),
  }).safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    const id = uuidv4();
    const { wishlist_id, guest_name, message } = parsed.data;
    // Created as 'approved' by default, meaning they are immediately public.
    await db.query(
      "INSERT INTO cheers (id, wishlist_id, gifter_user_id, guest_name, message, approval_status) VALUES (?,?,?,?,?,'approved')",
      [id, wishlist_id, req.user?.user_id ?? null, guest_name, message]
    );
    
    // Fetch wishlist to get owner user_id
    // Fetch wishlist to get owner user_id and email
    const [lists] = await db.query(
      `SELECT w.user_id, w.event_name, w.event_type, w.event_type_custom, w.slug, p.name AS owner_name, p.email AS owner_email
       FROM wishlists w JOIN profiles p ON p.id = w.user_id WHERE w.id = ?`,
      [wishlist_id]
    );
    const wl = (lists as any[])[0];
    
    if (wl) {
      // Send a feed notification to the host since the cheer is immediately public
      await createNotification({
        userId: wl.user_id,
        type: "cheer",
        title: `${guest_name} sent a cheer!`,
        body: `"${message}"`,
        link: `/w/${wl.slug}`,
        entityId: id,
      });

      // Send email to the host
      sendCheerReceivedEmail({
        ownerEmail: wl.owner_email,
        ownerName: wl.owner_name,
        guestName: guest_name,
        message: message,
        wishlistTitle: wl.event_name || wl.event_type_custom || (wl.event_type && wl.event_type !== 'other' ? wl.event_type : 'your wishlist'),
        wishlistSlug: wl.slug,
      }).catch(() => {});
    }

    const [rows] = await db.query("SELECT * FROM cheers WHERE id = ?", [id]);
    const cheerData = (rows as any[])[0];
    const token = jwt.sign({ cheer_id: id }, process.env.JWT_SECRET || "default_pickabuuu_secret", { expiresIn: "365d" });
    return created(res, { ...cheerData, delete_token: token });
  } catch (e) { return serverError(res, e); }
});

router.put("/:id", requireAuth, async (req: Request, res: Response) => {
  const { approval_status } = req.body;
  if (!["approved","rejected"].includes(approval_status)) return badRequest(res, "Invalid status");
  try {
    const [rows] = await db.query(
      "SELECT c.*, w.user_id AS owner FROM cheers c JOIN wishlists w ON w.id = c.wishlist_id WHERE c.id = ?",
      [req.params.id]
    );
    const cheer = (rows as any[])[0];
    if (!cheer) return notFound(res);
    if (cheer.owner !== req.user!.user_id) return forbidden(res);
    await db.query("UPDATE cheers SET approval_status = ?, reviewed_at = NOW() WHERE id = ?", [approval_status, req.params.id]);
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

router.delete("/:id", optionalAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT c.*, w.user_id AS owner FROM cheers c JOIN wishlists w ON w.id = c.wishlist_id WHERE c.id = ?",
      [req.params.id]
    );
    const cheer = (rows as any[])[0];
    if (!cheer) return notFound(res);
    
    let isAuthorized = false;
    if (req.user && (cheer.owner === req.user.user_id || cheer.gifter_user_id === req.user.user_id)) {
      isAuthorized = true;
    }
    
    const guestToken = req.headers["x-cheer-token"] as string;
    if (guestToken) {
      try {
        const decoded = jwt.verify(guestToken, process.env.JWT_SECRET || "default_pickabuuu_secret") as any;
        if (decoded.cheer_id === req.params.id) {
          isAuthorized = true;
        }
      } catch (e) {
        // invalid token
      }
    }
    
    if (!isAuthorized) return forbidden(res);
    
    await db.query("DELETE FROM cheers WHERE id = ?", [req.params.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

router.post("/:id/flag", async (req: Request, res: Response) => {
  const { reason } = req.body;
  if (!reason) return badRequest(res, "Reason required");
  try {
    await db.query(
      "UPDATE cheers SET flagged = 1, flagged_reason = ?, flagged_at = NOW() WHERE id = ?",
      [reason.substring(0, 255), req.params.id]
    );
    return ok(res, { flagged: true });
  } catch (e) { return serverError(res, e); }
});

export default router;
