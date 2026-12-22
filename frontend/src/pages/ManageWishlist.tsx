import { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api, BASE_URL } from "@/lib/api";
import { broadcastWishlistUpdate } from "@/lib/events";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ITEM_CATEGORIES, PRIORITIES, getEventLabel, getCategoryLabel, getPriorityLabel, getEventTheme, detectPlatform, SMART_PROMPTS, publicOrigin } from "@/lib/constants";
import { getEventBanner, resolveCoverUrl, resolveImageUrl } from "@/lib/eventBanners";
import { ImageUpload } from "@/components/ImageUpload";
import { SocialCard } from "@/components/SocialCard";
import { ProductRecommendations, type AffiliateProduct } from "@/components/ProductRecommendations";
import { GiftAssistant } from "@/components/GiftAssistant";
import { CommitmentsPanel } from "@/components/CommitmentsPanel";
import { PrivacyPanel } from "@/components/PrivacyPanel";
import { SharePanel } from "@/components/SharePanel";
import { SocialShareButtons } from "@/components/SocialShareButtons";
import { CoHostsPanel } from "@/components/CoHostsPanel";
import { AnalyticsPanel } from "@/components/AnalyticsPanel";
import { ThankYouCollage } from "@/components/ThankYouCollage";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Copy, Plus, Calendar, ExternalLink, Trash2, Share2, ArrowLeft, Sparkles, Gift, Pencil, Save, CheckCircle2, CalendarClock, PartyPopper, RefreshCw, AlertTriangle, Lock, Globe, Eye, EyeOff, AlertCircle, Loader2, Check, ChevronsUpDown, Shield, MapPin } from "lucide-react";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { cleanProductUrl } from "@/lib/cleanUrl";

const isValidWebUrl = (url: string) => {
  if (!url) return true;
  const trimmed = url.trim();
  return /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}([\/?#].*)?$/i.test(trimmed);
};

const ensureAbsoluteUrl = (url?: string | null) => {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const itemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().optional(),
  description: z.string().max(500).optional(),
  item_story: z.string().max(500).optional(),
  external_link: z.string().url().max(500).optional().or(z.literal("")),
  image_url: z.string().url().max(500).optional().or(z.literal("")).nullable(),
  cost: z.number().min(0).max(10000000).optional().nullable(),
  priority: z.enum(["most_wanted", "would_love", "nice_to_have"]).optional().nullable(),
  quantity: z.number().int().min(1).max(99),
  is_group_gift: z.boolean(),
  group_gift_target_amount: z.number().min(0).optional().nullable(),
  already_owned: z.boolean(),
});

const detailsSchema = z.object({
  event_name: z.string().trim().max(100).optional().nullable(),
  wishmaker_message: z.string().trim().max(500).optional().nullable(),
  event_date: z.string(),
  closing_date: z.string(),
  upi_id: z.string().max(255).optional().nullable(),
  upi_qr_url: z.string().optional().nullable(),
  host_phone: z.string().max(30).optional().nullable(),
  visibility: z.enum(["public", "unlisted", "private"]).optional(),
  hero_image_url: z.string().optional().nullable(),
  city_id: z.string().max(100).optional().nullable(),
  passcode: z.string().max(32).optional().nullable(),
});

interface Wishlist {
  id: string; slug: string; event_type: string; event_type_custom: string | null; event_name: string | null;
  event_date: string; closing_date: string; status: string; wishmaker_message: string | null;
  visibility?: "public" | "unlisted" | "private";
  is_public?: number | boolean;
  hero_image_url?: string | null;
  cover_image_url?: string | null;
  bio?: string | null;
  display_name?: string | null;
  city_id?: string | null;
  passcode_hash?: string | null;
  credit_awarded?: boolean;
  upi_id?: string | null;
  upi_qr_url?: string | null;
  host_phone?: string | null;
  user_id?: string;
  owner_name?: string | null;
  owner_photo_url?: string | null;
  shipping_address?: string | null;
}
interface WishItem {
  id: string; name: string; category: string | null; description: string | null;
  image_url: string | null; external_link: string | null; cost: number | null;
  priority: "most_wanted" | "would_love" | "nice_to_have" | null;
  quantity: number; quantity_committed: number;
  is_group_gift: boolean; group_gift_target_amount: number | null; group_gift_pledged_amount: number;
  status: string; already_owned: boolean; item_story: string | null; external_platform: string | null;
  link_preview_data?: any;
}

export default function ManageWishlist() {
  const { id } = useParams();
  const { user, loading, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [list, setList] = useState<Wishlist | null>(null);
  const [items, setItems] = useState<WishItem[]>([]);
  const [open, setOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WishItem | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Set<string>>(new Set());
  const [thankNote, setThankNote] = useState("");
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleInput, setRescheduleInput] = useState("");
  const [addressRequests, setAddressRequests] = useState<any[]>([]);
  const [showAddressRequests, setShowAddressRequests] = useState(false);
  const [shippingAddressInput, setShippingAddressInput] = useState("");
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [grantingAddressId, setGrantingAddressId] = useState<string | null>(null);
  const [paymentPromptOpen, setPaymentPromptOpen] = useState(false);
  const dismissedReqIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => { if (!loading && !user) navigate("/auth"); }, [user, loading, navigate]);

  const refresh = async () => {
    if (!id || !user) return;
    try {
      const [w, it, addrReqs] = await Promise.all([
        api.get<Wishlist>(`/wishlists/${id}`),
        api.get<WishItem[]>(`/wish-items?wishlist_id=${id}`),
        api.get<any[]>(`/wishlists/${id}/address-requests`).catch(() => [])
      ]);
      if (!w) return navigate("/dashboard");
      setList(w);
      if (w.shipping_address) {
        setShippingAddressInput(prev => prev || w.shipping_address);
      }
      setItems(it ?? []);
      const pendingReqs = (addrReqs ?? []).filter((r: any) => r.status === 'requested');
      setAddressRequests(pendingReqs);
    } catch {
      navigate("/dashboard");
    }
  };
  useEffect(() => { refresh(); }, [id, user]); // eslint-disable-line

  useEffect(() => {
    const handleNotification = (e: any) => {
      if (e.detail?.title === "Payment Details Request") {
        setPaymentPromptOpen(true);
      }
      if (e.detail?.title?.includes("Address Request") || e.detail?.type === "address_request") {
        // Do NOT auto open center popup. Keep only toast visible and refresh data/banner.
        refresh();
      }
      if (e.detail?.type === "commitment" || e.detail?.type === "commitment_cancelled") {
        refresh();
      }
    };

    const handleOpenAddressRequestsModal = () => {
      setShowAddressRequests(true);
    };

    window.addEventListener("new-notification", handleNotification);
    window.addEventListener("open-address-requests", handleOpenAddressRequestsModal);

    // Auto-refresh for sync between owner and co-host (10-second polling)
    const interval = setInterval(() => {
      refresh();
    }, 10000);

    return () => {
      window.removeEventListener("new-notification", handleNotification);
      window.removeEventListener("open-address-requests", handleOpenAddressRequestsModal);
      clearInterval(interval);
    };
  }, [id, user]);

  useEffect(() => {
    if (!list?.slug) return;
    const topicUrl = `${BASE_URL}/notifications/stream/topic/wishlist_${encodeURIComponent(list.slug)}`;
    let es: EventSource | null = null;
    try {
      es = new EventSource(topicUrl);
      es.addEventListener("address_requested", () => {
        // Do NOT auto open center popup. Refresh banner and request count only.
        refresh();
      });
      es.addEventListener("refresh", () => {
        refresh();
      });
    } catch {}
    return () => {
      es?.close();
    };
  }, [list?.slug]);

  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    if (searchParams.get("action") === "add_payment") {
      setPaymentPromptOpen(true);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete("action");
      setSearchParams(newParams, { replace: true });
    }
    if (searchParams.get("action") === "view_address_requests") {
      setShowAddressRequests(true);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete("action");
      setSearchParams(newParams, { replace: true });
    }
    if (searchParams.get("action") === "confirm_gifts") {
      setConfirmOpen(true);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete("action");
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const publicUrl = list ? `${publicOrigin()}/w/${list.slug}` : "";

  const copyLink = () => { navigator.clipboard.writeText(publicUrl); toast.success("Link copied!", { id: "manage-wishlist-copy" }); };

  const deleteItem = async (itemId: string) => {
    try {
      await api.delete(`/wish-items/${itemId}`);
      toast.success("Item removed");
      refresh();
    } catch (e: any) { toast.error(e.message); }
    setDeletingItemId(null);
  };

  const grantAddressPermission = async (permissionId: string, addressOverride?: string) => {
    const addrToUse = (addressOverride !== undefined ? addressOverride : (shippingAddressInput || list?.shipping_address || "")).trim();
    if (!addrToUse) {
      toast.error("Please enter your delivery address before granting permission.");
      return;
    }
    setGrantingAddressId(permissionId);
    try {
      await api.post(`/wishlists/${id}/grant-address`, {
        permission_id: permissionId,
        shipping_address: addrToUse,
      });
      toast.success("Permission granted with your delivery address!");
      if (list) {
        setList({ ...list, shipping_address: addrToUse });
      }
      setIsEditingAddress(false);
      dismissedReqIdsRef.current.add(permissionId);
      const remaining = addressRequests.filter((r) => r.id !== permissionId);
      setAddressRequests(remaining);
      if (remaining.length === 0) setShowAddressRequests(false);
      refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to grant permission");
    } finally {
      setGrantingAddressId(null);
    }
  };

  const denyAddressPermission = async (permissionId: string) => {
    setGrantingAddressId(permissionId);
    try {
      await api.post(`/wishlists/${id}/grant-address`, {
        permission_id: permissionId,
        action: "deny",
      });
      toast.success("Request declined");
      dismissedReqIdsRef.current.add(permissionId);
      const remaining = addressRequests.filter((r) => r.id !== permissionId);
      setAddressRequests(remaining);
      if (remaining.length === 0) setShowAddressRequests(false);
      refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to decline request");
    } finally {
      setGrantingAddressId(null);
    }
  };

  const isClosed = list ? list.status === "closed" : false;

  useEffect(() => {
    const handleOpen = () => {
      if (!isClosed) setOpen(true);
    };
    window.addEventListener("open-add-wish", handleOpen);
    return () => window.removeEventListener("open-add-wish", handleOpen);
  }, [isClosed]);

  if (!list) return <div className="min-h-screen bg-background"><SiteHeader onAddWish={() => { if (!isClosed) setOpen(true); }} canAddWish={false} /></div>;

  const ev = getEventLabel(list.event_type);
  const theme = getEventTheme(list.event_type);
  const days = Math.ceil((new Date(list.event_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  const isPast = days < 0;
  const awaitingClosure = isPast && !isClosed;
  const canConfirmGifts = isPast && isClosed && !list.credit_awarded;

  const handleMarkComplete = async () => {
    try {
      await api.put(`/wishlists/${list.id}`, { status: "closed" });
      toast.success("Event marked as complete. You can now confirm the gifts you received.");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleReschedule = async () => {
    if (!rescheduleInput) return toast.error("Please pick a new date.");
    try {
      await api.put(`/wishlists/${list.id}`, { event_date: rescheduleInput });
      setRescheduleOpen(false);
      toast.success("Event rescheduled.");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleConfirmComplete = async () => {
    if (confirmed.size === 0) return toast.error("Please confirm at least one item.");
    try {
      await Promise.all(
        Array.from(confirmed).map(itemId =>
          api.put(`/wish-items/${itemId}`, { status: "received" })
        )
      );
      await api.put(`/wishlists/${list.id}`, {
        credit_awarded: true,
        testimonial_text: thankNote || null,
      });
      setConfirmOpen(false);
      toast.success("1 credit added to your account!");
      refresh();
      refreshUser();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Manage Wishlist" noindex />
      <SiteHeader onAddWish={() => { if (!isClosed) setOpen(true); }} canAddWish={!isClosed} />
      <div className="container max-w-5xl py-6 md:py-10 space-y-6 md:space-y-8">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to all lists
        </Link>

        {/* Hero card */}
        <div className="relative overflow-hidden bg-card border border-border rounded-3xl shadow-card cursor-pointer group hover:border-primary/40 transition-colors" onClick={() => navigate(`/w/${list.slug}`)}>
          {/* Event image — right side backdrop */}
          <img
            src={resolveCoverUrl(list.cover_image_url || list.hero_image_url, list.event_type)}
            alt="Wishlist cover"
            aria-hidden
            onError={(e) => {
              const fallback = getEventBanner(list.event_type);
              if (e.currentTarget.src !== fallback) {
                e.currentTarget.src = fallback;
              }
            }}
            className="absolute right-0 top-0 h-full w-[55%] sm:w-[65%] object-cover object-center pointer-events-none select-none opacity-100 transition-opacity"
            style={{ WebkitMaskImage: "linear-gradient(to left, black 50%, transparent 100%)", maskImage: "linear-gradient(to left, black 50%, transparent 100%)" }}
          />
          {/* Gradient: solid card bg on left, fades to transparent on right */}
          <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(to right, hsl(var(--card)) 30%, hsl(var(--card) / 0.6) 45%, transparent 70%)" }} />

          <div className="relative z-10 p-5 sm:p-8 md:p-10">
            <div className="flex items-start justify-between flex-wrap gap-6">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  {/* Owner avatar */}
                  {(list as any).owner_photo_url ? (
                    <img src={(list as any).owner_photo_url} alt={(list as any).owner_name ?? "User"} className="h-8 w-8 rounded-full object-cover ring-2 ring-background shrink-0" />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-secondary ring-2 ring-background grid place-items-center shrink-0 text-xs font-semibold text-muted-foreground">
                      {(((list as any)?.owner_name || "U")[0] || "U").toUpperCase()}
                    </div>
                  )}
                  {list.event_type !== "other" && ev?.icon && <ev.icon className="h-5 w-5 text-primary" strokeWidth={1.5} />}
                  {list.event_type === "other" && <Gift className="h-5 w-5 text-primary" strokeWidth={1.5} />}
                  <span className="text-sm text-muted-foreground uppercase tracking-wider">
                    {list.event_type === "other" ? "Other" : ev?.label}
                  </span>
                  <div className="h-1 w-1 rounded-full bg-muted-foreground/30" />
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent text-foreground flex items-center gap-1 cursor-pointer hover:bg-accent/80 transition-colors" onClick={() => setDetailsOpen(true)}>
                    {list.visibility === "private" && <><Lock className="h-3 w-3" /> Private</>}
                    {list.visibility === "public" && <><Globe className="h-3 w-3" /> Public</>}
                    {list.visibility === "unlisted" && <><EyeOff className="h-3 w-3" /> Unlisted</>}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-medium mb-3">
                  {list.event_name || list.event_type_custom || ev?.label}
                </h1>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>{days > 0 ? `In ${days} days` : days === 0 ? "Today!" : `${Math.abs(days)} days ago`}</span>
                  <span>·</span>
                  <span>{new Date(list.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</span>
                </div>
                {list.wishmaker_message && (
                  <p className="mt-4 font-accent italic text-foreground/70 max-w-md">"{list.wishmaker_message}"</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                {!isClosed && (
                  <Button variant="outline" className="rounded-full" onClick={() => setDetailsOpen(true)}>
                    <Pencil className="mr-1 h-4 w-4" /> Edit details
                  </Button>
                )}
                {canConfirmGifts && (
                  <Button onClick={() => setConfirmOpen(true)} className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90">
                    <CheckCircle2 className="h-4 w-4 mr-1" /> Confirm gifts received
                  </Button>
                )}
                {!!list.credit_awarded && (
                  <span className="text-xs bg-primary/15 text-primary rounded-full px-3 py-1 font-medium flex items-center gap-1 h-10">
                    <CheckCircle2 className="h-3 w-3" /> Credit earned!
                  </span>
                )}
                <Dialog open={shareOpen} onOpenChange={setShareOpen}>
                  <DialogTrigger asChild>
                    <Button className="rounded-full bg-foreground text-background hover:bg-foreground/90">
                      <Share2 className="mr-1 h-4 w-4" /> Share
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-lg max-h-[85dvh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]">
                    <DialogHeader><DialogTitle className="font-display text-2xl">Share your wishlist</DialogTitle></DialogHeader>
                    <Tabs defaultValue="link" className="pt-2">
                      <TabsList className="grid grid-cols-2 w-full">
                        <TabsTrigger value="link">Link & QR</TabsTrigger>
                        <TabsTrigger value="card">Social card</TabsTrigger>
                      </TabsList>
                      <TabsContent value="link" className="space-y-5 pt-4">
                        <div className="bg-accent/30 rounded-2xl p-6 grid place-items-center">
                          <QRCodeSVG value={publicUrl} size={180} bgColor="transparent" fgColor="hsl(20 18% 14%)" />
                        </div>
                        <SocialShareButtons
                          url={publicUrl}
                          title={`${user?.user_metadata?.name?.split(" ")[0] ?? "A friend"}'s ${ev?.label ?? "wishlist"}`}
                          message={`I made a wishlist for my ${ev?.label?.toLowerCase() ?? "celebration"}. Gift with intention if you'd like:`}
                        />
                      </TabsContent>
                      <TabsContent value="card" className="pt-4">
                        <SocialCard
                          url={publicUrl}
                          title={list.event_name || list.event_type_custom || ev?.label || "My Wishlist"}
                          eventLabel={ev?.label}
                          subtitle={new Date(list.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                          ownerName={user?.user_metadata?.name?.split(" ")[0] ?? user?.email?.split("@")[0]}
                          themePrimary={theme.primary}
                          themeBg={theme.bg}
                        />
                      </TabsContent>
                    </Tabs>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-6 mt-6 sm:mt-8 pt-6 sm:pt-8 border-t border-border/60">
              <Stat label="Items" value={String(items.length)} />
              <Stat label="Committed" value={String(items.filter(i => i.status === "committed").length)} />
              <Stat label="Available" value={String(items.filter(i => i.status === "open" || i.status === "partial").length)} />
            </div>
          </div>{/* end relative z-10 */}
        </div>

        {addressRequests.length > 0 && (
          <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-card shadow-card p-5 sm:p-6 transition-all">
            {/* Top decorative accent bar in Brand Wine & Gold */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-primary" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary grid place-items-center shrink-0 ring-1 ring-primary/20 shadow-sm">
                  <Gift className="h-5 w-5 text-primary" strokeWidth={1.75} />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-lg sm:text-xl font-medium text-foreground tracking-tight">
                      {addressRequests.length} Guest{addressRequests.length === 1 ? "" : "s"} Requested Your Delivery Address
                    </h3>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      Action Needed
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    They want to send physical gifts directly to your home! Review and share your address safely.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:self-center shrink-0">
                <Button
                  onClick={() => setShowAddressRequests(true)}
                  className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-xs sm:text-sm px-6 h-10 shadow-sm hover:shadow transition-all flex items-center gap-2"
                >
                  <span>Review Requests</span>
                  <span className="bg-white/20 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {addressRequests.length}
                  </span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {awaitingClosure && (
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-2xl bg-primary/10 text-primary grid place-items-center shrink-0">
                <CalendarClock className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-lg leading-tight">Your event has passed</p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {list.event_name || list.event_type_custom || ev?.label || "Your event"} was {Math.abs(days)} day{Math.abs(days) === 1 ? "" : "s"} ago. What would you like to do?
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 sm:pl-[52px]">
              <Button onClick={handleMarkComplete} className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2">
                <PartyPopper className="h-4 w-4" /> Mark event as completed
              </Button>
            </div>
          </div>
        )}

        {canConfirmGifts && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-2xl bg-amber-500/20 text-amber-700 grid place-items-center shrink-0">
                <Gift className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium text-amber-900">Confirm what you actually received</p>
                <p className="text-sm text-amber-700 mt-0.5">Mark gifts as received to finalise this event and earn <strong>1 credit</strong> toward future wishlists.</p>
              </div>
            </div>
            <Button onClick={() => setConfirmOpen(true)} className="rounded-full bg-amber-500 text-white hover:bg-amber-600 shrink-0">
              Confirm gifts received
            </Button>
          </div>
        )}

        {/* Analytics */}
        <section className="space-y-3">
          <div className="text-[11px] uppercase tracking-[0.3em] text-primary">Chapter · Analytics</div>
          <h2 className="font-display text-2xl">How your wishlist is performing</h2>
          <AnalyticsPanel wishlistId={list.id} />
        </section>

        {/* Thank-you collage — only after event passed */}
        {days < 0 && (
          <section className="space-y-3">
            <div className="text-[11px] uppercase tracking-[0.3em] text-primary">Chapter · Gratitude</div>
            <h2 className="font-display text-2xl">Thank-you collage</h2>
            <ThankYouCollage wishlistId={list.id} eventName={list.event_name || list.event_type_custom || ev?.label || "the celebration"} />
          </section>
        )}

        {/* Items */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl">Your wishes</h2>
            {items.length > 0 && (
              <p className="text-sm text-muted-foreground mt-1">
                {Math.max(0, items.filter(i => !i.already_owned).length - items.filter(i => i.status === "committed").length)} of {items.filter(i => !i.already_owned).length} still need a gifter
              </p>
            )}
          </div>
          {!isClosed && <ItemDialog wishlistId={list.id} open={open} setOpen={setOpen} onSaved={refresh} />}
        </div>

        {/* Smart prompts */}
        {!isClosed && (SMART_PROMPTS[list.event_type]?.length ?? 0) > 0 && items.length < 6 && (
          <div className="bg-accent/20 border border-border/60 rounded-2xl p-4">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Don't forget to add</div>
            <div className="flex flex-wrap gap-2">
              {SMART_PROMPTS[list.event_type].map((p) => (
                <button key={p.name} onClick={async () => {
                  try {
                    await api.post("/wish-items", { wishlist_id: list.id, name: p.name, category: p.category });
                    toast.success(`Added "${p.name}"`); refresh();
                  } catch (e: any) { toast.error(e.message); }
                }} className="text-sm rounded-full bg-card border border-border px-3.5 py-1.5 hover:border-primary/40 hover:text-primary transition">
                  + {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* AI gift assistant */}
        {!isClosed && (
          <GiftAssistant
            wishlistId={list.id}
            eventType={list.event_type}
            eventName={list.event_name || list.event_type_custom}
            existingItems={items.map(i => i.name)}
            onAdded={refresh}
          />
        )}

        {items.length === 0 ? (
          <div className="border border-dashed border-border rounded-3xl p-16 text-center bg-card">
            <Sparkles className="h-9 w-9 text-primary mx-auto mb-4" strokeWidth={1.5} />
            <h3 className="font-display text-xl mb-2">Add your first wish</h3>
            <p className="text-muted-foreground mb-5">Anything you'd love, big or small.</p>
            <Button onClick={() => setOpen(true)} className="rounded-full bg-foreground text-background hover:bg-foreground/90">
              <Plus className="mr-1 h-4 w-4" /> Add a wish
            </Button>
          </div>
        ) : (() => {
          const isItemGifted = (it: WishItem) =>
            it.status === "committed" ||
            it.status === "received" ||
            (!it.is_group_gift && it.quantity > 0 && it.quantity_committed >= it.quantity) ||
            (it.is_group_gift && !!it.group_gift_target_amount && it.group_gift_pledged_amount >= it.group_gift_target_amount);

          const giftedItems = items.filter(it => isItemGifted(it));
          const nonGiftedItems = items.filter(it => !isItemGifted(it));
          const displayItems = [...giftedItems, ...nonGiftedItems];

          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayItems.map((it) => {
                const cat = it.category ? getCategoryLabel(it.category) : null;
                const CatIcon = cat?.icon;
                const pri = it.priority ? getPriorityLabel(it.priority) : null;
                const isGifted = isItemGifted(it) && !it.already_owned;
                const isOwned = it.already_owned;
                const isFull = isGifted || isOwned;
                const progress = it.is_group_gift && it.group_gift_target_amount
                  ? Math.min(100, Math.round((it.group_gift_pledged_amount / it.group_gift_target_amount) * 100))
                  : null;
                return (
                  <div key={it.id} onClick={() => setEditingItem(it)} className={cn("group bg-card border border-border rounded-2xl overflow-hidden hover:shadow-card transition cursor-pointer flex flex-col h-full", isOwned && "opacity-60")}>
                    <div className={cn("aspect-[4/3] relative overflow-hidden flex items-center justify-center p-3", it.image_url ? "bg-transparent" : "bg-secondary/30")}>
                      {it.image_url ? (
                        <img
                          src={resolveImageUrl(it.image_url) || it.image_url}
                          alt={it.name}
                          className="h-full w-full object-contain mix-blend-multiply dark:mix-blend-normal"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            const p = e.currentTarget.parentElement?.querySelector('.img-manage-fallback');
                            if (p) (p as HTMLElement).style.display = 'grid';
                          }}
                        />
                      ) : null}
                      <div className={cn("h-full grid place-items-center text-muted-foreground/40 img-manage-fallback", it.image_url ? "hidden" : "grid")}>
                        {CatIcon ? <CatIcon className="h-12 w-12" strokeWidth={1.25} /> : <Gift className="h-12 w-12" strokeWidth={1.25} />}
                      </div>
                      {pri && !isOwned && (
                        <span className="absolute top-3 left-3 bg-card/95 backdrop-blur-md border border-border/80 rounded-full px-2.5 py-1 text-xs font-medium z-10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
                          {pri.label}
                        </span>
                      )}
                      {isOwned ? (
                        <div className="absolute inset-0 bg-foreground/30 backdrop-blur-[1px] grid place-items-center z-10">
                          <span className="bg-card rounded-full px-4 py-1.5 text-sm font-medium shadow-sm">Already sorted, thanks</span>
                        </div>
                      ) : isGifted ? (
                        <div className="absolute inset-0 bg-foreground/40 backdrop-blur-[1px] grid place-items-center z-10">
                          <span className="bg-card rounded-full px-4 py-1.5 text-sm font-medium shadow-sm">Gifted ❤️</span>
                        </div>
                      ) : null}
                    </div>
                    <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                      <h3 className="font-display text-base sm:text-lg font-medium leading-snug line-clamp-2 min-h-[2.75rem]" title={it.name}>
                        {it.name}
                      </h3>
                      <div className="mt-auto space-y-2 pt-1">
                        <div className="flex items-center justify-between text-sm">
                          {it.cost ? (
                            <span className="font-medium text-foreground">₹{Number(it.cost).toLocaleString("en-IN")}</span>
                          ) : (
                            <span className="text-muted-foreground text-xs">Price not set</span>
                          )}
                          <span className={cn("text-xs px-2 py-0.5 rounded-full shrink-0 font-medium",
                            isFull ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground")}>
                            {it.is_group_gift
                              ? `${progress}% pledged`
                              : `${it.quantity_committed}/${it.quantity}`}
                          </span>
                        </div>
                        {!!it.is_group_gift && progress !== null && (
                          <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-[hsl(351,84%,21%)] to-[hsl(39,54%,50%)] transition-all" style={{ width: `${progress}%` }} />
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-1 min-h-[28px]">
                          {it.external_link ? (
                            <a href={ensureAbsoluteUrl(it.external_link)} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium">
                              View link <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span />
                          )}
                          {!isClosed && (
                            <div className="ml-auto flex items-center gap-1">
                              <button onClick={(e) => { e.stopPropagation(); setEditingItem(it); }} className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary/60 transition" title="Edit wish">
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); setDeletingItemId(it.id); }} className="p-1.5 text-muted-foreground hover:text-destructive rounded-lg hover:bg-destructive/10 transition" title="Delete wish">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* Gifts incoming + thank-you automation */}
        <CommitmentsPanel wishlistId={list.id} />

        <SharePanel wishlistId={list.id} slug={list.slug} visibility={(list.visibility ?? "public") as any} />

        {user?.id === (list as any).user_id && (
          <CoHostsPanel wishlistId={list.id} />
        )}

      </div>

      {/* Edit item dialog */}
      <ItemDialog
        wishlistId={list.id}
        open={!!editingItem}
        setOpen={(o) => !o && setEditingItem(null)}
        onSaved={() => { setEditingItem(null); refresh(); }}
        existing={editingItem}
        hideTrigger
      />

      <DetailsDialog list={list} open={detailsOpen} setOpen={setDetailsOpen} onSaved={refresh} />

      {/* Delete item confirmation */}
      <AlertDialog open={!!deletingItemId} onOpenChange={(o) => !o && setDeletingItemId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" /> Remove this wish?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the item from your wishlist.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deletingItemId && deleteItem(deletingItemId)}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Gift confirmation dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Confirm gifts received</DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">Tick each item you actually received. Complete the full list to earn <strong>1 credit</strong>.</p>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleConfirmComplete(); }} className="space-y-4 max-h-[70vh] overflow-y-auto px-1 py-2">
            <div className="flex justify-center mb-2 gap-2">
              <button type="button" onClick={() => setConfirmed(new Set(items.filter(i => i.status === "committed").map(i => i.id)))} className="text-xs text-primary hover:underline">Select all committed</button>
              <span className="text-muted-foreground">·</span>
              <button type="button" onClick={() => setConfirmed(new Set(items.map(i => i.id)))} className="text-xs text-primary hover:underline">Select all items</button>
              <span className="text-muted-foreground">·</span>
              <button type="button" onClick={() => setConfirmed(new Set())} className="text-xs text-muted-foreground hover:underline">Clear</button>
            </div>

            {items.map(item => (
              <label key={item.id} className={cn("flex items-center gap-3 p-3 rounded-2xl border cursor-pointer transition", confirmed.has(item.id) ? "border-primary/40 bg-primary/5" : "border-border hover:bg-secondary/50")}>
                <input type="checkbox" className="accent-primary h-4 w-4 rounded shrink-0" checked={confirmed.has(item.id)}
                  onChange={e => setConfirmed(prev => { const s = new Set(prev); e.target.checked ? s.add(item.id) : s.delete(item.id); return s; })} />
                {item.image_url && (
                  <img
                    src={resolveImageUrl(item.image_url) || item.image_url}
                    alt={item.name}
                    className="h-10 w-10 rounded-lg object-cover shrink-0"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-tight">{item.name}</p>
                  {item.cost && <p className="text-xs text-muted-foreground">₹{Number(item.cost).toLocaleString("en-IN")}</p>}
                </div>
                {item.status === "committed" && <span className="text-[10px] bg-primary/15 text-primary rounded-full px-2 py-0.5 shrink-0">Committed</span>}
              </label>
            ))}

            <div className="pt-2 space-y-2">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Add a note (optional)</label>
              <Textarea value={thankNote} onChange={e => setThankNote(e.target.value)} placeholder="e.g. Received most gifts at the ceremony. A few items were gifted in cash..." rows={3} className="resize-none text-sm" />
            </div>

            <div className="pt-2 flex gap-2">
              <Button onClick={handleConfirmComplete} className="flex-1 rounded-full bg-foreground text-background hover:bg-foreground/90">
                Complete · Earn 1 credit
              </Button>
              <Button variant="outline" onClick={() => setConfirmOpen(false)} className="rounded-full">Cancel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={paymentPromptOpen} onOpenChange={setPaymentPromptOpen}>
        <AlertDialogContent className="bg-[#fdf8f2] border-[#e8d8c0]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#3d1018] text-xl font-bold flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-[#5c1220]" /> Action Required
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#5a3030] text-base pt-2">
              Someone wants to send you a cash gift but you haven't added your online payment details yet!
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel className="border-[#e8d8c0] text-[#5a3030] hover:bg-[#e8d8c0]/50 rounded-full">Later</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setPaymentPromptOpen(false);
                setDetailsOpen(true);
                setTimeout(() => {
                  const el = document.getElementById("upi");
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                    el.focus();
                  }
                }, 300);
              }}
              className="bg-[#5c1220] hover:bg-[#5c1220]/90 text-white rounded-full"
            >
              Update Now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={showAddressRequests}
        onOpenChange={(o) => {
          setShowAddressRequests(o);
          if (!o) {
            addressRequests.forEach((r) => dismissedReqIdsRef.current.add(r.id));
          }
        }}
      >
        <DialogContent className="max-w-lg rounded-3xl border border-primary/20 bg-card p-6 sm:p-8 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl flex items-center gap-2.5 text-foreground">
              <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                <Gift className="h-5 w-5" />
              </div>
              Delivery Address Requests
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground leading-relaxed">
              These guests have committed to sending you a physical gift and requested your delivery address. Granting permission will securely reveal your address only to them.
            </p>

            {/* Address preview / input */}
            {list.shipping_address && list.shipping_address.trim() ? (
              <div className="bg-primary/[0.03] p-4 rounded-2xl border border-primary/20 text-xs text-foreground space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-primary uppercase tracking-wider font-semibold flex items-center gap-1.5">
                    <MapPin className="h-3 w-3" /> Your Delivery Address to Share:
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingAddress(!isEditingAddress)}
                    className="text-xs text-primary hover:underline font-medium cursor-pointer"
                  >
                    {isEditingAddress ? "Keep current" : "Change address"}
                  </button>
                </div>
                {isEditingAddress ? (
                  <div className="pt-1 space-y-2">
                    <Textarea
                      placeholder="Enter new full delivery address..."
                      value={shippingAddressInput}
                      onChange={e => setShippingAddressInput(e.target.value)}
                      rows={2}
                      className="text-xs bg-background border-border/80 rounded-xl resize-none"
                    />
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap font-mono text-xs text-foreground/90 bg-background/80 p-2.5 rounded-xl border border-border/60">
                    {list.shipping_address}
                  </p>
                )}
              </div>
            ) : (
              <div className="bg-primary/[0.04] border border-primary/20 p-4 rounded-2xl space-y-2.5">
                <p className="text-xs font-medium text-primary flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-primary" />
                  You haven't set a delivery address yet. Please enter your address below to share it with your guests:
                </p>
                <Textarea
                  placeholder="Enter your full delivery address (House/Flat No, Street, Landmark, City, State, PIN)..."
                  value={shippingAddressInput}
                  onChange={e => setShippingAddressInput(e.target.value)}
                  rows={3}
                  className="text-xs bg-background border-border/80 focus:border-primary rounded-xl resize-none"
                />
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              {addressRequests.map(req => {
                const isDenied = req.status === "denied";
                return (
                  <div key={req.id} className={cn("p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition shadow-sm", isDenied ? "bg-muted/40 border-border/60 opacity-80" : "bg-secondary/30 border-border/80")}>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm text-foreground">{req.guest_name}</p>
                        {isDenied && (
                          <span className="text-[10px] bg-destructive/15 text-destructive font-medium px-2 py-0.5 rounded-full">
                            Declined
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{req.guest_email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!isDenied && (
                        <Button
                          onClick={() => denyAddressPermission(req.id)}
                          disabled={grantingAddressId === req.id}
                          size="sm"
                          variant="outline"
                          className="rounded-full border-border hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 text-xs h-8 px-3.5"
                        >
                          Decline
                        </Button>
                      )}
                      <Button
                        onClick={() => grantAddressPermission(req.id)}
                        disabled={grantingAddressId === req.id || (!list.shipping_address?.trim() && !shippingAddressInput.trim())}
                        size="sm"
                        className="rounded-full text-xs h-8 px-4 bg-primary text-primary-foreground hover:bg-primary/90 font-medium shadow-sm transition"
                      >
                        {grantingAddressId === req.id ? "Granting…" : isDenied ? "Grant Address" : "Grant Permission"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <SiteFooter />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-body font-semibold tracking-tight text-3xl">{value}</div>
      <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
    </div>
  );
}

function DetailsDialog({ list, open, setOpen, onSaved }:
  { list: Wishlist; open: boolean; setOpen: (v: boolean) => void; onSaved: () => void }) {
  // <input type="date"> needs exactly YYYY-MM-DD; the API returns full ISO dates.
  const toDateInput = (d?: string | null) => (d ?? "").slice(0, 10);
  const [name, setName] = useState(list.event_name ?? "");
  const [message, setMessage] = useState(list.wishmaker_message ?? "");
  const [eventDate, setEventDate] = useState(toDateInput(list.event_date));
  const [closing, setClosing] = useState(toDateInput(list.closing_date));
  const [upiId, setUpiId] = useState(list.upi_id ?? "");
  const [upiQrUrl, setUpiQrUrl] = useState(list.upi_qr_url ?? "");
  const [enableQrUpload, setEnableQrUpload] = useState(!!list.upi_qr_url);
  const [hostPhone, setHostPhone] = useState(list.host_phone ?? "");
  const [shippingAddress, setShippingAddress] = useState(list.shipping_address ?? "");
  
  // Privacy & Visibility States
  const [visibility, setVisibility] = useState<"public" | "unlisted" | "private">(list.visibility ?? (list.is_public ? "public" : "unlisted"));
  const [heroImageUrl, setHeroImageUrl] = useState<string | null>(list.hero_image_url ?? null);
  const [cityId, setCityId] = useState(list.city_id ?? "");
  const [openCity, setOpenCity] = useState(false);
  const [cities, setCities] = useState<{slug: string, name: string}[]>([]);
  const [isCustomCity, setIsCustomCity] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [currentPasscode, setCurrentPasscode] = useState("");
  const [isCurrentValid, setIsCurrentValid] = useState(false);
  const [isCurrentChecking, setIsCurrentChecking] = useState(false);
  const [currentError, setCurrentError] = useState(false);
  const [showCurrentPasscode, setShowCurrentPasscode] = useState(false);
  const [isResettingForgot, setIsResettingForgot] = useState(false);
  const [forgotNewPasscode, setForgotNewPasscode] = useState("");
  const [showForgotPasscode, setShowForgotPasscode] = useState(false);
  const [forgotSaving, setForgotSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(list.event_name ?? "");
      setMessage(list.wishmaker_message ?? (list as any).bio ?? "");
      setEventDate(toDateInput(list.event_date));
      setClosing(toDateInput(list.closing_date));
      setUpiId(list.upi_id ?? "");
      setUpiQrUrl(list.upi_qr_url ?? "");
      setEnableQrUpload(!!list.upi_qr_url);
      setHostPhone(list.host_phone ?? "");
      setShippingAddress(list.shipping_address ?? "");
      setVisibility(list.visibility ?? (list.is_public ? "public" : "unlisted"));
      setHeroImageUrl(list.hero_image_url ?? (list as any).cover_image_url ?? null);
      setCityId(list.city_id ?? "");
      setPasscode("");
      setCurrentPasscode("");
      setIsCurrentValid(false);
      setCurrentError(false);
      setIsResettingForgot(false);
      setForgotNewPasscode("");

      api.get<any[]>("/discover/cities").then((c) => setCities(c ?? [])).catch(() => {});
    }
  }, [open, list.id, list.visibility, list.is_public, list.hero_image_url, (list as any).cover_image_url, list.city_id, list.shipping_address]);

  const verifyCurrentNow = async () => {
    if (!currentPasscode || currentPasscode.length < 4) {
      setCurrentError(true);
      return;
    }
    setIsCurrentChecking(true);
    setCurrentError(false);
    try {
      const res = await api.post<{ valid: boolean }>("/passcode/verify-current", {
        wishlist_id: list.id,
        current_passcode: currentPasscode,
      });
      if (res.valid) {
        setIsCurrentValid(true);
        setCurrentError(false);
        toast.success("Current passcode verified! Enter new passcode below.");
      } else {
        setIsCurrentValid(false);
        setCurrentError(true);
      }
    } catch {
      setIsCurrentValid(false);
      setCurrentError(true);
    }
    setIsCurrentChecking(false);
  };

  const handleOwnerReset = async () => {
    if (!forgotNewPasscode || forgotNewPasscode.trim().length < 4) {
      return toast.error("New passcode must be at least 4 characters long");
    }
    setForgotSaving(true);
    try {
      await api.post("/passcode/owner-reset", {
        wishlist_id: list.id,
        new_passcode: forgotNewPasscode.trim(),
      });
      toast.success("Passcode reset successfully! Share the new passcode with your guests 🔐");
      setIsResettingForgot(false);
      setForgotNewPasscode("");
      setIsCurrentValid(false);
      setCurrentPasscode("");
      onSaved();
    } catch (e: any) {
      toast.error(e.message ?? "Could not reset passcode");
    }
    setForgotSaving(false);
  };

  const save = async () => {
    if (visibility === "private" && !list.passcode_hash && !passcode.trim()) {
      return toast.error("Please set a 4+ digit passcode for private wishlist");
    }
    if (visibility === "private" && list.passcode_hash && isCurrentValid && passcode.trim() && passcode.trim().length < 4) {
      return toast.error("New passcode must be at least 4 characters long");
    }

    const parsed = detailsSchema.safeParse({
      event_name: name || null,
      wishmaker_message: message || null,
      event_date: eventDate,
      closing_date: closing,
      upi_id: upiId || null,
      upi_qr_url: upiQrUrl || null,
      host_phone: hostPhone || null,
      visibility,
      hero_image_url: heroImageUrl || null,
      city_id: cityId || null,
      passcode: visibility === "private" && passcode.trim() ? passcode.trim() : undefined,
    });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);
    setSaving(true);
    try {
      await api.put(`/wishlists/${list.id}`, {
        event_name: parsed.data.event_name,
        wishmaker_message: parsed.data.wishmaker_message,
        event_date: parsed.data.event_date,
        closing_date: parsed.data.closing_date,
        upi_id: parsed.data.upi_id,
        upi_qr_url: parsed.data.upi_qr_url,
        host_phone: parsed.data.host_phone,
        visibility: parsed.data.visibility,
        hero_image_url: parsed.data.hero_image_url,
        cover_image_url: parsed.data.hero_image_url,
        bio: parsed.data.wishmaker_message,
        city_id: parsed.data.city_id,
        passcode: parsed.data.passcode,
        shipping_address: shippingAddress.trim() || null,
      });
      toast.success("Wishlist details saved");
      broadcastWishlistUpdate();
      setOpen(false);
      onSaved();
    } catch (e: any) {
      toast.error(e.message);
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl max-h-[88vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display text-2xl">Edit details</DialogTitle></DialogHeader>
        <form onSubmit={e => { e.preventDefault(); save(); }} className="space-y-5">
          {/* Basic Info */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="dn">Event name (Optional)</Label>
              <Input id="dn" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Akmal's 25th Birthday" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="dm">A note for your gifters</Label>
              <Textarea id="dm" rows={3} value={message} maxLength={500} onChange={(e) => setMessage(e.target.value)} className="mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="de">Event date</Label>
                <Input id="de" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} disabled className="mt-1 opacity-70" />
              </div>
              <div>
                <Label htmlFor="dc">Closing date</Label>
                <Input id="dc" type="date" value={closing} onChange={(e) => setClosing(e.target.value)} disabled className="mt-1 opacity-70" />
              </div>
            </div>
          </div>

          {/* Privacy & Visibility Section */}
          <div className="pt-3 border-t border-border space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-foreground">Who can view this list</h4>
              <p className="text-xs text-muted-foreground mt-0.5">Control who can see your wishlist and how it is shared.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Public */}
              <button
                type="button"
                onClick={() => setVisibility("public")}
                className={cn(
                  "p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between",
                  visibility === "public"
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-sm"
                    : "border-border bg-card hover:border-primary/40 hover:bg-accent/40"
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Globe className={cn("h-4 w-4", visibility === "public" ? "text-primary" : "text-muted-foreground")} />
                  <span className="font-semibold text-xs text-foreground">Public</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-tight">Indexable, anyone with the link can view.</p>
              </button>

              {/* Unlisted */}
              <button
                type="button"
                onClick={() => setVisibility("unlisted")}
                className={cn(
                  "p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between",
                  visibility === "unlisted"
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-sm"
                    : "border-border bg-card hover:border-primary/40 hover:bg-accent/40"
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  <EyeOff className={cn("h-4 w-4", visibility === "unlisted" ? "text-primary" : "text-muted-foreground")} />
                  <span className="font-semibold text-xs text-foreground">Unlisted</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-tight">Only people with the link. Hidden from search.</p>
              </button>

              {/* Private */}
              <button
                type="button"
                onClick={() => setVisibility("private")}
                className={cn(
                  "p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between",
                  visibility === "private"
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-sm"
                    : "border-border bg-card hover:border-primary/40 hover:bg-accent/40"
                )}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Lock className={cn("h-4 w-4", visibility === "private" ? "text-primary" : "text-muted-foreground")} />
                  <span className="font-semibold text-xs text-foreground">Private</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-tight">Requires a passcode to view.</p>
              </button>
            </div>

            {/* Private Passcode */}
            {visibility === "private" && (
              <div className="bg-secondary/40 border border-border rounded-2xl p-5 space-y-4 mt-2 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-3 border-b border-border/50">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                      <Lock className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        Wishlist Passcode
                        {list.passcode_hash && <span className="text-[11px] text-primary font-black tracking-[0.2em]">• • • •</span>}
                      </div>
                      <p className="text-[11px] text-muted-foreground">Required for guests to unlock and view your private list</p>
                    </div>
                  </div>
                  {list.passcode_hash && (
                    <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 font-semibold px-2.5 py-0.5 rounded-full shrink-0">
                      Passcode Active
                    </span>
                  )}
                </div>

                {/* Case 1: Owner Forgot Passcode Reset Mode */}
                {isResettingForgot ? (
                  <div className="space-y-3 p-3.5 rounded-xl bg-card border border-primary/30 animate-in fade-in duration-150 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                        <Sparkles className="h-3.5 w-3.5" /> Owner Passcode Reset
                      </div>
                      <button
                        type="button"
                        onClick={() => { setIsResettingForgot(false); setForgotNewPasscode(""); }}
                        className="text-[11px] text-muted-foreground hover:text-foreground hover:underline"
                      >
                        Back
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      You are logged in as the wishlist owner. Enter a new passcode below to directly reset it.
                    </p>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-foreground">New Passcode</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Input
                            type={showForgotPasscode ? "text" : "password"}
                            placeholder="Enter new passcode (min 4 chars)"
                            value={forgotNewPasscode}
                            onChange={e => setForgotNewPasscode(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' && !forgotSaving && forgotNewPasscode.trim().length >= 4) {
                                e.preventDefault();
                                handleOwnerReset();
                              }
                            }}
                            className="pr-10 h-10 rounded-xl bg-background text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => setShowForgotPasscode(!showForgotPasscode)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showForgotPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        <Button
                          type="button"
                          onClick={handleOwnerReset}
                          disabled={forgotSaving || forgotNewPasscode.trim().length < 4}
                          className="rounded-xl h-10 px-5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium shrink-0"
                        >
                          {forgotSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Reset & Save"}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : list.passcode_hash ? (
                  /* Case 2: Existing Passcode -> Requires Current Passcode First */
                  <div className="space-y-2.5 pt-1">
                    {!isCurrentValid ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-medium text-foreground">Current Passcode</Label>
                          {isCurrentChecking && (
                            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                              <Loader2 className="h-3 w-3 animate-spin text-primary" /> Verifying…
                            </span>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Input
                              type={showCurrentPasscode ? "text" : "password"}
                              placeholder="Enter current passcode"
                              value={currentPasscode}
                              autoComplete="new-password"
                              data-lpignore="true"
                              data-1p-ignore="true"
                              onChange={e => {
                                setCurrentPasscode(e.target.value);
                                setCurrentError(false);
                              }}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  verifyCurrentNow();
                                }
                              }}
                              className={cn(
                                "pr-10 h-10 rounded-xl bg-background text-xs transition-colors",
                                currentError ? "border-destructive/80 focus-visible:ring-destructive/30" : ""
                              )}
                            />
                            <button
                              type="button"
                              onClick={() => setShowCurrentPasscode(!showCurrentPasscode)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                              {showCurrentPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                          <Button
                            type="button"
                            onClick={verifyCurrentNow}
                            disabled={isCurrentChecking || currentPasscode.length < 4}
                            className="rounded-xl h-10 px-4 bg-foreground text-background hover:bg-foreground/90 text-xs font-medium shrink-0"
                          >
                            {isCurrentChecking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Verify"}
                          </Button>
                        </div>

                        {/* Bottom Row: Error on left, Forgot passcode on right in aligned flex */}
                        <div className="flex items-center justify-between min-h-[22px] px-0.5 pt-0.5">
                          {currentError ? (
                            <p className="text-[11px] text-destructive flex items-center gap-1 font-medium animate-in fade-in">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> Incorrect current passcode
                            </p>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">Enter current passcode to unlock change mode</span>
                          )}
                          <button
                            type="button"
                            onClick={() => { setIsResettingForgot(true); setCurrentPasscode(""); setCurrentError(false); }}
                            className="text-[11px] text-primary hover:underline font-medium ml-auto"
                          >
                            Forgot passcode?
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Current passcode is verified -> show new passcode input */
                      <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-3 py-2 rounded-xl text-xs font-medium">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Current passcode verified
                          </span>
                          <button
                            type="button"
                            onClick={() => { setIsCurrentValid(false); setCurrentPasscode(""); setPasscode(""); }}
                            className="text-[11px] text-muted-foreground hover:text-foreground hover:underline"
                          >
                            Cancel
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-foreground">New Passcode</Label>
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <Input
                                type={showPasscode ? "text" : "password"}
                                placeholder="Enter new passcode (min 4 chars)"
                                value={passcode}
                                onChange={e => setPasscode(e.target.value)}
                                className="pr-10 h-10 rounded-xl bg-background text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPasscode(!showPasscode)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                              >
                                {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                            <Button 
                              type="button" 
                              onClick={save} 
                              disabled={saving || !passcode.trim() || passcode.trim().length < 4} 
                              className="rounded-xl h-10 px-5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium shrink-0"
                            >
                              Update
                            </Button>
                          </div>
                          <p className="text-[11px] text-muted-foreground">This new passcode will immediately replace the old one.</p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Case 3: First time setting passcode (no existing passcode) */
                  <div className="space-y-1.5 pt-1">
                    <Label className="text-xs font-medium text-foreground">Create Passcode</Label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Input
                          id="wp"
                          type={showPasscode ? "text" : "password"}
                          placeholder="Set a 4+ digit passcode"
                          value={passcode}
                          onChange={e => setPasscode(e.target.value)}
                          className="pr-10 h-10 rounded-xl bg-background text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasscode(!showPasscode)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <Button 
                        type="button" 
                        onClick={save} 
                        disabled={saving || !passcode.trim() || passcode.trim().length < 4} 
                        className="rounded-xl h-10 px-5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium shrink-0"
                      >
                        Save
                      </Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">Guests must enter this passcode to unlock and view your wishlist.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Wishlist Profile & Finishing touches - ALWAYS VISIBLE for Public, Unlisted, and Private */}
          <div className="bg-secondary/40 border border-border rounded-2xl p-5 space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Wishlist Profile & Finishing touches
                  </div>
                  <p className="text-[11px] text-muted-foreground">Customize your wishlist cover photo, event location, and message</p>
                </div>
              </div>
              {visibility === "public" ? (
                <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 font-semibold px-2.5 py-0.5 rounded-full shrink-0">
                  Public Searchable
                </span>
              ) : visibility === "unlisted" ? (
                <span className="text-[10px] bg-muted text-muted-foreground border border-border font-medium px-2.5 py-0.5 rounded-full shrink-0">
                  Unlisted
                </span>
              ) : (
                <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 font-semibold px-2.5 py-0.5 rounded-full shrink-0">
                  Passcode Protected
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch">
              <div className="flex flex-col space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Cover Image</Label>
                <div className="flex-1 min-h-[170px]">
                  <ImageUpload
                    value={heroImageUrl || ""}
                    onChange={(url) => setHeroImageUrl(url)}
                    label="Upload Cover (3:2 ratio)"
                    className="h-full min-h-[170px]"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium text-foreground">Event City</Label>
                    <button
                      type="button"
                      onClick={() => setIsCustomCity(!isCustomCity)}
                      className="text-[10px] text-primary hover:underline font-medium"
                    >
                      {isCustomCity ? "Select from list" : "Other (Type manually)"}
                    </button>
                  </div>

                  {isCustomCity ? (
                    <div className="space-y-1">
                      <Input
                        placeholder="Enter your town or city name..."
                        value={cityId === "all-india" ? "" : cityId}
                        onChange={(e) => setCityId(e.target.value)}
                        className="h-10 text-xs rounded-xl"
                        autoFocus
                      />
                    </div>
                  ) : (
                    <Popover open={openCity} onOpenChange={setOpenCity}>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={openCity}
                          className="w-full h-10 justify-between rounded-xl bg-background border-border/80 text-xs font-normal shadow-none px-3 hover:bg-accent/40"
                        >
                          <span className="truncate">
                            {cityId === "all-india" || !cityId
                              ? "All India (Nationwide)"
                              : cities.find((c) => c.slug === cityId)?.name || cityId || "Select your city"}
                          </span>
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[240px] p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Search city..." value={citySearch} onValueChange={setCitySearch} className="h-9 text-xs" />
                          <CommandList className="max-h-56">
                            <CommandEmpty className="py-3 text-center text-xs text-muted-foreground px-2">
                              <p className="mb-2">No city found.</p>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                className="text-xs h-7 rounded-lg"
                                onClick={() => {
                                  setIsCustomCity(true);
                                  if (citySearch.trim()) setCityId(citySearch.trim());
                                  setOpenCity(false);
                                }}
                              >
                                Type manually
                              </Button>
                            </CommandEmpty>
                            <CommandGroup>
                              <CommandItem
                                value="All India (Nationwide)"
                                onSelect={() => {
                                  setCityId("all-india");
                                  setOpenCity(false);
                                }}
                                className="text-xs flex items-center justify-between cursor-pointer"
                              >
                                <span>All India (Nationwide)</span>
                                {(cityId === "all-india" || !cityId) && <Check className="h-3.5 w-3.5 text-primary" />}
                              </CommandItem>
                              {cities.map((c) => (
                                <CommandItem
                                  key={c.slug}
                                  value={c.name}
                                  onSelect={() => {
                                    setCityId(c.slug === cityId ? "all-india" : c.slug);
                                    setOpenCity(false);
                                  }}
                                  className="text-xs flex items-center justify-between cursor-pointer"
                                >
                                  <span>{c.name}</span>
                                  {cityId === c.slug && <Check className="h-3.5 w-3.5 text-primary" />}
                                </CommandItem>
                              ))}
                              <CommandItem
                                value="Other (Type manually)"
                                onSelect={() => {
                                  setIsCustomCity(true);
                                  setOpenCity(false);
                                }}
                                className="text-xs flex items-center justify-between cursor-pointer border-t border-border/50 text-primary font-medium"
                              >
                                <span>Other (Type manually)</span>
                              </CommandItem>
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  )}
                  <p className="text-[10px] text-muted-foreground">Helps nearby discover searchers find your list.</p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium text-foreground">Short Bio</Label>
                    <span className="text-[10px] text-muted-foreground">{message.length}/140</span>
                  </div>
                  <Textarea
                    placeholder="E.g., We're so excited to celebrate with you!"
                    rows={3}
                    maxLength={140}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="text-xs rounded-xl bg-background border-border/80 resize-none p-2.5 shadow-none focus-visible:ring-primary/20"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Direct Cash Gift / Cashpool */}
          <div className="pt-3 border-t border-border">
            <h4 className="text-sm font-medium text-foreground mb-3">Direct Cash Gift / Cashpool</h4>
            <div className="space-y-4">
              <div>
                <Label htmlFor="hp">Your Phone Number</Label>
                <Input id="hp" value={hostPhone} onChange={(e) => setHostPhone(e.target.value)} placeholder="e.g. 9876543210" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="upi">Your UPI ID</Label>
                <Input id="upi" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="e.g. number@upi" className="mt-1" />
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

          {/* Delivery / Shipping Address (Optional) */}
          <div className="pt-3 border-t border-border">
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-sm font-medium text-foreground">Delivery / Shipping Address</h4>
              <span className="text-[10px] bg-secondary text-muted-foreground font-medium px-2 py-0.5 rounded-full">Optional</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Where should guests send physical gifts (e.g. from Amazon, Flipkart)? Only committed gifters receive this address.
            </p>
            <Textarea
              placeholder="Enter your delivery address (House/Flat No, Street, Landmark, City, State, PIN)..."
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              rows={3}
              className="text-xs rounded-xl bg-background border-border/80 resize-none p-2.5 shadow-none"
            />
            <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
              Safe & Protected: Strangers on public feeds will never see your address.
            </p>
          </div>

          <p className="text-xs text-muted-foreground mt-1">Note: Event dates cannot be changed after creation.</p>
          <Button type="submit" disabled={saving} className="w-full rounded-full bg-foreground text-background hover:bg-foreground/90 transition duration-300">
            <Save className="mr-1 h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ItemDialog({ wishlistId, open, setOpen, onSaved, existing, hideTrigger }:
  { wishlistId: string; open: boolean; setOpen: (v: boolean) => void; onSaved: () => void; existing?: WishItem | null; hideTrigger?: boolean }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("");
  const [description, setDescription] = useState("");
  const [story, setStory] = useState("");
  const [link, setLink] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [cost, setCost] = useState<string>("");
  const [priority, setPriority] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [groupGift, setGroupGift] = useState(false);
  const [target, setTarget] = useState<string>("");
  const [alreadyOwned, setAlreadyOwned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [linkFetchFailed, setLinkFetchFailed] = useState(false);
  const [linkPreviewData, setLinkPreviewData] = useState<any>(null);
  const [hadManualEditsKept, setHadManualEditsKept] = useState(false);
  const lastFetchedUrlRef = useRef<string>("");

  // Track if user manually entered or edited fields
  const userEditedNameRef = useRef(false);
  const userEditedImageRef = useRef(false);
  const userEditedCostRef = useRef(false);
  const userEditedDescRef = useRef(false);

  // Keep references to latest state values to avoid stale closures in async preview fetch
  const nameRef = useRef(name);
  nameRef.current = name;
  const imageRef = useRef(image);
  imageRef.current = image;
  const costRef = useRef(cost);
  costRef.current = cost;
  const descRef = useRef(description);
  descRef.current = description;

  const triggerFetchPreview = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed || !isValidWebUrl(trimmed)) return;
    if (lastFetchedUrlRef.current === trimmed) return;
    lastFetchedUrlRef.current = trimmed;

    setPreviewLoading(true);
    setLinkFetchFailed(false);
    try {
      const data = await api.post<any>("/link-preview", { url: trimmed });
      if (data && !data.error && (data.title || data.image || data.price != null)) {
        setLinkPreviewData(data);
        if (data.clean_url) {
          lastFetchedUrlRef.current = data.clean_url;
          setLink(data.clean_url);
        }

        let manualKept = false;

        // Title: only overwrite if name is empty and user hasn't typed a custom title
        const isGenericTitle = /^(amazon(\.in|\.com)?|flipkart(\.com)?|myntra|ajio|nykaa)$/i.test((data.title || "").trim());
        if (data.title && !isGenericTitle) {
          const currentName = nameRef.current.trim();
          if (!currentName && !userEditedNameRef.current) {
            setName(data.title);
          } else if (currentName && currentName !== data.title.trim()) {
            manualKept = true;
          }
        }

        // Image: only overwrite if image is empty and user hasn't set one
        if (data.image) {
          const currentImage = imageRef.current;
          if (!currentImage && !userEditedImageRef.current) {
            setImage(data.image);
          } else if (currentImage && currentImage !== data.image) {
            manualKept = true;
          }
        }

        // Price: only overwrite if cost is empty and user hasn't typed one
        if (data.price != null) {
          const currentCost = costRef.current.trim();
          if (!currentCost && !userEditedCostRef.current) {
            setCost(String(data.price));
          } else if (currentCost && currentCost !== String(data.price)) {
            manualKept = true;
          }
        } else if ((data.image || data.title) && !costRef.current.trim()) {
          toast.info("Product details fetched! Please verify or enter the price.");
        }

        // Notes suggestion / description
        if (data.notes_suggestion) {
          const currentDesc = descRef.current.trim();
          if (!currentDesc && !userEditedDescRef.current) {
            setDescription(data.notes_suggestion);
          }
        }

        setHadManualEditsKept(manualKept);
        if (manualKept) {
          toast.success("Product details fetched! Preserved your manual details.");
        }
        setLinkFetchFailed(false);
      } else {
        setLinkFetchFailed(true);
      }
    } catch {
      setLinkFetchFailed(true);
    } finally {
      setPreviewLoading(false);
    }
  };

  const applyFetchedDetails = () => {
    if (!linkPreviewData) return;
    if (linkPreviewData.title && !/^(amazon(\.in|\.com)?|flipkart(\.com)?|myntra|ajio|nykaa)$/i.test(linkPreviewData.title.trim())) {
      setName(linkPreviewData.title);
      userEditedNameRef.current = false;
    }
    if (linkPreviewData.image) {
      setImage(linkPreviewData.image);
      userEditedImageRef.current = false;
    }
    if (linkPreviewData.price != null) {
      setCost(String(linkPreviewData.price));
      userEditedCostRef.current = false;
    }
    if (linkPreviewData.notes_suggestion) {
      setDescription(linkPreviewData.notes_suggestion);
      userEditedDescRef.current = false;
    }
    setHadManualEditsKept(false);
    toast.success("Applied link details!");
  };

  // Auto-fetch link preview when a URL is typed
  useEffect(() => {
    const trimmed = link.trim();
    if (!trimmed || !isValidWebUrl(trimmed)) {
      setLinkFetchFailed(false);
      return;
    }
    if (trimmed === lastFetchedUrlRef.current) return;
    const t = setTimeout(() => {
      triggerFetchPreview(trimmed);
    }, 400);
    return () => clearTimeout(t);
  }, [link]);

  useEffect(() => {
    if (open) {
      const existingCleanLink = existing?.external_link ? cleanProductUrl(existing.external_link) : "";
      setName(existing?.name ?? "");
      setCategory(existing?.category ?? "");
      setDescription(existing?.description ?? "");
      setStory(existing?.item_story ?? "");
      setLink(existingCleanLink);
      setImage(existing?.image_url ?? null);
      setCost(existing?.cost != null ? String(existing.cost) : "");
      setPriority(existing?.priority ?? "");
      setQuantity(existing?.quantity ?? 1);
      setGroupGift(!!existing?.is_group_gift); // DB returns 0/1 (number) — coerce to boolean
      setTarget(existing?.group_gift_target_amount != null ? String(existing.group_gift_target_amount) : "");
      setAlreadyOwned(!!existing?.already_owned); // DB returns 0/1 (number) — coerce to boolean
      setLinkPreviewData(existing?.link_preview_data ?? null);
      setLinkFetchFailed(false);
      setHadManualEditsKept(false);

      // CRITICAL: Prevent auto-fetch on modal open for existing items!
      lastFetchedUrlRef.current = existingCleanLink.trim();

      // Flag whether fields already have existing values
      userEditedNameRef.current = Boolean(existing?.name?.trim());
      userEditedImageRef.current = Boolean(existing?.image_url);
      userEditedCostRef.current = existing?.cost != null;
      userEditedDescRef.current = Boolean(existing?.description?.trim());
    } else {
      lastFetchedUrlRef.current = "";
      userEditedNameRef.current = false;
      userEditedImageRef.current = false;
      userEditedCostRef.current = false;
      userEditedDescRef.current = false;
      setHadManualEditsKept(false);
      setLinkPreviewData(null);
    }
  }, [open, existing]);

  const platform = detectPlatform(link);

  const onSubmit = async () => {
    // Accept links pasted without a scheme (e.g. "amazon.in/...") — clean and prepend https://.
    const trimmedLink = cleanProductUrl(link.trim());
    const normLink = trimmedLink
      ? (/^https?:\/\//i.test(trimmedLink) ? trimmedLink : `https://${trimmedLink}`)
      : "";
    // Guard quantity against an empty/0 field.
    const qty = Number.isFinite(quantity) && quantity >= 1 ? Math.floor(quantity) : 1;
    const parsed = itemSchema.safeParse({
      name, category: category || undefined, description, item_story: story,
      external_link: normLink, image_url: image,
      cost: cost ? Number(cost) : null, priority: (priority as any) || null, quantity: qty,
      is_group_gift: groupGift, group_gift_target_amount: target ? Number(target) : null,
      already_owned: alreadyOwned,
    });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);
    if (groupGift && (!cost || Number(cost) <= 0)) return toast.error("Add a cost. Group gifts need a target amount.");
    setSaving(true);
    const payload = {
      wishlist_id: wishlistId,
      name: parsed.data.name,
      category: parsed.data.category ?? null,
      description: parsed.data.description ?? null,
      item_story: parsed.data.item_story || null,
      external_link: parsed.data.external_link || null,
      external_platform: platform,
      image_url: parsed.data.image_url || null,
      cost: parsed.data.cost ?? null,
      priority: parsed.data.priority ?? null,
      quantity: parsed.data.quantity,
      is_group_gift: parsed.data.is_group_gift,
      group_gift_target_amount: parsed.data.group_gift_target_amount ?? null,
      already_owned: parsed.data.already_owned,
      // Omit when null so editing an item doesn't wipe its stored preview.
      link_preview_data: linkPreviewData ?? undefined,
    };
    try {
      if (existing) {
        await api.put(`/wish-items/${existing.id}`, payload);
      } else {
        await api.post("/wish-items", payload);
      }
      toast.success(existing ? "Wish updated" : "Wish added");
      setOpen(false); onSaved();
    } catch (e: any) { toast.error(e.message); }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!hideTrigger && (
        <DialogTrigger asChild>
          <Button className="rounded-full bg-foreground text-background hover:bg-foreground/90"><Plus className="mr-1 h-4 w-4" /> Add a wish</Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-lg max-h-[85dvh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]">
        <DialogHeader><DialogTitle className="font-display text-2xl">{existing ? "Edit wish" : "Add a wish"}</DialogTitle></DialogHeader>
        <form onSubmit={e => { e.preventDefault(); onSubmit(); }} className="space-y-4">
          <div>
            <Label htmlFor="name">Item name *</Label>
            <Input 
              id="name" 
              required 
              value={name} 
              onChange={e => {
                setName(e.target.value);
                userEditedNameRef.current = Boolean(e.target.value.trim());
              }} 
              placeholder="Linen blazer" 
            />
          </div>
          <div>
            <Label>Image</Label>
            <ImageUpload 
              value={image} 
              onChange={val => {
                setImage(val);
                userEditedImageRef.current = Boolean(val);
              }} 
            />
            {!image && (
              <>
                <div className="flex items-center gap-2 mt-3">
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">or image url</span>
                  <div className="flex-1 h-px bg-border" />
                </div>
                <Input 
                  className="mt-3" 
                  placeholder="https://example.com/image.jpg" 
                  value={image || ''} 
                  onChange={e => {
                    setImage(e.target.value);
                    userEditedImageRef.current = Boolean(e.target.value.trim());
                  }} 
                />
              </>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue placeholder="Pick one" /></SelectTrigger>
                <SelectContent>
                  {ITEM_CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {category && !existing && (
            <ProductRecommendations
              category={category}
              limit={6}
              title="Pick from curated suggestions"
              onPick={(p: AffiliateProduct) => {
                if (!name) setName(p.title);
                if (!link) setLink(p.affiliate_url);
                if (!image && p.image_url) setImage(p.image_url);
                if (!cost && p.price != null) setCost(String(p.price));
                toast.success(`Added "${p.title}" details`);
              }}
              compact
              hideIfEmpty
              className="rounded-xl border border-border bg-accent/20 p-3"
            />
          )}
          <div>
            <Label htmlFor="link">Product link <span className="text-muted-foreground font-normal">(optional)</span></Label>
            {(() => {
              const isInvalid = link.trim().length > 0 && !isValidWebUrl(link.trim());
              return (
                <>
                  <Input 
                    id="link" 
                    value={link} 
                    onChange={e => {
                      setLink(e.target.value);
                      setLinkFetchFailed(false);
                    }} 
                    onPaste={e => {
                      const pasted = e.clipboardData.getData("text");
                      if (pasted && isValidWebUrl(pasted.trim())) {
                        triggerFetchPreview(pasted.trim());
                      }
                    }}
                    onBlur={() => {
                      if (link.trim() && isValidWebUrl(link.trim())) {
                        triggerFetchPreview(link.trim());
                      }
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && link.trim() && isValidWebUrl(link.trim())) {
                        e.preventDefault();
                        triggerFetchPreview(link.trim());
                      }
                    }}
                    placeholder="e.g. amazon.in/dp/... or https://..."
                    className={cn(
                      "mt-1 transition-colors",
                      (isInvalid || linkFetchFailed) ? "border-destructive focus-visible:ring-destructive/30" : ""
                    )}
                  />
                  {isInvalid && (
                    <p className="text-xs text-destructive mt-1.5 flex items-center gap-1.5 animate-in fade-in duration-200">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" /> Please enter a valid web link (e.g. amazon.in or https://...)
                    </p>
                  )}
                  {!isInvalid && previewLoading && (
                    <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5 animate-in fade-in duration-200">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary shrink-0" /> Fetching product details…
                    </p>
                  )}
                  {!isInvalid && !previewLoading && platform && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1.5 flex items-center gap-1.5 animate-in fade-in duration-200">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Detected: {platform}
                    </p>
                  )}
                  {!isInvalid && !previewLoading && linkPreviewData && !linkPreviewData.image && linkPreviewData.price == null && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1.5 animate-in fade-in duration-200">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" /> Store security prevented fetching photo & price — name added, please add image & price manually!
                    </p>
                  )}
                  {!isInvalid && !previewLoading && linkFetchFailed && (
                    <p className="text-xs text-destructive mt-1.5 flex items-center gap-1.5 animate-in fade-in duration-200">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" /> This link is not a product page or has no product details — you can enter the name & price manually below!
                    </p>
                  )}
                  {hadManualEditsKept && linkPreviewData && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-accent/40 border border-border rounded-xl p-2.5 mt-2 animate-in fade-in duration-200">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        <span>Link details fetched! Kept your manual details.</span>
                      </div>
                      <button
                        type="button"
                        onClick={applyFetchedDetails}
                        className="text-primary hover:underline font-semibold shrink-0 text-left sm:text-right cursor-pointer"
                      >
                        Overwrite with link details
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cost">Approximate price (₹)</Label>
              <Input 
                id="cost" 
                required={groupGift} 
                type="number" 
                min={0} 
                value={cost} 
                onChange={e => {
                  setCost(e.target.value);
                  userEditedCostRef.current = Boolean(e.target.value.trim());
                }} 
              />
            </div>
            <div>
              <Label htmlFor="qty">Quantity</Label>
              <Input id="qty" type="number" min={1} max={99} value={quantity} onChange={e => setQuantity(Number(e.target.value))} />
            </div>
          </div>
          <div className="flex items-center justify-between bg-accent/30 rounded-xl p-3">
            <div>
              <Label htmlFor="gg" className="text-sm">Cash pool (group gift)</Label>
              <p className="text-xs text-muted-foreground">Friends pool money toward a target</p>
            </div>
            <Switch id="gg" checked={groupGift} onCheckedChange={setGroupGift} />
          </div>
          {groupGift && (
            <div>
              <Label htmlFor="tgt">Target amount (₹)</Label>
              <Input id="tgt" required={groupGift} type="number" min={0} value={target} onChange={e => setTarget(e.target.value)} />
            </div>
          )}
          <div>
            <Label htmlFor="story">Why I want this (optional)</Label>
            <Textarea id="story" value={story} onChange={e => setStory(e.target.value)} rows={2} maxLength={500}
              placeholder="A short story shown to your gifters." />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label htmlFor="desc">Notes for gifter <span className="text-muted-foreground font-normal">(size, colour, variant…)</span></Label>
              {description && (
                <button
                  type="button"
                  onClick={() => {
                    setDescription("");
                    userEditedDescRef.current = false;
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground transition underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <Textarea 
              id="desc" 
              value={description} 
              onChange={e => {
                setDescription(e.target.value);
                userEditedDescRef.current = Boolean(e.target.value.trim());
              }} 
              rows={2} 
              maxLength={500}
              placeholder="Shown to gifters — e.g. Size M, navy blue, the 256GB version." 
            />
            {linkPreviewData?.specs && Object.keys(linkPreviewData.specs).length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[11px] text-muted-foreground font-medium">Detected specs:</span>
                {Object.entries(linkPreviewData.specs).map(([k, v]) => {
                  const tagText = `${k}: ${v}`;
                  const isIncluded = description.toLowerCase().includes(String(v).toLowerCase());
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        if (isIncluded) return;
                        setDescription(prev => prev.trim() ? `${prev.trim()} | ${tagText}` : tagText);
                        userEditedDescRef.current = true;
                      }}
                      className={cn(
                        "text-xs px-2.5 py-0.5 rounded-full border transition cursor-pointer",
                        isIncluded
                          ? "bg-primary/10 border-primary/30 text-primary font-medium cursor-default"
                          : "bg-secondary/60 hover:bg-secondary border-border text-foreground hover:border-foreground/30"
                      )}
                    >
                      {isIncluded ? `✓ ${v}` : `+ ${k}: ${v}`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between bg-secondary/40 rounded-xl p-3">
            <div>
              <Label htmlFor="ao" className="text-sm">Already own this</Label>
              <p className="text-xs text-muted-foreground">Greys it out so no one gifts a duplicate</p>
            </div>
            <Switch id="ao" checked={alreadyOwned} onCheckedChange={setAlreadyOwned} />
          </div>
          <Button type="submit" className={cn("w-full rounded-full bg-foreground text-background hover:bg-foreground/90 transition duration-300", !name.trim() ? "opacity-50 grayscale cursor-not-allowed hover:bg-foreground" : "")}>
            {saving ? "Saving…" : existing ? "Save changes" : "Add to my list"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
