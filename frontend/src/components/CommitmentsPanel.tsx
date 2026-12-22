import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Gift, CheckCircle2, Heart, MailCheck, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { subscribeWishlistUpdate } from "@/lib/events";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Row {
  id: string;
  wish_item_id: string;
  gifter_name: string;
  gifter_email: string;
  gift_message: string | null;
  pledge_amount: number | null;
  reveal_name: boolean;
  committed_at: string;
  received_at: string | null;
  thank_you_message: string | null;
  thank_you_sent_at: string | null;
  item_name: string;
  item_image: string | null;
}

export function CommitmentsPanel({ wishlistId }: { wishlistId: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [editAmount, setEditAmount] = useState<Record<string, string>>({});
  const [isEditingAmount, setIsEditingAmount] = useState<Record<string, boolean>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [rejectingRow, setRejectingRow] = useState<Row | null>(null);
  const [rejecting, setRejecting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.get<Row[]>(`/commitments?wishlist_id=${wishlistId}`);
      setRows(data ?? []);
    } catch { /* ignore */ }
    setLoading(false);
  };
  useEffect(() => {
    load();
    const handleNotif = (e: any) => {
      const n = e.detail;
      if (
        n?.type === "commitment" || 
        n?.type === "commitment_cancelled" || 
        n?.type === "thank_you" || 
        n?.type === "item_received"
      ) {
        load();
      }
    };
    window.addEventListener("new-notification", handleNotif);
    window.addEventListener("thank-you-sent", () => load());
    const unsub = subscribeWishlistUpdate(() => load());

    return () => {
      window.removeEventListener("new-notification", handleNotif);
      window.removeEventListener("thank-you-sent", () => load());
      unsub();
    };
  }, [wishlistId]);

  const markReceived = async (r: Row) => {
    const msg = (draft[r.id] ?? "").trim() ||
      `Thank you so much for ${r.item_name ?? "the gift"}. It means the world!`;
    const amt = editAmount[r.id] ? Number(editAmount[r.id]) : undefined;
    const now = new Date().toISOString();
    setSavingId(r.id);
    try {
      await api.put(`/commitments/${r.id}`, {
        received_at: now,
        thank_you_sent_at: now,
        thank_you_message: msg,
        ...(amt !== undefined ? { pledge_amount: amt } : {})
      });
      toast.success("Marked received. Thank-you sent.");
      window.dispatchEvent(new CustomEvent("thank-you-sent", { detail: { commitmentId: r.id } }));
      load();
    } catch (e: any) { toast.error(e.message); }
    setSavingId(null);
  };

  const executeReject = async () => {
    if (!rejectingRow) return;
    setRejecting(true);
    try {
      await api.delete(`/commitments/${rejectingRow.id}`);
      toast.success("Gift rejected and removed.");
      setRejectingRow(null);
      load();
    } catch (e: any) {
      toast.error(e.message || "Failed to reject gift");
    } finally {
      setRejecting(false);
    }
  };

  if (loading) return <div className="h-24 rounded-2xl bg-secondary/40 animate-pulse" />;
  if (rows.length === 0) return null;

  const pending = rows.filter(r => !r.received_at);
  const received = rows.filter(r => r.received_at);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl">Gifts on the way</h2>
        <p className="text-sm text-muted-foreground mt-1">Mark items as received to auto-send a thank-you note to your gifter.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {pending.map((r) => (
          <div key={r.id} className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex gap-3 items-center">
              <div className="h-12 w-12 rounded-lg bg-secondary overflow-hidden grid place-items-center shrink-0 text-muted-foreground/50">
                {r.item_image
                  ? <img src={r.item_image} alt="Gift item" className="h-full w-full object-cover" />
                  : <Gift className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">{r.item_name ?? "Gift"}</div>
                <div className="text-xs text-muted-foreground flex flex-wrap gap-1 items-center mt-1">
                  From {r.reveal_name ? r.gifter_name : "Someone special"}
                  {r.pledge_amount !== null && (
                    <>
                      <span className="mx-0.5">·</span>
                      {isEditingAmount[r.id] ? (
                         <div className="flex items-center gap-1.5 bg-background border border-border rounded px-1.5 py-0.5">
                           <span>₹</span>
                           <input 
                             type="number" 
                             min={0} 
                             value={editAmount[r.id] ?? r.pledge_amount} 
                             onChange={e => setEditAmount(prev => ({...prev, [r.id]: e.target.value}))} 
                             className="w-16 bg-transparent outline-none text-xs" 
                           />
                           <button onClick={() => setIsEditingAmount(prev => ({...prev, [r.id]: false}))} className="text-[10px] bg-secondary text-foreground px-1.5 rounded ml-1 font-medium hover:bg-secondary/80">Done</button>
                         </div>
                      ) : (
                         <span className="font-medium text-foreground bg-primary/10 px-2 py-0.5 rounded text-[10px]">
                           ₹{Number(editAmount[r.id] ?? r.pledge_amount).toLocaleString("en-IN")}
                           <button onClick={() => setIsEditingAmount(prev => ({...prev, [r.id]: true}))} className="text-primary hover:underline ml-1.5">Edit</button>
                         </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
            {r.gift_message && (
              <p className="text-xs italic text-muted-foreground line-clamp-2 px-1">"{r.gift_message}"</p>
            )}
            <Textarea
              rows={2}
              maxLength={500}
              placeholder="Optional thank-you message (we'll add a default if blank)"
              value={draft[r.id] ?? ""}
              onChange={(e) => setDraft(d => ({ ...d, [r.id]: e.target.value }))}
            />
            <div className="flex gap-2">
              <Button
                onClick={() => markReceived(r)}
                disabled={savingId === r.id}
                className="flex-1 rounded-full bg-foreground text-background hover:bg-foreground/90"
                size="sm"
              >
                <Heart className="mr-1 h-4 w-4" />
                {savingId === r.id ? "Saving…" : "Mark received & say thanks"}
              </Button>
              <Button
                onClick={() => setRejectingRow(r)}
                disabled={savingId === r.id || (rejecting && rejectingRow?.id === r.id)}
                variant="outline"
                className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                size="sm"
              >
                Reject
              </Button>
            </div>
          </div>
        ))}
      </div>

      {received.length > 0 && (
        <details className="bg-card border border-border rounded-2xl p-4">
          <summary className="cursor-pointer text-sm font-medium inline-flex items-center gap-2">
            <MailCheck className="h-4 w-4 text-primary" /> Thank-yous sent ({received.length})
          </summary>
          <div className="mt-3 space-y-2">
            {received.map((r) => (
              <div key={r.id} className="text-sm flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                <span className="truncate">{r.item_name} · {r.reveal_name ? r.gifter_name : "Someone special"}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Custom Luxury AlertDialog for Reject Gift */}
      <AlertDialog open={!!rejectingRow} onOpenChange={(o) => !o && !rejecting && setRejectingRow(null)}>
        <AlertDialogContent className="bg-[#fdf8f2] border-[#e8d8c0] rounded-2xl max-w-md shadow-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#3d1018] text-xl font-bold flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" /> Reject Gift
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#5a3030] text-sm pt-2 leading-relaxed">
              Are you sure you want to reject this gift from <strong className="text-[#3d1018]">{rejectingRow?.reveal_name ? rejectingRow.gifter_name : "Someone special"}</strong>? It will be deleted permanently and made available for other guests again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 flex gap-2 sm:justify-end">
            <AlertDialogCancel
              disabled={rejecting}
              onClick={() => setRejectingRow(null)}
              className="rounded-full border-[#e8d8c0] text-[#5a3030] hover:bg-[#e8d8c0]/40"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={rejecting}
              onClick={(e) => {
                e.preventDefault();
                executeReject();
              }}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {rejecting ? "Rejecting..." : "Reject Gift"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
