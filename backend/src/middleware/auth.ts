import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { unauthorized } from "../utils/response";

export interface JwtPayload {
  user_id: string;
  email: string;
  is_admin: boolean;
  admin_role: string | null;
  // True only for the dedicated env-credential platform admin (not a normal user).
  platform_admin?: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return unauthorized(res);

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload & { scope?: string };
    // Scoped tokens (e.g. the SSE stream ticket) are NOT full session tokens —
    // never let one authenticate a normal API request.
    if (payload.scope) return unauthorized(res, "Invalid or expired token");
    req.user = payload;
    next();
  } catch {
    return unauthorized(res, "Invalid or expired token");
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    try {
      const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as JwtPayload & { scope?: string };
      if (!payload.scope) req.user = payload;
    } catch {}
  }
  next();
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, process.env.JWT_SECRET!, {
    expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as jwt.SignOptions["expiresIn"],
  });
}

// Short-lived, single-purpose token for the SSE stream. The browser EventSource
// API can't set an Authorization header, so this ticket rides in the URL query
// string instead of the 7-day session JWT — it expires in 60s and is scoped to
// the stream alone (the `scope` claim is rejected by requireAuth), so a copy
// leaking into a proxy/access log is useless within a minute and can't touch
// the rest of the API.
export function signStreamTicket(userId: string): string {
  return jwt.sign({ user_id: userId, scope: "sse" }, process.env.JWT_SECRET!, {
    expiresIn: "60s",
  });
}
