import { Router, Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { ok, created, badRequest, forbidden, notFound, serverError, noContent } from "../utils/response";
import { sendCohostInviteEmail } from "../utils/email";
import { createNotification } from "../utils/notify";

const router = Router();

// GET /api/cohosts/:wishlist_id — list co-hosts
router.get("/:wishlist_id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [wlRows] = await db.query("SELECT user_id FROM wishlists WHERE id = ?", [req.params.wishlist_id]);
    if ((wlRows as any[])[0]?.user_id !== req.user!.user_id) return forbidden(res);
    const [rows] = await db.query(
      "SELECT * FROM wishlist_collaborators WHERE wishlist_id = ? ORDER BY created_at DESC",
      [req.params.wishlist_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// POST /api/cohosts — invite a co-host by email
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const parsed = z.object({
    wishlist_id: z.string().uuid(),
    invited_email: z.string().email(),
  }).safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  try {
    const { wishlist_id, invited_email } = parsed.data;
    const [wlRows] = await db.query(
      "SELECT w.user_id, w.event_name, p.name AS owner_name FROM wishlists w JOIN profiles p ON p.id = w.user_id WHERE w.id = ?", 
      [wishlist_id]
    );
    const wl = (wlRows as any[])[0];
    if (wl?.user_id !== req.user!.user_id) return forbidden(res);

    // Check if user is blocked
    const [blockRows] = await db.query(
      "SELECT id FROM gifter_blocklist WHERE wishlist_id = ? AND LOWER(email) = ?",
      [wishlist_id, invited_email.toLowerCase()]
    );
    if ((blockRows as any[]).length > 0) {
      return badRequest(res, "Sorry, you have blocked this person.");
    }

    // Link to user account if they already exist
    const [userRows] = await db.query("SELECT id FROM profiles WHERE email = ?", [invited_email.toLowerCase()]);
    const collaboratorUserId = (userRows as any[])[0]?.id ?? null;

    const id = uuidv4();
    await db.query(
      "INSERT INTO wishlist_collaborators (id, wishlist_id, invited_email, collaborator_user_id, status) VALUES (?,?,?,?,'pending')",
      [id, wishlist_id, invited_email.toLowerCase(), collaboratorUserId]
    );

    if (collaboratorUserId) {
      await createNotification({
        userId: collaboratorUserId,
        type: "cohost_invite",
        title: `${wl.owner_name} invited you to co-host a wishlist!`,
        body: `You are now a co-host for "${wl.event_name}".`,
        link: `/dashboard/list/${wishlist_id}`,
      }).catch(console.error);
    }

    await sendCohostInviteEmail({
      to: invited_email.toLowerCase(),
      wishlistId: wishlist_id,
      eventName: wl.event_name,
      inviterName: wl.owner_name || "Someone",
    }).catch(console.error);
    const [newRows] = await db.query("SELECT * FROM wishlist_collaborators WHERE id = ?", [id]);
    return created(res, (newRows as any[])[0]);
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/cohosts/:id — remove a co-host
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT c.*, w.user_id AS owner FROM wishlist_collaborators c JOIN wishlists w ON w.id = c.wishlist_id WHERE c.id = ?",
      [req.params.id]
    );
    const entry = (rows as any[])[0];
    if (!entry) return notFound(res);
    if (entry.owner !== req.user!.user_id) return forbidden(res);
    await db.query("DELETE FROM wishlist_collaborators WHERE id = ?", [req.params.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

// GET /api/cohosts/user/pending — get pending invites for the logged in user
router.get("/user/pending", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      `SELECT c.id, c.wishlist_id, w.event_name, p.name AS inviter_name 
       FROM wishlist_collaborators c
       JOIN wishlists w ON w.id = c.wishlist_id
       JOIN profiles p ON p.id = w.user_id
       WHERE c.collaborator_user_id = ? AND c.status = 'pending'`,
      [req.user!.user_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// POST /api/cohosts/:id/accept — accept an invite
router.post("/:id/accept", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM wishlist_collaborators WHERE id = ? AND collaborator_user_id = ?",
      [req.params.id, req.user!.user_id]
    );
    if (!(rows as any[])[0]) return notFound(res);
    
    await db.query("UPDATE wishlist_collaborators SET status = 'accepted' WHERE id = ?", [req.params.id]);
    return ok(res, { success: true });
  } catch (e) { return serverError(res, e); }
});

// POST /api/cohosts/:id/decline — decline an invite
router.post("/:id/decline", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM wishlist_collaborators WHERE id = ? AND collaborator_user_id = ?",
      [req.params.id, req.user!.user_id]
    );
    if (!(rows as any[])[0]) return notFound(res);
    
    await db.query("DELETE FROM wishlist_collaborators WHERE id = ?", [req.params.id]);
    return ok(res, { success: true });
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/cohosts/wishlist/:wishlist_id/leave — co-host removes themselves
router.delete("/wishlist/:wishlist_id/leave", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(
      "SELECT id FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?",
      [req.params.wishlist_id, req.user!.user_id]
    );
    if (!(rows as any[])[0]) return notFound(res);
    
    await db.query("DELETE FROM wishlist_collaborators WHERE wishlist_id = ? AND collaborator_user_id = ?", 
      [req.params.wishlist_id, req.user!.user_id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

export default router;
