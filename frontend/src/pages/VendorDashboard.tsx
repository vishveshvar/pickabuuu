import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { vapi, vendorSession } from "@/lib/vendorApi";
import { Seo } from "@/components/Seo";
import { VendorSiteHeader } from "@/components/VendorSiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Store, LogOut, Users, Verified, Loader2, Save, Phone, Mail, Wallet, Lock, Gift, Sparkles, Share2, Eye, Image, Search, Trash2, Power, Bell, User, LayoutDashboard, Star, Coins, TrendingUp, Pencil, ArrowRight, CheckCircle, ChevronLeft, ChevronRight, Calendar as CalendarIcon, AlertCircle } from "lucide-react";
import logoSrc from "@/assets/Colored_white.png";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { VendorGalleryCard } from "@/components/VendorGalleryCard";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isToday, addMonths, subMonths, isSameDay } from "date-fns";

interface Vendor {
  id: number; slug: string; business_name: string; category: string; subcategory: string | null;
  city: string; areas_served: string | null; about: string | null; banner_url: string | null;
  website_url: string | null; whatsapp_number: string | null; instagram_url: string | null;
  is_verified: boolean; total_leads: number; profile_views: number; gallery_urls: string | null;
  accepting_leads: boolean; unavailable_dates: string | null;
  subscription_active?: boolean; subscription_end_date?: string | null; trial_used?: boolean;
  created_at?: string; free_leads_quota?: number; free_leads_used?: number; subscription_base_price_paise?: number;
}
interface WalletState {
  balance_paise: number; free_leads_remaining: number;
  lifetime_recharged_paise: number; lifetime_spent_paise: number;
}
interface Lead {
  id: number; status: "locked" | "unlocked" | "refunded" | "expired";
  price_paise: number | null; created_at: string;
  event_type: string | null; event_date: string | null; end_date: string | null;
  // locked-only
  name_masked?: string; has_message?: boolean;
  // unlocked-only
  user_name?: string | null; user_phone?: string | null; user_email?: string;
  message?: string | null; unlocked_at?: string | null;
}

const rupees = (p: number | null | undefined) => `₹${Math.round((p ?? 0) / 100).toLocaleString("en-IN")}`;
const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const useCountUp = (end: number, duration: number = 1500) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let startTime: number;
    let animationFrame: number;
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) {
        animationFrame = requestAnimationFrame(step);
      } else {
        setCount(end);
      }
    };
    animationFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrame);
  }, [end, duration]);
  return count;
};

const chartData = [
  { day: "Mon", views: 0 },
  { day: "Tue", views: 0 },
  { day: "Wed", views: 0 },
  { day: "Thu", views: 0 },
  { day: "Fri", views: 0 },
  { day: "Sat", views: 0 },
  { day: "Sun", views: 0 },
];

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const freeLeadsQuota = vendor?.free_leads_quota ?? 10;
  const freeLeadsUsed = vendor?.free_leads_used ?? 0;
  const freeLeadsLeft = Math.max(0, freeLeadsQuota - freeLeadsUsed);
  const isFreeAccessActive = freeLeadsLeft > 0;

  const animatedLeads = useCountUp(vendor?.total_leads || 0, 1500);
  const animatedViews = useCountUp(vendor?.profile_views || 0, 1500);
  const animatedGallery = useCountUp(vendor?.gallery_urls ? JSON.parse(vendor?.gallery_urls).length : 0, 1500);

  useEffect(() => {
    if (!vendorSession.isActive()) { navigate("/vendor/login", { replace: true }); return; }
    (async () => {
      try {
        const [v, lRes] = await Promise.all([
          vapi.get<Vendor>("/vendor-auth/me"),
          vapi.get<{ leads: Lead[], hasMore: boolean }>("/vendor/leads?page=1&limit=20"),
        ]);
        setVendor(v); 
        setLeads(lRes?.leads ?? []);
        setHasMore(lRes?.hasMore ?? false);
        setPage(1);
      } catch (err: any) {
        console.error("Dashboard API failed:", err);
        toast.error("Failed to load dashboard: " + (err.message || "Unknown error"));
        vendorSession.clear();
        navigate("/vendor/login", { replace: true });
      } finally { setLoading(false); }
    })();

    const interval = setInterval(() => {
      vapi.get<Vendor>("/vendor-auth/me")
        .then(v => setVendor(v))
        .catch(() => {});
    }, 3000);
    
    return () => clearInterval(interval);
  }, [navigate]);

  const loadMoreLeads = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await vapi.get<{ leads: Lead[], hasMore: boolean }>(`/vendor/leads?page=${nextPage}&limit=20`);
      setLeads(prev => [...prev, ...(res?.leads ?? [])]);
      setHasMore(res?.hasMore ?? false);
      setPage(nextPage);
    } catch (err: any) {
      toast.error("Failed to load more leads");
    } finally {
      setLoadingMore(false);
    }
  };

  const logout = () => { vendorSession.clear(); navigate("/vendor/login", { replace: true }); };



  if (loading) return (
    <div className="min-h-screen bg-background container max-w-5xl py-12 space-y-8">
      <div className="space-y-3">
        <div className="h-6 w-48 bg-secondary/40 rounded-md animate-pulse" />
        <div className="h-10 w-64 bg-secondary/40 rounded-xl animate-pulse" />
      </div>
      <div className="h-[200px] w-full bg-secondary/30 rounded-3xl animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-16 w-full bg-secondary/30 rounded-2xl animate-pulse" />
        <div className="h-16 w-full bg-secondary/30 rounded-2xl animate-pulse" />
        <div className="h-16 w-full bg-secondary/30 rounded-2xl animate-pulse" />
      </div>
      <div className="h-48 w-full bg-secondary/30 rounded-3xl animate-pulse" />
    </div>
  );
  if (!vendor) return null;

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Vendor Dashboard" noindex />

      <main className="container max-w-5xl py-8 space-y-6">
        
        {/* ── Greeting ── */}
        <header className="animate-fade-up mb-2">
          <div>
            <p className="font-accent text-xl md:text-2xl text-primary italic mb-1">Hey {vendor.business_name.toUpperCase()}</p>
            <h1 className="font-display text-3xl md:text-5xl leading-tight text-foreground">
              Your <span className="font-sans font-semibold" style={{ color: "hsl(var(--primary))" }}>{leads.length}</span> active {leads.length === 1 ? "lead" : "leads"}
            </h1>
            <p className="text-muted-foreground mt-2 text-sm md:text-base">
              Turn inquiries into bookings. We'll help you grow.{" "}
              <Sparkles className="inline h-4 w-4 text-accent" />
            </p>
          </div>
        </header>

        {!vendor.subscription_active && (
          isFreeAccessActive ? (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-foreground px-5 py-4 rounded-[1.5rem] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fade-up my-4 shadow-sm relative overflow-hidden">
              <div className="flex items-center gap-3 relative z-10">
                <div className="h-10 w-10 rounded-full bg-emerald-500/20 text-emerald-600 grid place-items-center shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <p className="font-semibold text-base mb-0.5">Free Leads Remaining</p>
                  </div>
                  <p className="text-sm text-muted-foreground">You have used {freeLeadsUsed} out of {freeLeadsQuota} free leads. Keep going!</p>
                </div>
              </div>
              <Button onClick={() => navigate("/vendor/subscription")} className="shrink-0 rounded-full h-10 px-6 text-sm font-bold shadow-md hover:scale-105 transition-transform gap-2 w-full md:w-auto relative z-10 overflow-hidden group bg-[#C4933A] text-[hsl(351,84%,13%)] hover:bg-[#b08332]">
                <span className="absolute top-0 bottom-0 w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 animate-shine pointer-events-none" />
                <Sparkles className="h-4 w-4 relative z-10" /> <span className="relative z-10">Subscribe Now</span>
              </Button>
            </div>
          ) : (
            <div className="bg-destructive/10 border border-destructive/20 text-foreground px-5 py-4 rounded-[1.5rem] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fade-up my-4 shadow-sm relative overflow-hidden">
              <div className="flex items-center gap-3 relative z-10">
                <div className="h-10 w-10 rounded-full bg-destructive/20 text-destructive grid place-items-center shrink-0">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-base mb-0.5 text-destructive">Free Leads Exhausted</p>
                  <p className="text-sm text-muted-foreground">Your profile is currently hidden. Subscribe to restore visibility and get unlimited leads.</p>
                </div>
              </div>
              <Button onClick={() => navigate("/vendor/subscription")} className="shrink-0 rounded-full h-10 px-6 text-sm font-bold shadow-md hover:scale-105 transition-transform gap-2 w-full md:w-auto relative z-10 overflow-hidden group bg-[#C4933A] text-[hsl(351,84%,13%)] hover:bg-[#b08332]">
                <span className="absolute top-0 bottom-0 w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 animate-shine pointer-events-none" />
                <span className="relative z-10">Subscribe Now</span>
              </Button>
            </div>
          )
        )}

        {/* Vendor Header */}
        <div 
          onClick={() => navigate(`/vendors/${vendor.slug}`, { state: { fromDashboard: true } })}
          className="animate-fade-up rounded-3xl overflow-hidden shadow-pop bg-gradient-ink mb-8 mt-4 cursor-pointer hover:shadow-xl transition-all hover:scale-[1.01] active:scale-[0.99] group relative"
        >
          <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 text-white/70 bg-white/10 px-3 py-1.5 rounded-full text-xs font-medium backdrop-blur-sm">
            <Eye className="h-3.5 w-3.5" /> View Public Profile
          </div>
          
          <div className="p-6 md:p-8">
            {/* Header row: avatar + name */}
            <div className="flex items-start justify-between gap-3 mb-7">
              <div className="flex items-center gap-4 min-w-0">
                <div className="h-12 w-12 md:h-14 md:w-14 rounded-2xl overflow-hidden shrink-0 grid place-items-center"
                  style={{ background: "rgba(255,255,255,0.12)", boxShadow: "0 0 0 2px rgba(255,255,255,0.2)" }}>
                  {vendor.banner_url ? (
                    <img src={vendor.banner_url} alt="Logo" className="w-full h-full object-cover" />
                  ) : (
                    <Store className="h-6 w-6 text-white" />
                  )}
                </div>
                <div className="min-w-0 pr-24">
                  <div className="text-[10px] uppercase tracking-[0.28em] font-semibold mb-1"
                    style={{ color: "rgba(246,241,232,0.5)" }}>
                    <span className="capitalize">{vendor.category}</span>{vendor.city ? ` · ${vendor.city}` : ""}
                  </div>
                  <h1 className="font-display text-xl md:text-2xl text-white leading-tight truncate flex items-center gap-2">
                    {vendor.business_name}
                    {!!vendor.is_verified && <Verified className="h-5 w-5 text-accent" />}
                  </h1>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              
              {/* 1. Status */}
              <div className="rounded-2xl p-3 md:p-4 flex flex-col gap-2 animate-fade-up" style={{ background: "rgba(255,255,255,0.08)", animationDelay: "100ms", animationFillMode: "both" }}>
                <div className="h-8 w-8 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.1)", color: "rgba(246,241,232,0.8)" }}>
                  {vendor.subscription_active ? <CheckCircle className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                </div>
                <div>
                  <div className="font-body font-normal text-2xl md:text-3xl leading-none text-white tabular-nums">{vendor.subscription_active ? "Active" : "Inactive"}</div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[10px] uppercase tracking-wider" style={{ color: "rgba(246,241,232,0.5)" }}>subscription</span>
                  </div>
                </div>
              </div>

              {/* 2. Total Leads */}
              <div className="rounded-2xl p-3 md:p-4 flex flex-col gap-2 animate-fade-up" style={{ background: "rgba(255,255,255,0.08)", animationDelay: "200ms", animationFillMode: "both" }}>
                <div className="h-8 w-8 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.1)", color: "rgba(246,241,232,0.8)" }}>
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-body font-normal text-2xl md:text-3xl leading-none text-white tabular-nums">{animatedLeads}</div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[10px] uppercase tracking-wider" style={{ color: "rgba(246,241,232,0.5)" }}>total leads</span>
                  </div>
                </div>
              </div>

              {/* 3. Avg Rating */}
              <div className="rounded-2xl p-3 md:p-4 flex flex-col gap-2 animate-fade-up" style={{ background: "rgba(255,255,255,0.08)", animationDelay: "300ms", animationFillMode: "both" }}>
                <div className="h-8 w-8 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.1)", color: "rgba(246,241,232,0.8)" }}>
                  <Star className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-body font-normal text-2xl md:text-3xl leading-none text-white tabular-nums">-</div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[10px] uppercase tracking-wider" style={{ color: "rgba(246,241,232,0.5)" }}>avg rating</span>
                  </div>
                </div>
              </div>

              {/* 4. Profile Views */}
              <div className="rounded-2xl p-3 md:p-4 flex flex-col gap-2 animate-fade-up" style={{ background: "rgba(255,255,255,0.08)", animationDelay: "400ms", animationFillMode: "both" }}>
                <div className="h-8 w-8 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.1)", color: "rgba(246,241,232,0.8)" }}>
                  <Eye className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-body font-normal text-2xl md:text-3xl leading-none text-white tabular-nums">{animatedViews}</div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[10px] uppercase tracking-wider" style={{ color: "rgba(246,241,232,0.5)" }}>profile views</span>
                  </div>
                </div>
              </div>

              {/* 5. Gallery Photos */}
              <div className="rounded-2xl p-3 md:p-4 flex flex-col gap-2 animate-fade-up" style={{ background: "rgba(255,255,255,0.08)", animationDelay: "500ms", animationFillMode: "both" }}>
                <div className="h-8 w-8 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.1)", color: "rgba(246,241,232,0.8)" }}>
                  <Image className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-body font-normal text-2xl md:text-3xl leading-none text-white tabular-nums">{animatedGallery}</div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[10px] uppercase tracking-wider" style={{ color: "rgba(246,241,232,0.5)" }}>gallery photos</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-up" style={{ animationDelay: "600ms", animationFillMode: "both" }}>
          <Button variant="outline" className="group h-16 rounded-2xl border-border/60 hover:bg-secondary/50 justify-start px-5 gap-4 shadow-sm transition-transform hover:-translate-y-1" onClick={() => toast("Profile boost coming soon!")}>
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0 group-hover:scale-110 group-hover:-translate-y-1 transition-transform"><TrendingUp className="h-5 w-5" /></div>
            <div className="text-left"><div className="font-semibold text-[14px]">Boost Profile</div><div className="text-xs text-muted-foreground mt-0.5">Get 3x more views</div></div>
          </Button>
          <Button variant="outline" className="group h-16 rounded-2xl border-border/60 hover:bg-secondary/50 justify-start px-5 gap-4 shadow-sm transition-transform hover:-translate-y-1" onClick={() => navigate("/vendor/my-profile?edit=true")}>
            <div className="h-10 w-10 rounded-xl bg-accent/10 text-accent grid place-items-center shrink-0 group-hover:scale-110 group-hover:rotate-6 transition-transform"><Pencil className="h-5 w-5" /></div>
            <div className="text-left"><div className="font-semibold text-[14px]">Edit Portfolio</div><div className="text-xs text-muted-foreground mt-0.5">Update photos & details</div></div>
          </Button>
          <Button variant="outline" className="group h-16 rounded-2xl border-border/60 hover:bg-secondary/50 justify-start px-5 gap-4 shadow-sm transition-transform hover:-translate-y-1" onClick={() => toast("Offers feature coming soon!")}>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 grid place-items-center shrink-0 group-hover:scale-110 group-hover:rotate-12 transition-transform"><Gift className="h-5 w-5" /></div>
            <div className="text-left"><div className="font-semibold text-[14px]">Add Offer</div><div className="text-xs text-muted-foreground mt-0.5">Attract more couples</div></div>
          </Button>
        </div>

        <div className="space-y-6">
          {/* 1. Subscription card */}
          <div className="animate-fade-up" style={{ animationDelay: "700ms", animationFillMode: "both" }}>
            <SubscriptionCard vendor={vendor} />
          </div>

          {/* 2. Analytics Chart (Profile Views) - Below Wallet */}
          <div className="bg-card border border-border/50 rounded-[1.5rem] shadow-sm p-6 animate-fade-up" style={{ animationDelay: "800ms", animationFillMode: "both" }}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold">Profile Views</h3>
                <p className="text-sm text-muted-foreground mt-1">Past 7 days performance</p>
              </div>
              <div className="px-3 py-1.5 bg-secondary/50 text-muted-foreground rounded-full text-xs font-semibold flex items-center gap-1">
                <TrendingUp className="h-3.5 w-3.5" /> 0%
              </div>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} dy={10} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                    itemStyle={{ color: 'hsl(var(--primary))', fontWeight: 600 }}
                  />
                  <Area type="monotone" dataKey="views" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorViews)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Leads List */}
          <div className="animate-fade-up" style={{ animationDelay: "900ms", animationFillMode: "both" }}>
            <LeadsList leads={leads} vendor={vendor} onUpdate={setVendor} hasMore={hasMore} loadMoreLeads={loadMoreLeads} loadingMore={loadingMore} />
          </div>

          {/* 4. Calendar */}
          <div className="animate-fade-up" style={{ animationDelay: "1000ms", animationFillMode: "both" }}>
            <VendorCalendar vendor={vendor} onUpdate={setVendor} />
          </div>

          {/* 5. Gallery Card */}
          <div className="animate-fade-up" style={{ animationDelay: "1100ms", animationFillMode: "both" }}>
            <VendorGalleryCard vendor={vendor} onUpdate={setVendor} readonly variant="carousel" />
          </div>

          {/* 6. Recent Reviews - Below Gallery */}
          <div className="bg-card border border-border/50 rounded-[1.5rem] shadow-sm p-6 animate-fade-up" style={{ animationDelay: "1200ms", animationFillMode: "both" }}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold">Recent Reviews</h3>
            </div>
            <div className="space-y-4">
              <div className="py-8 text-center border border-dashed border-border/60 rounded-2xl bg-secondary/20">
                <Star className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm font-medium text-foreground/70">No reviews yet</p>
                <p className="text-xs text-muted-foreground mt-1">Ask your past clients to review you</p>
              </div>
            </div>
          </div>
        </div>
        
      </main>
    </div>
  );
}


function SubscriptionCard({ vendor }: { vendor: Vendor }) {
  const navigate = useNavigate();
  
  const freeLeadsQuota = vendor?.free_leads_quota ?? 10;
  const freeLeadsUsed = vendor?.free_leads_used ?? 0;
  const freeLeadsLeft = Math.max(0, freeLeadsQuota - freeLeadsUsed);
  const isFreeAccessActive = freeLeadsLeft > 0 && !vendor.subscription_active;

  const isActive = vendor.subscription_active;
  const endDate = vendor.subscription_end_date ? new Date(vendor.subscription_end_date) : null;
  
  return (
    <div className={`border border-border/50 rounded-[1.5rem] shadow-sm p-6 ${isActive || isFreeAccessActive ? "bg-card" : "bg-primary/5 border-primary/20"}`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`h-12 w-12 rounded-2xl grid place-items-center shrink-0 ${isActive ? "bg-green-500/15 text-green-600 dark:text-green-400" : isFreeAccessActive ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-primary/15 text-primary"}`}>
            {isActive || isFreeAccessActive ? <CheckCircle className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Subscription Status</div>
            <div className="font-display text-2xl sm:text-3xl font-semibold leading-tight flex items-center gap-2">
              {isActive ? "Active" : isFreeAccessActive ? "Free Access" : "Inactive"}
              {isActive ? <span className="inline-flex items-center gap-1 rounded-full bg-green-50 text-green-700 px-3 py-1 text-xs font-medium ml-2 shadow-sm border border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20"><CheckCircle className="h-3 w-3" /> All Leads Unlocked</span> : null}
              {isFreeAccessActive ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-medium ml-2 shadow-sm border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"><CheckCircle className="h-3 w-3" /> {freeLeadsLeft} {freeLeadsLeft === 1 ? 'Lead' : 'Leads'} Left</span> : null}
            </div>
          </div>
        </div>
        <Button onClick={() => navigate("/vendor/subscription")} className="rounded-full h-10 px-5 gap-1.5 shadow-md hover:scale-105 transition-transform relative overflow-hidden group bg-[#C4933A] text-[hsl(351,84%,13%)] hover:bg-[#b08332]">
          <span className="absolute top-0 bottom-0 w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 animate-shine pointer-events-none" />
          <Sparkles className="h-4 w-4 relative z-10" /> <span className="relative z-10">{isActive ? "Manage Plan" : "Subscribe Now"}</span>
        </Button>
      </div>
      {(isActive && endDate) ? (
        <div className="mt-4 pt-4 border-t border-border/50 text-sm flex items-center gap-2 text-muted-foreground">
          <CalendarIcon className="h-4 w-4" /> Plan renews on: <span className="font-semibold text-foreground">{fmt(endDate.toISOString())}</span>
        </div>
      ) : null}
      {isFreeAccessActive ? (
        <div className="mt-4 pt-4 border-t border-emerald-500/10 text-sm text-foreground/80 font-medium">
          You are currently using your free lead quota. Subscribe now to get unlimited access for just ₹{vendor.subscription_base_price_paise ? Math.round(vendor.subscription_base_price_paise / 100) : 1999}/year.
        </div>
      ) : null}
      {!isActive && !isFreeAccessActive ? (
        <div className="mt-4 pt-4 border-t border-primary/10 text-sm text-foreground/80 font-medium">
          Get unlimited access to all buyer leads and supercharge your business for just ₹{vendor.subscription_base_price_paise ? Math.round(vendor.subscription_base_price_paise / 100) : 1999}/year.
        </div>
      ) : null}
    </div>
  );
}

function LeadsList({ leads, vendor, onUpdate, hasMore, loadMoreLeads, loadingMore }: { leads: Lead[]; vendor: Vendor; onUpdate: (v: Vendor) => void; hasMore: boolean; loadMoreLeads: () => void; loadingMore: boolean; }) {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const freeLeadsQuota = vendor.free_leads_quota ?? 10;
  const freeLeadsUsed = vendor.free_leads_used ?? 0;
  const freeLeadsLeft = Math.max(0, freeLeadsQuota - freeLeadsUsed);
  const isFreeAccessActive = freeLeadsLeft > 0;

  const isActive = vendor.subscription_active || isFreeAccessActive;
  if (leads.length === 0) {
    const shareProfile = () => {
      const url = `${window.location.origin}/vendors/${vendor.slug}`;
      navigator.clipboard.writeText(url);
      toast.success("Profile link copied! Share it on WhatsApp/Instagram.");
    };

    if (!isActive) {
      return (
        <div className="bg-card border border-border/50 rounded-[1.5rem] shadow-sm p-12 text-center flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-500">
          <div className="h-20 w-20 rounded-[2rem] bg-primary/10 grid place-items-center mb-6 shadow-inner">
            <Lock className="h-8 w-8 text-primary" />
          </div>
          <h3 className="font-display text-2xl mb-3 text-foreground tracking-tight">Your leads are locked</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-8 leading-relaxed">
            You need an active Pickabuuu Pro subscription to receive and view new customer inquiries. Upgrade now to unlock your business potential!
          </p>
          <Button onClick={() => window.location.href = "/vendor/subscription"} className="rounded-full px-8 h-12 gap-2 font-semibold hover:scale-105 transition-transform relative overflow-hidden group bg-[#C4933A] text-[hsl(351,84%,13%)] hover:bg-[#b08332]">
            <span className="absolute top-0 bottom-0 w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 animate-shine pointer-events-none" />
            <Lock className="h-4 w-4 relative z-10" /> <span className="relative z-10">Subscribe to Unlock Leads</span>
          </Button>
        </div>
      );
    }

    return (
      <div className="bg-card border border-border/50 rounded-[1.5rem] shadow-sm p-12 text-center flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-500">
        <div className="h-20 w-20 rounded-[2rem] bg-primary/10 grid place-items-center mb-6 shadow-inner">
          <Share2 className="h-8 w-8 text-primary" />
        </div>
        <h3 className="font-display text-2xl mb-3 text-foreground tracking-tight">You don't have any leads yet</h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-8 leading-relaxed">
          The best way to get inquiries is to share your Pickabuuu portfolio with potential clients on Instagram, WhatsApp, or Facebook.
        </p>
        <Button onClick={shareProfile} className="rounded-full px-8 h-12 gap-2 font-semibold shadow-lg shadow-primary/20 hover:scale-105 transition-transform">
          <Share2 className="h-4 w-4" /> Share profile link to get leads
        </Button>
      </div>
    );
  }

  const filtered = leads.filter(l => {
    if (search) {
      const q = search.toLowerCase();
      const n = (l.user_name || l.name_masked || "").toLowerCase();
      if (!n.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card border border-border/50 rounded-2xl p-3 shadow-sm">
        <h3 className="text-lg font-semibold px-2">Customer Inquiries</h3>
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} className="h-9 pl-9 rounded-full text-sm border-border bg-background" />
        </div>
      </div>
      <div className="space-y-3">
        {filtered.length === 0 ? <p className="text-center text-sm text-muted-foreground py-8">No leads match your search.</p> : filtered.map((l, i) => (
          <div key={l.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i * 100, 1000)}ms`, animationFillMode: "both" }}>
             <UnlockedLead l={l} vendor={vendor} onUpdate={onUpdate} />
          </div>
        ))}
      </div>

      {hasMore && (
        <div className="pt-4 flex justify-center">
          <Button variant="outline" onClick={loadMoreLeads} disabled={loadingMore} className="rounded-full px-8 gap-2 bg-secondary/30">
            {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : "Load More"}
          </Button>
        </div>
      )}
    </div>
  );
}

function UnlockedLead({ l, vendor, onUpdate }: { l: Lead; vendor: Vendor; onUpdate: (v: Vendor) => void }) {
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const eventDate = l.event_date; // Assumed format "YYYY-MM-DD"
  
  let currentStatus = null;
  let availabilityMap: any = {};
  if (eventDate) {
    try {
      availabilityMap = JSON.parse(vendor.unavailable_dates || "{}");
      if (availabilityMap[eventDate]) {
        currentStatus = availabilityMap[eventDate].status;
      }
    } catch {}
  }

  const isPast = eventDate ? new Date(eventDate) < new Date(new Date().setHours(0,0,0,0)) : false;

  const handleSetStatus = async (status: string | null) => {
    if (!eventDate) return;
    setSaving(true);
    let newMap = { ...availabilityMap };
    
    if (status) {
      const note = `Lead: ${l.user_name || "Customer"}${l.event_type ? ` (${l.event_type.replace(/_/g, " ")})` : ""}`;
      newMap[eventDate] = { status, note };
    } else {
      delete newMap[eventDate];
    }
    
    try {
      await vapi.put("/vendor/me", { unavailable_dates: JSON.stringify(newMap) });
      onUpdate({ ...vendor, unavailable_dates: JSON.stringify(newMap) });
      toast.success(status ? (isPast ? "Event marked as completed" : "Booking confirmed & calendar updated") : "Booking removed from calendar");
    } catch (err: any) {
      toast.error(err.message || "Failed to update calendar");
    } finally {
      setSaving(false);
    }
  };

  const isNew = l.created_at ? (new Date().getTime() - new Date(l.created_at).getTime()) < 86400000 : false;

  const formattedEndDate = l.end_date ? (l.end_date.includes('T') ? l.end_date.split('T')[0] : l.end_date) : "";

  return (
    <div className="group bg-card border border-border/40 shadow-sm hover:shadow-md rounded-[1.25rem] p-4 transition-all duration-300">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-base text-foreground">
                  {l.user_name || l.name_masked || "Customer Inquiry"}
                </h3>
                {isNew && (
                  <span className="text-[9px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded-xl uppercase tracking-widest">
                    New
                  </span>
                )}
              </div>
              
              <div className="flex flex-col sm:flex-row sm:items-center gap-x-5 gap-y-1.5 text-[13px] text-muted-foreground/90">
                {l.status === "locked" ? (
                  <div className="flex items-center gap-4 opacity-50 select-none pointer-events-none blur-[4px]">
                    <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> +91 98765 43210</span>
                    <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> hidden@email.com</span>
                  </div>
                ) : (
                  <>
                    {l.user_phone && (
                      <a href={`tel:${l.user_phone}`} className="flex items-center gap-1.5 hover:text-primary transition-colors">
                        <Phone className="h-3.5 w-3.5" /> {l.user_phone}
                      </a>
                    )}
                    {l.user_email && (
                      <a href={`mailto:${l.user_email}`} className="flex items-center gap-1.5 hover:text-primary transition-colors">
                        <Mail className="h-3.5 w-3.5" /> {l.user_email}
                      </a>
                    )}
                  </>
                )}
              </div>
            </div>
            
            <span className="text-[11px] font-medium text-muted-foreground bg-secondary/50 px-2 py-1 rounded-md shrink-0 mt-0.5">
              {fmt(l.created_at)}
            </span>
          </div>

          {(l.event_type || l.event_date || formattedEndDate || eventDate) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {l.event_type && (
                  <span className="text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 px-3 py-1 rounded-full uppercase tracking-widest shadow-sm">
                    {l.event_type.replace(/_/g, " ")}
                  </span>
                )}
                {(l.event_date || formattedEndDate) && (
                  <span className="text-[12px] font-medium text-foreground/80 flex items-center gap-1.5 px-1">
                    <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    {l.event_date} {formattedEndDate ? ` - ${formattedEndDate}` : ""}
                  </span>
                )}
              </div>
              
              {l.status === "locked" ? (
                <Button 
                  onClick={() => navigate("/vendor/subscription")}
                  size="sm"
                  className="h-7 px-4 text-[11px] font-bold rounded-full gap-1.5 transition-all relative overflow-hidden group bg-[#C4933A] text-[hsl(351,84%,13%)] hover:bg-[#b08332] shadow-sm hover:scale-105"
                >
                  <span className="absolute top-0 bottom-0 w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 animate-shine pointer-events-none" />
                  <Lock className="h-3 w-3 relative z-10" /> <span className="relative z-10">Subscribe to Unlock</span>
                </Button>
              ) : eventDate && (
                <Button 
                  variant={currentStatus === "fully_booked" ? "default" : "outline"}
                  size="sm" 
                  disabled={saving}
                  className={`h-7 px-3 text-[11px] font-bold rounded-full gap-1 transition-all ${
                    currentStatus === "fully_booked" 
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 border-transparent shadow-sm" 
                      : "hover:bg-secondary border-border/60"
                  }`}
                  onClick={() => handleSetStatus(currentStatus === "fully_booked" ? null : "fully_booked")}
                >
                  {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : currentStatus === "fully_booked" ? <CheckCircle className="h-3 w-3" /> : null}
                  {currentStatus === "fully_booked" ? (
                    <>{isPast ? "Completed" : "Confirmed"}</>
                  ) : (
                    isPast ? "Mark as Completed" : "Confirm Booking"
                  )}
                </Button>
              )}
            </div>
          )}

          {l.message && (
            <p className="mt-3 text-[13px] italic text-foreground/80 leading-relaxed border-l-2 border-primary/20 pl-3">
              "{l.message}"
            </p>
          )}
        </div>
      </div>
      
      {l.user_phone && (
        <div className="mt-4 flex flex-wrap items-center">
          <a href={`https://wa.me/${l.user_phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"
            className="flex items-center gap-1.5 text-[13px] font-semibold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 px-3 py-1.5 rounded-full transition-colors">
            <img src="https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg" alt="WhatsApp" className="h-4 w-4" />
            WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}

function VendorCalendar({ vendor, onUpdate }: { vendor: Vendor; onUpdate?: (v: Vendor) => void }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);
  
  const availabilityMap = useMemo(() => {
    if (!vendor?.unavailable_dates) return {};
    try {
      return JSON.parse(vendor.unavailable_dates);
    } catch {
      return {};
    }
  }, [vendor?.unavailable_dates]);

  const daysInMonth = eachDayOfInterval({
    start: startOfWeek(startOfMonth(currentMonth)),
    end: endOfWeek(endOfMonth(currentMonth))
  });

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const selectedDateStr = selectedDate ? format(selectedDate, "yyyy-MM-dd") : null;
  const eventsOnSelectedDate = selectedDateStr ? availabilityMap[selectedDateStr] : null;

  return (
    <div className="bg-card border border-border/50 rounded-[2rem] shadow-sm overflow-hidden flex flex-col">
      {/* Premium Header */}
      <div className="p-6 sm:p-8 bg-gradient-to-br from-secondary/40 to-background border-b border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h3 className="text-2xl font-display font-semibold tracking-tight">My Calendar</h3>
          <p className="text-sm text-muted-foreground mt-1">Manage your availability and upcoming events</p>
        </div>
        
        <div className="flex items-center gap-4 bg-background/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-border/50 shadow-sm">
          <button onClick={prevMonth} className="p-2 hover:bg-secondary rounded-full transition-colors"><ChevronLeft className="h-5 w-5" /></button>
          <div className="w-32 text-center font-semibold font-display text-lg">{format(currentMonth, "MMMM yyyy")}</div>
          <button onClick={nextMonth} className="p-2 hover:bg-secondary rounded-full transition-colors"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>

      <div className="p-4 sm:p-8 grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Calendar Grid */}
        <div className="xl:col-span-2">
          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/70 py-2">
                {day}
              </div>
            ))}
          </div>
          
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {daysInMonth.map((day, idx) => {
              const dayStr = format(day, "yyyy-MM-dd");
              const isBooked = availabilityMap[dayStr]?.status === "fully_booked";
              const isSelected = selectedDate && isSameDay(day, selectedDate);
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isPastDate = day < new Date(new Date().setHours(0,0,0,0));
              const isTodayDate = isToday(day);

              return (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedDate(isSelected ? undefined : day);
                    setEditingNote(null);
                  }}
                  className={`
                    relative h-12 sm:h-16 rounded-xl sm:rounded-2xl text-sm sm:text-base font-medium transition-all duration-200 flex flex-col items-center justify-center gap-1 overflow-hidden focus:outline-none
                    ${isSelected 
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30 scale-[1.05] z-20 font-bold hover:bg-primary/90" 
                      : (!isCurrentMonth || isPastDate)
                        ? "text-muted-foreground/30 hover:text-muted-foreground/60" 
                        : "text-foreground hover:bg-secondary/80"}
                    ${!isSelected && "active:scale-95"}
                    ${isTodayDate && !isSelected ? "border-2 border-primary/30 text-primary" : "border border-transparent"}
                  `}
                >
                  <span className="relative z-10 flex items-start">
                    <span>{format(day, "d")}</span>
                    {isBooked && (
                      <span className={`absolute -right-2.5 top-0.5 h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-primary-foreground' : (!isCurrentMonth || isPastDate) ? 'bg-muted-foreground/40' : 'bg-primary'}`} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Details Panel */}
        <div className="bg-secondary/30 rounded-[1.25rem] p-5 sm:p-6 border border-border/50">
          {selectedDateStr ? (
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between mb-4 sm:mb-5">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{format(selectedDate!, "EEEE")}</div>
                  <div className="text-lg sm:text-xl font-display font-bold mt-0.5">{format(selectedDate!, "MMM d, yyyy")}</div>
                </div>
                <div className={`px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-bold border ${eventsOnSelectedDate ? 'bg-primary/10 text-primary border-primary/20' : 'bg-background border-border shadow-sm'}`}>
                  {eventsOnSelectedDate ? "Booked" : "Free"}
                </div>
              </div>
              
              {eventsOnSelectedDate ? (
                <div className="bg-background rounded-xl p-3.5 sm:p-4 border-l-[3px] border-l-primary shadow-sm">
                  <div className="flex items-start gap-2.5 w-full">
                    <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      {editingNote !== null ? (
                        <div className="flex flex-col gap-2">
                          <Input 
                            value={editingNote} 
                            onChange={(e) => setEditingNote(e.target.value)} 
                            className="h-8 text-sm w-full" 
                            autoFocus
                            placeholder="Event name..."
                          />
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              disabled={savingNote} 
                              className="h-7 text-xs px-3" 
                              onClick={async () => {
                                try {
                                  setSavingNote(true);
                                  const newMap = { ...availabilityMap };
                                  newMap[selectedDateStr!] = { ...newMap[selectedDateStr!], note: editingNote };
                                  const updatedData = JSON.stringify(newMap);
                                  await vapi.put('/vendor/me', { unavailable_dates: updatedData });
                                  if (onUpdate) onUpdate({ ...vendor, unavailable_dates: updatedData });
                                  setEditingNote(null);
                                  toast.success("Event updated");
                                } catch(e) {
                                  toast.error("Failed to update event");
                                } finally {
                                  setSavingNote(false);
                                }
                              }}
                            >
                              {savingNote ? <Loader2 className="h-3 w-3 animate-spin" /> : "Save"}
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 text-xs px-3" onClick={() => setEditingNote(null)}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="group flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-sm sm:text-base break-words">{eventsOnSelectedDate.note?.split("(")[0]?.replace("Lead:", "").trim() || "Confirmed Event"}</div>
                            {eventsOnSelectedDate.note?.includes("(") && (
                              <div className="text-xs text-muted-foreground mt-1 capitalize flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary/60 shrink-0"></span>
                                <span className="truncate">{eventsOnSelectedDate.note?.split("(")[1]?.replace(")", "")?.replace(/_/g, " ")}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-all">
                            <button 
                              onClick={() => setEditingNote(eventsOnSelectedDate.note || "")}
                              className="p-1.5 hover:bg-secondary rounded-md text-muted-foreground hover:text-foreground"
                              title="Edit Event Name"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button 
                              onClick={async () => {
                                if (!confirm("Are you sure you want to remove this event from your calendar?")) return;
                                try {
                                  const newMap = { ...availabilityMap };
                                  delete newMap[selectedDateStr!];
                                  const updatedData = Object.keys(newMap).length > 0 ? JSON.stringify(newMap) : null;
                                  await vapi.put('/vendor/me', { unavailable_dates: updatedData });
                                  if (onUpdate) onUpdate({ ...vendor, unavailable_dates: updatedData });
                                  toast.success("Event removed from calendar");
                                } catch(e) {
                                  toast.error("Failed to remove event");
                                }
                              }}
                              className="p-1.5 hover:bg-red-500/10 rounded-md text-muted-foreground hover:text-red-500"
                              title="Remove Event"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-5 border-2 border-dashed border-border/60 rounded-xl bg-background/50">
                  <CalendarIcon className="h-6 w-6 text-muted-foreground/30 mb-2" />
                  <p className="text-sm text-muted-foreground font-medium">No events scheduled</p>
                  <p className="text-[11px] text-muted-foreground/70 mt-0.5">Enjoy your free day!</p>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
              <CalendarIcon className="h-6 w-6 opacity-20 mb-2" />
              <p className="text-sm">Select a date to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


