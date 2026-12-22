import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Bell, Check, X, MessageCircleHeart, Flag, Gift, Shield, Trash2, Heart, Send } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

interface Cheer { id: string; guest_name: string; message: string; wishlist_id: string; created_at: string; }
interface Flagged { id: string; name: string; flagged_reason: string | null; wishlist_id: string; }
interface Notif {
  id: string; type: string; title: string; body: string | null;
  link: string | null; entity_id: string | null; is_read: number; created_at: string;
  thank_you_sent_at?: string | null;
  thank_you_message?: string | null;
  reveal_name?: number | boolean | null;
  gifter_name?: string | null;
}

function timeAgo(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function NotificationsPanel({ wishlistIds, onRead }: { wishlistIds: string[]; onRead?: () => void }) {
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [flagged, setFlagged] = useState<Flagged[]>([]);
  const [visibleCount, setVisibleCount] = useState(10);
  const [deletingNotifId, setDeletingNotifId] = useState<string | null>(null);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [customMessage, setCustomMessage] = useState<Record<string, string>>({});
  const [sendingThankYouId, setSendingThankYouId] = useState<string | null>(null);
  const navigate = useNavigate();

  const sendThankYou = async (n: Notif) => {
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
    try {
      const [feed, pending] = await Promise.all([
        api.get<Notif[]>("/notifications?limit=50").catch(() => []),
        wishlistIds.length
          ? api.get<{ flagged: Flagged[] }>("/cheers/pending").catch(() => ({ flagged: [] }))
          : Promise.resolve({ flagged: [] }),
      ]);
      setNotifs(feed ?? []);
      setFlagged(pending?.flagged ?? []);
      // Viewing the panel marks feed notifications read, then refreshes the badge.
      if ((feed ?? []).some((n) => !n.is_read)) {
        await api.post("/notifications/read-all").catch(() => {});
        onRead?.();
      }
    } catch { /* ignore */ }
  };
  useEffect(() => { load(); }, [wishlistIds.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const decide = async (id: string, approve: boolean) => {
    try {
      await api.put(`/cheers/${id}`, { approval_status: approve ? "approved" : "rejected" });
      toast.success(approve ? "Cheer approved" : "Cheer hidden");
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleAdminInvite = async (notif: Notif, accept: boolean, e: React.MouseEvent) => {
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
    }
  };

  const confirmDeleteNotif = async () => {
    if (!deletingNotifId) return;
    try {
      await api.delete(`/notifications/${deletingNotifId}`);
      toast.success("Notification removed.");
      setNotifs(prev => prev.filter(n => n.id !== deletingNotifId));
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setDeletingNotifId(null);
    }
  };

  const isEmpty = notifs.length === 0 && flagged.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Bell className="h-5 w-5 text-primary" />
        <h2 className="font-display text-2xl">Notifications</h2>
      </div>

      {isEmpty ? (
        <div className="rounded-3xl bg-card border border-dashed border-border p-10 text-center text-muted-foreground">
          {wishlistIds.length === 0
            ? "Create a wishlist to start receiving cheers and gift updates."
            : "You're all caught up — no notifications right now."}
        </div>
      ) : (
        <>
          {/* Activity feed */}
          {notifs.length > 0 && (
            <section className="space-y-2">
              {notifs.slice(0, visibleCount).map((n) => (
                <div key={n.id} onClick={() => n.link && navigate(n.link)}
                  className={`w-full text-left flex items-start gap-3 bg-card border border-border rounded-xl p-4 transition ${n.link ? 'cursor-pointer hover:border-primary/40' : ''} ${n.is_read ? "" : "ring-1 ring-primary/20"}`}>
                  <span className={`mt-0.5 flex-shrink-0 h-8 w-8 rounded-full grid place-items-center ${n.type === "commitment" ? "bg-primary/10 text-primary" : n.type === "admin_invite" ? "bg-primary/10 text-primary" : "bg-accent/10 text-accent"}`}>
                    {n.type === "commitment" ? <Gift className="h-4 w-4" /> : n.type === "admin_invite" ? <Shield className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-foreground">{n.title}</span>
                    {n.body && <span className="block text-xs text-muted-foreground mt-0.5">{n.body}</span>}
                    <span className="block text-[11px] text-muted-foreground mt-1">{timeAgo(n.created_at)}</span>

                    {/* Thank You section for commitment notifications */}
                    {n.type === "commitment" && n.entity_id && (
                      <div className="mt-2.5 pt-2 border-t border-border/60" onClick={e => e.stopPropagation()}>
                        {n.thank_you_sent_at ? (
                          <div className="inline-flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/40 border border-green-200/80 dark:border-green-800/50 rounded-lg px-2.5 py-1">
                            <Check className="h-3.5 w-3.5 shrink-0" />
                            <span className="font-semibold">Thank-you note sent:</span>
                            <span className="italic truncate max-w-[260px] sm:max-w-sm">"{n.thank_you_message}"</span>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={sendingThankYouId === n.id}
                            className="h-7 text-xs rounded-full gap-1.5 border-[#5c1220]/30 hover:border-[#5c1220] text-[#5c1220] hover:bg-[#5c1220]/5 transition-all shadow-sm"
                            onClick={() => sendThankYou(n)}
                          >
                            <Heart className="h-3 w-3 fill-[#5c1220]" />
                            {sendingThankYouId === n.id ? "Sending..." : "Say Thank You"}
                          </Button>
                        )}
                      </div>
                    )}
                  </span>
                  
                  {n.type === "admin_invite" ? (
                    <div className="flex gap-2 flex-shrink-0 ml-2 mt-1">
                      <button onClick={(e) => handleAdminInvite(n, true, e)}
                        className="h-8 w-8 rounded-full border border-border bg-card flex items-center justify-center hover:border-primary hover:text-primary transition" title="Accept Invite">
                        <Check className="h-4 w-4" />
                      </button>
                      <button onClick={(e) => handleAdminInvite(n, false, e)}
                        className="h-8 w-8 rounded-full border border-border bg-card flex items-center justify-center hover:border-destructive hover:text-destructive transition" title="Decline Invite">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button onClick={(e) => { e.stopPropagation(); setDeletingNotifId(n.id); }}
                      className="p-2 text-muted-foreground/40 hover:text-primary flex-shrink-0 ml-2 -mr-2 transition-colors"
                      title="Delete notification">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
              
              {(visibleCount < notifs.length || visibleCount > 10) && (
                <div className="pt-3 pb-1 text-center flex items-center justify-center gap-2">
                  {visibleCount < notifs.length && (
                    <Button variant="outline" className="rounded-full h-8 px-6 text-xs text-muted-foreground border-border" onClick={() => setVisibleCount(v => v + 10)}>
                      Show more
                    </Button>
                  )}
                  {visibleCount > 10 && (
                    <Button variant="outline" className="rounded-full h-8 px-6 text-xs text-muted-foreground border-border" onClick={() => setVisibleCount(v => Math.max(10, v - 10))}>
                      Show less
                    </Button>
                  )}
                </div>
              )}
            </section>
          )}



          {/* Flagged items */}
          {flagged.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm uppercase tracking-wider text-muted-foreground inline-flex items-center gap-2">
                <Flag className="h-4 w-4" /> Items flagged for review
              </h3>
              <div className="space-y-2">
                {flagged.map((f) => (
                  <div key={f.id} className="bg-card border border-border rounded-xl p-4">
                    <div className="font-medium">{f.name}</div>
                    {f.flagged_reason && <div className="text-xs text-destructive mt-1">{f.flagged_reason}</div>}
                    <div className="text-xs text-muted-foreground mt-1">An admin will review this item shortly.</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <Dialog open={!!deletingNotifId} onOpenChange={(o) => !o && setDeletingNotifId(null)}>
        <DialogContent className="max-w-xs sm:max-w-sm rounded-3xl p-0 overflow-hidden border border-border shadow-pop [&>button]:text-primary-foreground [&>button]:hover:text-primary-foreground/70 [&>button]:hover:bg-primary-foreground/10">
          <div className="bg-primary text-primary-foreground py-8 text-center px-6">
            <DialogTitle className="font-display text-3xl mb-2 font-normal">Delete Notification</DialogTitle>
            <div className="text-[10px] uppercase tracking-[0.2em] text-primary-foreground/70">Gifting · Gracefully</div>
          </div>
          
          <div className="bg-card px-6 pb-8 pt-4 space-y-5">
            <div className="gold-rule text-[10px]">◈</div>
            
            <p className="text-center text-sm text-foreground/80 leading-relaxed">
              Do you want to permanently remove this notification?
            </p>
            
            <div className="gold-rule text-[10px]">◈</div>

            <div className="space-y-3 pt-2">
              <Button className="w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-medium tracking-wider text-xs" onClick={() => confirmDeleteNotif()}>
                DELETE FOR MYSELF
              </Button>
              <Button variant="ghost" className="w-full rounded-full text-muted-foreground hover:text-foreground font-medium tracking-wider text-xs" onClick={() => setDeletingNotifId(null)}>
                CANCEL
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
