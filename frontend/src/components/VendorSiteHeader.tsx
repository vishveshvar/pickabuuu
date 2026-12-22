import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { vapi, vendorSession } from "@/lib/vendorApi";
import { Store, LogOut, Bell, User, LayoutDashboard, Coins, Sparkles, CheckCircle } from "lucide-react";
import logoSrc from "@/assets/Colored_white.png";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

const rupees = (p: number | null | undefined) => `₹${Math.round((p ?? 0) / 100).toLocaleString("en-IN")}`;

interface VendorSiteHeaderProps {
  initialVendor?: any;
}

export function VendorSiteHeader({ initialVendor }: VendorSiteHeaderProps) {
  const navigate = useNavigate();
  const [vendor, setVendor] = useState<any>(initialVendor || null);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Fetch notifications
  useEffect(() => {
    if (!vendorSession.isActive()) return;
    (async () => {
      try {
        const data = await vapi.get<any>("/vendor/notifications");
        if (data.notifications) setNotifications(data.notifications);
      } catch (e) {}
    })();
  }, []);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const markAllRead = async () => {
    try {
      await vapi.post("/vendor/notifications/read");
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
    } catch (e) {}
  };

  useEffect(() => {
    if (initialVendor) setVendor(initialVendor);
  }, [initialVendor]);

  useEffect(() => {
    // Only fetch if not provided via props and session is active
    if (!vendorSession.isActive()) return;
    if (initialVendor) return;
    
    (async () => {
      try {
        const v = await vapi.get("/vendor-auth/me");
        if (!initialVendor) setVendor(v);
      } catch (err) {
        // silently fail
      }
    })();
  }, [initialVendor]);

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const logout = () => { vendorSession.clear(); navigate("/vendor/login", { replace: true }); };

  return (
    <header 
      className={`sticky top-0 z-40 w-full overflow-visible transition-all duration-300 ${
        scrolled ? "border-b border-black/20 backdrop-blur-md py-3" : "border-b border-transparent py-[22px]"
      }`} 
      style={{ 
        backgroundColor: scrolled ? "hsla(351, 84%, 13%, 0.9)" : "hsl(351, 84%, 13%)",
        boxShadow: scrolled ? "0 10px 30px -20px rgba(0,0,0,0.5)" : "none"
      }}
    >
      <div className="w-full max-w-[1400px] mx-auto px-6 md:px-10 flex items-center justify-between gap-3 overflow-visible">
        <div className="flex items-center gap-3">
          <Link to={vendorSession.isActive() ? "/vendor/dashboard" : "/vendor"}>
            <img src={logoSrc} alt="Pickabuuu" className="h-[28px] md:h-[34px] w-auto select-none" />
          </Link>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[#C4933A] mr-2">
            <Store className="h-3.5 w-3.5" /> Vendor
          </span>
          
          {vendorSession.isActive() && vendor ? (
            <>
              {/* Subscription Status */}
              <Link to="/vendor/subscription" className={`relative overflow-hidden flex items-center gap-1.5 h-9 px-4 rounded-full text-sm font-bold transition shadow-sm group ${vendor?.subscription_active ? "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100" : "bg-[#C4933A] text-[hsl(351,84%,13%)] hover:bg-[#b08332] shadow-md hover:scale-105"}`}>
                <span className="absolute top-0 bottom-0 w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 animate-shine pointer-events-none" />
                {vendor?.subscription_active ? (
                  <>
                    <CheckCircle className="h-3.5 w-3.5 relative z-10" />
                    <span className="relative z-10">Active</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 relative z-10" />
                    <span className="relative z-10">Subscribe</span>
                  </>
                )}
              </Link>
              
              {/* Notification Bell */}
              <DropdownMenu onOpenChange={(open) => { if (open && unreadCount > 0) markAllRead(); }}>
                <DropdownMenuTrigger asChild>
                  <button className="h-9 w-9 rounded-full bg-white/10 text-white grid place-items-center hover:bg-white/20 transition-colors border border-white/10 focus:outline-none focus:ring-2 focus:ring-white/20 relative">
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute top-0 right-0 -mt-1 -mr-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-background">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-0 text-center border border-border shadow-xl rounded-2xl overflow-hidden">
                  <div className="p-4 border-b border-border bg-muted/30 text-left flex justify-between items-center">
                    <h3 className="font-semibold text-sm">Notifications</h3>
                    {unreadCount > 0 && (
                      <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">{unreadCount} new</span>
                    )}
                  </div>
                  <div className="max-h-[300px] overflow-y-auto text-left">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <Bell className="h-8 w-8 mx-auto text-primary/20 mb-3" />
                        <p className="text-base font-semibold">No notifications</p>
                        <p className="text-sm text-muted-foreground mt-1">You're all caught up!</p>
                      </div>
                    ) : (
                      <div className="flex flex-col">
                        {notifications.map((n, i) => (
                          <div key={i} className={`p-4 border-b border-border last:border-0 hover:bg-secondary/50 transition-colors ${!n.is_read ? 'bg-primary/5' : ''}`}>
                            <p className="text-sm text-foreground mb-1 leading-snug">{n.message}</p>
                            <span className="text-[10px] text-muted-foreground">{new Date(n.created_at).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button aria-label="Vendor menu" className="h-9 w-9 rounded-full bg-white/10 text-white grid place-items-center transition-all overflow-hidden border border-white/10 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/20">
                    {vendor.banner_url ? (
                      <img src={vendor.banner_url} alt="Profile" className="h-full w-full object-cover" />
                    ) : (
                      <Store className="h-4 w-4 text-white/80" />
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5 text-xs text-muted-foreground truncate">{vendor.business_name}</div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/vendor/dashboard")}>
                    <LayoutDashboard className="mr-2 h-4 w-4" /> Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/vendor/my-profile")}>
                    <User className="mr-2 h-4 w-4" /> My profile
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button variant="default" size="sm" onClick={() => navigate("/vendor/login")} className="rounded-full px-5 ml-2 h-9 bg-white text-black hover:bg-white/90">
              Log in
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
