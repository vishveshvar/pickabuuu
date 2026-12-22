import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { broadcastWishlistUpdate } from "@/lib/events";
import { saveDraft, loadDraft, clearDraft, hasDraft, type WishlistDraft } from "@/lib/wishlistDraft";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { type OccasionEntry } from "@/lib/occasions";
import { SiteFooter } from "@/components/SiteFooter";
import { ImageUpload } from "@/components/ImageUpload";
import { PublicSetupModal, type PublicSetupData } from "@/components/PublicSetupModal";
import { toast } from "sonner";
import {
  ArrowRight, ArrowLeft, Check, Coins, Search, Gift,
  Cake, PartyPopper, Baby, Heart, Gem, Leaf, Palette, Music, HeartHandshake,
  Wine, Scissors, Home, Car, Briefcase, GraduationCap, Sunset,
  Flame, Link2, Moon, Star, Feather, Users, CircleDollarSign, Sun,
  Flower, Wheat, Bird, Plane, BookOpen, User, Sparkles, AlertCircle,
  type LucideIcon,
} from "lucide-react";
import { z } from "zod";
import { cn } from "@/lib/utils";

const OCCASION_ICON: Record<string, LucideIcon> = {
  birthday: Cake,            milestone_birthday: PartyPopper,  first_birthday: Cake,
  anniversary: Heart,        just_because: Gift,
  engagement: Gem,           haldi: Leaf,                      mehendi: Palette,
  sangeet: Music,            wedding: HeartHandshake,          reception: Wine,
  baby_shower: Baby,         godh_bharai: Baby,                seemantham: Flower,
  naming: Baby,              annaprashan: Baby,                mundan: Scissors,
  thread_ceremony: Star,
  house_warming: Home,       new_car: Car,                     new_job: Briefcase,
  graduation: GraduationCap, retirement: Sunset,
  diwali: Flame,             holi: Palette,                    raksha_bandhan: Link2,
  karwa_chauth: Moon,        navratri: Music,                  ganesh_chaturthi: Star,
  janmashtami: Feather,      bhai_dooj: Users,                 dhanteras: CircleDollarSign,
  makar_sankranti: Wheat,    onam: Flower,                     ugadi: Flower,
  vishu: Sun,                baisakhi: Wheat,                  chhath: Sun,
  eid: Moon,                 ramzan: Moon,                     christmas: Gift,
  easter: Bird,              guru_nanak_jayanti: Bird,         lohri: Flame,
  parsi_navjote: Flame,      valentines: Sparkles,             mothers_day: Flower,
  fathers_day: User,         teachers_day: BookOpen,           friendship_day: Users,
  trip: Plane,               other: Gift,
};

const STEP_META = [
  { title: "Occasion", desc: "Tell us what we're celebrating" },
  { title: "Privacy", desc: "Choose who gets to view your wishlist" },
  { title: "Details", desc: "Add a few quick details" },
  { title: "Review", desc: "Preview and confirm your wishlist" },
];

const wishlistSchema = z.object({
  event_type: z.string().min(1),
  event_type_custom: z.string().max(60).optional(),
  event_name: z.string().max(100).optional(),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a valid 4-digit year date (YYYY-MM-DD)"),
  closing_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a valid 4-digit year date (YYYY-MM-DD)"),
  wishmaker_message: z.string().max(500).optional(),
  upi_id: z.string().max(255).optional(),
  upi_qr_url: z.string().optional(),
  host_phone: z.string().max(30).optional(),
  shipping_address: z.string().max(1000).optional(),
});

// Shared by the direct (logged-in) submit and the post-signup auto-create.
function draftToPayload(d: WishlistDraft) {
  return {
    event_type: d.event_type,
    event_type_custom: d.event_type === "other" ? (d.event_type_custom || d.event_name) : undefined,
    event_name: d.event_name || (d.event_type === "other" ? d.event_type_custom : undefined),
    event_date: d.event_date,
    closing_date: d.closing_date,
    wishmaker_message: d.wishmaker_message || d.bio || undefined,
    upi_id: d.upi_id || undefined,
    upi_qr_url: d.upi_qr_url || undefined,
    host_phone: d.host_phone || undefined,
    privacy_mode: d.privacy_mode,
    passcode: d.privacy_mode === "password" ? (d as any).passcode : undefined,
    cover_image_url: d.cover_image_url || undefined,
    hero_image_url: d.cover_image_url || undefined,
    city_id: d.city_id || undefined,
    bio: d.bio || undefined,
    display_name: d.display_name || undefined,
    shipping_address: d.shipping_address || undefined,
  };
}

export default function CreateWishlist() {
  const { user, loading, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryOccasion = searchParams.get("occasion");

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [occasions, setOccasions] = useState<OccasionEntry[]>([]);
  const [occasionGroups, setOccasionGroups] = useState<string[]>([]);
  const [openGroup, setOpenGroup] = useState<string>("Popular");

  const draft0 = loadDraft();
  const initialOccasion = useMemo(() => {
    if (draft0?.event_type) return draft0.event_type;
    if (queryOccasion) return queryOccasion.toLowerCase().replace(/[-]/g, "_");
    return "birthday";
  }, [draft0, queryOccasion]);

  const [eventType, setEventType] = useState(initialOccasion);
  const [eventTypeCustom, setEventTypeCustom] = useState(draft0?.event_type_custom || "");
  const [eventName, setEventName] = useState(draft0?.event_name || "");
  const [eventDate, setEventDate] = useState(draft0?.event_date || "");
  const [closingDate, setClosingDate] = useState(draft0?.closing_date || "");
  const [message, setMessage] = useState(draft0?.wishmaker_message || "");
  const [upiId, setUpiId] = useState(draft0?.upi_id || "");
  const [upiQrUrl, setUpiQrUrl] = useState(draft0?.upi_qr_url || "");
  const [enableQrUpload, setEnableQrUpload] = useState(!!draft0?.upi_qr_url);
  const [hostPhone, setHostPhone] = useState(draft0?.host_phone || "");
  const [privacyMode, setPrivacyMode] = useState<"password" | "link_only" | "public">(draft0?.privacy_mode || "link_only");
  const [passcode, setPasscode] = useState(draft0?.passcode || "");
  const [shippingAddress, setShippingAddress] = useState(draft0?.shipping_address || "");
  const [publicData, setPublicData] = useState<PublicSetupData>({
    cover_image_url: draft0?.cover_image_url,
    display_name: draft0?.display_name,
    city_id: draft0?.city_id,
    bio: draft0?.bio,
    consent_version: draft0?.consent_version
  });
  const [showPublicModal, setShowPublicModal] = useState(false);

  useEffect(() => {
    api.get<any[]>("/occasions").then((res) => {
      const mapped = res.map((r) => ({
        value: r.value,
        label: r.label,
        group: r.group_name || "Popular",
        themePrimary: r.theme_primary,
        themeBg: r.theme_bg,
      }));
      const birthday = mapped.find((m) => m.value === "birthday");
      const other = mapped.find((m) => m.value === "other");
      const rest = mapped.filter((m) => m.value !== "birthday" && m.value !== "other");
      const sorted = [
        ...(birthday ? [birthday] : []),
        ...rest,
        ...(other ? [other] : [])
      ];

      setOccasions(sorted);
      const groups = ["Popular", "Festivals", "Special Days"].filter(g => sorted.some(o => o.group === g));
      setOccasionGroups(groups);
      const currentOccGroup = sorted.find((o) => o.value === initialOccasion || o.value === eventType)?.group || groups[0] || "Popular";
      setOpenGroup(currentOccGroup);
    }).catch(console.error);
  }, []); // eslint-disable-line

  const getOccasion = (val: string) => occasions.find((o) => o.value === val);

  // True while we auto-create a saved draft right after the user authenticates.
  const [resuming, setResuming] = useState(false);
  const resumedRef = useRef(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const selectOccasion = (val: string) => {
    setEventType(val);
    setTimeout(() => {
      if (nameInputRef.current) {
        nameInputRef.current.focus({ preventScroll: false });
        nameInputRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);
  };

  // Always pull the latest credits when landing here (fixes stale 0 right after login).
  useEffect(() => { if (!loading && user) refreshUser(); }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  // After a guest signs up / signs in with a pending draft, create the wishlist
  // for them automatically (Google = instant; email = right after they verify
  // and sign in) and take them straight to it.
  useEffect(() => {
    if (loading || !user || resumedRef.current) return;
    const draft = loadDraft();
    if (!draft) return;
    resumedRef.current = true;
    setResuming(true);
    (async () => {
      try {
        const data = await api.post<{ id: string }>("/wishlists", draftToPayload(draft));
        await refreshUser();
        clearDraft();
        toast.success("Your Pickabuuu is live.");
        broadcastWishlistUpdate();
        navigate(`/dashboard`);
      } catch (e: any) {
        // e.g. out of credits — keep their data in the form so they can retry.
        clearDraft();
        setResuming(false);
        toast.error(e?.message ?? "Could not create your wishlist — please review and try again.");
      }
    })();
  }, [user, loading, navigate]);

  useEffect(() => {
    if (eventDate) {
      const d = new Date(eventDate);
      d.setDate(d.getDate() + 7);
      setClosingDate(d.toISOString().slice(0, 10));
    }
  }, [eventDate]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const free = user?.free_uses_remaining ?? 0;
  const paid = user?.credits_balance ?? 0;
  const totalCredits = free + paid;

  const filteredGroups = useMemo(() => {
    if (!search.trim()) return null;
    const q = search.toLowerCase();
    return occasions.filter(o => o.label.toLowerCase().includes(q) || o.group.toLowerCase().includes(q));
  }, [search, occasions]);

  const handleSubmit = async () => {
    const parsed = wishlistSchema.safeParse({
      event_type: eventType, event_type_custom: eventTypeCustom, event_name: eventName,
      event_date: eventDate, closing_date: closingDate, wishmaker_message: message,
    });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);

    const draft: WishlistDraft = {
      event_type: eventType,
      event_type_custom: eventTypeCustom || undefined,
      event_name: eventName || undefined,
      event_date: eventDate,
      closing_date: closingDate,
      wishmaker_message: message || publicData.bio || undefined,
      upi_id: upiId || undefined,
      upi_qr_url: upiQrUrl || undefined,
      host_phone: hostPhone || undefined,
      privacy_mode: privacyMode,
      passcode: privacyMode === "password" ? passcode : undefined,
      cover_image_url: publicData.cover_image_url || undefined,
      city_id: publicData.city_id || undefined,
      bio: publicData.bio || undefined,
      display_name: publicData.display_name || undefined,
      consent_version: publicData.consent_version || undefined,
      shipping_address: shippingAddress.trim() || undefined,
    };

    // Guest: stash the draft and send them to sign up. We return to /create and
    // auto-create once they're authenticated (see the resume effect above).
    if (!user) {
      saveDraft(draft);
      navigate("/auth?mode=signup&redirect=/create");
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.post<{ id: string }>("/wishlists", draftToPayload(draft));
      await refreshUser();
      toast.success("Your Pickabuuu is live.");
      broadcastWishlistUpdate();
      navigate(`/dashboard`);
    } catch (e: any) {
      toast.error(e.message ?? "Could not create wishlist");
    } finally {
      setSubmitting(false);
    }
  };

  const STEP_TITLES = [
    "What are we celebrating?",
    "Who can see this?",
    "When's the big day?",
    "Ready to launch?",
  ];
  const STEP_SUBTITLES = [
    "Choose the occasion that best fits your special moment.",
    "Choose who gets to view your wishlist.",
    "Set your event and wishlist closing dates.",
    "Review everything before we go live.",
  ];

  // Resuming a saved draft after sign-up — show a launch state instead of the
  // form (covers the brief window while auth resolves, too).
  if (resuming || (loading && hasDraft())) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Seo title="Create a Wishlist" noindex />
        <SiteHeader />
        <div className="flex-1 grid place-items-center px-6">
          <div className="text-center">
            <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto mb-4" />
            <p className="font-display text-xl text-foreground">Launching your wishlist…</p>
            <p className="text-sm text-muted-foreground mt-1">Hang tight, this only takes a second.</p>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Seo title="Create a Wishlist" noindex />
      <SiteHeader />

      <div className="flex-1 flex">
        {/* ── Left sidebar ───────────────────────────────────────────────── */}
        <aside className="hidden lg:flex flex-col w-72 xl:w-80 min-h-[calc(100vh-96px)] border-r border-border bg-card px-8 py-12 sticky top-[96px] md:top-[112px] self-start">
          <div className="flex-1">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-primary mb-3">
              Step {step} of 4
            </p>
            <h1 className="font-display text-3xl xl:text-4xl font-medium leading-tight mb-3 text-foreground">
              {STEP_TITLES[step - 1]}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              {STEP_SUBTITLES[step - 1]}
            </p>
            <div className="w-8 h-0.5 bg-primary mb-8 rounded-full" />

            {/* Step list */}
            <div className="space-y-6">
              {STEP_META.map((s, i) => {
                const n = i + 1;
                const done = step > n;
                const active = step === n;
                return (
                  <div key={n} className="flex items-start gap-4">
                    <div className={cn(
                      "h-8 w-8 rounded-full flex-shrink-0 flex items-center justify-center text-sm font-semibold border-2 transition",
                      done ? "bg-primary border-primary text-primary-foreground"
                        : active ? "border-primary text-primary bg-primary/10"
                          : "border-border text-muted-foreground bg-transparent"
                    )}>
                      {done ? <Check className="h-4 w-4" /> : n}
                    </div>
                    <div className="pt-0.5">
                      <div className={cn("text-sm font-medium", active ? "text-foreground" : "text-muted-foreground")}>{s.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{s.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Not sure card */}
          <div className="mt-10 bg-secondary/60 border border-border rounded-2xl p-4 flex gap-3 items-start">
            <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Gift className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Not sure?</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">You can always change this later.</p>
            </div>
          </div>
        </aside>

        {/* ── Main content ───────────────────────────────────────────────── */}
        <main className="flex-1 lg:overflow-y-auto px-4 sm:px-8 xl:px-12 py-6 sm:py-10">
          {/* Mobile step indicator */}
          <div className="flex items-center gap-2 mb-6 sm:mb-8 lg:hidden">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-primary shrink-0">Step {step} of 4</p>
            <div className="flex gap-1 ml-auto shrink-0">
              {[1, 2, 3, 4].map(n => (
                <div key={n} className={cn("h-1.5 w-6 sm:w-8 rounded-full transition-colors", n <= step ? "bg-primary" : "bg-border")} />
              ))}
            </div>
          </div>

          {/* ── Step 1: Occasion picker ── */}
          {step === 1 && (
            <div className="max-w-3xl">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-foreground mb-1">Choose your occasion</h2>
                  <p className="text-sm text-muted-foreground">From everyday celebrations to every major Indian festival, pick the one that fits.</p>
                </div>
                <div className="relative w-full sm:w-48 xl:w-56 flex-shrink-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search occasion"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 h-9 text-sm rounded-full border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
              </div>

              {/* Occasion categorized accordion list */}
              <div className="space-y-7 pb-2">
                {filteredGroups ? (
                  filteredGroups.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">No occasions match "{search}"</p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 animate-in fade-in duration-200">
                      {filteredGroups.map(occ => (
                        <OccasionCard key={occ.value} occ={occ} selected={eventType === occ.value}
                          onClick={() => { selectOccasion(occ.value); setSearch(""); }} />
                      ))}
                    </div>
                  )
                ) : (
                  <Accordion
                    type="single"
                    collapsible
                    value={openGroup}
                    onValueChange={(v) => setOpenGroup(v)}
                    className="space-y-2.5"
                  >
                    {occasionGroups.map(group => {
                      const inGroup = occasions.filter(o => o.group === group);
                      const sel = inGroup.find(o => o.value === eventType);
                      return (
                        <AccordionItem key={group} value={group} className="border border-border rounded-2xl bg-card px-4">
                          <AccordionTrigger className="py-3.5 hover:no-underline">
                            <span className="flex items-center gap-2 min-w-0">
                              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary shrink-0">{group}</span>
                              {sel && <span className="text-xs text-muted-foreground font-normal truncate">· {sel.label}</span>}
                            </span>
                          </AccordionTrigger>
                          <AccordionContent className="pb-4">
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 animate-in fade-in duration-200">
                              {inGroup.map(occ => (
                                <OccasionCard key={occ.value} occ={occ} selected={eventType === occ.value}
                                  onClick={() => selectOccasion(occ.value)} />
                              ))}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                )}

                {/* Standalone Custom / Other Option */}
                {!search.trim() && (
                  <button
                    type="button"
                    onClick={() => selectOccasion("other")}
                    className={cn(
                      "w-full mt-3 flex items-center justify-between px-5 py-3.5 rounded-2xl border transition-all duration-200 text-left",
                      eventType === "other"
                        ? "border-primary bg-primary text-primary-foreground shadow-md"
                        : "border-dashed border-border bg-card hover:border-primary/60 hover:bg-secondary/40 text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className={cn(
                        "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors",
                        eventType === "other" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary"
                      )}>
                        <Gift className="w-5 h-5" />
                      </div>
                      <div>
                        <p className={cn("text-sm font-semibold leading-tight", eventType === "other" ? "text-primary-foreground" : "text-foreground")}>
                          Other Celebration
                        </p>
                        <p className={cn("text-xs mt-0.5", eventType === "other" ? "text-primary-foreground/80" : "text-muted-foreground")}>
                          Can't find your occasion above? Click here for a custom celebration
                        </p>
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {/* Unified Event Name Input */}
              <div className="mt-6 border-t border-border pt-5">
                <Label htmlFor="ename" className="text-sm font-medium">Give it a name <span className="text-destructive font-semibold">*</span></Label>
                <p className="text-xs text-muted-foreground mt-0.5 mb-2">This helps your guests identify your wishlist easily.</p>
                <Input 
                  id="ename" 
                  ref={nameInputRef}
                  value={eventType === "other" ? (eventTypeCustom || eventName) : eventName} 
                  onChange={e => {
                    setEventName(e.target.value);
                    if (eventType === "other") setEventTypeCustom(e.target.value);
                  }}
                  placeholder={eventType === "other" ? "e.g. Rahul's Retirement Party or Book Launch" : "e.g. Priya's 30th Birthday"} 
                  maxLength={100} 
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end mt-6">
                {(() => {
                  const currentName = eventType === "other" ? (eventTypeCustom || eventName) : eventName;
                  const isNameEmpty = !currentName || !currentName.trim();
                  return (
                    <Button 
                      onClick={() => {
                        if (isNameEmpty) return;
                        setStep(2);
                      }}
                      disabled={isNameEmpty}
                      className={cn(
                        "h-12 px-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-pop font-medium gap-2 transition duration-300",
                        isNameEmpty && "opacity-50 grayscale cursor-not-allowed hover:bg-primary"
                      )}
                    >
                      Continue <ArrowRight className="h-4 w-4" />
                    </Button>
                  );
                })()}
              </div>
            </div>
          )}

          {/* ── Step 2: Date & message ── */}
          
          {/* ── Step 2: Privacy Modes ── */}
          {step === 2 && (
            <div className="max-w-3xl">
              <h2 className="text-xl font-semibold text-foreground mb-6">Choose privacy mode</h2>
              
              <RadioGroup value={privacyMode} onValueChange={(v: any) => setPrivacyMode(v)} className="space-y-4">
                {/* 1. Anyone with the link */}
                <div className={`flex items-start gap-4 p-4 rounded-xl border transition-colors ${privacyMode === "link_only" ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                  <RadioGroupItem value="link_only" id="privacy-link" />
                  <div className="grid gap-1.5 leading-none cursor-pointer" onClick={() => setPrivacyMode("link_only")}>
                    <Label htmlFor="privacy-link" className="font-semibold cursor-pointer">Anyone with the link</Label>
                    <p className="text-sm text-muted-foreground">Anyone who has the link can view your wishlist. No password required.</p>
                    {privacyMode === "link_only" && publicData.consent_version && (
                      <Button variant="outline" size="sm" className="mt-3 w-max" onClick={(e) => { e.stopPropagation(); setShowPublicModal(true); }}>Edit Profile & Cover</Button>
                    )}
                  </div>
                </div>

                {/* 2. Password Protected */}
                <div className={`flex flex-col gap-4 p-4 rounded-xl border transition-colors ${privacyMode === "password" ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                  <div className="flex items-start gap-4 cursor-pointer" onClick={() => setPrivacyMode("password")}>
                    <RadioGroupItem value="password" id="privacy-password" className="mt-1" />
                    <div className="grid gap-1.5 leading-none">
                      <Label htmlFor="privacy-password" className="font-semibold cursor-pointer">Password Protected</Label>
                      <p className="text-sm text-muted-foreground">Only people with the link and password can view your wishlist. Best for private events.</p>
                    </div>
                  </div>
                  {privacyMode === "password" && (
                    <div className="ml-8 mt-2 space-y-2">
                      <Label className="text-sm font-medium">Create a passcode</Label>
                      <Input
                        type="text"
                        placeholder="At least 4 characters"
                        value={passcode}
                        onChange={(e) => setPasscode(e.target.value)}
                        className="max-w-[250px]"
                      />
                      <p className="text-xs text-muted-foreground">Share this passcode privately with your guests.</p>
                      {publicData.consent_version && (
                        <Button variant="outline" size="sm" className="mt-2 w-max" onClick={(e) => { e.stopPropagation(); setShowPublicModal(true); }}>Edit Profile & Cover</Button>
                      )}
                    </div>
                  )}
                </div>

                {/* 3. Public Discovery */}
                <div className={`flex items-start gap-4 p-4 rounded-xl border transition-colors ${privacyMode === "public" ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                  <RadioGroupItem value="public" id="privacy-public" />
                  <div className="grid gap-1.5 leading-none cursor-pointer" onClick={() => {
                    setPrivacyMode("public");
                    if (!publicData.consent_version) setShowPublicModal(true);
                  }}>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="privacy-public" className="font-semibold cursor-pointer">Public Discovery</Label>
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary px-2 py-0.5 rounded-full">New</span>
                    </div>
                    <p className="text-sm text-muted-foreground">Your wishlist will be indexed on Google and discoverable on Pickabuuu's public feeds. Great for social media creators and public figures.</p>
                    {privacyMode === "public" && publicData.consent_version && (
                      <Button variant="outline" size="sm" className="mt-3 w-max" onClick={(e) => { e.stopPropagation(); setShowPublicModal(true); }}>Edit Profile & Cover</Button>
                    )}
                  </div>
                </div>
              </RadioGroup>

              <div className="flex items-center justify-between mt-8">
                <Button variant="ghost" onClick={() => setStep(1)} className="rounded-full gap-1">
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button onClick={() => {
                  if (privacyMode === "password" && (!passcode || passcode.length < 4)) {
                    toast.error("Please enter a passcode of at least 4 characters");
                    return;
                  }
                  if (!publicData.consent_version) {
                    setShowPublicModal(true);
                  } else {
                    setStep(3);
                  }
                }}
                  className={cn(
                    "h-12 px-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-pop font-medium gap-2 transition duration-300",
                    (privacyMode === "password" && (!passcode || passcode.length < 4)) ? "opacity-50 grayscale cursor-not-allowed hover:bg-primary" : ""
                  )}>
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* ── Step 3: Date & message ── */}
          {step === 3 && (
            <form onSubmit={e => { e.preventDefault(); setStep(4); }} className="max-w-xl">
              <h2 className="text-xl font-semibold text-foreground mb-6">Event details</h2>
              <div className="space-y-5">
                <div className="flex items-start gap-2 bg-primary/10 text-primary px-3 py-2.5 rounded-xl border border-primary/20">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <p className="text-xs font-medium leading-snug">
                    Important: Event and closing dates cannot be changed once the wishlist is created.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edate">Event date <span className="text-destructive">*</span></Label>
                    <Input
                      id="edate"
                      type="date"
                      min={new Date().toISOString().split("T")[0]}
                      max="2099-12-31"
                      value={eventDate}
                      onChange={e => {
                        const val = e.target.value;
                        if (val.length <= 10) setEventDate(val);
                      }}
                      className="mt-1"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="cdate">Wishlist closes on <span className="text-destructive">*</span></Label>
                    <Input
                      id="cdate"
                      type="date"
                      min={eventDate || new Date().toISOString().split("T")[0]}
                      max="2099-12-31"
                      value={closingDate}
                      onChange={e => {
                        const val = e.target.value;
                        if (val.length <= 10) setClosingDate(val);
                      }}
                      className="mt-1"
                      required
                    />
                    <p className="text-xs text-muted-foreground mt-1.5">Default: 7 days after the event.</p>
                  </div>
                </div>
                <div>
                  <Label htmlFor="msg">A note for your guests <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Textarea id="msg" value={message} onChange={e => setMessage(e.target.value)}
                    placeholder="So glad you're celebrating with me…" maxLength={500} rows={3} className="mt-1" />
                  <p className="text-xs text-muted-foreground mt-1">{message.length}/500</p>
                </div>
                
                <div className="pt-4 border-t border-border mt-4">
                  <h3 className="text-base font-semibold text-foreground mb-1">Direct Cash Gift / Cashpool (Optional)</h3>
                  <p className="text-xs text-muted-foreground mb-4">Want guests to contribute directly to you via UPI? Pickabuuu takes 0% fees.</p>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="hostPhone">Your Phone Number</Label>
                      <Input id="hostPhone" value={hostPhone} onChange={e => setHostPhone(e.target.value)} placeholder="e.g. 9876543210" className="mt-1" />
                      <p className="text-[10px] text-muted-foreground mt-1">Guests will see this in case they need to contact you about their payment.</p>
                    </div>
                    <div>
                      <Label htmlFor="upiId">Your UPI ID</Label>
                      <Input id="upiId" value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="e.g. number@upi" className="mt-1" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-2 mt-1">
                        <Checkbox id="enable-qr" checked={enableQrUpload} onCheckedChange={(c) => { setEnableQrUpload(!!c); if (!c) setUpiQrUrl(""); }} className="h-3.5 w-3.5" />
                        <Label htmlFor="enable-qr" className="cursor-pointer font-medium text-xs pt-[1px]">Enable UPI QR Code upload</Label>
                      </div>
                      {enableQrUpload && (
                        <div className="mt-3 max-w-[12rem] ml-6">
                          <ImageUpload
                            value={upiQrUrl}
                            onChange={setUpiQrUrl}
                            label="Upload QR Code"
                            mode="qr"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-border mt-4">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-base font-semibold text-foreground">Delivery / Shipping Address</h3>
                    <span className="text-xs bg-secondary text-muted-foreground font-medium px-2 py-0.5 rounded-full">Optional</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    Add your delivery address so guests who buy physical gifts (e.g. from Amazon, Flipkart) know where to ship them.
                  </p>
                  <Textarea
                    id="shippingAddress"
                    value={shippingAddress}
                    onChange={e => setShippingAddress(e.target.value)}
                    placeholder="House/Flat No, Street, Landmark, City, State, PIN Code..."
                    rows={3}
                    className="mt-1 text-xs sm:text-sm bg-card"
                  />
                  <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1.5">
                    🔒 Safe & Protected: Only committed gifters receive this address to dispatch their gift.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-8">
                <Button type="button" variant="ghost" onClick={() => setStep(2)} className="rounded-full gap-1">
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button type="submit"
                  className={cn(
                    "h-12 px-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-pop gap-2 transition duration-300",
                    !(eventDate && closingDate) ? "opacity-50 grayscale cursor-not-allowed hover:bg-primary" : ""
                  )}>
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          )}

          {/* ── Step 3: Review & launch ── */}
          {step === 4 && (
            <div className="max-w-xl">
              <h2 className="text-xl font-semibold text-foreground mb-6">Review your wishlist</h2>

              {/* Summary card */}
              <div className="bg-card border border-border rounded-2xl divide-y divide-border overflow-hidden mb-5">
                <SummaryRow label="Occasion" value={getOccasion(eventType)?.label ?? (eventType === "other" ? "Other" : "")} Icon={OCCASION_ICON[eventType] ?? Gift} />
                {(eventName || eventTypeCustom) && (
                  <SummaryRow label="Name" value={eventName || eventTypeCustom} />
                )}
                <SummaryRow label="Event date" value={eventDate ? new Date(eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—"} />
                <SummaryRow label="Wishlist closes" value={closingDate ? new Date(closingDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—"} />
                {message && <SummaryRow label="Guest note" value={message} />}
                {shippingAddress.trim() && <SummaryRow label="Delivery address" value={shippingAddress.trim()} />}
              </div>

              {/* Credit status */}
              {!loading && !user ? (
                <div className="rounded-2xl border border-border bg-secondary/40 p-5 text-sm mb-6">
                  <p className="font-medium text-foreground mb-0.5">One quick step before launch</p>
                  <p className="text-muted-foreground text-xs">Create your free account and your wishlist goes live instantly — your first one's on us.</p>
                </div>
              ) : loading ? (
                <div className="rounded-2xl border border-border bg-secondary/40 p-5 text-sm text-muted-foreground mb-6">
                  Checking your credits…
                </div>
              ) : totalCredits > 0 ? (
                <div className="rounded-2xl border border-border bg-secondary/40 p-5 flex items-center justify-between text-sm mb-6">
                  <div>
                    <p className="font-medium text-foreground mb-0.5">1 credit will be used</p>
                    <p className="text-muted-foreground text-xs">{free > 0 ? "Using your free credit" : "Using a paid credit"}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-foreground">{totalCredits - 1}</p>
                    <p className="text-xs text-muted-foreground">remaining</p>
                  </div>
                </div>
              ) : (
                <div className="bg-destructive/5 border border-destructive/30 rounded-2xl p-5 mb-6">
                  <div className="flex items-center gap-2 text-destructive font-semibold mb-1 text-sm">
                    <Coins className="h-4 w-4" /> No credits left
                  </div>
                  <p className="text-destructive/80 text-sm mb-3">You need at least 1 credit to launch a wishlist.</p>
                  <Button onClick={() => navigate("/credits")} size="sm"
                    className="bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-full h-8 text-xs">
                    Get Credits
                  </Button>
                </div>
              )}

              <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => setStep(3)} className="rounded-full gap-1">
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button onClick={handleSubmit} disabled={submitting || (!!user && totalCredits <= 0)}
                  className="h-12 px-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-pop gap-2">
                  {submitting ? "Launching…" : user ? "Launch my Pickabuuu" : "Sign up & launch"} {!submitting && <ArrowRight className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
      {showPublicModal && (
        <PublicSetupModal
          open={showPublicModal}
          onClose={() => setShowPublicModal(false)}
          defaultData={{
            ...publicData,
            display_name: publicData.display_name || (eventType === "other" ? (eventTypeCustom || eventName) : eventName),
          }}
          privacyMode={privacyMode}
          onComplete={(data) => {
            setPublicData(data);
            setShowPublicModal(false);
            setStep(3);
          }}
        />
      )}

      <SiteFooter />
    </div>
  );
}

function OccasionCard({ occ, selected, onClick }: {
  occ: { value: string; label: string };
  selected: boolean;
  onClick: () => void;
}) {
  const Icon = OCCASION_ICON[occ.value] ?? Gift;
  return (
    <button type="button" onClick={onClick}
      className={cn(
        "relative flex flex-col items-center gap-2.5 p-4 rounded-2xl border text-center transition-all duration-150 text-sm font-medium leading-tight",
        selected
          ? "border-primary bg-primary text-primary-foreground shadow-md"
          : "border-border bg-card hover:border-primary/60 hover:bg-secondary/60 text-foreground/80"
      )}>
      <Icon className={cn("h-6 w-6 flex-shrink-0", selected ? "text-primary-foreground" : "text-primary")} />
      <span className="leading-snug">{occ.label}</span>
    </button>
  );
}

function SummaryRow({ label, value, Icon }: { label: string; value: string; Icon?: LucideIcon }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5">
      <span className="text-sm text-muted-foreground flex-shrink-0">{label}</span>
      <span className="text-sm font-medium text-right flex items-center gap-2">
        {Icon && <Icon className="h-3.5 w-3.5 text-primary flex-shrink-0" />}
        {value}
      </span>
    </div>
  );
}
