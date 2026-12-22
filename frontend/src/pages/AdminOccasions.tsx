import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

interface Occasion {
  id: string; slug: string; name: string; is_active: boolean;
}

export default function AdminOccasions() {
  const { user } = useAuth();
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Occasion | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setOccasions(await api.get<Occasion[]>("/admin/occasions")); }
    catch { setOccasions([]); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleActive = async (o: Occasion) => {
    setOccasions((x) => x.map((i) => (i.id === o.id ? { ...i, is_active: !i.is_active } : i)));
    try { await api.put(`/admin/occasions/${o.id}`, { is_active: !o.is_active }); }
    catch (e: any) { toast.error(e?.message ?? "Failed"); load(); }
  };

  const remove = async (id: string) => {
    try { await api.delete(`/admin/occasions/${id}`); setOccasions((x) => x.filter((i) => i.id !== id)); toast.success("Occasion deleted"); }
    catch (e: any) { toast.error(e?.message ?? "Failed"); }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <Seo title="Admin · Occasions" noindex />

      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl">Occasions</h2>
          <p className="text-sm text-muted-foreground">The occasion templates users pick when creating a wishlist.</p>
        </div>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}>
          <DialogTrigger asChild>
            <Button className="rounded-full h-10 gap-1.5" disabled={user?.admin_role === "support"}><Plus className="h-4 w-4" /> New occasion</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle className="font-display text-2xl">{editing ? "Edit" : "New"} occasion</DialogTitle></DialogHeader>
            <OccasionForm initial={editing} onSaved={() => { setOpen(false); setEditing(null); load(); }} />
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-3xl" />)}
        </div>
      ) : occasions.length === 0 ? (
        <div className="border border-dashed border-border rounded-3xl p-12 text-center text-muted-foreground">No occasions defined yet.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {occasions.map((o) => (
            <div key={o.id} className="bg-card border border-border rounded-3xl p-5 shadow-soft flex flex-col">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-2xl grid place-items-center font-display text-lg font-semibold bg-primary/10 text-primary">
                  {o.name[0]}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span>Active</span>
                  <Switch checked={o.is_active} onCheckedChange={() => toggleActive(o)} disabled={user?.admin_role === "support"} />
                </div>
              </div>
              <div className="mt-3">
                <h4 className="font-display text-lg">{o.name}</h4>
                <p className="text-xs text-muted-foreground mt-0.5">Slug: <code className="bg-secondary/60 rounded px-1 text-[10px]">{o.slug}</code></p>
              </div>
              <div className="flex items-center justify-end border-t border-border/80 pt-4 mt-auto">
                {user?.admin_role !== "support" && (
                <div className="flex items-center gap-1">
                  <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full" onClick={() => { setEditing(o); setOpen(true); }}>
                    <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete "{o.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>Users won't be able to pick this occasion anymore.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove(o.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function OccasionForm({ initial, onSaved }: { initial: Occasion | null; onSaved: () => void }) {
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!slug.trim() || !name.trim()) return toast.error("Slug and name are required");
    setSaving(true);
    const payload = { slug: slug.trim(), name: name.trim() };
    try {
      if (initial) await api.put(`/admin/occasions/${initial.id}`, payload);
      else await api.post("/admin/occasions", payload);
      toast.success("Occasion saved");
      onSaved();
    } catch (e: any) { toast.error(e?.message ?? "Could not save"); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-4 pt-2">
      <div className="space-y-1">
        <Label>Name (visible to users)</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Baby Shower" className="rounded-xl h-11" />
      </div>
      <div className="space-y-1">
        <Label>Slug (unique identifier)</Label>
        <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="e.g. baby_shower" disabled={!!initial} className="rounded-xl h-11" />
      </div>
      <Button onClick={save} disabled={saving} className="w-full rounded-full h-11 font-semibold mt-2">
        {saving ? "Saving…" : "Save occasion"}
      </Button>
    </div>
  );
}
