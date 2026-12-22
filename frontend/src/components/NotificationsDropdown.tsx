import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Bell, Check, X, MessageCircleHeart, Flag, ArrowRight, Gift, CheckCheck, Shield, Heart, Send } from "lucide-react";
import { toast } from "sonner";
import { useNotificationCount } from "@/hooks/useNotificationCount";

interface Cheer { id: string; guest_name: string; message: string; wishlist_id: string; }
interface Flagged { id: string; name: string; flagged_reason: string | null; wishlist_id: string; }
interface Notification {
  id: string; type: string; title: string; body: string | null;
  link: string | null; entity_id: string | null; is_read: number; created_at: string;
  thank_you_sent_at?: string | null;
  thank_you_message?: string | null;
  reveal_name?: number | boolean | null;
  gifter_name?: string | null;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function NotificationsDropdown() {
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [cheers, setCheers] = useState<Cheer[]>([]);
  const [flagged, setFlagged] = useState<Flagged[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [customMessage, setCustomMessage] = useState<Record<string, string>>({});
  const [sendingThankYouId, setSendingThankYouId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const { count: notifCount, reload: reloadCount } = useNotificationCount();
  const navigate = useNavigate();

  const sendThankYou = async (n: Notification, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!n.entity_id) return;
    const defaultMsg = "Thank you so much for the wonderful gift! It really made my celebration special. ❤️";
    setSendingThankYouId(n.id);
    try {
      await api.put(`/commitments/${n.entity_id}`, {
        thank_you_sent_at: new Date().toISOString(),
        thank_you_message: defaultMsg,
      });
      toast.success("Thank-you note sent!");
      setNotifs(prev => prev.map(item => item.id === n.id ? { ...item, thank_you_sent_at: new Date().toISOString(), thank_you_message: defaultMsg } : item));
    } catch (e: any) {
      toast.error(e.message || "Failed to send thank-you note");
    } finally {
      setSendingThankYouId(null);
    }
  };

  const load = async () => {
    setLoadingData(true);
    try {
      const [feed, pending] = await Promise.all([
        api.get<Notification[]>("/notifications?limit=20"),
        api.get<{ cheers: Cheer[]; flagged: Flagged[] }>("/cheers/pending"),
      ]);
      setNotifs((feed ?? []).filter(n => !n.is_read));
      setCheers(pending?.cheers ?? []);
      setFlagged(pending?.flagged ?? []);
    } catch { /* silent */ } finally {
      setLoadingData(false);
    }
  };

  // Reload when opened, and live-refresh the feed when a new notification
  // bumps the unread count (via SSE) while the panel is open.
  useEffect(() => {
    if (open) load();
  }, [open, notifCount]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    const handleSent = (e: any) => {
      const cId = e.detail?.commitmentId;
      if (cId) {
        setNotifs(prev => prev.map(item => item.entity_id === cId ? {
          ...item,
          thank_you_sent_at: new Date().toISOString(),
          thank_you_message: "Thank you so much for the wonderful gift! It really made my celebration special. ❤️"
        } : item));
      }
    };
    window.addEventListener("thank-you-sent", handleSent);
    return () => window.removeEventListener("thank-you-sent", handleSent);
  }, []);

  const openNotif = async (n: Notification) => {
    if (!n.is_read) {
      api.put(`/notifications/${n.id}/read`).then(reloadCount).catch(() => {});
      setNotifs(prev => prev.filter(x => x.id !== n.id));
    }
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  const markAllRead = async () => {
    try {
      await api.post("/notifications/read-all");
      setNotifs([]);
      reloadCount();
    } catch (e: any) { toast.error(e.message); }
  };

  const decide = async (id: string, approve: boolean) => {
    try {
      await api.put(`/cheers/${id}`, { approval_status: approve ? "approved" : "rejected" });
      toast.success(approve ? "Cheer approved" : "Cheer hidden");
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleAdminInvite = async (notif: Notification, accept: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const token = notif.link ? new URL(notif.link, "http://localhost").searchParams.get("admin_invite_token") : null;
      if (!token) throw new Error("Invalid invite link");

      if (accept) {
        const res = await api.post<{ token: string }>("/auth/admin-invite/accept", { token });
        localStorage.setItem("pickabuuu_token", res.token);
        toast.success("Admin invitation accepted!");
        window.location.href = "/admin";
      } else {
        await api.post("/auth/admin-invite/reject", { token });
        toast.success("Admin invitation declined");
      }
      await api.put(`/notifications/${notif.id}/read`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Action failed");
    } finally {
      load();
      reloadCount();
    }
  };

  const unreadNotifs = notifs.filter(n => !n.is_read);
  const isEmpty = notifs.length === 0 && cheers.length === 0 && flagged.length === 0;

  return (
    <div className="relative" ref={ref}>
      <button
        aria-label="Notifications"
        onClick={() => setOpen(o => !o)}
        className="relative h-9 w-9 rounded-full bg-secondary text-foreground grid place-items-center border border-border hover:bg-secondary/80 transition"
      >
        <Bell className="h-4 w-4" />
        {notifCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold grid place-items-center">
            {notifCount > 99 ? "99+" : notifCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-80 sm:w-96 bg-card border border-border rounded-2xl shadow-card overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              <span className="font-display text-base">Notifications</span>
            </div>
            {unreadNotifs.length > 0 && (
              <button onClick={markAllRead}
                className="flex items-center gap-1 text-[11px] text-primary hover:underline">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          {/* Body */}
          <div className="max-h-[440px] overflow-y-auto divide-y divide-border">
            {loadingData ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">Loading…</div>
            ) : isEmpty ? (
              <div className="px-4 py-10 text-center">
                <Bell className="h-8 w-8 text-border mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No notifications right now.</p>
              </div>
            ) : (
              <>
                {/* Activity feed */}
                {notifs.length > 0 && (
                  <div className="py-1">
                    {notifs.map(n => (
                      <div key={n.id} onClick={() => openNotif(n)}
                        className={`w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-secondary/40 transition cursor-pointer ${n.is_read ? "" : "bg-primary/[0.04]"}`}>
                        <span className={`mt-0.5 flex-shrink-0 h-7 w-7 rounded-full grid place-items-center ${n.type === "commitment" ? "bg-primary/10 text-primary" : n.type === "admin_invite" ? "bg-primary/10 text-primary" : "bg-accent/10 text-accent"}`}>
                          {n.type === "commitment" ? <Gift className="h-3.5 w-3.5" /> : n.type === "admin_invite" ? <Shield className="h-3.5 w-3.5" /> : <MessageCircleHeart className="h-3.5 w-3.5" />}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm font-medium text-foreground leading-snug">{n.title}</span>
                          {n.body && <span className="block text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</span>}
                          <span className="block text-[11px] text-muted-foreground mt-1">{timeAgo(n.created_at)}</span>

                          {/* Thank You section for commitment notifications */}
                          {n.type === "commitment" && n.entity_id && (
                            <div className="mt-2 pt-1.5 border-t border-border/50" onClick={e => e.stopPropagation()}>
                              {n.thank_you_sent_at ? (
                                <div className="inline-flex items-center gap-1 text-[11px] text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/40 border border-green-200/80 rounded px-2 py-0.5">
                                  <Check className="h-3 w-3 shrink-0" />
                                  <span className="font-medium">Thank-you sent</span>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={sendingThankYouId === n.id}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border border-[#5c1220]/30 hover:border-[#5c1220] text-[#5c1220] hover:bg-[#5c1220]/5 transition-all shadow-sm"
                                  onClick={(e) => sendThankYou(n, e)}
                                >
                                  <Heart className="h-3 w-3 fill-[#5c1220]" />
                                  {sendingThankYouId === n.id ? "Sending..." : "Say Thank You"}
                                </button>
                              )}
                            </div>
                          )}
                        </span>
                        
                        {n.type === "admin_invite" && (
                          <div className="flex gap-1 flex-shrink-0 ml-2 mt-1" onClick={e => e.stopPropagation()}>
                            <button onClick={(e) => handleAdminInvite(n, true, e)}
                              className="h-7 w-7 rounded-full border border-border bg-card flex items-center justify-center hover:border-primary hover:text-primary transition" title="Accept Invite">
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={(e) => handleAdminInvite(n, false, e)}
                              className="h-7 w-7 rounded-full border border-border bg-card flex items-center justify-center hover:border-destructive hover:text-destructive transition" title="Decline Invite">
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        
                        {!n.is_read && n.type !== "admin_invite" && <span className="mt-1.5 h-2 w-2 rounded-full bg-primary flex-shrink-0" />}
                      </div>
                    ))}
                  </div>
                )}

                {/* Cheers awaiting approval (action required) */}
                {cheers.length > 0 && (
                  <div className="px-4 py-3">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
                      <MessageCircleHeart className="h-3.5 w-3.5 text-accent" />
                      Cheers awaiting approval
                    </div>
                    <div className="space-y-2">
                      {cheers.map(c => (
                        <div key={c.id} className="flex items-start gap-3 bg-secondary/40 rounded-xl p-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-accent italic leading-snug text-foreground/90 line-clamp-2">"{c.message}"</p>
                            <p className="text-xs text-muted-foreground mt-1">{c.guest_name}</p>
                          </div>
                          <div className="flex gap-1 flex-shrink-0">
                            <button onClick={() => decide(c.id, true)}
                              className="h-7 w-7 rounded-full border border-border bg-card flex items-center justify-center hover:border-primary hover:text-primary transition">
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => decide(c.id, false)}
                              className="h-7 w-7 rounded-full border border-border bg-card flex items-center justify-center hover:border-destructive hover:text-destructive transition">
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {flagged.length > 0 && (
                  <div className="px-4 py-3">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
                      <Flag className="h-3.5 w-3.5 text-destructive" />
                      Flagged items
                    </div>
                    <div className="space-y-2">
                      {flagged.map(f => (
                        <div key={f.id} className="bg-destructive/5 border border-destructive/20 rounded-xl p-3">
                          <p className="text-sm font-medium text-foreground">{f.name}</p>
                          {f.flagged_reason && <p className="text-xs text-destructive mt-0.5">{f.flagged_reason}</p>}
                          <p className="text-xs text-muted-foreground mt-1">Under admin review.</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-border px-4 py-3">
            <button onClick={() => { setOpen(false); navigate("/dashboard?tab=notifications"); }}
              className="w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:underline font-medium">
              View all in dashboard <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
