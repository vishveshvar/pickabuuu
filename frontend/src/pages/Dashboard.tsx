import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getEventLabel, publicOrigin } from "@/lib/constants";
import { getEventBanner, resolveCoverUrl } from "@/lib/eventBanners";
import { shareOrCopy } from "@/lib/share";
import {
  Plus, Calendar, Gift, Eye, HandHeart, ExternalLink,
  MapPin, Clock, Sparkles, ArrowRight, Bell, Heart, Users,
  IndianRupee, Upload, CheckCircle2, ListChecks, ChevronRight, Share2, Camera, Info, X, Flame, LogOut, Lock, Globe, EyeOff,
  Copy, Check
} from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { NotificationsPanel } from "@/components/NotificationsPanel";
import { useNotificationCount } from "@/hooks/useNotificationCount";
import { Skeleton } from "@/components/ui/skeleton";

const ensureAbsoluteUrl = (url?: string | null) => {
  if (!url) return "#";
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

interface Wishlist {
  id: string; slug: string; event_type: string; event_name: string | null;
  event_type_custom: string | null;
  event_date: string; closing_date: string; status: string; credit_awarded?: boolean;
  cover_image_url?: string | null; hero_image_url?: string | null;
  items_count?: number; views_count?: number; share_count?: number; trending_score?: number;
  user_id?: string;
  visibility?: "public" | "unlisted" | "private";
}
interface Stats { items: number; committed: number; fulfilled: number; total_value: number; committed_value: number; views: number; shares: number; trending_score: number; }
interface MyCommitment {
  id: string; committed_at: string; pledge_amount: number | null;
  quantity_committed: number; gift_message: string | null; reveal_name: boolean;
  wish_item_id: string; received_at: string | null; thank_you_message: string | null;
  thank_you_sent_at: string | null; item_name: string; item_image: string | null;
  item_cost: number | null; item_category: string | null;
  item_external_link?: string | null;
  item_external_platform?: string | null;
  shipping_address?: string | null;
  address_visibility?: string | null;
  address_request_status?: string | null;
  event_type: string;
  event_name: string | null; event_date: string; slug: string;
}
interface PendingInvite {
  id: string;
  wishlist_id: string;
  event_name: string;
  inviter_name: string;
}

type Tab = "active" | "past" | "commitments" | "notifications";

// Share a wishlist's public link (native share sheet, or copy as fallback).
const shareList = async (l: Wishlist) => {
  const url = `${publicOrigin()}/w/${l.slug}`;
  const ev = getEventLabel(l.event_type);
  const title = l.event_name || l.event_type_custom || (ev && "label" in ev ? ev.label : "My Pickabuuu wishlist");
  const text = `Check out my wishlist "${title}" on Pickabuuu — pick a gift you'd love to give:`;
  await shareOrCopy({ url, title, text, copyText: `${text} ${url}` });
};

export default function Dashboard() {
  const { user, loading } = useAuth();
  const { count: notifCount, reload: reloadNotif } = useNotificationCount();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tabParam = params.get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(
    tabParam === "commitments" ? "commitments"
      : tabParam === "notifications" ? "notifications"
        : tabParam === "past" ? "past" : "active"
  );

  const [lists, setLists] = useState<Wishlist[]>([]);
  const [statsByList, setStatsByList] = useState<Record<string, Stats>>({});
  const [commitments, setCommitments] = useState<MyCommitment[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [fetching, setFetching] = useState(true);
  const [loginPopupOpen, setLoginPopupOpen] = useState(
    localStorage.getItem("confirm-gifts-dismissed") !== "1"
  );
  const [pastNudgeDismissed, setPastNudgeDismissed] = useState(false);
  const [leaveWishlistId, setLeaveWishlistId] = useState<string | null>(null);

  useEffect(() => { if (!loading && !user) navigate("/auth"); }, [user, loading, navigate]);

  // Keep the active tab in sync with the URL (?tab=...) — e.g. the bottom-nav
  // "Gifts" link navigates here while already on /dashboard.
  useEffect(() => {
    if (tabParam === "commitments" || tabParam === "notifications" || tabParam === "past" || tabParam === "active") {
      setTab(tabParam);
    }
  }, [tabParam]);

  const loadData = useCallback(async () => {
    if (!user) return;
    const [wls, cm, pending] = await Promise.all([
      api.get<Wishlist[]>("/wishlists"),
      api.get<MyCommitment[]>("/commitments/mine"),
      api.get<PendingInvite[]>("/cohosts/user/pending").catch(() => []),
    ]);
    const allLists = wls ?? [];
    setLists(allLists);
    setCommitments(cm ?? []);
    setPendingInvites(pending ?? []);
    const sb: Record<string, Stats> = {};
    for (const w of allLists) {
      sb[w.id] = {
        items: (w as any).items_count ?? 0,
        committed: (w as any).committed_count ?? 0,
        fulfilled: (w as any).fulfilled_count ?? 0,
        total_value: 0,
        committed_value: 0,
        views: (w as any).views_count ?? 0,
        shares: (w as any).share_count ?? 0,
        trending_score: (w as any).trending_score ?? 0,
      };
    }
    setStatsByList(sb);
    setFetching(false);
  }, [user]);

  useEffect(() => { 
    loadData(); 
    
    // Auto-refresh when tab gains focus or on notification
    const handleSync = () => loadData();
    window.addEventListener("focus", handleSync);
    window.addEventListener("new-notification", handleSync);

    // Poll for pending invites and commitments
    const interval = setInterval(() => {
      if (user) {
        api.get<PendingInvite[]>("/cohosts/user/pending")
          .then(res => {
            const data = res ?? [];
            setPendingInvites(prev => JSON.stringify(prev) === JSON.stringify(data) ? prev : data);
          })
          .catch(() => {});

        if (tab === "commitments") {
          api.get<MyCommitment[]>("/commitments/mine")
            .then(res => {
              const data = res ?? [];
              setCommitments(prev => JSON.stringify(prev) === JSON.stringify(data) ? prev : data);
            })
            .catch(() => {});
        }
      }
    }, 10000);

    return () => {
      window.removeEventListener("focus", handleSync);
      window.removeEventListener("new-notification", handleSync);
      clearInterval(interval);
    };
  }, [loadData, user, tab]);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const active = useMemo(() => lists.filter(l => new Date(l.event_date) >= today || l.status === "active" || l.status === "closing"), [lists]);
  const past = useMemo(() => lists.filter(l => !active.includes(l)), [lists, active]);
  const unconfirmedPast = useMemo(() => past.filter(l => !l.credit_awarded && l.status !== "closed"), [past]);

  const free = user?.free_uses_remaining ?? 0;
  const paid = user?.credits_balance ?? 0;
  const totalCredits = free + paid;

  const fmtINR = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
  const firstName = user?.name?.split(" ")[0] || user?.email?.split("@")[0] || "friend";

  const TABS: { id: Tab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: "active", label: "Active", icon: <Calendar className="h-3.5 w-3.5" />, count: active.length },
    { id: "past", label: "Past", icon: <Clock className="h-3.5 w-3.5" />, count: past.length },
    { id: "commitments", label: "Gifts", icon: <Gift className="h-3.5 w-3.5" />, count: commitments.length },
    { id: "notifications", label: "Notifications", icon: <Bell className="h-3.5 w-3.5" />, count: 0 },
  ];

  const acceptInvite = async (id: string) => {
    try {
      await api.post(`/cohosts/${id}/accept`);
      toast.success("Invitation accepted!");
      await loadData();
    } catch (e: any) {
      toast.error(e.message || "Failed to accept invite");
    }
  };

  const declineInvite = async (id: string) => {
    try {
      await api.post(`/cohosts/${id}/decline`);
      toast.success("Invitation declined.");
      setPendingInvites(prev => prev.filter(i => i.id !== id));
    } catch (e: any) {
      toast.error(e.message || "Failed to decline invite");
    }
  };

  const confirmLeaveWishlist = async () => {
    if (!leaveWishlistId) return;
    try {
      await api.delete(`/cohosts/wishlist/${leaveWishlistId}/leave`);
      toast.success("You have left the wishlist.");
      setLeaveWishlistId(null);
      await loadData();
    } catch (e: any) {
      toast.error(e.message || "Failed to leave wishlist");
    }
  };

  return (
    <div className="min-h-screen bg-background pb-nav md:pb-0">
      <Seo title="My Dashboard" noindex />
      <SiteHeader />
      <div className="container max-w-5xl py-8 md:py-12 space-y-6 md:space-y-8">

        {/* ── Pending Invites ── */}
        {pendingInvites.map((invite) => (
          <AlertDialog key={invite.id} open={true}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Co-host Invitation</AlertDialogTitle>
                <AlertDialogDescription>
                  <strong>{invite.inviter_name}</strong> has invited you to co-host their wishlist for <strong>{invite.event_name}</strong>.
                  <br /><br />
                  As a co-host, you will be able to manage the blocklist, view share tokens, check analytics, and manage pending address requests.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => declineInvite(invite.id)}>Decline</AlertDialogCancel>
                <AlertDialogAction onClick={() => acceptInvite(invite.id)}>Accept</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ))}

        {/* ── Leave Wishlist Confirmation ── */}
        <AlertDialog open={!!leaveWishlistId} onOpenChange={(open) => !open && setLeaveWishlistId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Leave Wishlist</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to leave this wishlist? You will lose access as a co-host, and the owner will need to invite you again if you change your mind.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setLeaveWishlistId(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={confirmLeaveWishlist} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Leave
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* ── Greeting ── */}
        <header className="animate-fade-up">
          <div>
            <p className="font-accent text-xl md:text-2xl text-primary italic mb-1">Hey {firstName}</p>
            <h1 className="font-display text-3xl md:text-5xl leading-tight text-foreground">
              {active.length > 0
                ? <>Your <span style={{ color: "hsl(var(--primary))" }}>{active.length}</span> active {active.length === 1 ? "wishlist" : "wishlists"}</>
                : <>Let's make <span style={{ color: "hsl(var(--primary))" }}>gifting</span> easy</>}
            </h1>
            <p className="text-muted-foreground mt-2 text-sm md:text-base">
              Make it memorable. We'll help you do the rest.{" "}
              <Sparkles className="inline h-4 w-4 text-accent" />
            </p>
          </div>
        </header>

        {fetching ? (
          <div className="space-y-4">
            <Skeleton className="h-60 rounded-3xl" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2].map(i => <Skeleton key={i} className="h-40 rounded-3xl" />)}
            </div>
          </div>
        ) : (
          <>
            {/* Past event nudge */}
            {unconfirmedPast.length > 0 && !pastNudgeDismissed && (
              <div className="bg-accent/10 border border-accent/30 rounded-2xl p-4 flex items-center justify-between gap-4 flex-wrap animate-fade-up">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-accent/20 text-accent grid place-items-center shrink-0">
                    <Gift className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground text-sm">Close out a past event</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Confirm gifts received for "{unconfirmedPast[0].event_name || unconfirmedPast[0].event_type_custom || 'Event'}" and earn 1 credit.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => navigate(`/dashboard/list/${unconfirmedPast[0].id}`)}
                    className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs h-8">
                    Confirm gifts →
                  </Button>
                  <button onClick={() => setPastNudgeDismissed(true)} className="text-xs text-muted-foreground hover:underline">Dismiss</button>
                </div>
              </div>
            )}

            {/* Add-a-photo nudge — only when the user has no profile photo */}
            {!user?.profile_photo_url && (
              <button onClick={() => navigate("/profile")}
                className="w-full text-left bg-accent/10 border border-accent/30 rounded-2xl p-4 flex items-center justify-between gap-4 animate-fade-up hover:bg-accent/15 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-accent/20 text-accent grid place-items-center shrink-0">
                    <Camera className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground text-sm">Add a profile photo</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Add a photo so friends recognise you on your wishlists.</p>
                  </div>
                </div>
                <span className="text-xs font-medium text-accent whitespace-nowrap hidden sm:inline">Add photo →</span>
              </button>
            )}

            {/* Aggregate profile banner */}
            {lists.length > 0 ? (
              <ProfileBanner
                user={user}
                lists={lists}
                active={active}
                past={past}
                statsByList={statsByList}
                unconfirmedPast={unconfirmedPast}
                fmtINR={fmtINR}
              />
            ) : (
              <EmptyHero />
            )}

            {/* ── Tabs ── */}
            <div>
              <div className="flex items-center gap-1.5 flex-wrap mb-6">
                {TABS.map(t => (
                  <button key={t.id} onClick={() => setTab(t.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-sm font-medium transition-all relative",
                      tab === t.id
                        ? "bg-foreground text-background shadow-sm"
                        : "bg-card border border-border text-foreground/70 hover:border-primary/40 hover:text-foreground"
                    )}>
                    {t.icon}
                    {t.label}
                    {t.count > 0 && <span className={cn("text-[11px] font-semibold ml-0.5", tab === t.id ? "text-background/70" : "text-muted-foreground")}>· {t.count}</span>}
                    {t.id === "notifications" && notifCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-destructive" />
                    )}
                  </button>
                ))}
              </div>

              {tab === "active" && (
                active.length > 0 ? (
                  <div className="space-y-6">
                    <ListGrid lists={active.slice(0, 4)} statsByList={statsByList} currentUserId={user.id} onLeave={setLeaveWishlistId} />
                    {active.length > 4 && (
                      <div className="pt-2 text-center">
                        <Button
                          onClick={() => navigate("/my-lists")}
                          variant="outline"
                          className="rounded-full border-primary/30 text-primary hover:bg-primary/10 px-8 h-10 font-medium inline-flex items-center gap-2"
                        >
                          View All Wishlists ({active.length})
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <EmptyState />
                )
              )}
              {tab === "past" && (
                <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                  {past.length > 0 ? (
                    <ListGrid lists={past} statsByList={statsByList} currentUserId={user.id} onLeave={setLeaveWishlistId} />
                  ) : (
                    <p className="text-muted-foreground text-sm">No closed wishlists yet.</p>
                  )}
                </div>
              )}
              {tab === "commitments" && <CommitmentsList commitments={commitments} onChanged={loadData} />}
              {tab === "notifications" && <NotificationsPanel wishlistIds={lists.map(l => l.id)} onRead={reloadNotif} />}
            </div>
          </>
        )}
      </div>

      <SiteFooter />

      {/* FAB — mobile */}
      <Link to="/create" aria-label="New wishlist"
        className="md:hidden fixed right-4 z-40 h-14 w-14 rounded-full bg-primary text-primary-foreground grid place-items-center shadow-pop active:scale-95 transition"
        style={{ bottom: "calc(var(--bottom-nav-h) + env(safe-area-inset-bottom,0px) + 1.5rem)" }}>
        <Plus className="h-6 w-6" strokeWidth={2.5} />
      </Link>

      <BottomNav />

      {!fetching && unconfirmedPast.length > 0 && (
        <Dialog open={loginPopupOpen} onOpenChange={setLoginPopupOpen}>
          <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border-0 shadow-pop">
            <div className="h-1.5 w-full bg-primary" />
            <div className="p-6 space-y-5">
              <DialogHeader>
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 rounded-2xl bg-accent/20 text-accent grid place-items-center shrink-0 mt-0.5">
                    <Gift className="h-5 w-5" />
                  </div>
                  <div>
                    <DialogTitle className="font-display text-xl leading-snug">Confirm what you received</DialogTitle>
                    <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                      Mark gifts for <span className="font-medium text-foreground">"{unconfirmedPast[0].event_name || unconfirmedPast[0].event_type_custom || 'Event'}"</span> and earn <strong className="text-accent">1 credit</strong>.
                    </p>
                  </div>
                </div>
              </DialogHeader>
              <div className="flex gap-3">
                <Button className="flex-1 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-11 font-semibold"
                  onClick={() => { setLoginPopupOpen(false); navigate(`/dashboard/list/${unconfirmedPast[0].id}`); }}>
                  Confirm gifts →
                </Button>
                <Button variant="ghost" className="rounded-full h-11 text-muted-foreground" onClick={() => { localStorage.setItem("confirm-gifts-dismissed", "1"); setLoginPopupOpen(false); }}>Later</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

// ── Aggregate profile banner ─────────────────────────────────────────────────
function ProfileBanner({
  user, lists, active, past, statsByList, unconfirmedPast, fmtINR,
}: {
  user: any; lists: Wishlist[]; active: Wishlist[]; past: Wishlist[];
  statsByList: Record<string, Stats>; unconfirmedPast: Wishlist[];
  fmtINR: (n: number) => string;
}) {
  const firstName = user?.name?.split(" ")[0] || user?.email?.split("@")[0] || "there";
  const photoUrl = user?.profile_photo_url;
  const [photoError, setPhotoError] = useState(false);

  const totalViews     = Object.values(statsByList).reduce((s, st) => s + Number(st.views || 0), 0);
  const totalShares    = Object.values(statsByList).reduce((s, st) => s + Number(st.shares || 0), 0);
  const totalTrending  = Object.values(statsByList).reduce((s, st) => s + Number(st.trending_score || 0), 0);
  const totalItems     = Object.values(statsByList).reduce((s, st) => s + Number(st.items || 0), 0);
  const totalGifted    = Object.values(statsByList).reduce((s, st) => s + Number(st.fulfilled || 0), 0);
  const totalCommitted = Object.values(statsByList).reduce((s, st) => s + Number(st.committed || 0), 0);
  const totalValue     = Object.values(statsByList).reduce((s, st) => s + Number(st.committed_value || 0), 0);
  const overallPct     = totalItems > 0 ? Math.round((totalGifted / totalItems) * 100) : 0;
  const committedPct   = totalItems > 0 ? Math.round((totalCommitted / totalItems) * 100) : 0;

  return (
    <div className="animate-fade-up rounded-3xl overflow-hidden shadow-pop bg-gradient-ink">
      <div className="p-6 md:p-8">

        {/* Header row: avatar + name + actions */}
        <div className="flex items-start justify-between gap-3 mb-7">
          <div className="flex items-center gap-4 min-w-0">
            {/* Avatar */}
            <div className="h-12 w-12 md:h-14 md:w-14 rounded-2xl overflow-hidden shrink-0"
              style={{ background: "rgba(255,255,255,0.12)", boxShadow: "0 0 0 2px rgba(255,255,255,0.2)" }}>
              {photoUrl && !photoError ? (
                <img src={photoUrl} alt={firstName} referrerPolicy="no-referrer"
                  onError={() => setPhotoError(true)} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full grid place-items-center text-xl font-bold"
                  style={{ color: "rgba(246,241,232,0.8)" }}>
                  {firstName[0].toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.28em] font-semibold mb-1"
                style={{ color: "rgba(246,241,232,0.5)" }}>
                {lists.length} wish list{lists.length !== 1 ? "s" : ""}
              </div>
              <h2 className="font-display text-xl md:text-2xl text-white leading-tight truncate">
                {firstName}'s Wish Lists
              </h2>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {unconfirmedPast.length > 0 && (
              <Link to={`/dashboard/list/${unconfirmedPast[0].id}`}
                className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium transition"
                style={{ background: "rgba(255,255,255,0.12)", color: "rgba(246,241,232,0.85)" }}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Close list
              </Link>
            )}
            <Link to="/create"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white text-foreground text-xs font-semibold hover:bg-white/90 transition shadow-sm">
              <Plus className="h-3.5 w-3.5" />
              New list
            </Link>
          </div>
        </div>

        {/* Aggregate stat tiles */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatTile icon={<Eye className="h-5 w-5" />}         label="Total views"  value={String(totalViews)} />
          <StatTile icon={<Share2 className="h-5 w-5" />}      label="Shares"       value={String(totalShares)} />
          <StatTile icon={<ListChecks className="h-5 w-5" />}  label="Total items"  value={String(totalItems)} />
          <StatTile icon={<Heart className="h-5 w-5" />}       label="Gifted"       value={String(totalGifted)}
            hint="Gifts you've marked as received." />
        </div>

        {/* Divider */}
        <div className="h-px mb-5" style={{ background: "rgba(255,255,255,0.1)" }} />

        {/* Active vs Past summary + quick links */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-5">
            <div className="text-sm" style={{ color: "rgba(246,241,232,0.7)" }}>
              <span className="text-white font-semibold">{active.length}</span> active
            </div>
            <div className="text-sm" style={{ color: "rgba(246,241,232,0.7)" }}>
              <span className="text-white font-semibold">{past.length}</span> past
            </div>
            {totalItems > 0 && (
              <div className="text-sm" style={{ color: "rgba(246,241,232,0.7)" }}>
                <span className="text-white font-semibold">{overallPct}%</span> gifted
              </div>
            )}
            {totalItems > 0 && totalCommitted > 0 && (
              <div className="text-sm" style={{ color: "rgba(246,241,232,0.7)" }}>
                <span className="text-white font-semibold">{committedPct}%</span> committed
              </div>
            )}
          </div>

          {/* Quick links to each active list */}
          {active.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto max-w-full">
              {active.slice(0, 3).map(l => {
                const ev = getEventLabel(l.event_type);
                const Icon = ev?.icon || Gift;
                return (
                  <Link key={l.id} to={`/dashboard/list/${l.id}`}
                    className="flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11px] font-medium whitespace-nowrap transition shrink-0"
                    style={{ background: "rgba(255,255,255,0.1)", color: "rgba(246,241,232,0.8)" }}>
                    {Icon && <Icon className="h-3 w-3 shrink-0" />}
                    <span className="truncate max-w-[120px]">{l.event_name || l.event_type_custom || ev?.label}</span>
                    <ChevronRight className="h-3 w-3 shrink-0 opacity-50" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

function StatTile({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl p-3 md:p-4 flex flex-col gap-2" style={{ background: "rgba(255,255,255,0.08)" }}>
      <div className="h-8 w-8 rounded-xl flex items-center justify-center"
        style={{ background: "rgba(255,255,255,0.1)", color: "rgba(246,241,232,0.8)" }}>
        {icon}
      </div>
      <div>
        <div className="font-body font-normal text-2xl md:text-3xl leading-none text-white tabular-nums">{value}</div>
        <div className="flex items-center gap-1 mt-1">
          <span className="text-[10px] uppercase tracking-wider" style={{ color: "rgba(246,241,232,0.5)" }}>{label}</span>
          {hint && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" aria-label={`What does ${label} mean?`}
                    className="text-white/40 hover:text-white/80 focus:text-white/80 focus:outline-none transition shrink-0 cursor-pointer">
                    <Info className="h-3 w-3" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" align="start" className="w-56 text-xs leading-relaxed">
                  {hint}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Empty states ────────────────────────────────────────────────────────────
function EmptyHero() {
  return (
    <div className="rounded-3xl p-8 md:p-10 shadow-pop animate-fade-up bg-gradient-ink">
      <Sparkles className="h-7 w-7 mb-4 text-accent" strokeWidth={1.5} />
      <h2 className="font-display text-3xl md:text-4xl leading-tight mb-2 text-white">Your first wishlist is waiting</h2>
      <p className="mb-6 text-sm" style={{ color: "rgba(246,241,232,0.7)" }}>Pick the occasion, add your wishes, share one link.</p>
      <Button asChild className="rounded-full bg-white text-foreground hover:bg-white/90 h-11 px-6">
        <Link to="/create">Create my wishlist <ArrowRight className="ml-1 h-4 w-4" /></Link>
      </Button>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-3xl bg-card border border-dashed border-border p-12 text-center">
      <div className="mx-auto h-14 w-14 rounded-2xl bg-secondary grid place-items-center mb-4">
        <Gift className="h-6 w-6 text-primary" strokeWidth={1.75} />
      </div>
      <h2 className="font-display text-2xl mb-1">No wishlists yet</h2>
      <p className="text-muted-foreground text-sm mb-5">Start with the moment you're celebrating.</p>
      <Button asChild className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90">
        <Link to="/create">Create your first list</Link>
      </Button>
    </div>
  );
}

// ── List grid cards ─────────────────────────────────────────────────────────
function ListGrid({ lists, statsByList, currentUserId, onLeave }: { lists: Wishlist[]; statsByList: Record<string, Stats>; currentUserId: string; onLeave: (id: string) => void }) {
  const navigate = useNavigate();
  const daysUntil = (d: string) => Math.ceil((new Date(d).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {lists.map(l => {
        const ev = getEventLabel(l.event_type);
        const Icon = ev?.icon || Gift;
        const days = daysUntil(l.event_date);
        const s = statsByList[l.id];
        const progress = s && s.items > 0 ? Math.round((s.fulfilled / s.items) * 100) : 0;
        const isActive = l.status === "active" || l.status === "closing";
        const bannerUrl = resolveCoverUrl(l.cover_image_url || l.hero_image_url, l.event_type);

        return (
          <div key={l.id} 
            onClick={() => navigate(`/dashboard/list/${l.id}`)}
            className="bg-card border border-border rounded-3xl overflow-hidden hover:shadow-card hover:border-primary/30 transition-all group cursor-pointer flex flex-col justify-between h-full">
            
            {/* Wrap top area so image doesn't bleed into the footer */}
            <div className="relative flex-1 flex flex-col justify-between overflow-hidden">
              {/* Event cover backdrop on the right */}
            {bannerUrl && (
              <>
                <img
                  src={bannerUrl}
                  alt="Wishlist cover"
                  aria-hidden
                  onError={(e) => {
                    const fallback = getEventBanner(l.event_type);
                    if (e.currentTarget.src !== fallback) {
                      e.currentTarget.src = fallback;
                    }
                  }}
                  className="absolute right-0 top-0 h-full w-[65%] sm:w-[75%] object-cover object-center pointer-events-none select-none opacity-100 group-hover:scale-105 transition-all duration-300"
                  style={{ WebkitMaskImage: "linear-gradient(to left, black 50%, transparent 100%)", maskImage: "linear-gradient(to left, black 50%, transparent 100%)" }}
                />
                <div 
                  className="absolute inset-0 pointer-events-none" 
                  style={{ background: "linear-gradient(to right, hsl(var(--card)) 30%, hsl(var(--card) / 0.6) 45%, transparent 70%)" }} 
                />
              </>
            )}

            <div className="relative z-10 flex flex-col justify-between flex-1">
              <div>
                <div className="p-5 flex gap-4">
                  <div className="h-12 w-12 rounded-xl flex-shrink-0 flex items-center justify-center border border-border/40 shadow-xs"
                    style={{ background: "hsl(var(--secondary))" }}>
                    {Icon && <Icon className="h-5 w-5 text-primary" strokeWidth={1.5} />}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-display text-lg leading-tight truncate flex-1 group-hover:text-primary transition">
                        {l.event_name || l.event_type_custom || ev?.label}
                      </h3>
                      {l.visibility && (
                        <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-accent text-accent-foreground flex items-center gap-1 shrink-0 shadow-sm">
                          {l.visibility === "private" && <><Lock className="h-3 w-3" /> Private</>}
                          {l.visibility === "public" && <><Globe className="h-3 w-3" /> Public</>}
                          {l.visibility === "unlisted" && <><EyeOff className="h-3 w-3" /> Unlisted</>}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>{days > 0 ? `In ${days} days` : days === 0 ? "Today" : `${Math.abs(days)}d ago`}</span>
                      {s && <><span>·</span><span>{s.fulfilled}/{s.items} gifted</span></>}
                    </div>
                  </div>
                </div>

                {/* Progress bar (always rendered for uniform height across all cards) */}
                <div className="px-5 pt-5 pb-4">
                  <div className="h-1.5 rounded-full overflow-hidden bg-secondary">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              </div>

              </div>
            </div>

            {/* View list link (Footer) */}
            <div className="relative z-10 px-5 py-3 border-t border-border mt-0 flex items-center justify-between gap-3 bg-card">
                <Link to={`/dashboard/list/${l.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1.5">
                  View list <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <div className="flex items-center gap-4">
                  <button onClick={(e) => { e.stopPropagation(); shareList(l); }}
                    className="text-sm font-medium text-muted-foreground hover:text-primary inline-flex items-center gap-1.5">
                    <Share2 className="h-3.5 w-3.5" /> Share
                  </button>
                  {l.user_id !== currentUserId && (
                    <button onClick={(e) => { e.stopPropagation(); onLeave(l.id); }}
                      className="text-sm font-medium text-destructive hover:text-destructive/80 inline-flex items-center gap-1.5">
                      <LogOut className="h-3.5 w-3.5" /> Leave from co-host
                    </button>
                  )}
                </div>
              </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Commitments list ────────────────────────────────────────────────────────
function CommitmentsList({ commitments, onChanged }: { commitments: MyCommitment[]; onChanged: () => void }) {
  if (commitments.length === 0) {
    return (
      <div className="rounded-3xl bg-card border border-dashed border-border p-12 text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-secondary grid place-items-center mb-4">
          <HandHeart className="h-6 w-6 text-primary" strokeWidth={1.75} />
        </div>
        <h2 className="font-display text-2xl mb-1">No gifts yet</h2>
        <p className="text-muted-foreground text-sm">When you commit on a friend's wishlist, it'll appear here.</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {commitments.map((c) => {
        const ev = getEventLabel(c.event_type);
        const itemName = c.item_name ?? "Gift";
        const eventName = c.event_name || ev?.label || "Event";
        return (
          <div key={c.id} className="bg-card border border-border rounded-3xl overflow-hidden flex flex-col shadow-soft hover:shadow-card transition">
            {c.item_image && (
              <div className="aspect-[4/3] bg-secondary relative">
                <img src={c.item_image} alt={itemName} className="h-full w-full object-cover" loading="lazy" />
              </div>
            )}
            <div className="p-5 flex flex-col flex-1 gap-1.5">
              <h3 className="font-display text-lg leading-tight">{itemName}</h3>
              <div className="text-xs text-muted-foreground">
                For <span className="font-medium text-foreground">{eventName}</span>
                {c.event_date && <> · {new Date(c.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</>}
              </div>
              {c.pledge_amount && <div className="text-sm font-semibold">Pledged ₹{Number(c.pledge_amount).toLocaleString("en-IN")}</div>}
              {c.gift_message && <p className="text-xs italic text-muted-foreground line-clamp-2 mt-1">"{c.gift_message}"</p>}
              {c.thank_you_message && (
                <div className="mt-2 rounded-xl bg-accent/10 border border-accent/20 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1 inline-flex items-center gap-1">
                    <Heart className="h-3 w-3" /> Thank-you received
                  </div>
                  <p className="text-xs italic text-foreground/80">"{c.thank_you_message}"</p>
                </div>
              )}
              <div className="mt-auto pt-3 space-y-2">
                <CommitmentDeliveryCard commitment={c} />
                <div className="flex items-center justify-between gap-2 pt-1">
                  {c.slug ? (
                    <Link to={`/w/${c.slug}`} className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium">
                      View wishlist <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : <span />}
                  {/* A received gift is done — no cancelling. */}
                  {!c.received_at && <CancelGiftButton commitmentId={c.id} onCancelled={onChanged} />}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CancelGiftButton({ commitmentId, onCancelled }: { commitmentId: string; onCancelled: () => void }) {
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    setBusy(true);
    try {
      await api.delete(`/commitments/${commitmentId}`);
      toast.success("Gift cancelled — the item is free again.");
      onCancelled();
    } catch (e: any) {
      toast.error(e?.message ?? "Couldn't cancel this gift.");
    } finally { setBusy(false); }
  };
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button className="text-xs text-muted-foreground hover:text-destructive inline-flex items-center gap-1 transition">
          <X className="h-3 w-3" /> Cancel gift
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel this gift?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes your commitment and frees the item for other gifters. You can claim it again later if it's still available.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={cancel} disabled={busy}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            {busy ? "Cancelling…" : "Cancel gift"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CommitmentDeliveryCard({ commitment }: { commitment: MyCommitment }) {
  const [copied, setCopied] = useState(false);
  const [requestStatus, setRequestStatus] = useState<"idle" | "loading" | "pending" | "approved" | "denied">(
    commitment.address_request_status === "approved"
      ? "approved"
      : commitment.address_request_status === "pending"
      ? "pending"
      : commitment.address_request_status === "denied"
      ? "denied"
      : "idle"
  );
  const [address, setAddress] = useState<string | null>(commitment.shipping_address || null);

  useEffect(() => {
    setAddress(commitment.shipping_address || null);
    if (commitment.address_request_status) {
      setRequestStatus(commitment.address_request_status as any);
    }
  }, [commitment.shipping_address, commitment.address_request_status]);

  const copyAddress = () => {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    toast.success("Delivery address copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRequestAddress = async () => {
    setRequestStatus("loading");
    try {
      const r = await api.post<{ status: string; address: string | null }>(`/address/request/${commitment.id}`, {});
      if (r?.address) {
        setAddress(r.address);
        setRequestStatus("approved");
        toast.success("Address shared by host!");
      } else if (r?.status === "pending") {
        setRequestStatus("pending");
        toast.success("Address request sent to host");
      } else {
        setRequestStatus("idle");
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to request address");
      setRequestStatus("idle");
    }
  };

  // Case A: Host has provided a Delivery Address (Auto-shared or Approved)
  if (address) {
    const platform = commitment.item_external_platform || "Store";
    return (
      <div className="rounded-2xl border border-primary/25 bg-primary/[0.03] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-primary font-semibold text-xs">
            <MapPin className="h-3.5 w-3.5 shrink-0" /> Host Delivery Address
          </div>
          <span className="text-[10px] bg-primary/10 text-primary font-medium px-2 py-0.5 rounded-full">
            Ready to Ship
          </span>
        </div>
        <p className="text-xs text-foreground/85 leading-relaxed whitespace-pre-line select-all font-mono bg-background/80 p-2.5 rounded-xl border border-border/60">
          {address}
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={copyAddress}
            className="h-8 rounded-full text-xs font-medium border-primary/30 hover:bg-primary/10 gap-1.5 flex-1 min-w-[110px]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-primary" />}
            {copied ? "Copied!" : "Copy Address"}
          </Button>

          {commitment.item_external_link && (
            <a
              href={ensureAbsoluteUrl(commitment.item_external_link)}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-3 rounded-full text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center gap-1.5 flex-1 min-w-[110px] shadow-sm transition"
            >
              Buy on {platform} <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    );
  }

  // Case B: Address Visibility is 'on_request' and guest hasn't received it yet
  if (commitment.address_visibility === "on_request") {
    if (requestStatus === "pending") {
      return (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-2.5 text-xs text-amber-800 inline-flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
          <span>Address request sent — waiting for host approval</span>
        </div>
      );
    }
    if (requestStatus === "denied") {
      return (
        <div className="rounded-2xl border border-border bg-secondary/50 p-2.5 text-xs text-muted-foreground">
          Host declined address request. You may gift this in person at the event.
        </div>
      );
    }
    return (
      <div className="space-y-2">
        <Button
          onClick={handleRequestAddress}
          disabled={requestStatus === "loading"}
          size="sm"
          variant="outline"
          className="rounded-full text-xs h-8 w-full border-dashed"
        >
          <MapPin className="mr-1.5 h-3.5 w-3.5 text-primary" />
          {requestStatus === "loading" ? "Requesting…" : "Request Host Delivery Address"}
        </Button>
        {commitment.item_external_link && (
          <a
            href={ensureAbsoluteUrl(commitment.item_external_link)}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
          >
            Open product link <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    );
  }

  // Case C: No shipping address provided by host (In-person celebration gift)
  return (
    <div className="rounded-2xl border border-border/80 bg-secondary/30 p-2.5 space-y-2">
      <div className="flex items-center gap-2">
        <div className="h-6 w-6 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
          <Gift className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-foreground leading-tight">In-Person Celebration Gift</p>
          <p className="text-[11px] text-muted-foreground">Host will receive gifts in person at the event venue.</p>
        </div>
      </div>
      {commitment.item_external_link && (
        <div className="pt-0.5">
          <a
            href={ensureAbsoluteUrl(commitment.item_external_link)}
            target="_blank"
            rel="noreferrer"
            className="h-7 px-3 rounded-full text-xs font-medium border border-primary/30 text-primary hover:bg-primary/10 inline-flex items-center gap-1.5 transition"
          >
            Buy on {commitment.item_external_platform || "Store"} <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
}
