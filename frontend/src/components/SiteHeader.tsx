import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/constants";
import { Plus, LogOut, User as UserIcon, ShieldCheck, ListChecks, Coins } from "lucide-react";
import logoSrc from "@/assets/Colored_white.png";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationsDropdown } from "@/components/NotificationsDropdown";

const NAV_LINK = "hidden md:flex items-center text-sm px-3 h-9 transition-colors text-white/80 hover:text-white font-light tracking-wide";

interface SiteHeaderProps {
  onAddWish?: () => void;
  canAddWish?: boolean;
}

export function SiteHeader({ onAddWish, canAddWish = true }: SiteHeaderProps = {}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onApp = pathname.startsWith("/dashboard") || pathname.startsWith("/planner") || pathname === "/create" || pathname === "/profile";
  const isInsideWishlist = pathname.startsWith("/dashboard/list/") && canAddWish;
  const isAdmin = Boolean(user?.is_admin);
  const photo = user?.profile_photo_url ?? null;

  const handleSignOut = () => {
    navigate("/", { replace: true });
    setTimeout(() => {
      signOut();
    }, 50);
  };

  const initial = (user?.email?.[0] ?? "U").toUpperCase();
  const credits = (user?.free_uses_remaining ?? 0) + (user?.credits_balance ?? 0);

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header 
      className={`sticky top-0 z-40 w-full overflow-visible transition-all duration-300 py-4 ${
        scrolled ? "border-b border-black/20 backdrop-blur-md" : "border-b border-transparent"
      }`} 
      style={{ 
        backgroundColor: scrolled ? "hsla(351, 84%, 13%, 0.9)" : "hsl(351, 84%, 13%)",
        boxShadow: scrolled ? "0 10px 30px -20px rgba(0,0,0,0.5)" : "none"
      }}
    >
      <div className="w-full max-w-[1400px] mx-auto px-6 md:px-10 flex items-center justify-between gap-3 overflow-visible">
        <Link
          to={user ? "/dashboard" : "/"}
          className="relative flex items-center"
          aria-label={BRAND.name}
        >
          <img
            src={logoSrc}
            alt={BRAND.name}
            className="h-[28px] md:h-[34px] w-auto select-none"
          />
        </Link>

        <nav className="flex items-center gap-1">
          {user ? (
            <>
              <Link to="/discover" className={NAV_LINK}>Discover</Link>
              <Link to="/vendors" className={NAV_LINK}>Vendors</Link>
              <Link to="/planner" className={NAV_LINK}>Planner</Link>
              {isInsideWishlist ? (
                <Button
                  onClick={() => {
                    if (onAddWish) {
                      onAddWish();
                    } else {
                      window.dispatchEvent(new CustomEvent("open-add-wish"));
                    }
                  }}
                  className="rounded-full bg-accent text-accent-foreground shadow-pop h-9 px-4 hover:bg-accent/90 hover:shadow-glow transition-all"
                >
                  <Plus className="mr-1 h-4 w-4" />
                  <span className="hidden sm:inline">New wish</span>
                  <span className="sm:hidden">New wish</span>
                </Button>
              ) : onApp ? (
                <Button
                  onClick={() => navigate("/create")}
                  className="rounded-full bg-accent text-accent-foreground shadow-pop h-9 px-4 hover:bg-accent/90 hover:shadow-glow transition-all"
                >
                  <Plus className="mr-1 h-4 w-4" />
                  <span className="hidden sm:inline">New list</span>
                  <span className="sm:hidden">New</span>
                </Button>
              ) : (
                <Button onClick={() => navigate("/dashboard")} className="rounded-full bg-foreground text-background hover:bg-foreground/90 h-9 px-4">
                  Open app
                </Button>
              )}
              <button
                onClick={() => navigate("/credits")}
                aria-label="Credits and referrals"
                title="Credits & refer a friend"
                className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-full bg-secondary border border-border text-sm hover:bg-secondary/80 transition"
              >
                <Coins className="h-4 w-4 text-amber-500" />
                <span className="font-medium tabular-nums">{credits}</span>
              </button>
              <NotificationsDropdown />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    aria-label="Account menu"
                    className="ml-1 h-9 w-9 rounded-full bg-secondary text-foreground grid place-items-center text-sm font-medium border border-border hover:bg-secondary/80 transition overflow-hidden"
                  >
                    {photo ? (
                      <img src={photo} alt="User profile" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    ) : (
                      initial
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5 text-xs text-muted-foreground truncate">{user.email}</div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/dashboard")}>
                    <Plus className="mr-2 h-4 w-4" /> Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/my-lists")}>
                    <ListChecks className="mr-2 h-4 w-4" /> My lists
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/profile")}>
                    <UserIcon className="mr-2 h-4 w-4" /> Profile
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem onClick={() => navigate("/admin")}>
                      <ShieldCheck className="mr-2 h-4 w-4" /> Admin
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Link to="/discover" className={NAV_LINK}>Discover</Link>
              <Link to="/auth?mode=signin" className={NAV_LINK}>Sign in</Link>
              <Button
                onClick={() => navigate("/auth?mode=signup")}
                className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 h-9 px-5 text-[11px] font-semibold tracking-[0.18em] uppercase shadow-none"
              >
                Get started
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function PickabuuuMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="pb-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="hsl(354 88% 64%)" />
          <stop offset="55%" stopColor="hsl(18 95% 70%)" />
          <stop offset="100%" stopColor="hsl(42 100% 65%)" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="url(#pb-grad)" />
      {/* Gift ribbon */}
      <rect x="14.5" y="6" width="3" height="20" fill="white" opacity="0.95" />
      <rect x="6" y="14.5" width="20" height="3" fill="white" opacity="0.95" />
      {/* Bow eyes */}
      <circle cx="12" cy="11" r="1.4" fill="white" />
      <circle cx="20" cy="11" r="1.4" fill="white" />
      <circle cx="12" cy="11" r="0.55" fill="hsl(240 25% 12%)" />
      <circle cx="20" cy="11" r="0.55" fill="hsl(240 25% 12%)" />
    </svg>
  );
}
