import { Request, Response, NextFunction } from "express";
import { forbidden, serverError } from "../utils/response";
import db from "../db";

export async function adminOnly(req: Request, res: Response, next: NextFunction) {
  const user = req.user;
  if (!user) return forbidden(res);
  
  if (user.platform_admin === true) return next();

  try {
    const [rows] = await db.query("SELECT is_admin, admin_role FROM profiles WHERE id = ?", [user.user_id]);
    const profile = (rows as any[])[0];
    
    // Also treat process.env.SUPER_ADMIN_EMAIL as super_admin
    const isSuperAdminEnv = user.email === process.env.SUPER_ADMIN_EMAIL;
    
    if (profile?.is_admin || isSuperAdminEnv) {
      // Update req.user with live values from DB so subsequent routes see the exact instantaneous role
      req.user!.is_admin = true;
      req.user!.admin_role = isSuperAdminEnv ? "super_admin" : (profile?.admin_role || null);
      return next();
    }
    
    // Return 401 instead of 403 so the frontend instantly logs them out
    return res.status(401).json({ error: "Admin access revoked. Please log in again." });
  } catch (e) {
    return serverError(res, e);
  }
}
