import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import logoSrc from "@/assets/Colored.png";
import {
  LayoutDashboard, BarChart3, Users, Coins, Gift, HandHeart, ShieldAlert, Sparkles, Store,
  FileText, Briefcase, CreditCard, ScrollText, Settings, LogOut, ShieldCheck, Activity, History, IndianRupee,
} from "lucide-react";

type Item = { to: string; label: string; icon: React.ElementType; badge?: number; end?: boolean };
type Group = { title: string; items: Item[] };

// The admin console navigation (sidebar). URLs map 1:1 to the section param.
function useNav(moderationCount: number, vendorCount: number, testimonialCount: number, adminRole?: string): Group[] {
  const groups: Group[] = [
    { title: "Overview", items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ]},
    { title: "People", items: [
      { to: "/admin/users", label: "Users & Credits", icon: Users },
      { to: "/admin/history", label: "History", icon: History },
      { to: "/admin/credit_logs", label: "Credit Logs", icon: Coins },
    ]},
    { title: "Wishlists", items: [
      { to: "/admin/wishlists", label: "Wishlists", icon: Gift, badge: testimonialCount },
      { to: "/admin/commitments", label: "Commitments", icon: HandHeart },
      { to: "/admin/moderation", label: "Moderation", icon: ShieldAlert, badge: moderationCount },
    ]},
    { title: "Catalog", items: [
      { to: "/admin/occasions", label: "Occasions", icon: Sparkles },
      { to: "/admin/vendors", label: "Vendors", icon: Store, badge: vendorCount },
      { to: "/admin/vendor-pricing", label: "Vendor Subscription", icon: IndianRupee },
    ]},
    { title: "Content", items: [
      { to: "/admin/blog", label: "Blog", icon: FileText },
      { to: "/admin/jobs", label: "Jobs", icon: Briefcase },
      { to: "/admin/featured", label: "Featured & Flags", icon: Sparkles },
    ]},
    { title: "System", items: [
      { to: "/admin/payments", label: "Payments", icon: CreditCard },
      { to: "/admin/audit", label: "Audit Logs", icon: ScrollText },
      { to: "/admin/team", label: "Team", icon: ShieldCheck },
      { to: "/admin/health", label: "Health", icon: Activity },
      { to: "/admin/settings", label: "Settings", icon: Settings },
    ]},
  ];

  return groups.map(g => ({
    ...g,
    items: g.items.filter(i => {
      if (i.to === '/admin/history' && adminRole !== 'super_admin') return false;
      if (i.to === '/admin/team' && adminRole !== 'super_admin') return false;
      return true;
    })
  })).filter(g => g.items.length > 0);
}

export function AdminLayout() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [moderationCount, setModerationCount] = useState(0);
  const [vendorCount, setVendorCount] = useState(0);
  const [testimonialCount, setTestimonialCount] = useState(0);

  // Gate: only the platform admin may see this.
  useEffect(() => {
    if (!loading && !user?.is_admin) navigate("/admin/login");
  }, [user, loading, navigate]);

  const refreshBadges = () => {
    api.get<any[]>("/admin/moderation").then((r) => setModerationCount(r?.length ?? 0)).catch(() => {});
    api.get<any[]>("/admin/vendor-registrations?status=pending").then((r) => setVendorCount(r?.length ?? 0)).catch(() => {});
    api.get<any[]>("/admin/wishlists").then((r) => setTestimonialCount(r?.filter(w => w.testimonial_text && !w.testimonial_published && !w.testimonial_private)?.length ?? 0)).catch(() => {});
  };

  // Best-effort pending badges for the sidebar.
  useEffect(() => {
    if (loading || !user?.is_admin) return;
    refreshBadges();
    window.addEventListener("admin-refresh-badges", refreshBadges);
    
    // Auto poll every 15s to catch external/background events
    const interval = setInterval(refreshBadges, 15000);
    
    return () => {
      window.removeEventListener("admin-refresh-badges", refreshBadges);
      clearInterval(interval);
    };
  }, [loading, user]);

  const [hasVisitedWishlists, setHasVisitedWishlists] = useState(false);
  useEffect(() => {
    if (location.pathname.startsWith("/admin/wishlists")) {
      setHasVisitedWishlists(true);
    }
  }, [location.pathname]);

  const groups = useNav(moderationCount, vendorCount, hasVisitedWishlists ? 0 : testimonialCount, user?.admin_role);
  const flat = groups.flatMap((g) => g.items);
  const currentLabel =
    (location.pathname === "/admin" ? "Dashboard" : null) ??
    flat.filter((i) => i.to !== "/admin").find((i) => location.pathname.startsWith(i.to))?.label ??
    "Dashboard";

  const handleLogout = () => { signOut(); navigate("/admin/login"); };

  if (loading) return <div className="min-h-screen grid place-items-center bg-background"><span className="text-muted-foreground text-sm">Loading…</span></div>;

  return (
    <div className="min-h-screen bg-secondary/30 flex">
      {/* ── Sidebar ── */}
      <aside className="w-60 shrink-0 bg-card border-r border-border h-screen sticky top-0 flex flex-col">
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-border shrink-0">
          <img src={logoSrc} alt="Pickabuuu" className="h-12 w-auto select-none" />
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary">
            <ShieldCheck className="h-3 w-3" /> Admin
          </span>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">{g.title}</p>
              <div className="space-y-0.5">
                {g.items.map((it) => {
                  const Icon = it.icon;
                  return (
                    <NavLink
                      key={it.to}
                      to={it.to}
                      end={it.end}
                      className={({ isActive }) => cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition",
                        isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground/70 hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1 truncate">{it.label}</span>
                      {!!it.badge && it.badge > 0 && (
                        <span className="ml-auto text-[10px] font-bold bg-accent text-white rounded-full min-w-[18px] h-[18px] px-1 grid place-items-center">{it.badge}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 shrink-0 bg-card border-b border-border flex items-center justify-between px-6 sticky top-0 z-10">
          <h1 className="font-display text-xl">{currentLabel}</h1>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-sm text-muted-foreground">{user?.email}</span>
            <button onClick={handleLogout} className="inline-flex items-center gap-1.5 text-sm font-medium text-destructive hover:underline">
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
