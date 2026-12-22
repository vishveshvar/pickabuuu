import { Router, Request, Response } from "express";
import { z } from "zod";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { ok, badRequest, serverError } from "../utils/response";
import { createNotification } from "../utils/notify";

const router = Router();

const fcmTokenSchema = z.object({
  token: z.string().min(1),
  platform: z.enum(["android", "ios", "web"]).optional(),
});

// POST /api/users/fcm-token
router.post("/fcm-token", requireAuth, async (req: Request, res: Response) => {
  const parsed = fcmTokenSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);

  const { token, platform } = parsed.data;
  const userId = req.user!.user_id;

  try {
    await db.query(
      "UPDATE profiles SET fcm_token = ?, device_platform = ? WHERE id = ?",
      [token, platform || "android", userId]
    );
    return ok(res, { message: "FCM token saved successfully" });
  } catch (e) {
    console.error("Error saving FCM token:", e);
    return serverError(res, e);
  }
});

// POST /api/users/test-push
router.post("/test-push", requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.user_id;
    const [rows] = await db.query("SELECT fcm_token FROM profiles WHERE id = ?", [userId]);
    const fcmToken = (rows as any[])[0]?.fcm_token;

    await createNotification({
      userId,
      type: "system",
      title: "🎁 Pickabuuu Push Test!",
      body: "Hurray! Push notifications are working perfectly on your device!",
    });

    if (!fcmToken) {
      return ok(res, { success: true, message: "Notification created! (Note: No FCM token registered yet for this device)" });
    }

    return ok(res, { success: true, message: "Push notification sent to your device!" });
  } catch (e) {
    console.error("Error sending test push:", e);
    return serverError(res, e);
  }
});

export default router;
