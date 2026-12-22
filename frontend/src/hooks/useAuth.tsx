import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "@/lib/api";

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  phone?: string | null;
  gender?: "male" | "female" | "other" | null;
  dob?: string | null;
  alt_email?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  profile_photo_url?: string | null;
  free_uses_remaining?: number;
  credits_balance?: number;
  referral_code?: string;
  wishlists_marked_complete?: number;
  unlimited_expires_at?: string | null;
  is_admin?: boolean;  // coerced from DB tinyint on load
  admin_role?: string | null;
  created_at?: string;
  user_metadata?: { name?: string };
}

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  refreshUser: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  user: null, loading: true,
  signIn: async () => {}, signOut: () => {}, refreshUser: async () => {},
});

// Decode a JWT payload client-side (no verification — the server verifies on
// every API call; this is only to recognise the env platform-admin token).
function decodeJwt(token: string): Record<string, any> | null {
  try {
    const part = token.split(".")[1];
    return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
  } catch { return null; }
}

// The platform admin is a token, not a DB user — synthesise an AuthUser from it.
function adminUserFromToken(token: string): AuthUser | null {
  const c = decodeJwt(token);
  if (!c?.platform_admin) return null;
  return {
    id: "platform-admin",
    email: c.email ?? "admin",
    name: "Platform Admin",
    is_admin: true,
    admin_role: "super_admin",
  } as AuthUser;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUser = async () => {
    const token = localStorage.getItem("pickabuuu_token");
    if (!token) { setLoading(false); return; }
    // Platform-admin token → no /auth/me (there's no user row); build from claims.
    const admin = adminUserFromToken(token);
    if (admin) { setUser(admin); setLoading(false); return; }
    try {
      const me = await api.get<AuthUser>("/auth/me");
      setUser({
        ...me,
        is_admin: !!me.is_admin,
        user_metadata: { name: me.name ?? undefined },
      });
    } catch {
      localStorage.removeItem("pickabuuu_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUser(); }, []);

  useEffect(() => {
    const handleNotification = (e: any) => {
      if (e.detail?.type === "credit_earned") {
        refreshUser();
      }
    };
    window.addEventListener("new-notification", handleNotification);
    return () => window.removeEventListener("new-notification", handleNotification);
  }, []);

  const signIn = async (email: string, password: string) => {
    const res = await api.post<{ token: string; user: AuthUser }>("/auth/login", { email, password });
    localStorage.setItem("pickabuuu_token", res.token);
    // The login response is minimal (no credits/profile fields). Fetch the full
    // profile so pages reading credits don't briefly see 0. Fall back to the
    // minimal user if /me fails (still logged in).
    try {
      const me = await api.get<AuthUser>("/auth/me");
      setUser({ ...me, is_admin: !!me.is_admin, user_metadata: { name: me.name ?? undefined } });
    } catch {
      setUser({ ...res.user, is_admin: !!res.user.is_admin, user_metadata: { name: res.user.name ?? undefined } });
    }
  };

  const signOut = () => {
    localStorage.removeItem("pickabuuu_token");
    setUser(null);
  };

  const refreshUser = async () => {
    const token = localStorage.getItem("pickabuuu_token");
    const admin = token ? adminUserFromToken(token) : null;
    if (admin) { setUser(admin); return; }
    try {
      const me = await api.get<AuthUser>("/auth/me");
      setUser({
        ...me,
        is_admin: !!me.is_admin,
        user_metadata: { name: me.name ?? undefined },
      });
    } catch {}
  };

  return (
    <Ctx.Provider value={{ user, loading, signIn, signOut, refreshUser }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
