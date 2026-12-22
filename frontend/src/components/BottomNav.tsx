import { NavLink, useLocation } from "react-router-dom";
import { Home, ListChecks, Compass, HandHeart, User } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/dashboard", label: "Home", icon: Home, match: ["/dashboard"] },
  { to: "/my-lists", label: "Lists", icon: ListChecks, match: ["/my-lists", "/dashboard/list"] },
  { to: "/discover", label: "Discover", icon: Compass, match: ["/discover"] },
  { to: "/dashboard?tab=commitments", label: "Gifts", icon: HandHeart, match: ["/gifts"] },
  { to: "/profile", label: "Profile", icon: User, match: ["/profile"] },
];

export function BottomNav() {
  const { pathname, search } = useLocation();
  const fullPath = pathname + search;

  const isActive = (t: typeof tabs[number]) => {
    // Query-string tabs (e.g. Gifts → /dashboard?tab=commitments): exact match.
    if (t.to.includes("?")) return fullPath === t.to;
    // Home: active on the bare dashboard, but NOT the Gifts sub-tab (its own tab).
    if (t.to === "/dashboard") return pathname === "/dashboard" && search !== "?tab=commitments";
    if (pathname === t.to) return true;
    return t.match.some((m) => pathname.startsWith(m) && m !== "/dashboard");
  };

  return (
    <nav
      aria-label="Primary"
      className="md:hidden fixed inset-x-0 bottom-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border pb-safe"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.25rem)" }}
    >
      <ul className="grid grid-cols-5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = isActive(t);
          return (
            <li key={t.to}>
              <NavLink
                to={t.to}
                className="flex flex-col items-center justify-center gap-1 py-2 text-[10px] sm:text-[11px] font-medium"
              >
                <span
                  className={cn(
                    "h-8 w-11 sm:h-9 sm:w-12 grid place-items-center rounded-full transition-all",
                    active ? "bg-gradient-hero text-primary-foreground shadow-pop" : "text-muted-foreground"
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.25 : 1.75} />
                </span>
                <span className={cn(active ? "text-foreground font-semibold" : "text-muted-foreground")}>{t.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
