import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Trash2, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AlertTriangle } from "lucide-react";

interface Collab {
  id: string;
  invited_email: string;
  status: string;
  collaborator_user_id: string | null;
  created_at: string;
}

export function CoHostsPanel({ wishlistId }: { wishlistId: string }) {
  const [list, setList] = useState<Collab[]>([]);
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [blockedAlert, setBlockedAlert] = useState(false);

  const load = async () => {
    try {
      const data = await api.get<Collab[]>(`/cohosts/${wishlistId}`);
      setList(data ?? []);
    } catch { /* ignore */ }
  };
  useEffect(() => { load(); }, [wishlistId]); // eslint-disable-line

  const invite = async () => {
    const parsed = z.string().email().safeParse(email.trim());
    if (!parsed.success) return toast.error("Enter a valid email");
    setSaving(true);
    try {
      await api.post("/cohosts", {
        wishlist_id: wishlistId,
        invited_email: parsed.data.toLowerCase(),
      });
      setEmail("");
      toast.success("Co-host invited. They get edit access once they sign in with this email.");
      load();
    } catch (e: any) { 
      const msg = e.message || "";
      if (msg.includes("blocked")) {
        setBlockedAlert(true);
      } else {
        toast.error(msg); 
      }
    }
    setSaving(false);
  };

  const [removingId, setRemovingId] = useState<string | null>(null);

  const confirmRemove = (id: string) => {
    setRemovingId(id);
  };

  const executeRemove = async () => {
    if (!removingId) return;
    try {
      await api.delete(`/cohosts/${removingId}`);
      toast.success("Removed");
      load();
    } catch (e: any) { toast.error(e.message); }
    setRemovingId(null);
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-primary" />
        <h3 className="font-display text-xl">Co-hosts</h3>
      </div>
      <p className="text-sm text-muted-foreground">
        Invite a spouse, sibling or close friend to edit this wishlist with you. Use the email address they sign in with.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
        <div>
          <Label className="text-xs">Their email</Label>
          <Input type="email" placeholder="cohost@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <Button onClick={invite} disabled={saving} className="rounded-full self-end bg-foreground text-background hover:bg-foreground/90">
          {saving ? "Inviting…" : "Invite"}
        </Button>
      </div>

      {list.length > 0 && (
        <div className="divide-y divide-border border border-border rounded-xl">
          {list.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-2 p-3 text-sm">
              <div className="min-w-0 flex-1">
                <div className="truncate">{c.invited_email}</div>
                <div className="text-xs text-muted-foreground inline-flex items-center gap-1">
                  {c.status === "accepted" ? (
                    <><CheckCircle2 className="h-3 w-3 text-green-600" /> Active</>
                  ) : c.collaborator_user_id ? (
                    <><Clock className="h-3 w-3 text-yellow-600" /> Pending acceptance</>
                  ) : (
                    <><Clock className="h-3 w-3 text-yellow-600" /> Pending sign-in</>
                  )}
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => confirmRemove(c.id)} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Remove co-host confirmation */}
      <AlertDialog open={!!removingId} onOpenChange={(o) => !o && setRemovingId(null)}>
        <AlertDialogContent className="bg-[#fdf8f2] border-[#e8d8c0]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#3d1018] text-xl font-bold flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-[#5c1220]" /> Remove Co-host
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#5a3030] text-base pt-2">
              Are you sure you want to remove this co-host? They will lose access to edit this wishlist.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 flex gap-2">
            <Button variant="outline" className="rounded-full border-[#e8d8c0] text-[#3d1018]" onClick={() => setRemovingId(null)}>Cancel</Button>
            <AlertDialogAction className="bg-[#3d1018] text-white hover:bg-[#5a1c27] rounded-full" onClick={executeRemove}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Blocked user alert */}
      <AlertDialog open={blockedAlert} onOpenChange={setBlockedAlert}>
        <AlertDialogContent className="bg-[#fdf8f2] border-[#e8d8c0]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#3d1018] text-xl font-bold flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-[#5c1220]" /> Cannot Invite
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#5a3030] text-base pt-2">
              Sorry, you have blocked this person. You must unblock them before inviting them as a co-host.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4">
            <AlertDialogAction className="bg-[#3d1018] text-white hover:bg-[#5a1c27] rounded-full" onClick={() => setBlockedAlert(false)}>
              Okay
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
