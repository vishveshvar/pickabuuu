import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import { api, BASE_URL } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { shareOrCopy } from "@/lib/share";
import { broadcastWishlistUpdate } from "@/lib/events";
import { Seo } from "@/components/Seo";
import { Skeleton } from "@/components/ui/skeleton";
import { PublicWishlistSkeleton } from "@/components/Skeletons";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QRCodeSVG } from "qrcode.react";
import { SocialShareButtons } from "@/components/SocialShareButtons";
import { SocialCard } from "@/components/SocialCard";
import { getEventLabel, getCategoryLabel, getPriorityLabel, getEventTheme } from "@/lib/constants";
import { getEventBanner, resolveCoverUrl, resolveImageUrl } from "@/lib/eventBanners";
import { toast } from "sonner";
import { Calendar, Clock, ExternalLink, Gift, LogIn, Share2, Check, Users, Search, Flag, ArrowLeft, AlertTriangle, X, Lock, Globe, Eye, EyeOff, Copy, MapPin, Heart } from "lucide-react";
import { z } from "zod";
import { cn } from "@/lib/utils";
import confetti from "canvas-confetti";
import { ReportDialog } from "@/components/ReportDialog";

const LOCAL_COMMITS_KEY = "pickabuuu_local_commits";
export function getLocalCommits() {
  try { return JSON.parse(localStorage.getItem(LOCAL_COMMITS_KEY) || "[]"); }
  catch { return []; }
}
export function addLocalCommit(itemId: string, cancelToken: string, status: 'pending' | 'completed' = 'completed') {
  const current = getLocalCommits();
  const next = [...current.filter((c: any) => c.itemId !== itemId), { itemId, cancelToken, status }];
  localStorage.setItem(LOCAL_COMMITS_KEY, JSON.stringify(next));
}

import { Countdown } from "@/components/Countdown";
import { CheerBoard } from "@/components/CheerBoard";
import { ProductRecommendations } from "@/components/ProductRecommendations";
import { SiteFooter } from "@/components/SiteFooter";

const ensureAbsoluteUrl = (url?: string | null) => {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

// Fallback for items with no product link — sends the gifter to a web search so
// they can still find where to buy it.
const productSearchUrl = (name: string) =>
  `https://www.google.com/search?q=${encodeURIComponent(`${name} buy online`)}`;

const commitSchema = z.object({
  gifter_name: z.string().trim().min(1, "Please enter your name").max(100, "Name is too long"),
  gifter_email: z.string().trim().email("Please enter a valid email address").max(255, "Email is too long"),
  gifter_phone: z.string().trim().min(6, "Please enter a valid phone number").max(20, "Please enter a valid phone number"),
  gifter_city: z.string().trim().max(100, "City name is too long").optional(),
  pledge_amount: z.number({ invalid_type_error: "Enter a pledge amount" }).positive("Enter an amount greater than ₹0").optional().nullable(),
  reveal_name: z.boolean(),
  wants_suggestions: z.boolean(),
  gift_message: z.string().trim().max(500, "Message is too long (max 500 characters)").optional(),
});

interface Wishlist {
  id: string; slug: string; event_type: string; event_type_custom: string | null; event_name: string | null;
  event_date: string; closing_date: string; status: string; wishmaker_message: string | null;
  visibility?: "public" | "unlisted" | "private";
  display_name?: string | null;
  hero_image_url?: string | null;
  cover_image_url?: string | null;
  bio?: string | null;
  view_count?: number;
  share_count?: number;
  user_id?: string;
  owner_name?: string | null;
  owner_photo_url?: string | null;
  upi_id?: string | null;
  upi_qr_url?: string | null;
  host_phone?: string | null;
  shipping_address?: string | null;
  address_visibility?: "hidden" | "on_request" | "auto_share" | null;
  has_shipping_address?: boolean;
}
interface WishItem {
  id: string; name: string; category: string | null; description: string | null;
  image_url: string | null; external_link: string | null; cost: number | null;
  priority: any; quantity: number; quantity_committed: number;
  is_group_gift: boolean; group_gift_target_amount: number | null; group_gift_pledged_amount: number;
  status: string; already_owned: boolean; item_story: string | null; external_platform: string | null;
  reserved_until: string | null; reserved_by: string | null;
}
interface PublicCommitment {
  id: string; wish_item_id: string; display_name: string; reveal_name: boolean;
  pledge_amount: number | null; quantity_committed: number;
}

export default function PublicWishlist() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [list, setList] = useState<Wishlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<WishItem[]>([]);
  const [commits, setCommits] = useState<PublicCommitment[]>([]);
  const [localCommits, setLocalCommits] = useState<{itemId: string, cancelToken: string, status?: 'pending' | 'completed'}[]>([]);
  const [active, setActive] = useState<WishItem | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [needsPasscode, setNeedsPasscode] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [lockedUntil, setLockedUntil] = useState<Date | null>(null);
  const [now, setNow] = useState(Date.now());
  const [verifying, setVerifying] = useState(false);
  const [cancelPendingToken, setCancelPendingToken] = useState<string | null>(null);
  const [guestAddressStatus, setGuestAddressStatus] = useState<"none" | "requested" | "granted" | "denied" | "hidden">("none");
  const [grantedAddress, setGrantedAddress] = useState<string | null>(null);
  const [requestingAddress, setRequestingAddress] = useState(false);

  const isOwner = user?.id === list?.user_id;

  const checkAddressStatus = useCallback(async () => {
    if (!slug) return;
    const urlParams = new URLSearchParams(window.location.search);
    const emailParam = urlParams.get("email");
    if (emailParam) {
      localStorage.setItem("pickabuuu_guest_email", emailParam);
    }
    const currentEmail = user?.email || localStorage.getItem("pickabuuu_guest_email") || emailParam;
    if (!currentEmail) return;

    try {
      const res = await api.get<{ status: "none" | "requested" | "granted" | "denied" | "hidden"; shipping_address?: string }>(
        `/wishlists/slug/${slug}/address-status?email=${encodeURIComponent(currentEmail.trim())}`
      );
      if (res?.status) {
        setGuestAddressStatus(res.status);
        if (res.shipping_address) {
          setGrantedAddress(res.shipping_address);
        } else {
          setGrantedAddress(null);
        }
      }
    } catch {
      // ignore
    }
  }, [slug, user?.email]);

  const handleRequestAddress = async (guestEmailOverride?: string, guestNameOverride?: string) => {
    if (!slug) return;
    const guestEmail = guestEmailOverride || user?.email || localStorage.getItem("pickabuuu_guest_email");
    const guestName = guestNameOverride || user?.user_metadata?.name || localStorage.getItem("pickabuuu_guest_name") || "Gifter";

    if (!guestEmail) {
      toast.error("Please enter your email to request the host delivery address.");
      return;
    }

    if (guestEmailOverride) {
      localStorage.setItem("pickabuuu_guest_email", guestEmailOverride);
    }

    try {
      setRequestingAddress(true);
      await api.post(`/wishlists/slug/${slug}/request-address`, {
        email: guestEmail,
        name: guestName,
      });
      setGuestAddressStatus("requested");
      toast.success("Delivery address requested from host!");
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to request address");
    } finally {
      setRequestingAddress(false);
    }
  };

  const [reportingWishlist, setReportingWishlist] = useState(false);
  const flagWishlist = async (reason: string) => {
    if (!list) return;
    try {
      await api.post(`/wishlists/${list.slug}/flag`, { reason });
      toast.success("Wishlist reported to moderators.");
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to flag wishlist");
    }
  };

  const sessionKey = slug ? `pc:${slug}` : "";
  const deviceKey = "pickabuuu:device";
  const getDeviceId = () => {
    let d = localStorage.getItem(deviceKey);
    if (!d) { d = crypto.randomUUID(); localStorage.setItem(deviceKey, d); }
    return d;
  };

  // tick for lockout countdown
  useEffect(() => {
    if (!lockedUntil) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [lockedUntil]);

  const loadCommits = async (wid: string) => {
    try {
      const data = await api.get<PublicCommitment[]>(`/commitments/public/${wid}`);
      setCommits(data ?? []);
    } catch { /* ignore */ }
  };

  const tryShareToken = async (token: string): Promise<boolean> => {
    try {
      const data = await api.get<{ wishlist: Wishlist; items: WishItem[] }>(`/tokens/resolve/${token}`);
      if (!data?.wishlist) return false;
      setList(data.wishlist);
      setItems(data.items ?? []);
      setNeedsPasscode(false);
      await loadCommits(data.wishlist.id);
      if (sessionKey) sessionStorage.setItem(sessionKey + ":token", token);
      return true;
    } catch {
      return false;
    }
  };

  const handleCancelPending = (token: string) => {
    setCancelPendingToken(token);
  };

  const confirmCancelPending = async () => {
    if (!cancelPendingToken) return;
    try {
      await api.post("/commitments/cancel", { token: cancelPendingToken });
      const current = getLocalCommits();
      const updated = current.filter((c: any) => c.cancelToken !== cancelPendingToken);
      localStorage.setItem("pickabuuu_local_commits", JSON.stringify(updated));
      setLocalCommits(updated);
      setCancelPendingToken(null);
      await refresh();
      toast.success("Gift cancelled.");
    } catch (err: any) {
      // If it's already cancelled (404), just remove it locally
      if (err.message?.includes("no longer exists") || err.message?.includes("404")) {
        const current = getLocalCommits();
        const updated = current.filter((c: any) => c.cancelToken !== cancelPendingToken);
        localStorage.setItem("pickabuuu_local_commits", JSON.stringify(updated));
        setLocalCommits(updated);
        setCancelPendingToken(null);
        await refresh();
        toast.success("Gift cancelled.");
      } else {
        toast.error(err.response?.data?.error || err.message || "Failed to cancel gift");
      }
    }
  };

  const refresh = async (passcodeOverride?: string, isBackground = false) => {
    if (!slug) return;

    // Try direct read (public + unlisted + private owner)
    try {
      const data = await api.get<{ wishlist: Wishlist; items: WishItem[] }>(`/wishlists/slug/${slug}`);
      if (data?.wishlist) {
        setList(data.wishlist);
        setItems(data.items ?? []);
        setNeedsPasscode(false);
        await loadCommits(data.wishlist.id);
        // Clean up any stale local commits where the item is now open with 0 commitments
        const currentLocals = getLocalCommits();
        const validLocals = currentLocals.filter((c: any) => {
          const it = data.items?.find(i => i.id === c.itemId);
          if (it && it.status === 'open' && (it.quantity_committed || 0) === 0 && !it.already_owned) {
            return false;
          }
          return true;
        });
        if (validLocals.length !== currentLocals.length) {
          localStorage.setItem("pickabuuu_local_commits", JSON.stringify(validLocals));
        }
        setLocalCommits(validLocals);
        setLoading(false);
        checkAddressStatus();
        return;
      }
    } catch (e: any) {
      setLoading(false);
      const msg = (e.message ?? "").toLowerCase();
      if (e.status === 410 || msg.includes("permanently removed") || msg.includes("deleted")) {
        setIsDeleted(true);
        return;
      }
      if (msg.includes("not found") || msg.includes("invalid")) { setNotFound(true); return; }
      if (msg.includes("login required")) {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      // 403 "private" or network errors fall through to token/passcode
    }

    // Private: try share token from URL hash (#t=…) or session storage
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const tokenFromUrl = hash.get("t");
    const storedToken = sessionKey ? sessionStorage.getItem(sessionKey + ":token") : null;
    const tokenToTry = tokenFromUrl || storedToken;
    if (tokenToTry && await tryShareToken(tokenToTry)) {
      setLoading(false);
      checkAddressStatus();
      if (tokenFromUrl) history.replaceState(null, "", window.location.pathname);
      return;
    }

    // Try passcode (override supplied, or previously stored)
    const stored = passcodeOverride ?? (sessionKey ? sessionStorage.getItem(sessionKey) ?? "" : "");
    if (!stored) { setNeedsPasscode(true); setLoading(false); return; }

    if (!isBackground) setVerifying(true);
    try {
      const data = await api.post<{ wishlist: Wishlist; items: WishItem[] }>("/passcode/verify", {
        slug, passcode: stored, device_id: getDeviceId(),
      });
      setVerifying(false);
      if (sessionKey) sessionStorage.setItem(sessionKey, stored);
      setList(data.wishlist);
      setItems(data.items ?? []);
      setNeedsPasscode(false);
      setPasscodeError(null);
      setAttemptsLeft(null);
      setLockedUntil(null);
      await loadCommits(data.wishlist.id);
      setLoading(false);
      checkAddressStatus();
    } catch (e: any) {
      setVerifying(false);
      setLoading(false);
      if (sessionKey) sessionStorage.removeItem(sessionKey);
      const msg = (e.message ?? "").toLowerCase();
      if (msg.includes("not found")) { setNotFound(true); return; }
      if (msg.includes("too many") || msg.includes("locked")) {
        setLockedUntil(new Date(Date.now() + 5 * 60 * 1000));
        setPasscodeError("Too many tries. Try again later.");
      } else {
        setPasscodeError("Wrong passcode. Try again.");
      }
      setNeedsPasscode(true);
    }
  };

  useEffect(() => { 
    refresh(); 
    setLocalCommits(getLocalCommits());

    // Poll every 10 seconds to instantly catch if the user's access is revoked (e.g., blocked)
    const interval = setInterval(() => {
      if (!active) {
        refresh(undefined, true);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [slug, active]); // eslint-disable-line

  // Real-time public topic stream for guest notifications (thank-you notes, rejections, item updates)
  useEffect(() => {
    if (!slug) return;
    const topicUrl = `${BASE_URL}/notifications/stream/topic/wishlist_${encodeURIComponent(slug)}`;
    let es: EventSource | null = null;
    try {
      es = new EventSource(topicUrl);
      es.addEventListener("thank_you", (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          const guestEmail = localStorage.getItem("pickabuuu_guest_email");
          const locals = getLocalCommits();
          const isMyCommit = 
            (guestEmail && data.gifterEmail && guestEmail.toLowerCase().trim() === data.gifterEmail.toLowerCase().trim()) ||
            (user?.email && data.gifterEmail && user.email.toLowerCase().trim() === data.gifterEmail.toLowerCase().trim()) ||
            locals.some((c: any) => c.itemId === data.itemId);

          if (isMyCommit) {
            toast(
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex-shrink-0 h-7 w-7 rounded-full bg-rose-500/10 text-rose-500 grid place-items-center">
                  <Heart className="h-3.5 w-3.5 fill-rose-500" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-foreground leading-snug">
                    {data.ownerName || "The host"} sent you a thank-you note! 💌
                  </div>
                  {data.message && (
                    <div className="text-xs text-muted-foreground italic mt-1 bg-secondary/40 p-2 rounded-lg border border-border/40">
                      "{data.message}"
                    </div>
                  )}
                </div>
              </div>,
              { id: `topic-thank-you-${data.commitmentId || Date.now()}`, duration: 10000 }
            );
          }
        } catch {}
      });

      es.addEventListener("commitment_rejected", (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          const guestEmail = localStorage.getItem("pickabuuu_guest_email");
          const locals = getLocalCommits();
          const isMyCommit = 
            (guestEmail && data.gifterEmail && guestEmail.toLowerCase().trim() === data.gifterEmail.toLowerCase().trim()) ||
            (user?.email && data.gifterEmail && user.email.toLowerCase().trim() === data.gifterEmail.toLowerCase().trim()) ||
            locals.some((c: any) => c.itemId === data.itemId);

          if (isMyCommit) {
            toast(
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex-shrink-0 h-7 w-7 rounded-full bg-amber-500/10 text-amber-600 grid place-items-center">
                  <AlertTriangle className="h-3.5 w-3.5" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-foreground leading-snug">
                    Gift commitment declined
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Your gift commitment for "{data.itemName || "the gift"}" was declined by the host.
                  </div>
                </div>
              </div>,
              { id: `topic-rejected-${data.commitmentId || Date.now()}`, duration: 8000 }
            );
            const updated = locals.filter((c: any) => c.itemId !== data.itemId);
            localStorage.setItem(LOCAL_COMMITS_KEY, JSON.stringify(updated));
            setLocalCommits(updated);
          }
          refresh(undefined, true);
        } catch {}
      });

      es.addEventListener("item_received", (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          const guestEmail = localStorage.getItem("pickabuuu_guest_email");
          const locals = getLocalCommits();
          const isMyCommit = 
            (guestEmail && data.gifterEmail && guestEmail.toLowerCase().trim() === data.gifterEmail.toLowerCase().trim()) ||
            (user?.email && data.gifterEmail && user.email.toLowerCase().trim() === data.gifterEmail.toLowerCase().trim()) ||
            locals.some((c: any) => c.itemId === data.itemId);

          if (isMyCommit) {
            toast(
              <div className="flex items-start gap-2.5 select-none">
                <span className="mt-0.5 flex-shrink-0 h-7 w-7 rounded-full bg-emerald-500/10 text-emerald-600 grid place-items-center">
                  <Gift className="h-3.5 w-3.5" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-foreground leading-snug">
                    {data.ownerName || "The host"} received your gift! 🎁
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Your gift "{data.itemName || "the gift"}" was marked as received.
                  </div>
                </div>
              </div>,
              { id: `topic-received-${data.commitmentId || data.itemId}`, duration: 9000 }
            );
          }
          refresh(undefined, true);
        } catch {}
      });

      es.addEventListener("address_approved", (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          const guestEmail = localStorage.getItem("pickabuuu_guest_email");
          const isMyRequest = 
            (guestEmail && data.guestEmail && guestEmail.toLowerCase().trim() === data.guestEmail.toLowerCase().trim()) ||
            (user?.email && data.guestEmail && user.email.toLowerCase().trim() === data.guestEmail.toLowerCase().trim());

          if (isMyRequest) {
            toast.success("Host approved your address request! 📍 Delivery address is now available.", {
              id: "topic-address-approved",
              duration: 8000,
            });
          }
          refresh(undefined, true);
          checkAddressStatus();
        } catch {}
      });

      es.addEventListener("address_status_changed", (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (!data.has_shipping_address || data.address_visibility === "hidden") {
            setGrantedAddress(null);
            setGuestAddressStatus("hidden");
          } else if (data.status === "denied") {
            setGrantedAddress(null);
            setGuestAddressStatus("denied");
          }
        } catch {}
        refresh(undefined, true);
        checkAddressStatus();
      });

      es.addEventListener("address_denied", (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          const guestEmail = localStorage.getItem("pickabuuu_guest_email");
          const isMyRequest = 
            (guestEmail && data.guestEmail && guestEmail.toLowerCase().trim() === data.guestEmail.toLowerCase().trim()) ||
            (user?.email && data.guestEmail && user.email.toLowerCase().trim() === data.guestEmail.toLowerCase().trim());

          if (isMyRequest) {
            setGuestAddressStatus("denied");
            setGrantedAddress(null);
            toast.info("The host declined your address request. You can request again or gift in person.");
          }
        } catch {}
        refresh(undefined, true);
        checkAddressStatus();
      });

      es.addEventListener("refresh", () => {
        refresh(undefined, true);
        checkAddressStatus();
      });
    } catch {}

    return () => {
      es?.close();
    };
  }, [slug, user?.email]);

  useEffect(() => {
    checkAddressStatus();
  }, [checkAddressStatus]);

  // Faster polling when address request is pending to instantly show when host approves
  useEffect(() => {
    if (guestAddressStatus !== "requested" || !slug || !!active) return;
    const pollInterval = setInterval(() => {
      checkAddressStatus();
    }, 3000);
    return () => clearInterval(pollInterval);
  }, [guestAddressStatus, slug, checkAddressStatus, active]);


  // Log one page view per session per wishlist
  useEffect(() => {
    if (!list?.id) return;
    const key = `pv:${list.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    let referrer: string | null = null;
    try {
      if (document.referrer) {
        const u = new URL(document.referrer);
        if (u.hostname !== window.location.hostname) referrer = u.hostname;
      }
    } catch {}
    let viewerSessionId = localStorage.getItem("pickabuuu_vid");
    if (!viewerSessionId) {
      viewerSessionId = crypto.randomUUID();
      localStorage.setItem("pickabuuu_vid", viewerSessionId);
    }
    api.post("/page-views", { wishlist_id: list.id, viewer_session_id: viewerSessionId, referrer }).catch(() => {});
  }, [list?.id]);

  if (isDeleted) return (
    <div className="min-h-screen grid place-items-center bg-background px-4">
      <Seo title="Wishlist Removed" noindex />
      <div className="text-center max-w-md bg-card border border-border rounded-3xl p-8 shadow-card">
        <div className="h-14 w-14 rounded-full bg-secondary grid place-items-center mx-auto mb-4">
          <Gift className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
        </div>
        <h1 className="font-display text-3xl text-primary mb-2">Wishlist Removed</h1>
        <p className="text-muted-foreground mb-6 font-light">This wishlist has been permanently removed by the organizer.</p>
        <Button onClick={() => window.location.href = '/discover'} className="rounded-xl px-6">Explore Wishlists</Button>
      </div>
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen grid place-items-center bg-background">
      <div className="text-center">
        <Gift className="h-12 w-12 text-primary mx-auto mb-4" strokeWidth={1.5} />
        <h1 className="font-display text-3xl mb-2">Wishlist not found</h1>
        <p className="text-muted-foreground mb-6">This list may have ended, moved, or you may not have access to it.</p>
        <Button onClick={() => window.location.href = '/dashboard'}>Go to Dashboard</Button>
      </div>
    </div>
  );

  if (needsPasscode) {
    const isLocked = !!lockedUntil && lockedUntil.getTime() > now;
    const secsLeft = isLocked ? Math.ceil((lockedUntil!.getTime() - now) / 1000) : 0;
    const mm = Math.floor(secsLeft / 60).toString().padStart(2, "0");
    const ss = (secsLeft % 60).toString().padStart(2, "0");
    return (
      <div className="min-h-screen grid place-items-center bg-background px-4">
        <div className="bg-card border border-border rounded-3xl p-8 max-w-sm w-full text-center shadow-card">
          <div className="mx-auto h-14 w-14 rounded-full bg-accent grid place-items-center mb-4">
            <Gift className="h-6 w-6 text-primary" strokeWidth={1.5} />
          </div>
          <h1 className="font-display text-2xl mb-2">Private wishlist</h1>
          <p className="text-sm text-muted-foreground mb-5">
            {isLocked
              ? `Too many tries. Try again in ${mm}:${ss}.`
              : "Enter the passcode you were given to view this list."}
          </p>
          <Input
            autoFocus
            type="text"
            value={passcodeInput}
            disabled={isLocked}
            onChange={(e) => { setPasscodeInput(e.target.value); setPasscodeError(null); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !isLocked) refresh(passcodeInput.trim()); }}
            placeholder="Passcode"
            className="text-center tracking-widest"
          />
          {passcodeError && !isLocked && (
            <p className="text-xs text-destructive mt-2">
              {passcodeError}{attemptsLeft !== null && ` ${attemptsLeft} ${attemptsLeft === 1 ? "try" : "tries"} left.`}
            </p>
          )}
          <Button
            onClick={() => refresh(passcodeInput.trim())}
            disabled={!passcodeInput.trim() || verifying || isLocked}
            className="w-full mt-4 rounded-full bg-foreground text-background hover:bg-foreground/90"
          >
            {isLocked ? `Locked · ${mm}:${ss}` : verifying ? "Checking…" : "Unlock"}
          </Button>
          <p className="text-xs text-muted-foreground mt-4">
            Lost the passcode? Ask the wishmaker to reset it from their dashboard.
          </p>
        </div>
      </div>
    );
  }

  if (loading) return (
    <>
      <SiteHeader />
      <PublicWishlistSkeleton />
    </>
  );

  if (!list) return null;

  const ev = getEventLabel(list.event_type);
  const theme = getEventTheme(list.event_type);
  const days = Math.ceil((new Date(list.event_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const EvIcon = ev?.icon;

  // Two distinct "past" states: a closed list no longer accepts gifts (lock the
  // CTAs); an event whose date has simply passed is informational only — gifts
  // may still be welcome (e.g. a wedding still collecting gifts after the day).
  const isClosed = list.status === "closed";
  const eventPassed = days <= 0;

  const isPublic = (list.visibility ?? "public") === "public";
  
  // Build structured data for search engines
  const eventSchema = {
    "@context": "https://schema.org",
    "@type": "Event",
    "name": list.event_name || list.event_type_custom || `${list.owner_name}'s ${ev?.label ?? list.event_type}`,
    "startDate": list.event_date ? new Date(list.event_date).toISOString() : undefined,
    "description": list.wishmaker_message || `Check out ${list.owner_name ?? "this"} wishlist.`,
    "image": list.cover_image_url || list.hero_image_url || undefined,
    "eventAttendanceMode": "https://schema.org/OnlineEventAttendanceMode",
    "eventStatus": isClosed ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    "url": window.location.href,
    "organizer": list.owner_name ? {
      "@type": "Person",
      "name": list.owner_name
    } : undefined
  };

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": {
        "@type": "Product",
        "name": item.name,
        "description": item.description || item.name,
        "image": item.image_url || undefined,
        "offers": {
          "@type": "Offer",
          "price": item.cost || "0",
          "priceCurrency": "INR",
          "availability": item.status === "taken" || item.already_owned ? "https://schema.org/OutOfStock" : "https://schema.org/InStock"
        }
      }
    }))
  };

  const structuredData = [eventSchema, productSchema];

  return (
    <div
      className="min-h-screen bg-background"
      style={{
        ["--primary" as any]: "351 84% 21%",
        ["--ring" as any]: "351 84% 21%",
        ["--accent" as any]: "39 54% 50%",
      }}
    >
      <Seo 
        // Same rule as sitemap-wishlists.xml and the SSR route: public, live,
        // 3+ items. Only wishlists Discover surfaces get indexed.
        noindex={
          !isPublic ||
          items.length < 3 ||
          !["active", "closing", "closed"].includes(list.status)
        }
        structuredData={structuredData}
        title={
          list.display_name
            ? `${list.display_name} — ${ev?.label ?? list.event_type} in ${(list as any).city_name ?? "India"}`
            : list.event_name || list.event_type_custom
            ? `${list.event_name || list.event_type_custom} — ${list.owner_name ?? "Wishlist"}`
            : (list.owner_name ? `${list.owner_name}'s Wishlist` : "Wishlist")
        }
        description={
          list.display_name
            ? `${list.display_name} is planning a ${ev?.label ?? list.event_type} in ${(list as any).city_name ?? "India"}${list.event_date ? ` on ${new Date(list.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""}. See the wishlist, pick a gift, make their day.`
            : list.wishmaker_message || `Check out ${list.owner_name ?? "this"} wishlist on Pickabuuu.`
        }
        // Always the generated card, never the raw cover: it is guaranteed
        // 1200x630 and under 300 KB, carries the wishlist name, and matches
        // what /api/seo/render/w/ serves crawlers. Passing the cover through
        // meant a list without one fell back to the site logo here while the
        // server sent the real card - two different previews for one URL.
        image={`https://pickabuuu.com/api/seo/og-image/w/${list.slug}.jpg`}
        type="website"
        breadcrumbs={isPublic ? [
          { name: "Home", url: "/" },
          { name: "Discover", url: "/discover" },
          { name: list.display_name || list.event_name || "Wishlist", url: `/w/${list.slug}` },
        ] : undefined}
      />

      {eventPassed && (
        <div className="bg-amber-50 text-amber-800 py-2.5 px-4 text-center text-sm font-medium border-b border-amber-200">
          This event has already passed, but you can still view the wishlist.
        </div>
      )}

      {/* Hero */}
      <header className="relative overflow-hidden border-b border-border/40" style={{ background: `hsl(${theme.bg})` }}>
        {/* Full-bleed background image */}
        <div className="absolute inset-0 pointer-events-none select-none">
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
            className="w-full h-full object-cover object-right sm:object-right opacity-90"
          />
          
          {/* Desktop Left-heavy gradient */}
          <div className="absolute inset-0 sm:w-[85%]" style={{
            background: `linear-gradient(to right, hsl(${theme.bg}) 0%, hsl(${theme.bg}/0.95) 40%, transparent 100%)`,
          }} />
          
          {/* Mobile Bottom-heavy gradient (So text on bottom is readable over image) */}
          <div className="absolute inset-0 sm:hidden" style={{
            background: `linear-gradient(to top, hsl(${theme.bg}) 0%, hsl(${theme.bg}/0.95) 60%, transparent 100%)`,
          }} />
        </div>

        <div className="relative z-10 container max-w-4xl py-10 md:py-16">
          {/* Top bar: brand + share */}
          <div className="flex items-center justify-between mb-8">
            {isOwner ? (
              <Link to={`/dashboard/list/${list.id}`} className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.35em] text-foreground/60 hover:text-foreground font-semibold transition bg-card/40 backdrop-blur-sm px-3 py-1.5 rounded-full border border-border/20">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Edit
              </Link>
            ) : (
              <Link to="/" className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.35em] text-foreground/60 hover:text-foreground font-semibold transition bg-card/40 backdrop-blur-sm px-3 py-1.5 rounded-full border border-border/20">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Pickabuuu
              </Link>
            )}
            <WishlistShareButton slug={list.slug} ownerName={list.owner_name} eventName={list.event_name || list.event_type_custom} wishlistId={list.id} ev={ev} theme={theme} eventDate={list.event_date} />
          </div>

          {/* Private Wishlist Owner Notice */}
          {list.visibility === "private" && isOwner && (
            <div className="bg-card/90 border border-primary/30 backdrop-blur-md rounded-2xl p-3.5 mb-6 flex items-center justify-between gap-3 text-xs shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Private Wishlist Mode Active</p>
                  <p className="text-muted-foreground text-[11px]">You can view this directly because you are logged in as the owner. External visitors will see the passcode lock screen.</p>
                </div>
              </div>
              <Link to={`/dashboard/list/${list.id}`} className="text-primary hover:underline font-medium shrink-0 text-xs">
                Manage Privacy →
              </Link>
            </div>
          )}

          {/* Owner card */}
          <div className="flex items-end gap-5 mb-8">
            {/* Large avatar */}
            <div className="relative shrink-0">
              <div className="h-[72px] w-[72px] md:h-[88px] md:w-[88px] rounded-2xl overflow-hidden ring-[3px] shadow-xl"
                style={{ ["--tw-ring-color" as any]: `hsl(${theme.primary}/30)`, boxShadow: `0 8px 32px hsl(${theme.primary}/25)` }}>
                {list.owner_photo_url ? (
                  <img
                    src={list.owner_photo_url}
                    alt={list.owner_name ?? ""}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center text-2xl md:text-3xl font-bold"
                    style={{ background: `hsl(${theme.primary}/15)`, color: `hsl(${theme.primary})` }}>
                    {(list.owner_name ?? "?")[0].toUpperCase()}
                  </div>
                )}
              </div>
              {/* Event icon badge */}
              {EvIcon && list.event_type !== "other" && (
                <div className="absolute -bottom-2 -right-2 h-7 w-7 rounded-full bg-card border border-border shadow-md grid place-items-center">
                  <EvIcon className="h-3.5 w-3.5" style={{ color: `hsl(${theme.primary})` }} strokeWidth={2} />
                </div>
              )}
            </div>

            <div className="pb-1">
              {list.owner_name && (
                <p className="text-sm font-medium text-foreground/80 mb-0.5 leading-none flex items-center gap-1.5">
                  {list.owner_name}
                  {(list as any).owner_verified && (
                    <span className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-blue-500 text-white" title="Verified owner">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  )}
                </p>
              )}
              <p className="text-xs text-foreground/50 uppercase tracking-widest mb-1.5">
                {list.event_type === "other" ? (list.event_type_custom ? `${list.event_type_custom} Wishlist` : "Wishlist") : `${ev?.label ?? list.event_type.replace(/_/g, " ")} Wishlist`}
              </p>
              {list.bio && (
                <p className="text-sm text-foreground/70 max-w-sm leading-snug">{list.bio}</p>
              )}
              {isOwner && (
                <div className="flex items-center gap-3 mt-3 text-xs text-foreground/50 font-medium">
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {list.view_count || 0} views</span>
                  <span className="flex items-center gap-1"><Share2 className="h-3 w-3" /> {list.share_count || 0} shares</span>
                </div>
              )}
            </div>
          </div>

          {/* Event name */}
          <h1 className="font-display text-3xl md:text-5xl lg:text-6xl leading-tight mb-4 max-w-xl">
            {list.event_name || list.event_type_custom || ev?.label}
          </h1>

          {/* Date */}
          <div className="inline-flex items-center gap-2 text-sm text-foreground/55 mb-6">
            <Calendar className="h-3.5 w-3.5" />
            {new Date(list.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          </div>

          {/* Wishmaker message */}
          {list.wishmaker_message && (
            <blockquote className="mt-1 mb-8 border-l-[3px] pl-4 text-base md:text-lg font-accent italic text-foreground/70 max-w-lg"
              style={{ borderColor: `hsl(${theme.primary}/50)` }}>
              "{list.wishmaker_message}"
            </blockquote>
          )}

          {/* Countdown */}
          {days > 0 && (
            <div className="mt-2">
              <Countdown date={list.event_date} />
            </div>
          )}
        </div>
      </header>

      <main className="container max-w-5xl py-10">
        {isClosed ? (
          <div className="mb-8 flex items-start gap-3 rounded-2xl border border-border bg-secondary/60 px-5 py-4">
            <Clock className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <p className="text-sm font-semibold text-foreground">This wishlist is closed</p>
              <p className="text-sm text-muted-foreground">It's no longer accepting gifts. Thanks for stopping by!</p>
            </div>
          </div>
        ) : eventPassed ? (
          <div className="mb-8 flex items-start gap-3 rounded-2xl border border-border bg-secondary/40 px-5 py-4">
            <Clock className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <p className="text-sm font-semibold text-foreground">This event has already taken place</p>
              <p className="text-sm text-muted-foreground">You can still gift below if anything's left — it may be appreciated.</p>
            </div>
          </div>
        ) : null}

        {items.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">No wishes added yet.</div>
        ) : (() => {
          const isClaimed = (item: WishItem) =>
            item.status === "committed" ||
            item.status === "received" ||
            item.already_owned ||
            localCommits.some(c => c.itemId === item.id);

          const claimedItems = items.filter(i => isClaimed(i));
          const unclaimedItems = items.filter(i => !isClaimed(i));
          const displayItems = [...claimedItems, ...unclaimedItems];

          const total = items.filter(i => !i.already_owned).length;
          const claimedCount = items.filter(i => isClaimed(i) && !i.already_owned).length;
          const availableCount = Math.max(0, total - claimedCount);

          return (
            <>
              {/* Progress summary */}
              <div className="flex items-center gap-4 mb-6">
                <div className="flex-1 h-2.5 rounded-full bg-[#5c1220]/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[#5c1220] transition-all"
                    style={{ width: `${total > 0 ? Math.round((claimedCount / total) * 100) : 0}%` }} />
                </div>
                <span className="text-sm text-muted-foreground shrink-0">
                  {availableCount > 0
                    ? <><span className="font-semibold text-foreground">{availableCount}</span> of {total} still available</>
                    : <span className="text-[#5c1220] font-semibold">All gifts claimed! 🎉</span>}
                </span>
              </div>

              {/* All items in a single continuous grid (Claimed items first, unclaimed items right beside them) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
                {displayItems.map(it => {
                  const myCommit = localCommits.find(c => c.itemId === it.id);
                  return (
                    <ItemCard
                      key={it.id}
                      item={it}
                      commits={commits}
                      onPick={setActive}
                      currentUserId={user?.id}
                      isOwner={isOwner}
                      locked={isClosed}
                      myCancelToken={myCommit?.cancelToken}
                      myCommitStatus={myCommit ? (myCommit.status as any) : undefined}
                      onCancelPending={handleCancelPending}
                      wishlist={list}
                      addressStatus={guestAddressStatus}
                      shippingAddress={grantedAddress || (list?.address_visibility === 'auto_share' ? list.shipping_address : null)}
                      onRequestAddress={handleRequestAddress}
                      requestingAddress={requestingAddress}
                      onRefreshAddress={checkAddressStatus}
                    />
                  );
                })}
              </div>
            </>
          );
        })()}
      </main>

      {/* Share strip — visible to all visitors */}
      <div className="border-t border-border bg-secondary/30">
        <div className="container max-w-5xl py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[#5c1220]/10 grid place-items-center shrink-0">
              <Users className="h-5 w-5 text-[#5c1220]" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Know someone else who'd like to gift {list.owner_name ? list.owner_name.split(" ")[0] : "them"}?
              </p>
              <p className="text-xs text-muted-foreground">Share this wishlist and help make their celebration special.</p>
            </div>
          </div>
        </div>
        <div className="flex gap-4 mb-20 justify-center pb-20">
          {list.status === "active" && (
            <WishlistShareButton slug={list.slug} ownerName={list.owner_name} eventName={list.event_name || list.event_type_custom} variant="prominent" wishlistId={list.id} ev={ev} theme={theme} eventDate={list.event_date} />
          )}
        </div>
      </div>

      <CheerBoard wishlistId={list.id} ownerId={list.user_id} />

      <CommitDialog 
        item={active} 
        list={list} 
        onClose={() => setActive(null)} 
        onSuccess={() => {
          refresh(undefined, true);
          setLocalCommits(getLocalCommits());
        }} 
        refresh={refresh}
        onAddressGranted={(addr) => {
          setGrantedAddress(addr);
          setGuestAddressStatus("granted");
        }}
      />

      <Dialog open={!!cancelPendingToken} onOpenChange={(o) => { if (!o) setCancelPendingToken(null); }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Cancel Gift</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this gift? The item will become available for others to gift.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" disabled={verifying} onClick={() => setCancelPendingToken(null)}>Keep it</Button>
            <Button 
              className="bg-[#5c1220] hover:bg-[#5c1220]/90 text-white" 
              disabled={verifying} 
              onClick={async () => {
                setVerifying(true);
                await confirmCancelPending();
                setVerifying(false);
              }}
            >
              {verifying ? "Cancelling..." : "Yes, Cancel"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Lightweight footer — not the full site footer */}
      <footer className="border-t border-border py-6 mt-4">
        <div className="container max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <a href="/" className="font-display text-base font-semibold text-[#5c1220] hover:text-[#5c1220]/80">Pickabuuu</a>
          <span>Wish it. Share it. Receive it.</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a href="/#how-it-works" className="hover:text-foreground transition">How it works</a>
            <a href="/create" className="hover:text-foreground transition">Create my wishlist</a>
            <ResendCancelDialog wishlistId={list.id} />
            {!isOwner && (
              <button onClick={() => setReportingWishlist(true)} className="hover:text-destructive transition flex items-center gap-1">
                Report this wishlist
              </button>
            )}
          </div>
        </div>
      </footer>
      
      <ReportDialog 
        isOpen={reportingWishlist} 
        onClose={() => setReportingWishlist(false)} 
        onSubmit={flagWishlist} 
        title="Report this wishlist"
        description="Please provide a reason for reporting this wishlist. Our moderators will review it shortly."
      />
    </div>
  );
}

// ── Resend Cancel Link Dialog ─────────────────────────────────────────────
function ResendCancelDialog({ wishlistId }: { wishlistId: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async () => {
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    setSending(true);
    try {
      await api.post("/commitments/resend-cancel", { wishlist_id: wishlistId, email });
      toast.success("Cancel links sent to your email!");
      setOpen(false);
      setEmail("");
    } catch (e: any) {
      toast.error(e.message || "Something went wrong.");
    }
    setSending(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button onClick={() => setOpen(true)} className="hover:text-foreground transition text-left">
        Lost your cancel link?
      </button>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Resend Cancel Links</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <p className="text-sm text-muted-foreground">
            Enter the email address you used to commit a gift. We'll send you an email with links to cancel your active gifts.
          </p>
          <div className="space-y-2">
            <Label>Email address</Label>
            <Input 
              type="email" 
              placeholder="you@example.com" 
              value={email} 
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSubmit()}
            />
          </div>
          <Button onClick={handleSubmit} disabled={sending} className="w-full rounded-full">
            {sending ? "Sending..." : "Send Links"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}


function WishlistShareButton({
  slug, ownerName, eventName, variant = "ghost", wishlistId, ev, theme, eventDate
}: {
  slug: string; ownerName?: string | null; eventName?: string | null; variant?: "ghost" | "prominent"; wishlistId?: string;
  ev?: any; theme?: any; eventDate?: string;
}) {
  const shareUrl = `${window.location.origin}/w/${slug}`;
  const title = eventName || (ownerName ? `${ownerName}'s wishlist` : "Wishlist on Pickabuuu");
  const message = `Check out ${ownerName ? ownerName + "'s" : "this"} wishlist and help make their celebration special!`;

  const buttonClass = variant === "prominent"
    ? "flex items-center gap-2 h-10 px-5 rounded-full bg-[#5c1220] hover:bg-[#5c1220]/90 text-[#f5efe6] text-sm font-semibold shadow-sm transition shrink-0"
    : "flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-sm border border-white/20 text-xs font-medium text-foreground/80 transition shrink-0";

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className={buttonClass}>
          <Share2 className="h-3.5 w-3.5" />
          Share
        </button>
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
              <QRCodeSVG value={shareUrl} size={180} bgColor="transparent" fgColor="hsl(20 18% 14%)" />
            </div>
            <SocialShareButtons
              url={shareUrl}
              title={title}
              message={message}
            />
          </TabsContent>
          <TabsContent value="card" className="pt-4">
            {theme && ev && eventDate && (
              <SocialCard
                url={shareUrl}
                title={title}
                eventLabel={ev.label}
                subtitle={new Date(eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                ownerName={ownerName || ""}
                themePrimary={theme.primary}
                themeBg={theme.bg}
              />
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function ItemCard({ 
  item, 
  commits, 
  onPick, 
  currentUserId, 
  isOwner, 
  locked, 
  myCancelToken, 
  myCommitStatus, 
  onCancelPending,
  wishlist,
  addressStatus,
  shippingAddress,
  onRequestAddress,
  requestingAddress,
  onRefreshAddress,
}: { 
  item: WishItem; 
  commits: PublicCommitment[]; 
  onPick: (i: WishItem) => void; 
  currentUserId?: string | null; 
  isOwner?: boolean; 
  locked?: boolean; 
  myCancelToken?: string; 
  myCommitStatus?: 'pending' | 'completed'; 
  onCancelPending?: (token: string) => void;
  wishlist?: Wishlist | null;
  addressStatus?: "none" | "requested" | "granted" | "denied" | "hidden";
  shippingAddress?: string | null;
  onRequestAddress?: (email?: string, name?: string) => Promise<void> | void;
  requestingAddress?: boolean;
  onRefreshAddress?: () => Promise<void> | void;
}) {
  const cat = item.category ? getCategoryLabel(item.category) : null;
  const CatIcon = cat?.icon;
  const pri = item.priority ? getPriorityLabel(item.priority) : null;
  const isOwned = item.already_owned;
  const isFull = item.status === "committed" || item.status === "received" || isOwned || myCommitStatus === 'completed';
  const progress = item.is_group_gift && item.group_gift_target_amount
    ? Math.min(100, Math.round((item.group_gift_pledged_amount / item.group_gift_target_amount) * 100))
    : null;
  const itemCommits = commits.filter(c => c.wish_item_id === item.id);

  const [reporting, setReporting] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [customGuestEmail, setCustomGuestEmail] = useState("");
  const [refreshingAddr, setRefreshingAddr] = useState(false);

  const flagItem = async (reason: string) => {
    try {
      await api.post(`/wish-items/${item.id}/flag`, { reason });
      toast.success("Item reported to moderators.");
      setHidden(true);
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to flag item");
    }
  };

  if (hidden) return null;

  return (
    <div className={cn("bg-card border border-border rounded-2xl overflow-hidden hover:shadow-card transition flex flex-col group", isOwned && "opacity-60")}>
      <div className={cn("aspect-[4/3] relative overflow-hidden flex items-center justify-center p-3", item.image_url ? "bg-transparent" : "bg-secondary/30")}>
        {item.image_url ? (
          <img
            src={resolveImageUrl(item.image_url) || item.image_url}
            alt={item.name}
            className="h-full w-full object-contain mix-blend-multiply dark:mix-blend-normal"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              const placeholder = e.currentTarget.parentElement?.querySelector('.img-card-fallback');
              if (placeholder) (placeholder as HTMLElement).style.display = 'grid';
            }}
          />
        ) : null}
        <div className={cn("h-full grid place-items-center text-muted-foreground/40 img-card-fallback", item.image_url ? "hidden" : "grid")}>
          {CatIcon ? <CatIcon className="h-14 w-14" strokeWidth={1.25} /> : <Gift className="h-14 w-14" strokeWidth={1.25} />}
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
        ) : (item.status === "committed" || item.status === "received" || myCommitStatus === 'completed') ? (
          <div className="absolute inset-0 bg-foreground/40 backdrop-blur-[1px] grid place-items-center z-10">
            <span className="bg-card rounded-full px-4 py-1.5 text-sm font-medium shadow-sm">Gifted ❤️</span>
          </div>
        ) : null}
        
        {/* Action buttons (top right) */}
        <div className="absolute top-3 right-3 flex gap-2 z-10 items-center">
          {!isOwner && (
            <button
              onClick={(e) => { e.stopPropagation(); setReporting(true); }}
              title="Report this item"
              className="p-1.5 rounded-full bg-background/50 hover:bg-background/80 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition backdrop-blur-sm shadow-sm"
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-display text-lg font-medium leading-snug mb-1 line-clamp-2 min-h-[2.75rem]" title={item.name}>{item.name}</h3>
        {item.description && <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{item.description}</p>}
        {item.item_story && <p className="text-sm font-accent italic text-foreground/70 mb-2">"{item.item_story}"</p>}
        {item.cost
          ? <div className="text-sm font-medium mb-3">₹{Number(item.cost).toLocaleString("en-IN")}</div>
          : !item.is_group_gift && <div className="text-sm text-muted-foreground/70 mb-3">Price not specified</div>}

        {!!item.is_group_gift && progress !== null && (
          <div className="mb-3">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>₹{Number(item.group_gift_pledged_amount).toLocaleString("en-IN")} of ₹{Number(item.group_gift_target_amount).toLocaleString("en-IN")}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {!item.is_group_gift && item.quantity > 1 && !isFull && (
          <div className="text-xs text-muted-foreground mb-3">{item.quantity - item.quantity_committed} of {item.quantity} spots left</div>
        )}

        {itemCommits.length > 0 && !myCommitStatus && (
          <div className="text-xs text-muted-foreground mb-3 italic">
            Gifted by {itemCommits.map(c => c.display_name).slice(0, 2).join(", ")}{itemCommits.length > 2 ? ` +${itemCommits.length - 2}` : ""}
          </div>
        )}

        {(item.status === "committed" || item.status === "received") && itemCommits.length === 0 && !myCommitStatus && (
          <div className="text-xs text-muted-foreground mb-3 italic">
            Gifted ❤️
          </div>
        )}
        
        {myCommitStatus === 'completed' ? (
          <div className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-2 mt-auto">
            {/* Top Left: Address Button (Exact same size as Search online) */}
            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAddressModal(true)}
                className="w-full rounded-full gap-1.5"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span className="text-xs">Address</span>
              </Button>
            </div>

            {/* Top Right: You gifted this! (Centered directly over Cancel my gift) */}
            <div className="text-xs text-[#5c1220] italic font-semibold text-center">
              You gifted this!
            </div>

            {/* Bottom Left: Search online / Store Link */}
            <div>
              {item.external_link ? (
                <a href={ensureAbsoluteUrl(item.external_link)} target="_blank" rel="noreferrer" className="block w-full">
                  <Button variant="outline" size="sm" className="w-full rounded-full gap-1.5">
                    <ExternalLink className="h-3.5 w-3.5" />
                    {item.external_platform && <span className="text-xs">{item.external_platform}</span>}
                  </Button>
                </a>
              ) : !isOwner ? (
                <a href={productSearchUrl(item.name)} target="_blank" rel="noreferrer" className="block w-full">
                  <Button variant="outline" size="sm" className="w-full rounded-full gap-1.5">
                    <Search className="h-3.5 w-3.5" />
                    <span className="text-xs">Search online</span>
                  </Button>
                </a>
              ) : null}
            </div>

            {/* Bottom Right: Cancel my gift */}
            <div>
              {!isOwner && (
                myCancelToken && onCancelPending ? (
                  <Button
                    size="sm"
                    onClick={() => onCancelPending(myCancelToken)}
                    className="w-full rounded-full bg-[#5c1220] hover:bg-[#5c1220]/90 text-[#f5efe6]"
                  >
                    Cancel my gift
                  </Button>
                ) : (
                  <Button size="sm" disabled className="w-full rounded-full bg-secondary text-muted-foreground">
                    Claimed ❤️
                  </Button>
                )
              )}
            </div>
          </div>
        ) : (
          <div className="flex gap-2 mt-auto">
            {item.external_link ? (
              <a href={ensureAbsoluteUrl(item.external_link)} target="_blank" rel="noreferrer" className="inline-flex">
                <Button variant="outline" size="sm" className="rounded-full gap-1.5">
                  <ExternalLink className="h-3.5 w-3.5" />
                  {item.external_platform && <span className="text-xs">{item.external_platform}</span>}
                </Button>
              </a>
            ) : !isOwner ? (
              <a href={productSearchUrl(item.name)} target="_blank" rel="noreferrer" className="inline-flex">
                <Button variant="outline" size="sm" className="rounded-full gap-1.5">
                  <Search className="h-3.5 w-3.5" />
                  <span className="text-xs">Search online</span>
                </Button>
              </a>
            ) : null}

            {!isOwner && (
              (item.status === "committed" || item.status === "received") ? (
                <Button disabled className="w-full rounded-full bg-secondary text-muted-foreground h-9">
                  Claimed ❤️
                </Button>
              ) : (
                <Button onClick={() => onPick(item)} disabled={isFull || locked} className="rounded-full flex-1 bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50 h-9 font-medium">
                  <Gift className="mr-1 h-4 w-4" /> {locked ? "List closed" : isOwned ? "Already sorted" : item.is_group_gift ? "Join the pool" : "I'll gift this"}
                </Button>
              )
            )}
          </div>
        )}
      </div>

      {/* Address Dialog for this Gift */}
      <Dialog open={showAddressModal} onOpenChange={setShowAddressModal}>
        <DialogContent className="block w-[calc(100vw-2rem)] max-w-md p-0 overflow-hidden rounded-2xl border border-border shadow-2xl [&>button]:text-[#f5efe6] [&>button]:hover:text-white [&>button]:bg-white/15 [&>button]:hover:bg-white/25 [&>button]:border [&>button]:border-white/30 [&>button]:rounded-full [&>button]:h-7 [&>button]:w-7 [&>button]:flex [&>button]:items-center [&>button]:justify-center [&>button]:top-3.5 [&>button]:right-3.5 [&>button]:opacity-100 [&>button]:transition-all [&>button>svg]:h-4 [&>button>svg]:w-4">
          <div className="bg-[#5c1220] py-5 px-6 text-center text-[#f5efe6] relative">
            <div className="flex items-center justify-center gap-2 mb-1">
              <MapPin className="h-5 w-5 text-[#c4933a]" />
              <h3 className="font-serif text-lg font-medium tracking-wide">Delivery Address</h3>
            </div>
            <p className="text-xs text-[#c9976a] font-sans tracking-wide">
              {wishlist?.owner_name ? `For ${wishlist.owner_name}'s Wishlist` : "Host Shipping Details"}
            </p>
          </div>
          <div className="h-[2px]" style={{ background: "linear-gradient(90deg, #5c1220, #c4933a, #5c1220)" }} />

          <div className="p-6 bg-[#fffdf9] text-foreground space-y-4">
            {shippingAddress ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#fdf8f5] border border-[#e8c4ad]/70 p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5c1220]">
                      <MapPin className="h-3.5 w-3.5 text-[#c4933a]" />
                      <span>Host Delivery Address</span>
                    </div>
                    <span className="text-[11px] bg-emerald-100 text-emerald-800 font-medium px-2 py-0.5 rounded-full">
                      Verified
                    </span>
                  </div>
                  <p className="text-sm font-medium text-foreground whitespace-pre-line leading-relaxed pl-5">
                    {shippingAddress}
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(shippingAddress);
                      setCopiedAddress(true);
                      toast.success("Address copied to clipboard!");
                      setTimeout(() => setCopiedAddress(false), 2500);
                    }}
                    className="flex-1 rounded-full bg-[#5c1220] hover:bg-[#5c1220]/90 text-[#f5efe6] gap-1.5 h-9 text-xs font-medium shadow-sm"
                  >
                    {copiedAddress ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedAddress ? "Copied!" : "Copy Address"}
                  </Button>

                  {item.external_link ? (
                    <a href={ensureAbsoluteUrl(item.external_link)} target="_blank" rel="noreferrer" className="flex-1 inline-flex">
                      <Button variant="outline" className="w-full rounded-full gap-1.5 h-9 text-xs font-medium">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Order on {item.external_platform || "Store"}
                      </Button>
                    </a>
                  ) : (
                    <a href={productSearchUrl(item.name)} target="_blank" rel="noreferrer" className="flex-1 inline-flex">
                      <Button variant="outline" className="w-full rounded-full gap-1.5 h-9 text-xs font-medium">
                        <Search className="h-3.5 w-3.5" />
                        Search Online
                      </Button>
                    </a>
                  )}
                </div>
              </div>
            ) : addressStatus === "requested" ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-5 text-center space-y-2">
                  <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-700 mx-auto grid place-items-center">
                    <Clock className="h-5 w-5 animate-pulse" />
                  </div>
                  <h4 className="text-sm font-semibold text-amber-900">Request Sent to Host</h4>
                  <p className="text-xs text-amber-800/80 leading-relaxed">
                    We've asked {wishlist?.owner_name || "the host"} to share their delivery address. As soon as they approve, you'll receive an email and it will appear here.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  disabled={refreshingAddr}
                  onClick={async () => {
                    setRefreshingAddr(true);
                    if (onRefreshAddress) await onRefreshAddress();
                    setTimeout(() => setRefreshingAddr(false), 500);
                  }}
                  className="w-full rounded-full gap-2 h-9 text-xs font-medium border-[#5c1220]/30 text-[#5c1220] hover:bg-[#5c1220]/5"
                >
                  <Clock className={cn("h-3.5 w-3.5", refreshingAddr && "animate-spin")} />
                  {refreshingAddr ? "Checking..." : "Refresh Status"}
                </Button>
              </div>
            ) : addressStatus === "denied" ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-5 text-center space-y-2">
                  <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-800 mx-auto grid place-items-center">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-amber-950">Address Request Declined</h4>
                  <p className="text-xs text-amber-900/80 leading-relaxed">
                    {wishlist?.owner_name || "The host"} was unable to share their delivery address at this time. You can request again or hand over your gift in person.
                  </p>
                </div>

                {!localStorage.getItem("pickabuuu_guest_email") && (
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-foreground">Your Email Address</Label>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      value={customGuestEmail}
                      onChange={(e) => setCustomGuestEmail(e.target.value)}
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                )}

                <Button
                  type="button"
                  disabled={requestingAddress}
                  onClick={async () => {
                    if (onRequestAddress) {
                      await onRequestAddress(customGuestEmail ? customGuestEmail.trim() : undefined);
                    }
                  }}
                  className="w-full rounded-full bg-[#5c1220] hover:bg-[#5c1220]/90 text-[#f5efe6] h-9 text-xs font-medium gap-2 shadow-sm cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#c4933a]" />
                  {requestingAddress ? "Requesting..." : "Request Address Again"}
                </Button>
              </div>
            ) : (wishlist?.address_visibility !== 'hidden' && addressStatus !== 'hidden') ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#fdf8f5] border border-[#e8c4ad]/70 p-4 space-y-3">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    To ship <strong>{item.name}</strong>, you can request {wishlist?.owner_name || "the host"}'s delivery address.
                  </p>

                  {!localStorage.getItem("pickabuuu_guest_email") && (
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-foreground">Your Email Address</Label>
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={customGuestEmail}
                        onChange={(e) => setCustomGuestEmail(e.target.value)}
                        className="h-8 text-xs rounded-lg"
                      />
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  disabled={requestingAddress}
                  onClick={async () => {
                    if (onRequestAddress) {
                      await onRequestAddress(customGuestEmail ? customGuestEmail.trim() : undefined);
                    }
                  }}
                  className="w-full rounded-full bg-[#5c1220] hover:bg-[#5c1220]/90 text-[#f5efe6] h-9 text-xs font-medium gap-2 shadow-sm"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#c4933a]" />
                  {requestingAddress ? "Requesting..." : "Request Delivery Address"}
                </Button>
              </div>
            ) : (
              <div className="rounded-xl bg-secondary/40 border border-border/80 p-5 text-center space-y-2">
                <MapPin className="h-8 w-8 text-muted-foreground/50 mx-auto" />
                <h4 className="text-sm font-semibold text-foreground">In-Person Handover</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {wishlist?.owner_name || "The host"} prefers gifts handed over in person at the celebration, or no shipping address was specified.
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ReportDialog 
        isOpen={reporting} 
        onClose={() => setReporting(false)} 
        onSubmit={flagItem} 
        title="Report this item"
        description="Please provide a reason for reporting this item. It will be hidden immediately and sent to our moderators for review."
      />
    </div>
  );
}

function CommitDialog({ item, list, onClose, onSuccess, refresh, onAddressGranted }: { item: WishItem | null; list: Wishlist; onClose: () => void; onSuccess: () => void; refresh: (passcodeOverride?: string, isBackground?: boolean) => Promise<void>; onAddressGranted?: (addr: string) => void }) {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [pledge, setPledge] = useState("");
  const [reveal, setReveal] = useState(true);
  const [suggestions, setSuggestions] = useState(true);
  const [giftMessage, setGiftMessage] = useState("");
  const [customReminderDate, setCustomReminderDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [paymentSuccessful, setPaymentSuccessful] = useState(false);
  const [fetchedAddress, setFetchedAddress] = useState<string | null>(null);
  const [requestingPayment, setRequestingPayment] = useState(false);
  const [isPollingPayment, setIsPollingPayment] = useState(false);
  
  // 1: Details, 2: Payment (group gifts only), 3: Success
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [cancelToken, setCancelToken] = useState<string | null>(null);

  // Poll for payment details update while on step 2 (group gifts)
  useEffect(() => {
    if (step !== 2 || !list) return;

    const interval = setInterval(async () => {
      await refresh(undefined, true);
    }, 1000);

    return () => clearInterval(interval);
  }, [step, list?.id, slug, refresh]);

  // Check if we got payment details while polling
  useEffect(() => {
    if (isPollingPayment && list && (list.upi_id || list.upi_qr_url)) {
      setIsPollingPayment(false);
      toast.success("Host has updated their payment details!");
    }
  }, [list, isPollingPayment]);

  const initializedItemIdRef = useRef<string | null>(null);

  // Prefill and initialize form only once per item
  useEffect(() => {
    if (!item) {
      initializedItemIdRef.current = null;
      return;
    }

    if (initializedItemIdRef.current === item.id) return;
    initializedItemIdRef.current = item.id;

    setPledge(""); 
    setReveal(true); 
    setSuggestions(true); 
    setGiftMessage(""); 
    setStep(1); 
    setDisclaimerAccepted(false); 
    setShowQr(false); 
    setPaymentSuccessful(false);
    
    const lc = getLocalCommits().find((c: any) => c.itemId === item.id);
    if (lc) {
      setCancelToken(lc.cancelToken);
    } else {
      setCancelToken(null);
    }

    if (user) {
      (async () => {
        try {
          const prof = await api.get<{ name: string | null; email: string | null; phone: string | null; city: string | null }>("/profiles/me");
          setName(prof?.name ?? user.user_metadata?.name ?? "");
          setEmail(prof?.email ?? user.email ?? "");
          setPhone(prof?.phone ?? "");
          setCity(prof?.city ?? "");
        } catch {
          setName(user.user_metadata?.name ?? "");
          setEmail(user.email ?? "");
        }
      })();
    } else {
      setName(localStorage.getItem("pickabuuu_guest_name") || "");
      setEmail(localStorage.getItem("pickabuuu_guest_email") || "");
      setPhone("");
      setCity("");
    }

    if (list && list.shipping_address) {
      setFetchedAddress(list.shipping_address);
    }
  }, [item?.id, user]);

  if (!item) return null;

  const isGuest = !authLoading && !user;

  const handleNext = () => {
    const parsed = commitSchema.safeParse({
      gifter_name: name, gifter_email: email, gifter_phone: phone, gifter_city: city,
      pledge_amount: item.is_group_gift ? Number(pledge) : null,
      reveal_name: reveal, wants_suggestions: suggestions, gift_message: giftMessage,
    });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);
    if (item.is_group_gift) {
      const maxAllowed = item.group_gift_target_amount ? item.group_gift_target_amount - item.group_gift_pledged_amount : null;
      if (!pledge || Number(pledge) <= 0) return toast.error("Enter a pledge amount");
      if (maxAllowed !== null && Number(pledge) > maxAllowed) return toast.error(`Maximum allowed pledge is ₹${maxAllowed.toLocaleString("en-IN")}`);
      setDisclaimerAccepted(false);
      setShowQr(false);
      setPaymentSuccessful(false);
      setStep(2);
    } else {
      submit();
    }
  };

  const requestPaymentDetails = async () => {
    try {
      setRequestingPayment(true);
      await api.post(`/wishlists/slug/${list!.slug}/request-payment-details`, { name });
      toast.success("Payment details requested from host!");
      setIsPollingPayment(true);
    } catch (e: any) {
      toast.error(e.response?.data?.error || "Failed to request payment details");
    } finally {
      setRequestingPayment(false);
    }
  };

  const submit = async () => {
    if (saving || step === 3) return;
    if (!item?.id || !list?.id) {
      toast.error("Something went wrong — please refresh the page and try again.");
      return;
    }
    const parsed = commitSchema.safeParse({
      gifter_name: name, gifter_email: email, gifter_phone: phone, gifter_city: city,
      pledge_amount: item.is_group_gift ? Number(pledge) : null,
      reveal_name: reveal, wants_suggestions: suggestions, gift_message: giftMessage,
    });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);

    setSaving(true);
    try {
      localStorage.setItem("pickabuuu_guest_email", email);
      localStorage.setItem("pickabuuu_guest_name", name);

      const res = await api.post<any>("/commitments", {
        wish_item_id: item.id,
        wishlist_id: list.id,
        gifter_name: parsed.data.gifter_name,
        gifter_email: parsed.data.gifter_email,
        gifter_phone: parsed.data.gifter_phone,
        gifter_city: parsed.data.gifter_city || null,
        pledge_amount: parsed.data.pledge_amount ?? null,
        reveal_name: parsed.data.reveal_name,
        wants_suggestions: parsed.data.wants_suggestions,
        gift_message: parsed.data.gift_message || null,
        custom_reminder_date: customReminderDate || null,
        quantity_committed: 1,
      });

      if (res) {
        if (res.cancel_token) {
          setCancelToken(res.cancel_token);
          addLocalCommit(item.id, res.cancel_token, 'completed');
        }
        if (res.shipping_address) {
          setFetchedAddress(res.shipping_address);
          onAddressGranted?.(res.shipping_address);
        } else if (list.shipping_address) {
          setFetchedAddress(list.shipping_address);
          onAddressGranted?.(list.shipping_address);
        }
      }

      broadcastWishlistUpdate();
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.4 }, colors: ["#d65945", "#c98c4a", "#e8c4ad"] });
      setStep(3);
      onSuccess();
    } catch (e: any) {
      toast.error(e.response?.data?.error || e.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="block w-[calc(100vw-2rem)] max-w-md max-h-[92vh] overflow-y-auto overflow-x-hidden p-0">
        <DialogTitle className="sr-only">Confirm Gift</DialogTitle>
        <DialogDescription className="sr-only">Enter your details to confirm the gift.</DialogDescription>
        
        {step === 3 ? (
          /* ── Step 3: Success state ── */
          <div className="bg-[#fffdf9] text-center w-full">
            <div className="bg-[#5c1220] py-7 px-8 text-center rounded-t-lg">
              <p className="m-0 font-serif text-[22px] font-normal tracking-[0.04em] text-[#f5efe6]">Pickabuuu</p>
              <p className="mt-1.5 mb-0 text-[11px] tracking-[0.28em] uppercase text-[#c9976a] font-sans">Gifting · Gracefully</p>
            </div>
            <div className="h-[3px]" style={{ background: "linear-gradient(90deg,#5c1220,#c9976a,#5c1220)" }}></div>
            
            <div className="px-6 py-8">
              <div className="mx-auto h-14 w-14 rounded-full bg-[#5c1220]/10 border border-[#5c1220]/20 grid place-items-center mb-4">
                <Gift className="h-7 w-7 text-[#5c1220]" strokeWidth={1.5} />
              </div>
              <h2 className="font-display text-2xl mb-1 text-[#2c1810]">You're amazing!</h2>
              <p className="text-muted-foreground text-sm mb-4">
                Your gift for <span className="font-medium text-foreground">{item.name}</span> is confirmed.
              </p>

              {!item.is_group_gift && (
                <>
                  {fetchedAddress && fetchedAddress.trim() ? (
                    <div className="text-left bg-amber-50/70 border border-amber-200/80 rounded-xl p-4 my-4 shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-amber-700" /> Host's Delivery Address
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(fetchedAddress);
                            toast.success("Address copied to clipboard!");
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-amber-900 hover:text-amber-950 bg-amber-100 hover:bg-amber-200 px-2 py-1 rounded transition-colors"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                      </div>
                      <p className="text-sm font-mono text-stone-800 whitespace-pre-wrap leading-relaxed select-all bg-white/70 p-2.5 rounded-md border border-amber-100">
                        {fetchedAddress}
                      </p>
                      <p className="text-[11px] text-amber-800 mt-2 leading-tight">
                        Use this address when placing your order on the retailer's website. We've also emailed this to you!
                      </p>
                    </div>
                  ) : (
                    <div className="text-left bg-stone-50 border border-stone-200 rounded-xl p-3.5 my-4 text-xs text-stone-600">
                      The host has not specified a delivery address or prefers to receive this gift in person.
                    </div>
                  )}

                  <div className="my-4">
                    {item.external_link ? (
                      <a
                        href={ensureAbsoluteUrl(item.external_link)}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 bg-[#5c1220] text-[#f5efe6] py-3 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
                      >
                        Order on Store <ExternalLink className="h-4 w-4" />
                      </a>
                    ) : (
                      <a
                        href={productSearchUrl(item.name)}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 bg-[#5c1220] text-[#f5efe6] py-3 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
                      >
                        Search online <Search className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </>
              )}
              
              {isGuest && (
                <p className="text-xs text-muted-foreground mt-2 mb-4">
                  <button onClick={() => navigate(`/auth?redirect=${encodeURIComponent(location.pathname)}`)}
                    className="text-primary underline underline-offset-2">Create a free account</button> to track all your gifts in one place.
                </p>
              )}
              {!isGuest && (
                <p className="text-xs text-muted-foreground mt-2 mb-4">Check your dashboard to track this gift.</p>
              )}
              
              <div className="flex flex-col gap-2.5 items-center mt-4">
                <button onClick={onClose} className="w-full bg-[#f5efe6] text-[#5c1220] border border-[#5c1220] py-2.5 rounded-[2px] text-[11px] tracking-[0.22em] uppercase hover:bg-[#5c1220]/5 transition-colors text-center font-medium">
                  Back to list
                </button>
                {!isGuest && (
                  <button onClick={() => navigate("/dashboard?tab=commitments")} className="w-full bg-[#5c1220] text-[#f5efe6] py-2.5 rounded-[2px] text-[11px] tracking-[0.22em] uppercase hover:opacity-90 transition-opacity text-center font-medium">
                    My gifts
                  </button>
                )}
                {cancelToken && (
                  <a href={`/api/commitments/cancel?token=${cancelToken}`} className="text-[11px] text-muted-foreground hover:text-destructive underline mt-1 transition-colors">
                    Need to cancel this gift? Click here
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : step === 2 ? (
          /* ── Step 2: Payment Instructions (Group Gifts Only) ── */
          <div className="p-6">
            <h2 className="font-display text-2xl mb-2 text-center">Almost done!</h2>
            <p className="text-muted-foreground text-sm mb-6 text-center">
              Please complete your contribution to the host before confirming.
            </p>
            
            <div className="mb-6">
              {!showQr ? (
                <div className="bg-[#fdf8f2] p-5 rounded-xl border border-[#e8d8c0] text-left shadow-sm flex flex-col gap-3 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-[#5c1220]"></div>
                  <div className="flex items-center gap-2 text-[#3d1018]">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-[#5c1220]" />
                    <h4 className="font-semibold text-sm">Important Disclaimer</h4>
                  </div>
                  <p className="text-sm text-[#5a3030] leading-relaxed sm:pl-7">
                    This is a direct transaction between you and the host. Pickabuuu cannot process refunds or mediate payment disputes. Please ensure you send the correct amount.
                  </p>
                  <div className="flex items-center gap-2 mt-2 bg-white px-3 py-2 rounded-lg border border-[#e8d8c0] sm:ml-7 shadow-sm">
                    <Checkbox id="payment-disclaimer" checked={disclaimerAccepted} onCheckedChange={(c) => setDisclaimerAccepted(!!c)} className="h-3.5 w-3.5 border-[#5c1220]/50 data-[state=checked]:bg-[#5c1220] data-[state=checked]:text-white" />
                    <Label htmlFor="payment-disclaimer" className="text-[11px] text-[#3d1018] font-medium leading-none cursor-pointer pt-[1px]">
                      I acknowledge and agree to these terms.
                    </Label>
                  </div>
                </div>
              ) : (
                <div className="bg-secondary/40 rounded-xl p-4 border border-border text-left shadow-sm animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-sm">Please complete your payment</h4>
                    <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium whitespace-nowrap">100% Direct to Host</span>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start mb-2">
                    {list.upi_qr_url && (
                      <div className="w-32 h-32 bg-white rounded-lg p-2 shrink-0 border border-border">
                        <img src={list.upi_qr_url} alt="UPI QR" className="w-full h-full object-contain" />
                      </div>
                    )}
                    <div className="flex-1 space-y-2 text-center sm:text-left w-full">
                      {list.upi_id ? (
                        <div>
                          <p className="text-xs text-muted-foreground">Scan or pay to UPI ID:</p>
                          <p className="font-mono text-sm font-medium break-all">{list.upi_id}</p>
                        </div>
                      ) : !list.upi_qr_url ? (
                        <div className="flex flex-col gap-3 items-start bg-amber-50 p-4 rounded-lg border border-amber-100 shadow-sm">
                          <div className="text-sm font-medium text-amber-700">
                            The host has not added online payment details.
                          </div>
                          <Button 
                            type="button"
                            onClick={requestPaymentDetails}
                            disabled={requestingPayment}
                            variant="outline"
                            className="border-amber-600 text-amber-700 hover:bg-amber-100 h-8 px-4"
                          >
                            {requestingPayment ? "Requesting..." : "Request Payment Details"}
                          </Button>
                        </div>
                      ) : null}
                      {(list.upi_id || list.upi_qr_url) && (
                        <div className="text-[10px] text-muted-foreground bg-background p-2.5 rounded-lg border border-border/50 text-left leading-snug mt-3">
                          <strong>Note:</strong> This is a direct transaction between you and the host. Pickabuuu cannot process refunds or mediate payment disputes. Please ensure you send the correct amount.
                        </div>
                      )}
                    </div>
                  </div>
                  <div className={cn("flex items-center gap-2 mt-4 px-3 py-2 rounded-lg border", (list.upi_id || list.upi_qr_url) ? "bg-background/50 border-border/50" : "bg-secondary/30 border-border/30 opacity-60")}>
                    <Checkbox 
                      id="payment-success" 
                      checked={paymentSuccessful} 
                      onCheckedChange={(c) => setPaymentSuccessful(!!c)} 
                      disabled={!(list.upi_id || list.upi_qr_url)}
                      className="h-3.5 w-3.5" 
                    />
                    <Label htmlFor="payment-success" className={cn("text-[11px] font-medium leading-none pt-[1px]", (list.upi_id || list.upi_qr_url) ? "text-foreground cursor-pointer" : "text-muted-foreground cursor-not-allowed")}>
                      I confirm that I have successfully made the payment.
                    </Label>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => { setStep(1); setDisclaimerAccepted(false); setShowQr(false); setPaymentSuccessful(false); }} className="flex-1 h-11 rounded-full">
                Back
              </Button>
              {!showQr ? (
                <Button type="button" onClick={() => setShowQr(true)} disabled={!disclaimerAccepted} className="flex-[2] h-11 rounded-full bg-foreground text-background hover:bg-foreground/90 font-semibold transition duration-300">
                  Next
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={submit}
                  disabled={saving || !paymentSuccessful}
                  className="flex-[2] h-11 rounded-full bg-foreground text-background hover:bg-foreground/90 font-semibold transition duration-300"
                >
                  {saving ? "Confirming..." : "I have paid & Confirm"}
                </Button>
              )}
            </div>
          </div>
        ) : (
          /* ── Step 1: Details form ── */
          <>
            <div className="flex items-center gap-3 p-5 pr-12 border-b border-border">
              <div className="h-12 w-12 rounded-xl bg-secondary overflow-hidden grid place-items-center shrink-0 text-muted-foreground/40 relative">
                {item.image_url ? (
                  <img
                    src={resolveImageUrl(item.image_url) || item.image_url}
                    alt={item.name || "Gift"}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      const fallback = e.currentTarget.parentElement?.querySelector('.commit-gift-icon');
                      if (fallback) (fallback as HTMLElement).style.display = 'grid';
                    }}
                  />
                ) : null}
                <div className={cn("h-full w-full grid place-items-center text-muted-foreground/40 commit-gift-icon", item.image_url ? "hidden" : "grid")}>
                  <Gift className="h-5 w-5" strokeWidth={1.5} />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm text-foreground leading-tight truncate">{item.name}</p>
                {item.cost ? <p className="text-xs text-muted-foreground mt-0.5">₹{Number(item.cost).toLocaleString("en-IN")}</p> : !item.is_group_gift && <p className="text-xs text-muted-foreground/70 mt-0.5">Price not specified</p>}
              </div>
              {item.external_link ? (
                <a href={ensureAbsoluteUrl(item.external_link)} target="_blank" rel="noreferrer" className="shrink-0 text-xs text-primary flex items-center gap-1 hover:underline">
                  <ExternalLink className="h-3.5 w-3.5" /> Buy
                </a>
              ) : (
                <a href={productSearchUrl(item.name)} target="_blank" rel="noreferrer" className="shrink-0 text-xs text-primary flex items-center gap-1 hover:underline">
                  <Search className="h-3.5 w-3.5" /> Find online
                </a>
              )}
            </div>

            <form 
              onSubmit={e => { e.preventDefault(); handleNext(); }} 
              onKeyDown={e => {
                if (e.key === "Enter" && e.target instanceof HTMLInputElement && e.target.type !== "submit") {
                  e.preventDefault();
                }
              }}
              className="p-5 space-y-4"
            >
              {isGuest && (
                <div className="flex items-center gap-3 bg-secondary/60 rounded-xl px-4 py-3">
                  <LogIn className="h-4 w-4 text-muted-foreground shrink-0" />
                  <p className="text-xs text-muted-foreground flex-1">
                    <button type="button" onClick={() => navigate(`/auth?redirect=${encodeURIComponent(location.pathname)}`)} className="text-primary font-medium hover:underline">Sign in</button> to track your gifts — or continue below as a guest.
                  </p>
                </div>
              )}

              {!!item.is_group_gift && (
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Your pledge amount (₹) *</Label>
                    {(() => {
                      const maxAllowed = item.group_gift_target_amount ? item.group_gift_target_amount - item.group_gift_pledged_amount : null;
                      let presetAmounts: number[] = [];
                      if (maxAllowed !== null && maxAllowed > 0) {
                        for (let i = 500; i <= maxAllowed && presetAmounts.length < 20; i += 500) {
                          presetAmounts.push(i);
                        }
                        if (maxAllowed % 500 !== 0 && presetAmounts.length < 20) {
                          presetAmounts.push(maxAllowed);
                        }
                      } else if (maxAllowed === null) {
                        presetAmounts = [500, 1000, 2500, 5000];
                      }

                      return (
                        <>
                          {presetAmounts.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-2">
                              {presetAmounts.map(amt => (
                                <button key={amt} type="button" onClick={() => setPledge(String(amt))} className={cn("flex-auto rounded-full border py-1.5 px-3 text-sm transition min-w-[70px]", pledge === String(amt) ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:border-primary/40")}>
                                  ₹{amt.toLocaleString("en-IN")}
                                </button>
                              ))}
                            </div>
                          )}
                          <Input type="number" min={1} max={maxAllowed ?? undefined} value={pledge} onChange={e => setPledge(e.target.value)} placeholder="Or enter custom amount" className="h-10" />
                          {maxAllowed !== null && <p className="text-xs text-muted-foreground mt-2">Maximum allowed: ₹{maxAllowed.toLocaleString("en-IN")}</p>}
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

              <div>
                <Label className="text-sm font-medium mb-2 block">Your details</Label>
                <div className="space-y-2.5">
                  <Input placeholder="Your name *" value={name} onChange={e => setName(e.target.value)} className="h-10" required />
                  <Input type="email" placeholder="Email address *" value={email} onChange={e => setEmail(e.target.value)} className="h-10" required />
                  <Input type="tel" placeholder="Phone number *" value={phone} onChange={e => setPhone(e.target.value)} className="h-10" required />
                </div>
              </div>

              <div>
                <Textarea value={giftMessage} onChange={e => setGiftMessage(e.target.value)} placeholder="Add a gift message (optional)…" rows={2} maxLength={500} className="text-sm resize-none" />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-secondary/40 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{reveal ? "Show my name" : "Stay anonymous"}</p>
                  <p className="text-xs text-muted-foreground">{reveal ? "They'll see it's from you." : "You'll appear as 'Someone special'."}</p>
                </div>
                <Switch checked={reveal} onCheckedChange={setReveal} />
              </div>

              <div>
                <Label className="text-sm font-medium mb-2 block">Set a custom reminder (optional)</Label>
                <div className="flex flex-col gap-1">
                  <Input type="datetime-local" value={customReminderDate} onChange={e => setCustomReminderDate(e.target.value)} className="h-10 text-sm" />
                  <p className="text-xs text-muted-foreground">We'll email you a reminder at this exact time.</p>
                </div>
              </div>

              <Button
                type="submit"
                disabled={saving || !(name.trim() && email.trim() && phone.trim() && (!item.is_group_gift || pledge))}
                className={cn("w-full rounded-full bg-foreground text-background hover:bg-foreground/90 h-11 font-semibold gap-1.5 transition duration-300", !(name.trim() && email.trim() && phone.trim() && (!item.is_group_gift || pledge)) ? "opacity-50 grayscale cursor-not-allowed hover:bg-foreground" : "")}
              >
                {saving ? "Confirming..." : item.is_group_gift ? "Proceed to Payment" : "Confirm Gift"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {item.is_group_gift
                  ? "You will view payment details on the next step."
                  : "By confirming, this item will be marked as gifted for you."}
              </p>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
