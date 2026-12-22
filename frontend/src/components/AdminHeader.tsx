import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import logoSrc from "@/assets/Colored.png";
import { LogOut, ShieldCheck } from "lucide-react";

// Minimal header for the separated admin console — no user-facing nav
// (no wishlists, "Open app", credits, etc.). Just brand + who + log out.
export function AdminHeader() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    signOut();
    navigate("/admin/login");
  };

  return (
    <header className="border-b border-border bg-card">
      <div className="container flex items-center justify-between h-16">
        <div className="flex items-center gap-2.5">
          <img src={logoSrc} alt="Pickabuuu" className="h-9 w-auto select-none" />
          <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-primary">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin
          </span>
        </div>
        <div className="flex items-center gap-3">
          {user?.email && (
            <span className="hidden sm:inline text-sm text-muted-foreground">{user.email}</span>
          )}
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-destructive hover:underline"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </div>
    </header>
  );
}
