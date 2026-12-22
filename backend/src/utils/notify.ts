import db from "../db";
import { pushToUser } from "./sse";
import { uuid } from "./uuid";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import path from "path";
import fs from "fs";

// Initialize Firebase Admin (Silent failure if key is missing)
try {
  let saPath = path.resolve(__dirname, "../../serviceAccountKey.json");
  if (!fs.existsSync(saPath)) {
    const rootDir = path.resolve(__dirname, "../..");
    const files = fs.readdirSync(rootDir);
    const fbJson = files.find(f => f.includes("firebase-adminsdk") && f.endsWith(".json"));
    if (fbJson) saPath = path.join(rootDir, fbJson);
  }
  if (fs.existsSync(saPath) && getApps().length === 0) {
    const serviceAccount = require(saPath);
    initializeApp({
      credential: cert(serviceAccount)
    });
    console.log("Firebase Admin initialized for Push Notifications using:", path.basename(saPath));
  }
} catch (e) {
  console.warn("Firebase Admin skipped:", (e as any)?.message || e);
}

export type NotificationType =
  | "commitment"
  | "commitment_cancelled"
  | "cheer"
  | "item_received"
  | "thank_you"
  | "closing_soon"
  | "credit_earned"
  | "referral_completed"
  | "system"
  | "admin_alert"
  | "admin_invite"
  | "milestone"
  | "reminder"
  | "cohost_invite"
  | "address_request";

interface NotifyOpts {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  link?: string | null;
  entityId?: string | null;
}

/**
 * Inserts an in-app notification. Best-effort: never throws into the caller
 * (notifications must not break the primary request flow). `id` is auto-filled
 * by the column's DEFAULT (UUID()).
 */
export async function createNotification(opts: NotifyOpts): Promise<void> {
  try {
    const id = uuid();
    const createdAt = new Date().toISOString();
    await db.query(
      "INSERT INTO notifications (id, user_id, type, title, body, link, entity_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, opts.userId, opts.type, opts.title, opts.body ?? null, opts.link ?? null, opts.entityId ?? null]
    );
    // Real-time push to any open browser tabs for this user.
    pushToUser(opts.userId, "notification", {
      id,
      type: opts.type,
      title: opts.title,
      body: opts.body ?? null,
      link: opts.link ?? null,
      entity_id: opts.entityId ?? null,
      entityId: opts.entityId ?? null,
      created_at: createdAt,
    });

    // Send FCM Push Notification if token exists
    try {
      const [rows] = await db.query("SELECT fcm_token FROM profiles WHERE id = ?", [opts.userId]);
      const fcmToken = (rows as any[])[0]?.fcm_token;
      
      if (fcmToken && getApps().length > 0) {
        await getMessaging().send({
          token: fcmToken,
          notification: {
            title: opts.title,
            body: opts.body ?? "",
          },
          data: {
            type: opts.type,
            link: opts.link ?? "",
            entityId: opts.entityId ?? "",
          },
        });
      }
    } catch (fcmErr) {
      console.error("FCM Push Error:", fcmErr);
    }
  } catch (e) {
    console.error("createNotification failed:", e);
  }
}

/**
 * Sends a notification to all super admins.
 * This looks up any profiles with admin_role = 'super_admin' and also
 * sends one to the hardcoded 'platform-admin' user ID.
 */
export async function notifySuperAdmins(title: string, body?: string, link?: string, entityId?: string): Promise<void> {
  try {
    const [rows] = await db.query("SELECT id FROM profiles WHERE admin_role = 'super_admin'") as any;
    const adminIds: string[] = rows.map((r: any) => r.id);
    
    // Always include the hardcoded platform admin env user
    if (!adminIds.includes("platform-admin")) {
      adminIds.push("platform-admin");
    }

    for (const userId of adminIds) {
      await createNotification({
        userId,
        type: "admin_alert",
        title,
        body,
        link,
        entityId,
      });
    }
  } catch (e) {
    console.error("notifySuperAdmins failed:", e);
  }
}
