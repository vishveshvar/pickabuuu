import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, BASE_URL, getToken } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { Check, X, Heart, Gift, AlertTriangle, Sparkles, Users, MapPin } from "lucide-react";

const SHOWN_TOASTS_KEY = "pickabuuu_shown_notif_toasts";
const SHOWN_INVITES_KEY = "pickabuuu_shown_invites";

function getSessionSet(key: string): Set<string> {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function addToSessionSet(key: string, val: string) {
  try {
    const set = getSessionSet(key);
    set.add(val);
    sessionStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch {}
}

function isInSessionSet(key: string, val: string): boolean {
  return getSessionSet(key).has(val);
}

function CommitmentToast({
  toastId,
  notif,
}: {
  toastId: string | number;
  notif: any;
}) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const commitmentId = notif.entity_id || notif.entityId;

  const handleSayThankYou = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!commitmentId || sending || sent) return;
    setSending(true);
    const defaultMsg = "Thank you so much for the wonderful gift! It really made my celebration special. ❤️";
    try {
      await api.put(`/commitments/${commitmentId}`, {
        thank_you_sent_at: new Date().toISOString(),
        thank_you_message: defaultMsg,
      });
      setSent(true);
      toast.success("Thank-you note sent!");
      window.dispatchEvent(new CustomEvent("thank-you-sent", { detail: { commitmentId } }));
      setTimeout(() => {
        toast.dismiss(toastId);
      }, 2500);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || "Failed to send thank-you note");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className={notif.link ? "cursor-pointer w-full select-none" : "w-full select-none"}
      onClick={() => {
        if (notif.link) window.location.href = notif.link;
      }}
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex-shrink-0 h-7 w-7 rounded-full bg-primary/10 text-primary grid place-items-center">
          <Gift className="h-3.5 w-3.5" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm text-foreground leading-snug">{notif.title}</div>
          {notif.body && <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{notif.body}</div>}
        </div>
      </div>

      {commitmentId && (
        <div className="mt-2.5 pt-2 border-t border-border/60 flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
          {sent ? (
            <div className="inline-flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/40 border border-green-200/80 dark:border-green-800/50 rounded-full px-2.5 py-1">
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span className="font-semibold">Thank-you note sent ❤️</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={sending}
              onClick={handleSayThankYou}
              className="inline-flex items-center gap-1.5 h-7 px-3 text-xs font-medium rounded-full border border-[#5c1220]/30 hover:border-[#5c1220] text-[#5c1220] hover:bg-[#5c1220]/5 transition-all shadow-sm bg-card active:scale-95 disabled:opacity-60"
            >
              <Heart className="h-3 w-3 fill-[#5c1220]" />
              {sending ? "Sending..." : "Say Thank You"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Singleton connection & subscriber manager across all hook callers in the tab ──
const subscribers = new Set<(c: number) => void>();
let globalNotifCount = 0;
let activeUserId: string | null = null;
let activeEs: EventSource | null = null;
let activePoll: ReturnType<typeof setInterval> | null = null;
let activeInstances = 0;
let disconnectTimeout: ReturnType<typeof setTimeout> | null = null;
let errorCount = 0;

function broadcastCount(c: number) {
  globalNotifCount = c;
  subscribers.forEach((fn) => {
    try { fn(c); } catch {}
  });
}

function showInviteToast(n: any) {
  if (!n?.id || isInSessionSet(SHOWN_INVITES_KEY, n.id)) return;
  addToSessionSet(SHOWN_INVITES_KEY, n.id);

  toast.custom((t) => (
    <div className="bg-card border border-border shadow-lg rounded-xl p-4 flex flex-col gap-3 w-[350px]">
      <div>
        <h3 className="font-semibold text-foreground text-sm">{n.title}</h3>
        {n.body && <p className="text-xs text-muted-foreground mt-1">{n.body}</p>}
      </div>
      <div className="flex gap-2 mt-1">
        <button 
          onClick={async () => {
            toast.dismiss(`admin-invite-${n.id}`);
            try {
              const token = n.link ? new URL(n.link, "http://localhost").searchParams.get("admin_invite_token") : null;
              if (!token) throw new Error("Invalid invite link");
              const res = await api.post<{ token: string }>("/auth/admin-invite/accept", { token });
              localStorage.setItem("pickabuuu_token", res.token);
              toast.success("Admin invitation accepted!");
              window.location.href = "/admin";
              await api.put(`/notifications/${n.id}/read`).catch(() => {});
              triggerLoad();
            } catch (err: any) {
              toast.error(err.response?.data?.error || err.message || "Action failed");
            }
          }}
          className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 px-3 py-2 rounded-lg text-xs font-semibold transition"
        >
          <Check className="h-4 w-4" /> Accept
        </button>
        <button 
          onClick={async () => {
            toast.dismiss(`admin-invite-${n.id}`);
            try {
              const token = n.link ? new URL(n.link, "http://localhost").searchParams.get("admin_invite_token") : null;
              if (!token) throw new Error("Invalid invite link");
              await api.post("/auth/admin-invite/reject", { token });
              toast.success("Admin invitation declined");
              await api.put(`/notifications/${n.id}/read`).catch(() => {});
              triggerLoad();
            } catch (err: any) {
              toast.error(err.response?.data?.error || err.message || "Action failed");
            }
          }}
          className="flex-1 flex items-center justify-center gap-1.5 bg-red-500/10 text-red-600 hover:bg-red-500/20 px-3 py-2 rounded-lg text-xs font-semibold transition"
        >
          <X className="h-4 w-4" /> Decline
        </button>
      </div>
    </div>
  ), { id: `admin-invite-${n.id}`, duration: 25000 });
}

function handleNotificationData(n: any, isPolling = false) {
  if (n?.type === "admin_invite" || !n?.title) return;

  // Freshness check: if arrived via REST polling, ignore stale notifications older than 25 seconds
  // to prevent late/delayed toasts popping up on window focus.
  if (isPolling && n?.created_at) {
    const createdAt = new Date(n.created_at).getTime();
    if (!isNaN(createdAt) && (Date.now() - createdAt) > 25000) {
      return; // Stale notification: count badge will show it, but don't pop up late toast!
    }
  }

  const isCommitment = n?.type === "commitment" && (n?.entity_id || n?.entityId);
  const dedupeKey = isCommitment 
    ? `commitment-${n.entity_id || n.entityId}`
    : (n.id ? `notif-${n.id}` : `notif-${n.title}`);

  // If already shown in this browser session, NEVER show duplicate popup toast!
  if (isInSessionSet(SHOWN_TOASTS_KEY, dedupeKey)) {
    return;
  }
  addToSessionSet(SHOWN_TOASTS_KEY, dedupeKey);

  const toastId = `toast-${dedupeKey}`;

  if (isCommitment) {
    toast(
      <CommitmentToast
        toastId={toastId}
        notif={n}
      />,
      { id: toastId, duration: 12000 }
    );
  } else if (n?.type === "thank_you") {
    toast(
      <div 
        className={n.link ? "cursor-pointer w-full select-none" : "w-full select-none"}
        onClick={() => {
          if (n.link) window.location.href = n.link;
        }}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex-shrink-0 h-7 w-7 rounded-full bg-rose-500/10 text-rose-500 grid place-items-center">
            <Heart className="h-3.5 w-3.5 fill-rose-500" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-foreground leading-snug">{n.title}</div>
            {n.body && (
              <div className="text-xs text-muted-foreground italic mt-1 bg-secondary/40 p-2 rounded-lg border border-border/40">
                "{n.body}"
              </div>
            )}
          </div>
        </div>
      </div>,
      { id: toastId, duration: 9000 }
    );
  } else if (n?.type === "commitment_cancelled") {
    toast(
      <div 
        className={n.link ? "cursor-pointer w-full select-none" : "w-full select-none"}
        onClick={() => {
          if (n.link) window.location.href = n.link;
        }}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex-shrink-0 h-7 w-7 rounded-full bg-amber-500/10 text-amber-600 grid place-items-center">
            <AlertTriangle className="h-3.5 w-3.5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-foreground leading-snug">{n.title}</div>
            {n.body && <div className="text-xs text-muted-foreground mt-0.5">{n.body}</div>}
          </div>
        </div>
      </div>,
      { id: toastId, duration: 7000 }
    );
  } else if (n?.type === "item_received") {
    toast(
      <div 
        className={n.link ? "cursor-pointer w-full select-none" : "w-full select-none"}
        onClick={() => {
          if (n.link) window.location.href = n.link;
        }}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex-shrink-0 h-7 w-7 rounded-full bg-emerald-500/10 text-emerald-600 grid place-items-center">
            <Gift className="h-3.5 w-3.5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-foreground leading-snug">{n.title}</div>
            {n.body && <div className="text-xs text-muted-foreground mt-0.5">{n.body}</div>}
          </div>
        </div>
      </div>,
      { id: toastId, duration: 8000 }
    );
  } else if (n?.type === "cheer") {
    toast(
      <div 
        className={n.link ? "cursor-pointer w-full select-none" : "w-full select-none"}
        onClick={() => {
          if (n.link) window.location.href = n.link;
        }}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex-shrink-0 h-7 w-7 rounded-full bg-amber-500/10 text-amber-600 grid place-items-center">
            <Sparkles className="h-3.5 w-3.5 fill-amber-500" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-foreground leading-snug">{n.title}</div>
            {n.body && (
              <div className="text-xs text-muted-foreground italic mt-1 bg-secondary/40 p-2 rounded-lg border border-border/40">
                "{n.body.replace(/^"|"$/g, '')}"
              </div>
            )}
          </div>
        </div>
      </div>,
      { id: toastId, duration: 8000 }
    );
  } else if (n?.type === "cohost_invite") {
    const cohostInviteId = n.entity_id || n.entityId;
    toast.custom((t) => (
      <div className="bg-card border border-border shadow-lg rounded-xl p-4 flex flex-col gap-3 w-[350px]">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex-shrink-0 h-7 w-7 rounded-full bg-indigo-500/10 text-indigo-600 grid place-items-center">
            <Users className="h-3.5 w-3.5" />
          </span>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm leading-snug">{n.title}</h3>
            {n.body && <p className="text-xs text-muted-foreground mt-1">{n.body}</p>}
          </div>
        </div>
        <div className="flex gap-2 mt-1">
          <button 
            onClick={async () => {
              toast.dismiss(toastId);
              try {
                if (cohostInviteId) {
                  await api.post(`/cohosts/${cohostInviteId}/accept`);
                }
                toast.success("Co-host invitation accepted!");
                if (n.id) await api.put(`/notifications/${n.id}/read`).catch(() => {});
                triggerLoad();
                if (n.link) window.location.href = n.link;
              } catch (err: any) {
                toast.error(err.response?.data?.error || err.message || "Action failed");
              }
            }}
            className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 px-3 py-2 rounded-lg text-xs font-semibold transition active:scale-95"
          >
            <Check className="h-4 w-4" /> Accept
          </button>
          <button 
            onClick={async () => {
              toast.dismiss(toastId);
              try {
                if (cohostInviteId) {
                  await api.post(`/cohosts/${cohostInviteId}/decline`);
                }
                toast.success("Co-host invitation declined");
                if (n.id) await api.put(`/notifications/${n.id}/read`).catch(() => {});
                triggerLoad();
              } catch (err: any) {
                toast.error(err.response?.data?.error || err.message || "Action failed");
              }
            }}
            className="flex-1 flex items-center justify-center gap-1.5 bg-red-500/10 text-red-600 hover:bg-red-500/20 px-3 py-2 rounded-lg text-xs font-semibold transition active:scale-95"
          >
            <X className="h-4 w-4" /> Decline
          </button>
        </div>
      </div>
    ), { id: toastId, duration: 25000 });
  } else if (n?.type === "address_request" || n?.title?.includes("Address Request")) {
    const handleOpenAddressRequests = () => {
      toast.dismiss(toastId);
      const wid = n.entity_id || n.entityId;
      if ((wid && window.location.pathname.includes(wid)) || window.location.pathname.startsWith("/dashboard/list/")) {
        window.dispatchEvent(new CustomEvent("open-address-requests"));
      } else if (n.link) {
        window.location.href = n.link;
      }
    };

    toast(
      <div 
        className="cursor-pointer w-full select-none"
        onClick={handleOpenAddressRequests}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex-shrink-0 h-8 w-8 rounded-full bg-primary/10 text-primary grid place-items-center shrink-0">
            <MapPin className="h-4 w-4 text-primary" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-foreground leading-snug">Address Request 📍</div>
            <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{n.body}</div>
            <div className="mt-2.5 flex gap-2">
              <button 
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenAddressRequests();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-primary text-primary-foreground px-3.5 py-1.5 rounded-full hover:bg-primary/90 transition shadow-sm active:scale-95"
              >
                <span>Review & Share Address →</span>
              </button>
            </div>
          </div>
        </div>
      </div>,
      { id: toastId, duration: 25000 }
    );
  } else {
    toast(
      <div 
        className={n.link ? "cursor-pointer w-full" : "w-full"}
        onClick={() => {
          if (n.link) window.location.href = n.link;
        }}
      >
        <div className="font-semibold text-sm">{n.title}</div>
        {n.body && <div className="text-sm text-muted-foreground mt-1">{n.body}</div>}
      </div>,
      { id: toastId }
    );
  }
  window.dispatchEvent(new CustomEvent("new-notification", { detail: n }));
}

let hasCompletedInitialLoad = false;

async function triggerLoad() {
  if (!activeUserId) { broadcastCount(0); return; }
  try {
    const data = await api.get<{ count: number, invites?: any[], recent?: any[] }>("/notifications/unread-count");
    broadcastCount(data?.count ?? 0);

    // On initial page load / refresh: NEVER pop up historical toasts!
    // Mark any existing unread invites/notifications as already seen in this session.
    if (!hasCompletedInitialLoad) {
      hasCompletedInitialLoad = true;
      if (data?.invites) {
        data.invites.forEach((n: any) => {
          if (n?.id) addToSessionSet(SHOWN_INVITES_KEY, n.id);
        });
      }
      if (data?.recent && Array.isArray(data.recent)) {
        data.recent.forEach((n: any) => {
          const isCommitment = n?.type === "commitment" && (n?.entity_id || n?.entityId);
          const dedupeKey = isCommitment 
            ? `commitment-${n.entity_id || n.entityId}`
            : (n.id ? `notif-${n.id}` : `notif-${n.title}`);
          addToSessionSet(SHOWN_TOASTS_KEY, dedupeKey);
        });
      }
      return;
    }

    if (data?.invites) {
      data.invites.forEach((n: any) => showInviteToast(n));
    }
    if (data?.recent && Array.isArray(data.recent)) {
      data.recent.forEach((n: any) => handleNotificationData(n, true));
    }
  } catch {
    broadcastCount(0);
  }
}

const startSinglePolling = () => {
  if (!activePoll) {
    activePoll = setInterval(triggerLoad, 25_000);
  }
};

const stopSinglePolling = () => {
  if (activePoll) {
    clearInterval(activePoll);
    activePoll = null;
  }
};

const startSingleStream = async (userId: string) => {
  if (activeUserId !== userId) return;
  let ticket: string;
  try {
    const r = await api.post<{ ticket: string }>("/notifications/stream-ticket");
    ticket = r.ticket;
  } catch {
    startSinglePolling();
    setTimeout(() => {
      if (activeUserId === userId && !activeEs) startSingleStream(userId);
    }, 3000);
    return;
  }
  if (activeUserId !== userId) return;

  try {
    if (activeEs) {
      activeEs.close();
      activeEs = null;
    }
    const es = new EventSource(`${BASE_URL}/notifications/stream?ticket=${encodeURIComponent(ticket)}`);
    activeEs = es;
    es.onopen = () => {
      errorCount = 0;
    };
    es.addEventListener("notification", (e: MessageEvent) => {
      try {
        const n = JSON.parse(e.data);
        handleNotificationData(n, false);
      } catch { /* ignore malformed payloads */ }
      triggerLoad();
    });
    es.addEventListener("logout", () => {
      toast.error("Your session has been terminated by an administrator.");
      localStorage.removeItem("pickabuuu_token");
      window.location.href = "/login";
    });
    es.addEventListener("account_terminated", (e: MessageEvent) => {
      let msg = "Your account has been terminated.";
      try {
        const data = JSON.parse(e.data);
        if (data.status === "suspended") msg = "Your account has been temporarily suspended by an administrator.";
        if (data.status === "banned") msg = "Your account has been permanently banned by an administrator.";
      } catch {}
      toast.error(msg);
      localStorage.removeItem("pickabuuu_token");
      window.location.href = "/login";
    });
    es.onerror = () => {
      es.close();
      if (activeEs === es) activeEs = null;
      startSinglePolling();
      // Auto-healing exponential backoff reconnection
      const delay = Math.min(15000, 2000 * Math.pow(1.5, Math.min(errorCount++, 5)));
      setTimeout(() => {
        if (activeUserId === userId && !activeEs) startSingleStream(userId);
      }, delay);
    };
  } catch {
    startSinglePolling();
    setTimeout(() => {
      if (activeUserId === userId && !activeEs) startSingleStream(userId);
    }, 3000);
  }
};

export function useNotificationCount() {
  const { user } = useAuth();
  const [count, setCount] = useState(globalNotifCount);

  useEffect(() => {
    subscribers.add(setCount);
    setCount(globalNotifCount);
    return () => {
      subscribers.delete(setCount);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      if (activeUserId) {
        activeUserId = null;
        if (activeEs) { activeEs.close(); activeEs = null; }
        stopSinglePolling();
        broadcastCount(0);
      }
      return;
    }

    activeInstances++;
    if (disconnectTimeout) {
      clearTimeout(disconnectTimeout);
      disconnectTimeout = null;
    }

    if (activeUserId !== user.id) {
      activeUserId = user.id;
      if (activeEs) { activeEs.close(); activeEs = null; }
      stopSinglePolling();
      triggerLoad();
      if (getToken() && typeof EventSource !== "undefined") {
        startSingleStream(user.id);
      } else {
        startSinglePolling();
      }
    }

    const onFocus = () => {
      triggerLoad();
      if (!activeEs && activeUserId && getToken()) {
        errorCount = 0;
        startSingleStream(activeUserId);
      }
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);

    return () => {
      activeInstances--;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      if (activeInstances <= 0) {
        disconnectTimeout = setTimeout(() => {
          if (activeInstances <= 0) {
            activeUserId = null;
            if (activeEs) { activeEs.close(); activeEs = null; }
            stopSinglePolling();
          }
        }, 1500);
      }
    };
  }, [user?.id]);

  return { count, reload: triggerLoad };
}
