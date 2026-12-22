import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { createHash } from "crypto";
import db from "../db";
import { ok, serverError } from "../utils/response";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  const { wishlist_id, viewer_session_id, referrer } = req.body;
  if (!wishlist_id) return ok(res, null);
  try {
    const ip = (req.headers["x-forwarded-for"] as string || req.ip || "");
    const ip_hash = createHash("sha256").update(ip).digest("hex").slice(0, 16);
    await db.query(
      "INSERT INTO page_views (id, wishlist_id, viewer_session_id, ip_hash, user_agent, referrer) VALUES (?,?,?,?,?,?)",
      [uuidv4(), wishlist_id, viewer_session_id || null, ip_hash, req.headers["user-agent"] || null, referrer || null]
    );
    await db.query("UPDATE wishlists SET view_count = view_count + 1 WHERE id = ?", [wishlist_id]);
    return ok(res, { recorded: true });
  } catch (e) { return serverError(res, e); }
});

export default router;
