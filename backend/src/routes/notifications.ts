import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import db from "../db";
import { requireAuth, signStreamTicket, JwtPayload } from "../middleware/auth";
import { ok, notFound, serverError } from "../utils/response";
import { addClient, removeClient, addTopicClient, removeTopicClient } from "../utils/sse";
import { verifyUnsubToken, addGlobalOptOut, removeGlobalOptOut, isGloballyOptedOut } from "../utils/emailPrefs";

const router = Router();

// Per-category email types a user may toggle (essential + globally-handled keys excluded).
const ALLOWED_PREF_KEYS = ["welcome", "commitment_alert", "thank_you", "closing_reminder"];

function unsubConfirmPage(token: string, email: string): string {
  const safeToken = token.replace(/"/g, "&quot;");
  const safeEmail = email.replace(/[<>&]/g, "");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pickabuuu</title></head>
<body style="margin:0;font-family:Arial,sans-serif;background:#f5efe6;color:#3d1018;">
<div style="max-width:480px;margin:80px auto;background:#fffdf9;border-radius:8px;padding:40px;text-align:center;">
<h1 style="font-family:Georgia,serif;font-weight:400;color:#5c1220;">Pickabuuu</h1>
<p style="font-size:15px;line-height:1.7;color:#5a3030;">Unsubscribe <strong>${safeEmail}</strong> from Pickabuuu notification emails?</p>
<form method="POST" action="/api/notifications/unsubscribe" style="margin-top:20px;">
<input type="hidden" name="token" value="${safeToken}">
<button type="submit" style="background:#5c1220;color:#f5efe6;border:none;padding:12px 28px;border-radius:2px;font-size:13px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;">Confirm unsubscribe</button>
</form>
<a href="${process.env.FRONTEND_URL || "http://localhost:8080"}" style="display:inline-block;margin-top:16px;color:#9c7060;font-size:13px;">No, keep me subscribed</a>
</div></body></html>`;
}

function unsubPage(message: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pickabuuu</title></head>
<body style="margin:0;font-family:Arial,sans-serif;background:#f5efe6;color:#3d1018;">
<div style="max-width:480px;margin:80px auto;background:#fffdf9;border-radius:8px;padding:40px;text-align:center;">
<h1 style="font-family:Georgia,serif;font-weight:400;color:#5c1220;">Pickabuuu</h1>
<p style="font-size:15px;line-height:1.7;color:#5a3030;">${message}</p>
<a href="${process.env.FRONTEND_URL || "http://localhost:8080"}" style="display:inline-block;margin-top:16px;color:#9c7060;">Back to Pickabuuu</a>
</div></body></html>`;
}

// POST /api/notifications/stream-ticket — mint a short-lived (60s), SSE-scoped
// ticket for opening the stream. Authenticated with the normal Authorization
// header, so the long-lived session JWT never has to ride in a URL.
router.post("/stream-ticket", requireAuth, (req: Request, res: Response) => {
  return ok(res, { ticket: signStreamTicket(req.user!.user_id) });
});

// GET /api/notifications/stream?ticket=JWT — Server-Sent Events stream.
// The browser EventSource API can't set an Authorization header, so auth rides
// in the query string. We accept only the short-lived, SSE-scoped ticket above
// (NOT the 7-day session token) so a URL leaking into proxy/access logs expires
// in 60s and can't be replayed against the rest of the API.
router.get("/stream", (req: Request, res: Response) => {
  let userId: string;
  try {
    const payload = jwt.verify(String(req.query.ticket || ""), process.env.JWT_SECRET!) as JwtPayload & { scope?: string };
    if (payload.scope !== "sse") return res.status(401).end();
    userId = payload.user_id;
  } catch {
    return res.status(401).end();
  }

  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // prevent nginx from buffering the stream
  });
  res.flushHeaders?.();
  res.write(": connected\n\n");

  res.on("error", () => { /* prevent unhandled socket error */ });
  req.on("error", () => { /* prevent unhandled socket error */ });

  addClient(userId, res);

  // Heartbeat keeps the connection from being closed by idle proxies.
  const heartbeat = setInterval(() => {
    try {
      if (!res.writableEnded && !res.destroyed) {
        res.write(": ping\n\n");
      }
    } catch { /* gone */ }
  }, 25_000);

  req.on("close", () => {
    clearInterval(heartbeat);
    removeClient(userId, res);
    try { res.end(); } catch {}
  });
});

// GET /api/notifications/stream/topic/:topic — Public SSE stream for topics (e.g. wishlist slug)
router.get("/stream/topic/:topic", (req: Request, res: Response) => {
  const topic = req.params.topic;
  if (!topic) return res.status(400).end();

  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders?.();
  res.write(": connected\n\n");

  res.on("error", () => { /* prevent unhandled socket error */ });
  req.on("error", () => { /* prevent unhandled socket error */ });

  addTopicClient(topic, res);

  const heartbeat = setInterval(() => {
    try {
      if (!res.writableEnded && !res.destroyed) {
        res.write(": ping\n\n");
      }
    } catch { /* gone */ }
  }, 25_000);

  req.on("close", () => {
    clearInterval(heartbeat);
    removeTopicClient(topic, res);
    try { res.end(); } catch {}
  });
});

// GET /api/notifications — recent notifications for the logged-in user (paginated)
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    // Coerce + clamp to safe integers (inlined because mysql2 placeholders in
    // LIMIT/OFFSET can be unreliable across versions).
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const [rows] = await db.query(
      `SELECT n.id, n.type, n.title, n.body, n.link, n.entity_id, n.is_read, n.created_at,
              c.thank_you_sent_at, c.thank_you_message, c.reveal_name, c.gifter_name
       FROM notifications n
       LEFT JOIN commitments c ON n.entity_id = c.id AND n.type = 'commitment'
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      [req.user!.user_id]
    );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// GET /api/notifications/unread-count — bell badge: unread notifications +
// actionable items still shown in the dropdown (pending cheers + flagged items).
router.get("/unread-count", requireAuth, async (req: Request, res: Response) => {
  try {
    const uid = req.user!.user_id;
    const [rows] = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0)
       + (SELECT COUNT(*) FROM cheers WHERE approval_status = 'pending'
            AND wishlist_id IN (SELECT id FROM wishlists WHERE user_id = ?))
       + (SELECT COUNT(*) FROM wish_items WHERE flagged = 1
            AND wishlist_id IN (SELECT id FROM wishlists WHERE user_id = ?)) AS count`,
      [uid, uid, uid]
    );
    
    const [invites] = await db.query(
      `SELECT id, type, title, body, link FROM notifications WHERE user_id = ? AND type = 'admin_invite' AND is_read = 0`,
      [uid]
    );

    const [recent] = await db.query(
      `SELECT id, type, title, body, link, entity_id, created_at 
       FROM notifications 
       WHERE user_id = ? AND is_read = 0 AND created_at >= NOW() - INTERVAL 3 MINUTE
       ORDER BY created_at DESC LIMIT 5`,
      [uid]
    );

    return ok(res, { 
      count: Number((rows as any[])[0]?.count) || 0,
      invites: invites as any[],
      recent: recent as any[]
    });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/notifications/:id/read — mark one read
router.put("/:id/read", requireAuth, async (req: Request, res: Response) => {
  try {
    const [r] = await db.query(
      "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
      [req.params.id, req.user!.user_id]
    );
    if ((r as any).affectedRows === 0) return notFound(res);
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/notifications/:id — delete a notification
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [r] = await db.query(
      "DELETE FROM notifications WHERE id = ? AND user_id = ?",
      [req.params.id, req.user!.user_id]
    );
    if ((r as any).affectedRows === 0) return notFound(res);
    return ok(res, { deleted: true });
  } catch (e) { return serverError(res, e); }
});

// POST /api/notifications/read-all — mark everything read
router.post("/read-all", requireAuth, async (req: Request, res: Response) => {
  try {
    await db.query(
      "UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0",
      [req.user!.user_id]
    );
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

// GET /api/notifications/preferences — per-category prefs + global opt-out state
router.get("/preferences", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT notification_prefs FROM profiles WHERE id = ?", [req.user!.user_id]);
    const raw = (rows as any[])[0]?.notification_prefs;
    const preferences = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
    const unsubscribedAll = await isGloballyOptedOut(req.user!.email);
    return ok(res, { preferences, unsubscribedAll });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/notifications/preferences — merge per-category booleans (e.g. {"closing_reminder": false}).
// Enabling any category also clears a prior global "unsubscribe all".
router.put("/preferences", requireAuth, async (req: Request, res: Response) => {
  try {
    const incoming = (req.body || {}) as Record<string, unknown>;
    const [rows] = await db.query("SELECT notification_prefs FROM profiles WHERE id = ?", [req.user!.user_id]);
    const raw = (rows as any[])[0]?.notification_prefs;
    const prefs: Record<string, boolean> = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
    let enabledAny = false;
    for (const k of ALLOWED_PREF_KEYS) {
      if (typeof incoming[k] === "boolean") {
        prefs[k] = incoming[k] as boolean;
        if (incoming[k] === true) enabledAny = true;
      }
    }
    await db.query("UPDATE profiles SET notification_prefs = ? WHERE id = ?", [JSON.stringify(prefs), req.user!.user_id]);
    if (enabledAny) await removeGlobalOptOut(req.user!.email);
    return ok(res, { preferences: prefs, unsubscribedAll: await isGloballyOptedOut(req.user!.email) });
  } catch (e) { return serverError(res, e); }
});

// GET /api/notifications/unsubscribe?token=... — landing page only (no state change,
// so email scanners / link prefetchers can't auto-unsubscribe). Confirms via POST.
router.get("/unsubscribe", (req: Request, res: Response) => {
  const token = String(req.query.token || "");
  const email = verifyUnsubToken(token);
  if (!email) return res.status(400).send(unsubPage("This unsubscribe link is invalid or has expired."));
  return res.status(200).send(unsubConfirmPage(token, email));
});

// POST /api/notifications/unsubscribe — performs the opt-out (works for any address,
// including non-registered gifters).
router.post("/unsubscribe", async (req: Request, res: Response) => {
  const token = String(req.body?.token || req.query.token || "");
  const email = verifyUnsubToken(token);
  if (!email) return res.status(400).send(unsubPage("This unsubscribe link is invalid or has expired."));
  try {
    await addGlobalOptOut(email);
    return res.status(200).send(unsubPage("You've been unsubscribed from Pickabuuu notification emails. You can re-enable them anytime in your account settings."));
  } catch {
    return res.status(500).send(unsubPage("Something went wrong. Please try again later."));
  }
});

export default router;
