import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { vapi, vendorSession } from "@/lib/vendorApi";
import { Seo } from "@/components/Seo";
import { VendorFooter } from "@/components/VendorFooter";
import { VendorSiteHeader } from "@/components/VendorSiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Store, LogOut, Users, Verified, Loader2, Save, Phone, Mail, Wallet, Lock, Gift, Sparkles, Share2, Eye, Image, Search, Trash2, Power, Bell, User, LayoutDashboard, Star, Coins, TrendingUp, Pencil, ArrowRight, CheckCircle, ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import logoSrc from "@/assets/logo.svg";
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
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!vendorSession.isActive()) { navigate("/vendor/login", { replace: true }); return; }
    (async () => {
      try {
  const recharge = () =>
    toast.info("Online recharge is coming soon. To top up now, message the Pickabuuu team.");
  return (
    <div className="bg-card border border-border/50 rounded-[1.5rem] shadow-sm p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-accent/15 text-accent grid place-items-center shrink-0"><Wallet className="h-6 w-6" /></div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Wallet balance</div>
            <div className="font-display text-3xl font-semibold leading-tight">{rupees(wallet.balance_paise)}</div>
          </div>
          {wallet.free_leads_remaining > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-medium">
              <Gift className="h-3.5 w-3.5" /> {wallet.free_leads_remaining} free unlock{wallet.free_leads_remaining > 1 ? "s" : ""} left
            </span>
          )}
        </div>
        <Button onClick={recharge} className="rounded-full h-10 px-5 gap-1.5"><Sparkles className="h-4 w-4" /> Recharge</Button>
      </div>
      <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-4 text-sm">
        <div><span className="text-muted-foreground">Total spent on leads</span><div className="font-medium">{rupees(wallet.lifetime_spent_paise)}</div></div>
        <div><span className="text-muted-foreground">Total recharged</span><div className="font-medium">{rupees(wallet.lifetime_recharged_paise)}</div></div>
      </div>
    </div>
  );
}

function LeadsList({ leads, wallet, onUnlock, vendor, onUpdate }: { leads: Lead[]; wallet: WalletState | null; onUnlock: (l: Lead) => Promise<void>; vendor: Vendor; onUpdate: (v: Vendor) => void }) {
  const [filter, setFilter] = useState<"all" | "locked" | "unlocked" | "history">("all");
  const [search, setSearch] = useState("");

  if (leads.length === 0) {
    return (
      <div className="bg-card border border-border/50 rounded-[1.5rem] shadow-sm p-12 text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-secondary grid place-items-center mb-4"><Users className="h-7 w-7 text-primary" /></div>
        <h3 className="font-display text-xl mb-1">No leads yet</h3>
        <p className="text-sm text-muted-foreground">When a customer requests you on Pickabuuu, it appears here. Unlock a lead to see their contact.</p>
      </div>
    );
  }

  const todayStr = new Date().toISOString().split("T")[0];

  const filtered = leads.filter(l => {
    const isPast = l.event_date && l.event_date < todayStr;
    
    if (filter === "history" && !isPast) return false;
    if (filter === "locked" && (l.status !== "locked" || isPast)) return false;
    if (filter === "unlocked" && (l.status !== "unlocked" || isPast)) return false;
    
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
        <div className="flex bg-secondary/50 rounded-lg p-1">
          {(["all", "locked", "unlocked", "history"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-1.5 text-xs font-medium rounded-md capitalize transition ${filter === f ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              {f}
            </button>
          ))}
        </div>
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} className="h-9 pl-9 rounded-full text-sm border-border bg-background" />
        </div>
      </div>
      <div className="space-y-3">
        {filtered.length === 0 ? <p className="text-center text-sm text-muted-foreground py-8">No leads match your search.</p> : filtered.map((l) => (l.status === "unlocked"
          ? <UnlockedLead key={l.id} l={l} vendor={vendor} onUpdate={onUpdate} />
          : <LockedLead key={l.id} l={l} wallet={wallet} onUnlock={onUnlock} />))}
      </div>
    </div>
  );
}

function LockedLead({ l, wallet, onUnlock }: { l: Lead; wallet: WalletState | null; onUnlock: (l: Lead) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const hasFree = (wallet?.free_leads_remaining ?? 0) > 0;
  const canAfford = hasFree || (wallet?.balance_paise ?? 0) >= (l.price_paise ?? 0);
  const go = async () => { setBusy(true); try { await onUnlock(l); } finally { setBusy(false); } };
  return (
    <div className="bg-card border border-border/50 shadow-sm rounded-2xl p-4 transition-all hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <Lock className="h-3.5 w-3.5 text-muted-foreground" /> {l.name_masked || "New lead"}
          </div>
          {(l.event_type || l.event_date || l.end_date) && (
            <div className="text-xs text-muted-foreground mt-1 capitalize">
              {l.event_type?.replace(/_/g, " ")}
              {l.event_type && (l.event_date || l.end_date) ? " · " : ""}
              {l.event_date}
              {l.end_date ? ` to ${l.end_date}` : ""}
            </div>
          )}
          {l.has_message && <div className="text-xs text-muted-foreground mt-1 italic">Includes a message</div>}
          <div className="text-xs text-muted-foreground mt-1.5">Contact hidden — unlock to view phone &amp; email</div>
        </div>
        <span className="text-xs text-muted-foreground shrink-0">{fmt(l.created_at)}</span>
      </div>
      <div className="mt-3 pt-3 border-t border-border flex items-center justify-between gap-3">
        <span className="text-sm font-medium">{hasFree ? "Free unlock available" : `Unlock for ${rupees(l.price_paise)}`}</span>
        <Button size="sm" onClick={go} disabled={busy || !canAfford} className="rounded-full h-9 px-4 gap-1.5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Lock className="h-3.5 w-3.5" /> {canAfford ? "Unlock" : "Recharge to unlock"}</>}
        </Button>
      </div>
    </div>
  );
}

function UnlockedLead({ l, vendor, onUpdate }: { l: Lead; vendor: Vendor; onUpdate: (v: Vendor) => void }) {
  const [saving, setSaving] = useState(false);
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
      toast.success(status ? "Booking confirmed & calendar updated" : "Booking removed from calendar");
    } catch (err: any) {
      toast.error(err.message || "Failed to update calendar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-card border border-border/50 shadow-sm rounded-2xl p-4 transition-all hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-semibold text-foreground">{l.user_name || "Customer"}</div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm text-muted-foreground">
            {l.user_phone && <a href={`tel:${l.user_phone}`} className="inline-flex items-center gap-1 hover:text-primary"><Phone className="h-3.5 w-3.5" /> {l.user_phone}</a>}
            {l.user_email && <a href={`mailto:${l.user_email}`} className="inline-flex items-center gap-1 hover:text-primary"><Mail className="h-3.5 w-3.5" /> {l.user_email}</a>}
          </div>
          {(l.event_type || l.event_date || l.end_date) && (
            <div className="text-xs text-muted-foreground mt-1.5 capitalize">
              {l.event_type?.replace(/_/g, " ")}
              {l.event_type && (l.event_date || l.end_date) ? " · " : ""}
              {l.event_date}
              {l.end_date ? ` to ${l.end_date}` : ""}
            </div>
          )}
          {l.message && <p className="text-sm mt-2 italic text-foreground/80">"{l.message}"</p>}
        </div>
        <span className="text-xs text-muted-foreground shrink-0">{fmt(l.created_at)}</span>
      </div>
      
      <div className="mt-3 pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {l.user_phone && (
          <a href={`https://wa.me/${l.user_phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline shrink-0">
            <Phone className="h-3.5 w-3.5" /> Reply on WhatsApp
          </a>
        )}
        
        {eventDate && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button 
              variant={currentStatus === "fully_booked" ? "default" : "outline"}
              size="sm" 
              disabled={saving}
              className={`h-8 px-4 text-xs font-semibold rounded-full gap-2 ${currentStatus === "fully_booked" ? "bg-green-600 hover:bg-green-700 text-white border-green-600" : "hover:bg-green-50 hover:text-green-700 hover:border-green-200"}`}
              onClick={() => handleSetStatus(currentStatus === "fully_booked" ? null : "fully_booked")}
            >
              {currentStatus === "fully_booked" ? (
                <><CheckCircle className="h-4 w-4" /> Confirmed</>
              ) : (
                "Confirm Booking"
              )}
            </Button>
          </div>
        )}
      </div>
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
                    ${!isCurrentMonth 
                      ? "text-muted-foreground/30 hover:text-muted-foreground/60" 
                      : isSelected 
                        ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30 scale-[1.05] z-20 font-bold hover:bg-primary/90" 
                        : "text-foreground hover:bg-secondary/80"}
                    ${!isSelected && "active:scale-95"}
                    ${isTodayDate && !isSelected ? "border-2 border-primary/30 text-primary" : "border border-transparent"}
                    ${isBooked && !isSelected ? "bg-primary/5" : ""}
                  `}
                >
                  <span className="relative z-10">{format(day, "d")}</span>
                  
                  {isBooked && (
                    <span className={`relative z-10 h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-primary-foreground' : 'bg-primary'}`} />
                  )}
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
                                  await vapi.put('/vendor/profile', { unavailable_dates: updatedData });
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
                          <div>
                            <div className="font-semibold text-sm sm:text-base break-words">{eventsOnSelectedDate.note?.split("(")[0]?.replace("Lead:", "").trim() || "Confirmed Event"}</div>
                            {eventsOnSelectedDate.note?.includes("(") && (
                              <div className="text-xs text-muted-foreground mt-1 capitalize flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary/60 shrink-0"></span>
                                <span className="truncate">{eventsOnSelectedDate.note?.split("(")[1]?.replace(")", "")?.replace(/_/g, " ")}</span>
                              </div>
                            )}
                          </div>
                          <button 
                            onClick={() => setEditingNote(eventsOnSelectedDate.note || "")}
                            className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-secondary rounded-md transition-all text-muted-foreground hover:text-foreground shrink-0"
                            title="Edit Event Name"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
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


