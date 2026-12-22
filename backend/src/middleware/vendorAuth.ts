import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { unauthorized } from "../utils/response";
import db from "../db";

// A 30-min token emailed as the magic login link (can only be exchanged).
export function signVendorMagic(vendorId: number): string {
  return jwt.sign({ vendor_id: vendorId, scope: "vendor_login" }, process.env.JWT_SECRET!, { expiresIn: "30m" });
}

// A 7-day vendor session token (what the dashboard uses).
export function signVendorSession(vendorId: number): string {
  return jwt.sign({ vendor_id: vendorId, scope: "vendor" }, process.env.JWT_SECRET!, { expiresIn: "7d" });
}

declare global {
  namespace Express {
    interface Request {
      vendorId?: number;
    }
  }
}

export async function requireVendor(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return unauthorized(res);
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as { vendor_id?: number; scope?: string };
    if (payload.scope !== "vendor" || !payload.vendor_id) return unauthorized(res, "Invalid vendor session");
    
    const [rows] = await db.query(
      "SELECT id FROM vendors WHERE id = ? AND is_active = 1 AND deleted_at IS NULL",
      [payload.vendor_id]
    );
    if ((rows as any[]).length === 0) {
      return unauthorized(res, `Your vendor account is no longer active (ID: ${payload.vendor_id}).`);
    }

    req.vendorId = payload.vendor_id;
    next();
  } catch {
    return unauthorized(res, "Your session has expired. Please log in again.");
  }
}
