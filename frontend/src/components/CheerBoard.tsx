import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageCircleHeart, Send, Trash2, Flag } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { ReportDialog } from "./ReportDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const schema = z.object({
  guest_name: z.string().trim().min(1, "Please enter your name").max(60, "Name is too long"),
  message: z.string().trim().min(1, "Please write a message").max(280, "Message is too long (max 280)"),
});

interface Cheer { id: string; guest_name: string; message: string; created_at: string; gifter_user_id?: string; }

export function CheerBoard({ wishlistId, ownerId }: { wishlistId: string; ownerId?: string }) {
  const { user } = useAuth();
  const [cheers, setCheers] = useState<Cheer[]>([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [deletingCheerId, setDeletingCheerId] = useState<string | null>(null);
  const [hiddenCheers, setHiddenCheers] = useState<string[]>([]);
  
  const LOCAL_CHEERS_KEY = "pickabuuu_my_cheers";
  const LOCAL_HIDDEN_KEY = "pickabuuu_hidden_cheers";
  const [myCheers, setMyCheers] = useState<Record<string, string>>({});
  
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(LOCAL_CHEERS_KEY) || "{}");
      setMyCheers(stored);
      const storedHidden = JSON.parse(localStorage.getItem(LOCAL_HIDDEN_KEY) || "[]");
      setHiddenCheers(storedHidden);
    } catch { /* ignore */ }
  }, []);

  const isOwner = !!user && !!ownerId && user.id === ownerId;

  const load = async () => {
    try {
      const data = await api.get<Cheer[]>(`/cheers/${wishlistId}`);
      setCheers(data ?? []);
    } catch { /* ignore */ }
  };
  useEffect(() => { load(); }, [wishlistId]); // eslint-disable-line
  // Prefill the name for signed-in users (without clobbering what a guest typed).
  useEffect(() => { if (user?.name) setName(prev => prev || user.name!); }, [user]);

  const submit = async () => {
    const parsed = schema.safeParse({ guest_name: name, message: msg });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);
    setSaving(true);
    try {
      const res = await api.post<{ id: string; delete_token?: string }>("/cheers", {
        wishlist_id: wishlistId,
        guest_name: parsed.data.guest_name,
        message: parsed.data.message,
      });
      
      if (res && res.id && res.delete_token) {
        const stored = JSON.parse(localStorage.getItem(LOCAL_CHEERS_KEY) || "{}");
        stored[res.id] = res.delete_token;
        localStorage.setItem(LOCAL_CHEERS_KEY, JSON.stringify(stored));
        setMyCheers({ ...stored });
      }
      
      const newCheer: Cheer = {
        id: res.id,
        guest_name: parsed.data.guest_name,
        message: parsed.data.message,
        created_at: new Date().toISOString(),
        gifter_user_id: user?.id
      };
      setCheers(prev => [newCheer, ...prev]);
      
      setName(""); setMsg("");
      toast.success("Cheer posted!");
    } catch (e: any) { toast.error(e.message); }
    setSaving(false);
  };

  const confirmDelete = async (type: "both" | "me") => {
    if (!deletingCheerId) return;
    const id = deletingCheerId;
    
    if (type === "me") {
      const updated = [...hiddenCheers, id];
      setHiddenCheers(updated);
      localStorage.setItem(LOCAL_HIDDEN_KEY, JSON.stringify(updated));
      toast.success("Cheer deleted for you");
      setDeletingCheerId(null);
      return;
    }

    try {
      const token = myCheers[id];
      await api.delete(`/cheers/${id}`, token ? { "x-cheer-token": token } : undefined);
      setCheers((prev) => prev.filter((c) => c.id !== id));
      
      if (token) {
        const stored = JSON.parse(localStorage.getItem(LOCAL_CHEERS_KEY) || "{}");
        delete stored[id];
        localStorage.setItem(LOCAL_CHEERS_KEY, JSON.stringify(stored));
        setMyCheers({ ...stored });
      }
      
      toast.success("Cheer deleted for everyone");
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to delete");
    }
    setDeletingCheerId(null);
  };

  const flagCheer = async (reason: string) => {
    if (!reportingId) return;
    try {
      await api.post(`/cheers/${reportingId}/flag`, { reason });
      toast.success("Cheer reported to moderators.");
      setCheers((prev) => prev.filter((c) => c.id !== reportingId));
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to flag cheer");
    }
  };

  return (
    <section className="border-t border-border bg-accent/30 mt-12">
      <div className="container max-w-3xl py-14">
        <div className="text-center mb-8">
          <div className="h-12 w-12 rounded-2xl bg-[hsl(351,84%,21%)]/10 text-[hsl(351,84%,21%)] mx-auto mb-3.5 grid place-items-center border border-[hsl(351,84%,21%)]/15 shadow-sm">
            <MessageCircleHeart className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h2 className="font-display text-3xl md:text-4xl mb-2">
            {isOwner ? "Cheers" : "Leave a cheer"}
          </h2>
          <p className="text-muted-foreground">
            {isOwner
              ? (cheers.length > 0 ? "Notes from your friends." : "No cheers yet. When friends leave notes, they will appear here.")
              : "A short note for the host."}
          </p>
        </div>

        {!isOwner && (
          <div className="bg-card border border-border rounded-2xl p-5 mb-8 space-y-3">
            <div>
              <Label htmlFor="cheer-name">Your name</Label>
              <Input id="cheer-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Priya" />
            </div>
            <div>
              <Label htmlFor="cheer-msg">Message</Label>
              <Textarea id="cheer-msg" value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} maxLength={280} placeholder="Wishing you the best…" />
              <div className="text-xs text-muted-foreground text-right mt-1">{msg.length}/280</div>
            </div>
            <Button onClick={submit} disabled={saving} className="rounded-full bg-foreground text-background hover:bg-foreground/90">
              <Send className="mr-1 h-4 w-4" /> {saving ? "Posting…" : "Post cheer"}
            </Button>
            <p className="text-xs text-muted-foreground">Your cheer will appear publicly on this wishlist.</p>
          </div>
        )}

        {cheers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {cheers.filter(c => !hiddenCheers.includes(c.id)).map((c) => (
              <div key={c.id} className="bg-card border border-border rounded-xl p-4 relative group pr-10">
                <p className="font-accent text-base text-foreground/90 break-words break-all">"{c.message}"</p>
                <div className="text-xs text-muted-foreground mt-2 break-words break-all">{c.guest_name}</div>
                <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {isOwner && (
                    <button onClick={() => setReportingId(c.id)} title="Report this cheer" className="p-1.5 text-muted-foreground/50 hover:text-destructive">
                      <Flag className="h-4 w-4" />
                    </button>
                  )}
                  {(isOwner || myCheers[c.id] || (user?.id && c.gifter_user_id === user.id)) && (
                    <button onClick={() => setDeletingCheerId(c.id)} title="Delete cheer" className="p-1.5 text-muted-foreground/50 hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ReportDialog 
        isOpen={!!reportingId} 
        onClose={() => setReportingId(null)} 
        onSubmit={flagCheer} 
        title="Report this cheer"
        description="Please provide a reason for reporting this cheer. It will be hidden immediately and sent to our moderators for review."
      />

      <Dialog open={!!deletingCheerId} onOpenChange={(o) => !o && setDeletingCheerId(null)}>
        <DialogContent className="max-w-xs sm:max-w-sm rounded-3xl p-0 overflow-hidden border border-border shadow-pop [&>button]:text-primary-foreground [&>button]:hover:text-primary-foreground/70 [&>button]:hover:bg-primary-foreground/10">
          <div className="bg-primary text-primary-foreground py-8 text-center px-6">
            <DialogTitle className="font-display text-3xl mb-2 font-normal">Delete Cheer</DialogTitle>
            <div className="text-[10px] uppercase tracking-[0.2em] text-primary-foreground/70">Gifting · Gracefully</div>
          </div>
          
          <div className="bg-card px-6 pb-8 pt-4 space-y-5">
            <div className="gold-rule text-[10px]">◈</div>
            
            <p className="text-center text-sm text-foreground/80 leading-relaxed">
              Do you want to permanently remove this cheer for everyone, or just hide it from your view?
            </p>
            
            <div className="gold-rule text-[10px]">◈</div>

            <div className="space-y-3 pt-2">
              <Button className="w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-medium tracking-wider text-xs" onClick={() => confirmDelete("both")}>
                DELETE FOR EVERYONE
              </Button>
              <Button variant="outline" className="w-full rounded-full bg-transparent border-border/80 text-foreground hover:bg-secondary font-medium tracking-wider text-xs" onClick={() => confirmDelete("me")}>
                DELETE FOR MYSELF
              </Button>
              <Button variant="ghost" className="w-full rounded-full text-muted-foreground hover:text-foreground font-medium tracking-wider text-xs" onClick={() => setDeletingCheerId(null)}>
                CANCEL
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
