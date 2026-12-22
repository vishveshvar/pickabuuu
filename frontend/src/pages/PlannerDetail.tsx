import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { format, differenceInDays, isPast } from "date-fns";
import { compressImage } from "@/lib/imageCompress";
import {
  CheckSquare, Wallet, Store, Users, Image as ImageIcon, Download,
  Plus, Trash2, AlertCircle, CheckCircle2, MapPin, Calendar,
  ExternalLink, X, MessageSquare, Send, Sparkles, Gift, ArrowRight, Pencil,
  Building2, Camera, UtensilsCrossed, Flower2, Music2, Scissors,
  ClipboardList, Star, Truck, Mail, Shirt,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const BUCKET_LABELS: Record<string, string> = {
  "90_days": "90 Days Before", "60_days": "60 Days Before", "30_days": "30 Days Before",
  "2_weeks": "2 Weeks Before", "1_week": "1 Week Before", "day_before": "Day Before", "day_of": "Day Of",
};

const SVC_ICONS: Record<string, React.ElementType> = {
  "Venues": Building2, "Photography & Video": Camera, "Food & Beverage": UtensilsCrossed,
  "Decoration": Flower2, "Entertainment": Music2, "Beauty & Wellness": Scissors,
  "Planning & Coordination": ClipboardList, "Gifts & Return Gifts": Gift,
  "Ceremony & Rituals": Star, "Rentals": Truck, "Stationery & Invitations": Mail,
  "Fashion & Styling": Shirt,
};

function fmt(n: number) { return "₹" + n.toLocaleString("en-IN"); }

export default function PlannerDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<any>(null);
  const [activeTab, setActiveTab] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("tab") || "budget";
  });
  const [pickingTier, setPickingTier] = useState<string | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [guests, setGuests] = useState<any[]>([]);
  const [inspiration, setInspiration] = useState<any[]>([]);
  const [budget, setBudget] = useState<any>(null);
  const [vendorServices, setVendorServices] = useState<string[]>([]);

  // AI Chat state
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Gift prompt state
  const [showGiftPrompt, setShowGiftPrompt] = useState(false);
  const [giftDialogOpen, setGiftDialogOpen] = useState(false);
  const [recipientName, setRecipientName] = useState("");

  // Budget editing state
  const [budgetRows, setBudgetRows] = useState<{ category: string; amount: number; market_low?: number; market_high?: number; is_custom?: boolean }[]>([]);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [addingBudgetRow, setAddingBudgetRow] = useState(false);
  const [newBudgetRow, setNewBudgetRow] = useState({ category: "", amount: "" });

  // Checklist state
  const [taskFilter, setTaskFilter] = useState<"all" | "todo" | "done">("all");
  const [newTask, setNewTask] = useState({ title: "", category: "", due_bucket: "", due_date: "", cost: "" });
  const [addingTask, setAddingTask] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editTask, setEditTask] = useState({ title: "", category: "", due_bucket: "", cost: "" });

  // Guest state
  const [newGuest, setNewGuest] = useState({ name: "", phone: "", email: "", rsvp_status: "invited" });
  const [addingGuest, setAddingGuest] = useState(false);
  const [importingCsv, setImportingCsv] = useState(false);
  const csvRef = useRef<HTMLInputElement>(null);

  // Inspiration state
  const [insUrl, setInsUrl] = useState("");
  const [insCaption, setInsCaption] = useState("");
  const [lightboxPin, setLightboxPin] = useState<any>(null);


  // Budget tier selection (intentionally no tierPicking UI — switching tiers requires a new plan flow)

  const fetchPlan = async (isInitial = false) => {
    try {
      const d = await api.get<any>(`/plans/${slug}`);
      setPlan(d.plan); setTasks(d.tasks ?? []); setGuests(d.guests ?? []);
      setInspiration(d.inspiration ?? []); setBudget(d.budget);
      setVendorServices(d.vendor_services ?? []);
    } catch {
      if (isInitial) { toast.error("Plan not found"); navigate("/planner"); }
      else throw new Error("fetch failed");
    }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!authLoading && !user) { navigate("/auth?mode=signin"); return; }
    if (!authLoading && user) fetchPlan(true);
  }, [slug, user, authLoading]);

  useEffect(() => {
    if (plan && !plan.wishlist_id) {
      const dismissed = localStorage.getItem(`gift-prompt-${slug}`);
      if (!dismissed) setShowGiftPrompt(true);
    }
  }, [plan]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    if (budget?.type === "breakdown" && budget.rows) {
      const saved = (() => {
        try { return JSON.parse(localStorage.getItem(`budget-rows-${slug}`) ?? "null"); } catch { return null; }
      })();
      if (saved && Array.isArray(saved)) {
        setBudgetRows(saved);
      } else {
        setBudgetRows(budget.rows.map((r: any) => ({
          category: r.category,
          amount: r.recommended_amount,
          market_low: r.market_low,
          market_high: r.market_high,
        })));
      }
    }
  }, [budget]);

  // ── Task actions ────────────────────────────────────────────────────────────
  const toggleTask = async (task: any) => {
    const updated = !task.is_done;
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, is_done: updated } : t));
    try {
      await api.put(`/plans/${slug}/tasks/${task.id}`, { is_done: updated });
    } catch { setTasks(prev => prev.map(t => t.id === task.id ? { ...t, is_done: task.is_done } : t)); }
  };

  const deleteTask = async (id: number) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    await api.delete(`/plans/${slug}/tasks/${id}`).catch(() => {});
  };

  const addTask = async () => {
    if (!newTask.title || !newTask.due_bucket) { toast.error("Title and due timing required"); return; }
    try {
      const d = await api.post<any>(`/plans/${slug}/tasks`, {
        ...newTask,
        cost: newTask.cost ? Number(newTask.cost) : undefined,
      });
      setTasks(prev => [...prev, { id: d.id, ...newTask, cost: newTask.cost ? Number(newTask.cost) : null, is_done: false, is_custom: true }]);
      setNewTask({ title: "", category: "", due_bucket: "", due_date: "", cost: "" });
      setAddingTask(false);
    } catch { toast.error("Failed to add task"); }
  };

  const openEditTask = (task: any) => {
    setEditingTaskId(task.id);
    setEditTask({ title: task.title, category: task.category ?? "", due_bucket: task.due_bucket, cost: task.cost != null ? String(task.cost) : "" });
  };

  const saveEditTask = async (taskId: number) => {
    try {
      const payload = {
        title: editTask.title,
        category: editTask.category || null,
        due_bucket: editTask.due_bucket,
        cost: editTask.cost !== "" ? editTask.cost : null,
      };
      await api.put(`/plans/${slug}/tasks/${taskId}`, payload);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...payload, cost: payload.cost !== null ? Number(payload.cost) : null } : t));
    } catch { toast.error("Failed to save task"); }
    setEditingTaskId(null);
  };

  // ── Guest actions ───────────────────────────────────────────────────────────
  const addGuest = async () => {
    if (!newGuest.name) { toast.error("Name required"); return; }
    try {
      const d = await api.post<any>(`/plans/${slug}/guests`, newGuest);
      setGuests(prev => [...prev, { id: d.id, ...newGuest }]);
      setNewGuest({ name: "", phone: "", email: "", rsvp_status: "invited" });
      setAddingGuest(false);
    } catch { toast.error("Failed to add guest"); }
  };

  const importCsvFile = async (file: File) => {
    setImportingCsv(true);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter(l => l.trim());
      if (lines.length < 2) { toast.error("CSV must have a header row and at least one guest"); setImportingCsv(false); return; }

      // Parse header to find column indices
      const header = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/['"]/g, ""));
      const nameIdx = header.findIndex(h => h === "name" || h === "guest name" || h === "full name");
      const phoneIdx = header.findIndex(h => h === "phone" || h === "mobile" || h === "contact");
      const emailIdx = header.findIndex(h => h === "email" || h === "email id" || h === "email address");

      if (nameIdx === -1) { toast.error("CSV must have a 'Name' column"); setImportingCsv(false); return; }

      const parsed = lines.slice(1).map(line => {
        const cols = line.split(",").map(c => c.trim().replace(/^["']|["']$/g, ""));
        return {
          name: cols[nameIdx] ?? "",
          phone: phoneIdx >= 0 ? (cols[phoneIdx] ?? "") : "",
          email: emailIdx >= 0 ? (cols[emailIdx] ?? "") : "",
        };
      }).filter(g => g.name);

      if (!parsed.length) { toast.error("No valid rows found in CSV"); setImportingCsv(false); return; }

      const d = await api.post<any>(`/plans/${slug}/guests/bulk`, { guests: parsed });
      setGuests(prev => [...prev, ...d.guests]);
      toast.success(`Imported ${d.imported} guest${d.imported !== 1 ? "s" : ""}`);
    } catch { toast.error("Failed to import CSV"); }
    setImportingCsv(false);
  };

  const updateRsvp = async (id: number, rsvp_status: string) => {
    setGuests(prev => prev.map(g => g.id === id ? { ...g, rsvp_status } : g));
    await api.put(`/plans/${slug}/guests/${id}`, { rsvp_status }).catch(() => {});
  };

  const deleteGuest = async (id: number) => {
    setGuests(prev => prev.filter(g => g.id !== id));
    await api.delete(`/plans/${slug}/guests/${id}`).catch(() => {});
  };

  const downloadGuestCSV = () => {
    const rows = [
      ["Name", "Phone", "Email", "RSVP Status"],
      ...guests.map(g => [g.name, g.phone ?? "", g.email ?? "", g.rsvp_status]),
    ];
    const csv = rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `guests-${slug}.csv`; a.click();
  };

  // ── Inspiration ─────────────────────────────────────────────────────────────
  const addInspirationUrl = async () => {
    if (!insUrl) return;
    try {
      const d = await api.post<any>(`/plans/${slug}/inspiration`, { source_url: insUrl, caption: insCaption || undefined });
      setInspiration(prev => [...prev, { id: d.id, source_url: insUrl, image_url: null, caption: insCaption }]);
      setInsUrl(""); setInsCaption("");
    } catch { toast.error("Failed to add pin"); }
  };

  const addInspirationFile = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) { toast.error("Max 10MB"); return; }
    try {
      const blob = await compressImage(file);
      const jpegFile = new File([blob], "inspiration.jpg", { type: "image/jpeg" });
      const fd = new FormData(); fd.append("image", jpegFile);
      const d = await api.post<any>(`/plans/${slug}/inspiration`, fd, true as any);
      setInspiration(prev => [...prev, { id: d.id, image_url: d.image_url, source_url: null, caption: null }]);
    } catch { toast.error("Upload failed"); }
  };

  const deletePin = async (id: number) => {
    setInspiration(prev => prev.filter(p => p.id !== id));
    await api.delete(`/plans/${slug}/inspiration/${id}`).catch(() => {});
  };

  // ── Publish ─────────────────────────────────────────────────────────────────

  // ── AI Chat ─────────────────────────────────────────────────────────────────
  const sendChat = async () => {
    const msg = chatInput.trim();
    if (!msg || chatLoading) return;
    const history = [...chatMessages];
    const withUser = [...history, { role: "user" as const, content: msg }];
    setChatMessages(withUser);
    setChatInput("");
    setChatLoading(true);
    try {
      const d = await api.post<{ reply: string }>(`/plans/${slug}/ai-chat`, { message: msg, history });
      setChatMessages([...withUser, { role: "assistant" as const, content: d.reply }]);
    } catch {
      setChatMessages([...withUser, { role: "assistant" as const, content: "Sorry, couldn't get a response. Please try again." }]);
    }
    setChatLoading(false);
  };

  // ── Gift prompt ──────────────────────────────────────────────────────────────
  const dismissGiftPrompt = () => {
    localStorage.setItem(`gift-prompt-${slug}`, "1");
    setShowGiftPrompt(false);
  };

  const goCreateGiftList = () => {
    const params = new URLSearchParams();
    params.set("event_type", plan.event_type);
    if (plan.event_name) params.set("event_name", plan.event_name);
    if (plan.event_date) params.set("event_date", plan.event_date);
    if (recipientName) params.set("recipient", recipientName);
    navigate(`/create?${params.toString()}`);
  };

  // ── Budget editing ───────────────────────────────────────────────────────────
  const rowStatus = (amount: number, marketLow?: number) => {
    if (!marketLow) return "on_track";
    if (amount >= marketLow) return "on_track";
    if (amount >= marketLow * 0.65) return "tight";
    return "too_low";
  };

  const saveBudgetRows = (rows: typeof budgetRows) => {
    localStorage.setItem(`budget-rows-${slug}`, JSON.stringify(rows));
    setBudgetRows(rows);
  };

  const commitEdit = (category: string) => {
    const n = Number(editAmount.replace(/,/g, ""));
    if (!isNaN(n) && n >= 0) {
      saveBudgetRows(budgetRows.map(r => r.category === category ? { ...r, amount: n } : r));
    }
    setEditingCategory(null);
  };

  const addBudgetRow = () => {
    const cat = newBudgetRow.category.trim();
    const amt = Number(newBudgetRow.amount.replace(/,/g, ""));
    if (!cat || isNaN(amt) || amt < 0) { toast.error("Enter a category and amount"); return; }
    if (budgetRows.some(r => r.category.toLowerCase() === cat.toLowerCase())) { toast.error("Category already exists"); return; }
    saveBudgetRows([...budgetRows, { category: cat, amount: amt, is_custom: true }]);
    setNewBudgetRow({ category: "", amount: "" });
    setAddingBudgetRow(false);
  };

  const removeBudgetRow = (category: string) => {
    saveBudgetRows(budgetRows.filter(r => r.category !== category));
  };

  // ── Budget tier ─────────────────────────────────────────────────────────────
  const pickTier = async (tierName: string) => {
    setPickingTier(tierName);
    localStorage.removeItem(`budget-rows-${slug}`);
    try {
      await api.put(`/plans/${slug}`, { budget_tier: tierName.toLowerCase() });
      await fetchPlan();
      setActiveTab("checklist");
      toast.success("Budget set — your task list is ready!");
    } catch {
      toast.error("Failed to set budget. Try again.");
    }
    setPickingTier(null);
  };

  if (loading) return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="container max-w-4xl py-10 md:py-20">
        <div className="h-8 w-64 bg-secondary rounded animate-pulse mb-4" />
        <div className="h-4 w-40 bg-secondary rounded animate-pulse" />
      </div>
    </div>
  );

  if (!plan) return null;

  const daysLeft = differenceInDays(new Date(plan.event_date), new Date());
  const done = tasks.filter(t => t.is_done).length;
  const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;

  const grouped = tasks.reduce((acc: Record<string, any[]>, t) => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = t.due_date ? new Date(t.due_date) : null;
    const key = (due && isPast(due) && !t.is_done) ? "overdue" : t.due_bucket;
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  const bucketOrder = ["overdue", "90_days", "60_days", "30_days", "2_weeks", "1_week", "day_before", "day_of"];
  const filteredTasks = (bucket: string) => {
    const list = grouped[bucket] ?? [];
    if (taskFilter === "todo") return list.filter(t => !t.is_done);
    if (taskFilter === "done") return list.filter(t => t.is_done);
    return list;
  };

  const gConfirmed = guests.filter(g => g.rsvp_status === "confirmed").length;
  const gTotal = guests.length;

  return (
    <div className="min-h-screen bg-background">
      <Seo title={plan.event_name || plan.event_type.replace(/_/g, " ")} noindex />
      <SiteHeader />
      <main className="container max-w-4xl py-10">

        {/* Header */}
        <div className="mb-8">
          <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-3">
            {plan.event_type.replace(/_/g, " ")}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl md:text-4xl text-primary mb-3">
                {plan.event_name || plan.event_type.replace(/_/g, " ")}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{format(new Date(plan.event_date), "d MMMM yyyy")}</span>
                <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{plan.city}</span>
                <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" />{plan.guest_count_range} guests</span>
                {daysLeft >= 0 && (
                  <span className="bg-primary/8 text-primary text-xs font-medium px-2.5 py-1 rounded-full border border-primary/20">
                    {daysLeft === 0 ? "Today" : `${daysLeft} days to go`}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0" />
          </div>
        </div>

        {/* Gift list prompt */}
        {showGiftPrompt && (
          <div className="mb-6 flex items-start gap-4 bg-accent/8 border border-accent/25 rounded-2xl p-4">
            <div className="h-10 w-10 rounded-full bg-accent/15 border border-accent/25 grid place-items-center shrink-0">
              <Gift className="h-5 w-5 text-accent" strokeWidth={1.5} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground mb-0.5">Turn this event into a gift wishlist?</p>
              <p className="text-xs text-muted-foreground font-light">Let guests know exactly what to gift — no duplicates, no guessing.</p>
              <Button
                size="sm"
                className="mt-3 rounded-full h-8 px-4 gap-1.5 bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.12em] uppercase shadow-none"
                onClick={() => setGiftDialogOpen(true)}
              >
                Create Gift List <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
            <button onClick={dismissGiftPrompt} className="text-muted-foreground/60 hover:text-muted-foreground transition shrink-0 mt-0.5">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full justify-start overflow-x-auto mb-8 h-auto p-1 bg-secondary/60 rounded-2xl gap-1">
            {[
              { val: "budget", label: "Budget", icon: Wallet },
              { val: "checklist", label: "My Tasks", icon: CheckSquare },
              { val: "vendors", label: "Vendors", icon: Store },
              { val: "guests", label: "Guests", icon: Users },
              { val: "inspiration", label: "Inspiration", icon: ImageIcon },
            ].map(({ val, label, icon: Icon }) => (
              <TabsTrigger key={val} value={val} className="rounded-xl gap-1.5 text-xs font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm px-4 h-9 relative">
                <Icon className="h-3.5 w-3.5" /> {label}
                {val === "checklist" && tasks.filter(t => !t.is_done).length > 0 && (
                  <span className="ml-1 bg-primary text-primary-foreground text-[9px] font-bold rounded-full px-1.5 py-px leading-none">
                    {tasks.filter(t => !t.is_done).length}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ── Budget ── */}
          <TabsContent value="budget">
            {!budget ? (
              <div className="text-center py-12 text-muted-foreground">No budget information available.</div>
            ) : budget.type === "tiers" ? (() => {
              const TIER_META: Record<string, { label: string; feel: string; badge?: string }> = {
                Budget:   { label: "Essential",  feel: "Warm and personal, done right" },
                Standard: { label: "Celebrated", feel: "Complete experience your guests will love", badge: "Most popular" },
                Premium:  { label: "Lavish",     feel: "Pull out all the stops" },
              };
              return (
                <div>
                  <h2 className="font-display text-2xl text-primary mb-2">How do you want to celebrate?</h2>
                  <p className="text-muted-foreground font-light mb-8">Based on your event in {plan.city} for {plan.guest_count_range} guests. You can adjust every item after.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    {budget.tiers.map((tier: any, i: number) => {
                      const meta = TIER_META[tier.tier_name] ?? { label: tier.tier_name, feel: "", badge: undefined };
                      const isPicking = pickingTier === tier.tier_name;
                      return (
                        <div key={tier.tier_name}
                          className={cn(
                            "relative flex flex-col rounded-2xl p-6 border-2 transition-all",
                            i === 1 ? "border-primary bg-primary/5 shadow-pop" : "border-border bg-card hover:border-primary/40 hover:shadow-card"
                          )}>
                          {meta.badge && (
                            <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.3em] text-primary font-semibold mb-3">
                              <Sparkles className="h-3 w-3" /> {meta.badge}
                            </div>
                          )}
                          <div className="font-display text-2xl text-primary mb-0.5">{meta.label}</div>
                          <div className="text-xs text-muted-foreground mb-4 italic font-light">{meta.feel}</div>
                          <div className="font-display text-3xl text-foreground mb-1">{fmt(tier.total_estimate)}</div>
                          <div className="text-xs text-muted-foreground mb-4">{fmt(tier.per_head_estimate)} per head</div>
                          <p className="text-sm text-muted-foreground flex-1 mb-5 font-light">{tier.description}</p>
                          <Button
                            onClick={() => pickTier(tier.tier_name)}
                            disabled={!!pickingTier}
                            className={cn(
                              "w-full rounded-full h-10 shadow-none text-[11px] font-semibold tracking-[0.12em] uppercase gap-2",
                              i === 1 ? "bg-accent text-accent-foreground hover:bg-accent/90" : "bg-foreground text-background hover:bg-foreground/90"
                            )}
                          >
                            {isPicking ? (
                              <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            ) : "Plan this way"}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()
            : budget.type === "breakdown" ? (() => {
              const total = budgetRows.reduce((s, r) => s + r.amount, 0);
              const tooLowCount = budgetRows.filter(r => rowStatus(r.amount, r.market_low) === "too_low").length;
              return (
                <div>
                  {/* Summary bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                      <h2 className="font-display text-2xl text-primary">Budget Breakdown</h2>
                      <p className="text-sm text-muted-foreground mt-0.5">Total allocated: <span className="font-semibold text-foreground">{fmt(total)}</span></p>
                    </div>
                    <div className="flex gap-2">
                      {tooLowCount > 0 && (
                        <span className="flex items-center gap-1.5 text-xs font-medium text-destructive bg-destructive/8 border border-destructive/25 rounded-full px-3 py-1.5">
                          <AlertCircle className="h-3.5 w-3.5" /> {tooLowCount} item{tooLowCount > 1 ? "s" : ""} may be unachievable
                        </span>
                      )}
                      <Button size="sm" variant="outline" className="rounded-full h-8 text-xs gap-1.5"
                        onClick={() => { localStorage.removeItem(`budget-rows-${slug}`); setBudgetRows(budget.rows.map((r: any) => ({ category: r.category, amount: r.recommended_amount, market_low: r.market_low, market_high: r.market_high }))); }}>
                        Reset to recommended
                      </Button>
                    </div>
                  </div>

                  <div className="bg-card border border-border rounded-2xl overflow-hidden mb-4">
                    {/* Header */}
                    <div className="grid grid-cols-[1fr_160px_auto] sm:grid-cols-[1fr_160px_160px_auto] border-b border-border bg-secondary/40 px-5 py-2.5">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Category</span>
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider text-right">Your Budget</span>
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider text-right hidden sm:block">Market Range</span>
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider text-right">Status</span>
                    </div>

                    {/* Rows */}
                    {budgetRows.map((row) => {
                      const status = rowStatus(row.amount, row.market_low);
                      const isEditing = editingCategory === row.category;
                      return (
                        <div
                          key={row.category}
                          className={cn(
                            "grid grid-cols-[1fr_160px_auto] sm:grid-cols-[1fr_160px_160px_auto] px-5 py-3 border-b border-border/50 last:border-0 items-center transition-colors",
                            status === "too_low" ? "bg-destructive/5" : "hover:bg-secondary/30"
                          )}
                        >
                          {/* Category */}
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-foreground">{row.category}</span>
                              {!!row.is_custom && (
                                <span className="text-[9px] text-accent bg-accent/10 border border-accent/20 px-1.5 py-0.5 rounded-full">Custom</span>
                              )}
                            </div>
                            {status === "too_low" && row.market_low && (
                              <p className="text-[11px] text-destructive mt-0.5 flex items-center gap-1">
                                <AlertCircle className="h-3 w-3 shrink-0" />
                                Min market rate is {fmt(row.market_low)} — this may not be achievable
                              </p>
                            )}
                          </div>

                          {/* Amount — inline edit */}
                          <div className="flex justify-end">
                            {isEditing ? (
                              <div className="flex items-center gap-1">
                                <span className="text-sm text-muted-foreground">₹</span>
                                <Input
                                  autoFocus
                                  value={editAmount}
                                  onChange={e => setEditAmount(e.target.value)}
                                  onBlur={() => commitEdit(row.category)}
                                  onKeyDown={e => { if (e.key === "Enter") commitEdit(row.category); if (e.key === "Escape") setEditingCategory(null); }}
                                  className="h-8 w-28 text-right rounded-lg text-sm px-2"
                                />
                              </div>
                            ) : (
                              <button
                                onClick={() => { setEditingCategory(row.category); setEditAmount(String(row.amount)); }}
                                className={cn(
                                  "text-sm font-mono font-semibold rounded-lg px-3 py-1 transition hover:bg-primary/8 hover:text-primary cursor-text",
                                  status === "too_low" ? "text-destructive" : status === "tight" ? "text-amber-600" : "text-foreground"
                                )}
                                title="Click to edit"
                              >
                                {fmt(row.amount)}
                              </button>
                            )}
                          </div>

                          {/* Market range */}
                          <div className="hidden sm:flex justify-end">
                            <span className="text-xs text-muted-foreground">
                              {row.market_low ? `${fmt(row.market_low)} – ${fmt(row.market_high ?? 0)}` : "—"}
                            </span>
                          </div>

                          {/* Status + remove */}
                          <div className="flex items-center justify-end gap-2">
                            <span className={cn(
                              "text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full whitespace-nowrap",
                              status === "on_track" ? "bg-green-100 text-green-700" :
                              status === "tight" ? "bg-amber-100 text-amber-700" :
                              "bg-red-100 text-red-700"
                            )}>
                              {status === "on_track" ? "On track" : status === "tight" ? "Tight" : "Too low"}
                            </span>
                            {row.is_custom && (
                              <button onClick={() => removeBudgetRow(row.category)}
                                className="text-muted-foreground/50 hover:text-destructive transition ml-1">
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Total row */}
                    <div className="grid grid-cols-[1fr_160px_auto] sm:grid-cols-[1fr_160px_160px_auto] px-5 py-3.5 bg-secondary/40 border-t border-border">
                      <span className="text-sm font-semibold text-foreground">Total</span>
                      <span className="text-sm font-bold text-foreground text-right font-mono">{fmt(total)}</span>
                      <span className="hidden sm:block" />
                      <span className="text-right" />
                    </div>
                  </div>

                  {/* Add custom item */}
                  {!addingBudgetRow ? (
                    <button onClick={() => setAddingBudgetRow(true)}
                      className="w-full flex items-center gap-2 p-3 rounded-xl border border-dashed border-border text-sm text-muted-foreground hover:border-primary/40 hover:text-primary transition">
                      <Plus className="h-4 w-4" /> Add a custom budget item
                    </button>
                  ) : (
                    <div className="bg-card border border-primary/20 rounded-xl p-4 space-y-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">New budget item</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs mb-1 block">Category name</Label>
                          <Input
                            value={newBudgetRow.category}
                            onChange={e => setNewBudgetRow(p => ({ ...p, category: e.target.value }))}
                            placeholder="e.g. Invitations"
                            className="h-10 rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs mb-1 block">Amount (₹)</Label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                            <Input
                              type="number"
                              value={newBudgetRow.amount}
                              onChange={e => setNewBudgetRow(p => ({ ...p, amount: e.target.value }))}
                              placeholder="5000"
                              className="h-10 rounded-lg pl-7 text-sm"
                              onKeyDown={e => e.key === "Enter" && addBudgetRow()}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={addBudgetRow} className="rounded-full">Add Item</Button>
                        <Button size="sm" variant="ghost" onClick={() => { setAddingBudgetRow(false); setNewBudgetRow({ category: "", amount: "" }); }} className="rounded-full">Cancel</Button>
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] text-muted-foreground mt-4 text-center">Click any amount to edit it. Amounts highlighted in red are below what vendors typically charge in {plan.city}.</p>
                </div>
              );
            })() : null}
          </TabsContent>

          {/* ── Checklist ── */}
          <TabsContent value="checklist">
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1">
                <div className="flex justify-between text-sm text-muted-foreground mb-2">
                  <span>{done} of {tasks.length} tasks complete</span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="flex gap-1.5">
                {(["all", "todo", "done"] as const).map(f => (
                  <button key={f} onClick={() => setTaskFilter(f)}
                    className={cn("h-8 px-3 rounded-full text-xs font-medium border transition capitalize",
                      taskFilter === f ? "bg-primary text-primary-foreground border-primary" : "border-border bg-card text-muted-foreground hover:border-primary/40")}>
                    {f === "all" ? "All" : f === "todo" ? "To Do" : "Done"}
                  </button>
                ))}
              </div>
            </div>

            {bucketOrder.map(bucket => {
              const items = filteredTasks(bucket);
              if (!items.length) return null;
              return (
                <div key={bucket} className="mb-6">
                  <div className={cn("text-[11px] font-semibold uppercase tracking-[0.2em] mb-3",
                    bucket === "overdue" ? "text-destructive" : "text-muted-foreground")}>
                    {bucket === "overdue" ? (
                      <span className="flex items-center gap-1.5"><AlertCircle className="h-3.5 w-3.5" /> Overdue</span>
                    ) : BUCKET_LABELS[bucket]}
                  </div>
                  <div className="space-y-1.5">
                    {items.map(task => {
                      const isEditing = editingTaskId === task.id;
                      if (isEditing) {
                        return (
                          <div key={task.id} className="bg-card border border-primary/30 rounded-xl p-4 space-y-3">
                            <p className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground">Edit task</p>
                            <Input
                              value={editTask.title}
                              onChange={e => setEditTask(p => ({ ...p, title: e.target.value }))}
                              placeholder="Task title"
                              className="h-10 rounded-lg text-sm"
                            />
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              <Select value={editTask.due_bucket} onValueChange={v => setEditTask(p => ({ ...p, due_bucket: v }))}>
                                <SelectTrigger className="h-10 rounded-lg text-xs"><SelectValue placeholder="When?" /></SelectTrigger>
                                <SelectContent>{Object.entries(BUCKET_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                              </Select>
                              <Input
                                value={editTask.category}
                                onChange={e => setEditTask(p => ({ ...p, category: e.target.value }))}
                                placeholder="Category tag"
                                className="h-10 rounded-lg text-xs"
                              />
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                                <Input
                                  type="number"
                                  value={editTask.cost}
                                  onChange={e => setEditTask(p => ({ ...p, cost: e.target.value }))}
                                  placeholder="Estimated cost"
                                  className="h-10 rounded-lg pl-7 text-xs"
                                />
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => saveEditTask(task.id)} className="rounded-full">Save</Button>
                              <Button size="sm" variant="ghost" onClick={() => setEditingTaskId(null)} className="rounded-full">Cancel</Button>
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div key={task.id} className={cn("group flex items-center gap-3 p-3 rounded-xl border bg-card hover:border-border/80 transition",
                          task.is_done ? "opacity-60" : bucket === "overdue" ? "border-destructive/30 bg-destructive/5" : "border-border")}>
                          <button onClick={() => toggleTask(task)}
                            className={cn("h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 transition",
                              task.is_done ? "bg-primary border-primary" : "border-muted-foreground/40 hover:border-primary")}>
                            {!!task.is_done && <CheckCircle2 className="h-3 w-3 text-primary-foreground" />}
                          </button>
                          <span className={cn("flex-1 text-sm", task.is_done && "line-through text-muted-foreground")}>{task.title}</span>
                          {task.cost != null && (
                            <span className="text-xs font-mono text-muted-foreground hidden sm:block">₹{Number(task.cost).toLocaleString("en-IN")}</span>
                          )}
                          {task.category && <span className="text-[10px] text-muted-foreground bg-secondary px-2 py-0.5 rounded-full hidden sm:block">{task.category}</span>}
                          {!!task.is_custom && <span className="text-[10px] text-accent bg-accent/10 border border-accent/20 px-2 py-0.5 rounded-full hidden sm:block">Custom</span>}
                          <button onClick={() => openEditTask(task)}
                            className="h-6 w-6 rounded-lg grid place-items-center text-muted-foreground hover:text-primary opacity-0 group-hover:opacity-100 transition">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => deleteTask(task.id)}
                            className="h-6 w-6 rounded-lg grid place-items-center text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Add custom task */}
            {!addingTask ? (
              <button onClick={() => setAddingTask(true)}
                className="w-full flex items-center gap-2 p-3 rounded-xl border border-dashed border-border text-sm text-muted-foreground hover:border-primary/40 hover:text-primary transition mt-2">
                <Plus className="h-4 w-4" /> Add your own task
              </button>
            ) : (
              <div className="bg-card border border-primary/20 rounded-xl p-4 mt-2 space-y-3">
                <p className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground">Add task</p>
                <Input value={newTask.title} onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))} placeholder="Task title *" className="h-10 rounded-lg" onKeyDown={e => e.key === "Enter" && addTask()} />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <Select value={newTask.due_bucket} onValueChange={v => setNewTask(p => ({ ...p, due_bucket: v }))}>
                    <SelectTrigger className="h-10 rounded-lg text-xs"><SelectValue placeholder="When? *" /></SelectTrigger>
                    <SelectContent>{Object.entries(BUCKET_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input value={newTask.category} onChange={e => setNewTask(p => ({ ...p, category: e.target.value }))} placeholder="Category tag" className="h-10 rounded-lg text-xs" />
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                    <Input type="number" value={newTask.cost} onChange={e => setNewTask(p => ({ ...p, cost: e.target.value }))} placeholder="Estimated cost" className="h-10 rounded-lg pl-7 text-xs" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={addTask} className="rounded-full">Add Task</Button>
                  <Button size="sm" variant="ghost" onClick={() => setAddingTask(false)} className="rounded-full">Cancel</Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* ── Vendors ── */}
          <TabsContent value="vendors">
            <h2 className="font-display text-2xl text-primary mb-2">Vendors you'll need</h2>
            <p className="text-muted-foreground font-light mb-8">Based on services you selected. All vendors shown are in {plan.city}.</p>
            {vendorServices.length === 0 ? (
              <p className="text-muted-foreground text-sm">No services selected. Edit your plan to add services.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {vendorServices.map(svc => {
                  const Icon = SVC_ICONS[svc] ?? Store;
                  const link = `/vendors/all?category=${encodeURIComponent(svc)}&city=${encodeURIComponent(plan.city)}`;
                  return (
                    <a key={svc} href={link}
                      className="group flex items-center gap-4 bg-card border border-border rounded-2xl p-4 hover:border-primary hover:shadow-card transition-all">
                      <div className="h-11 w-11 rounded-full bg-primary/8 border border-primary/10 grid place-items-center shrink-0">
                        <Icon className="h-5 w-5 text-primary" strokeWidth={1.5} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground">{svc}</div>
                        <div className="text-xs text-muted-foreground">Browse in {plan.city}</div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
                    </a>
                  );
                })}
              </div>
            )}
            <a href="/vendors" className="text-sm text-primary hover:underline">Browse the full vendor directory →</a>
          </TabsContent>

          {/* ── Guests ── */}
          <TabsContent value="guests">
            {/* Header row */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="font-display text-2xl text-primary mb-1">Guest List</h2>
                <p className="text-sm text-muted-foreground">{gConfirmed} confirmed · {gTotal} total</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {/* Invite guests — coming soon */}
                <div className="relative">
                  <Button variant="outline" size="sm" disabled className="rounded-full gap-1.5 h-9 text-xs opacity-70 cursor-not-allowed">
                    <Mail className="h-3.5 w-3.5" /> Invite Guests
                  </Button>
                  <span className="absolute -top-2 -right-2 text-[9px] font-bold uppercase tracking-wide bg-accent text-accent-foreground rounded-full px-1.5 py-px leading-none">Soon</span>
                </div>

                {/* Import CSV */}
                <Button
                  variant="outline" size="sm"
                  className="rounded-full gap-1.5 h-9 text-xs"
                  disabled={importingCsv}
                  onClick={() => csvRef.current?.click()}
                >
                  {importingCsv ? <span className="h-3.5 w-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" /> : <Download className="h-3.5 w-3.5 rotate-180" />}
                  Import CSV
                </Button>
                <input
                  ref={csvRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) importCsvFile(f); e.target.value = ""; }}
                />

                {/* Export CSV */}
                {guests.length > 0 && (
                  <Button variant="outline" size="sm" className="rounded-full gap-1.5 h-9 text-xs" onClick={downloadGuestCSV}>
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </Button>
                )}

                <Button size="sm" className="rounded-full gap-1.5 h-9 text-xs" onClick={() => { setAddingGuest(true); }}>
                  <Plus className="h-3.5 w-3.5" /> Add Guest
                </Button>
              </div>
            </div>

            {/* CSV format hint */}
            <div className="mb-4 text-xs text-muted-foreground bg-secondary/50 rounded-xl px-4 py-2.5 flex items-center gap-2">
              <span>CSV format:</span>
              <code className="bg-background border border-border rounded px-1.5 py-0.5 text-[11px]">Name, Phone, Email</code>
              <span className="text-muted-foreground/60">— Phone and Email columns are optional.</span>
            </div>

            {/* Add guest form */}
            {addingGuest && (
              <div className="bg-card border border-primary/20 rounded-xl p-4 mb-4 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Add guest</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    value={newGuest.name}
                    onChange={e => setNewGuest(p => ({ ...p, name: e.target.value }))}
                    placeholder="Name *"
                    className="h-10 rounded-lg"
                    onKeyDown={e => e.key === "Enter" && addGuest()}
                  />
                  <Input
                    value={newGuest.phone}
                    onChange={e => setNewGuest(p => ({ ...p, phone: e.target.value }))}
                    placeholder="Phone (optional)"
                    className="h-10 rounded-lg"
                  />
                  <Input
                    value={newGuest.email}
                    onChange={e => setNewGuest(p => ({ ...p, email: e.target.value }))}
                    placeholder="Email (optional)"
                    className="h-10 rounded-lg"
                    type="email"
                  />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={addGuest} className="rounded-full">Add</Button>
                  <Button size="sm" variant="ghost" onClick={() => setAddingGuest(false)} className="rounded-full">Cancel</Button>
                </div>
              </div>
            )}

            {/* Guest table */}
            {guests.length === 0 ? (
              <div className="text-center py-14 text-muted-foreground border-2 border-dashed border-border rounded-2xl">
                <Users className="h-8 w-8 mx-auto mb-3 opacity-40" />
                <p className="font-medium">No guests added yet</p>
                <p className="text-xs mt-1">Add guests manually or import a CSV file.</p>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-2xl overflow-x-auto">
                <table className="w-full text-sm min-w-[520px]">
                  <thead className="border-b border-border bg-secondary/40">
                    <tr>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Phone</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Email</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">RSVP</th>
                      <th className="px-3 py-3 w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    {guests.map(g => (
                      <tr key={g.id} className="border-b border-border/50 last:border-0 hover:bg-secondary/20 transition-colors">
                        <td className="px-5 py-3 font-medium">{g.name}</td>
                        <td className="px-5 py-3 text-muted-foreground text-xs">{g.phone || <span className="text-border">—</span>}</td>
                        <td className="px-5 py-3 text-muted-foreground text-xs max-w-[180px] truncate">{g.email || <span className="text-border">—</span>}</td>
                        <td className="px-5 py-3">
                          <Select value={g.rsvp_status} onValueChange={v => updateRsvp(g.id, v)}>
                            <SelectTrigger className={cn(
                              "h-7 w-28 rounded-full text-[11px] font-medium border px-3",
                              g.rsvp_status === "confirmed" ? "border-green-400/50 bg-green-50 text-green-700" :
                              g.rsvp_status === "declined" ? "border-red-300/50 bg-red-50 text-red-700" :
                              "border-border bg-secondary text-muted-foreground"
                            )}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="invited">Invited</SelectItem>
                              <SelectItem value="confirmed">Confirmed</SelectItem>
                              <SelectItem value="declined">Declined</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-3 py-3">
                          <button onClick={() => deleteGuest(g.id)} className="h-7 w-7 rounded-lg grid place-items-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {/* ── Inspiration ── */}
          <TabsContent value="inspiration">
            <h2 className="font-display text-2xl text-primary mb-2">Inspiration Board</h2>
            <p className="text-muted-foreground font-light mb-6">Save images and links that capture the look and feel you want.</p>

            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="flex gap-2 flex-1">
                <Input value={insUrl} onChange={e => setInsUrl(e.target.value)} placeholder="Paste any image or webpage URL" className="h-10 rounded-xl" />
                <Button size="sm" onClick={addInspirationUrl} className="rounded-xl shrink-0 h-10">Add</Button>
              </div>
              <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} className="rounded-xl h-10 gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" /> Upload Image
              </Button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) addInspirationFile(f); e.target.value = ""; }} />
            </div>

            {inspiration.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground border-2 border-dashed border-border rounded-2xl">
                <ImageIcon className="h-8 w-8 mx-auto mb-3 opacity-40" />
                <p>Nothing pinned yet. Upload an image or paste a link.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {inspiration.map(pin => (
                  <div key={pin.id} className="group relative aspect-square rounded-2xl overflow-hidden border border-border bg-secondary cursor-pointer"
                    onClick={() => setLightboxPin(pin)}>
                    {pin.image_url ? (
                      <img src={pin.image_url} alt={pin.caption ?? ""} className="w-full h-full object-cover" />
                    ) : pin.source_url ? (
                      <div className="w-full h-full grid place-items-center p-4 text-center">
                        <div>
                          <ExternalLink className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                          <p className="text-xs text-muted-foreground break-all">{pin.source_url}</p>
                          {pin.caption && <p className="text-xs font-medium mt-1">{pin.caption}</p>}
                        </div>
                      </div>
                    ) : null}
                    <button onClick={e => { e.stopPropagation(); deletePin(pin.id); }}
                      className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/60 text-white grid place-items-center opacity-0 group-hover:opacity-100 transition">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>


      {/* Lightbox */}
      {lightboxPin && (
        <Dialog open={!!lightboxPin} onOpenChange={() => setLightboxPin(null)}>
          <DialogContent className="max-w-2xl p-0 overflow-hidden">
            {lightboxPin.image_url && <img src={lightboxPin.image_url} alt="Inspiration pin" className="w-full object-contain max-h-[80vh]" />}
            {lightboxPin.source_url && !lightboxPin.image_url && (
              <div className="p-8 text-center">
                <a href={lightboxPin.source_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">{lightboxPin.source_url}</a>
              </div>
            )}
            {lightboxPin.caption && <p className="p-4 text-sm text-center text-muted-foreground">{lightboxPin.caption}</p>}
          </DialogContent>
        </Dialog>
      )}
      {/* Gift List Dialog */}
      <Dialog open={giftDialogOpen} onOpenChange={setGiftDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Create a gift wishlist</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="bg-secondary/50 rounded-xl p-3 text-sm text-muted-foreground space-y-1">
              <p><span className="font-medium text-foreground">Event:</span> {plan.event_name || plan.event_type.replace(/_/g, " ")}</p>
              <p><span className="font-medium text-foreground">Date:</span> {format(new Date(plan.event_date), "d MMM yyyy")}</p>
              <p><span className="font-medium text-foreground">City:</span> {plan.city}</p>
            </div>
            <div>
              <Label className="mb-1.5 block text-sm">Who is the wishlist for? <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Input
                value={recipientName}
                onChange={e => setRecipientName(e.target.value)}
                placeholder={`e.g. ${plan.event_name ? plan.event_name.split(" ")[0] : "the guest of honour"}`}
                className="h-11 rounded-xl"
              />
              <p className="text-[11px] text-muted-foreground mt-1.5">Leave blank to use the event name.</p>
            </div>
            <Button onClick={goCreateGiftList} className="w-full rounded-full h-11 gap-2 bg-accent text-accent-foreground hover:bg-accent/90 shadow-none font-semibold tracking-[0.12em] uppercase text-[11px]">
              <Gift className="h-4 w-4" /> Build Gift List
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Chat Panel */}
      {chatOpen && (
        <div className="fixed bottom-20 right-4 z-50 w-80 sm:w-96 bg-card border border-border rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.18)] flex flex-col overflow-hidden" style={{ height: "420px" }}>
          {/* Chat header */}
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border bg-secondary/40">
            <div className="h-7 w-7 rounded-full bg-primary grid place-items-center">
              <Sparkles className="h-3.5 w-3.5 text-primary-foreground" strokeWidth={1.5} />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-foreground">Pika — your planner assistant</p>
              <p className="text-[10px] text-muted-foreground">Ask me anything about this event</p>
            </div>
            <button onClick={() => setChatOpen(false)} className="text-muted-foreground hover:text-foreground transition">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {chatMessages.length === 0 && (
              <div className="text-center py-6">
                <p className="text-xs text-muted-foreground font-light">Ask me about vendor pricing, rituals, timelines, or anything about your {plan.event_type.replace(/_/g, " ")} in {plan.city}.</p>
                <div className="mt-4 space-y-2">
                  {[
                    `What should I budget for a photographer in ${plan.city}?`,
                    `What are must-have tasks ${plan.event_date ? `in the next ${Math.min(Math.ceil((new Date(plan.event_date).getTime() - Date.now()) / 86400000), 30)} days` : "soon"}?`,
                    plan.culture_style ? `What rituals are important for a ${plan.culture_style} event?` : "What decorations work best for this event?",
                  ].map(q => (
                    <button
                      key={q}
                      onClick={() => { setChatInput(q); }}
                      className="block w-full text-left text-xs text-muted-foreground bg-secondary hover:bg-primary/5 hover:text-primary rounded-xl px-3 py-2 transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {chatMessages.map((m, i) => (
              <div key={`${m.role}-${i}-${m.content.slice(0, 8)}`} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                  m.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-secondary text-foreground rounded-bl-sm"
                )}>
                  {m.content}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="bg-secondary rounded-2xl rounded-bl-sm px-4 py-2.5 flex gap-1">
                  {[0, 1, 2].map(i => (
                    <span key={i} className="h-1.5 w-1.5 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div className="px-3 py-2.5 border-t border-border flex gap-2">
            <Input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
              placeholder="Ask about vendors, pricing, rituals…"
              className="h-9 rounded-xl text-xs flex-1"
              disabled={chatLoading}
            />
            <button
              onClick={sendChat}
              disabled={!chatInput.trim() || chatLoading}
              className="h-9 w-9 rounded-xl bg-primary text-primary-foreground grid place-items-center shrink-0 hover:bg-primary/90 transition disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* AI Chat FAB */}
      <button
        onClick={() => setChatOpen(o => !o)}
        className={cn(
          "fixed bottom-6 right-4 z-50 h-12 w-12 rounded-full shadow-lg grid place-items-center transition-all",
          chatOpen ? "bg-foreground text-background" : "bg-primary text-primary-foreground hover:scale-105"
        )}
        title="Ask Pika"
      >
        {chatOpen ? <X className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
      </button>

      <SiteFooter />
    </div>
  );
}
