import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { ShieldAlert, Check, Trash2, CheckCircle2, ExternalLink, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Combobox } from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";

interface Flagged {
  id: string; name: string; description: string | null; image_url: string | null;
  cost: number | null; flagged_reason: string | null; flagged_at: string | null;
  event_name: string | null; slug: string | null; owner_email: string | null;
  item_type?: string;
}

const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");

import { useAuth } from "@/hooks/useAuth";

export default function AdminModeration() {
  const { user } = useAuth();
  const [items, setItems] = useState<Flagged[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [dateRange, setDateRange] = useState("all");

  const load = useCallback(async (q?: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (q) qs.set("search", q);
      if (type !== "all") qs.set("type", type);
      if (dateRange !== "all") qs.set("date_range", dateRange);
      setItems(await api.get<Flagged[]>(`/admin/moderation?${qs.toString()}`));
    }
    catch { setItems([]); }
    setLoading(false);
  }, [type, dateRange]);

  useEffect(() => {
    const t = setTimeout(() => load(search.trim() || undefined), 350);
    return () => clearTimeout(t);
  }, [search, type, dateRange, load]);

  const approve = async (id: string) => {
    setBusy(id);
    try {
      await api.post(`/admin/moderation/dismiss/${id}`, {});
      setItems((x) => x.filter((i) => i.id !== id));
      window.dispatchEvent(new Event("admin-refresh-badges"));
      toast.success("Item approved — flag cleared.");
    } catch (e: any) { toast.error(e?.message ?? "Failed"); }
    finally { setBusy(null); }
  };

  const remove = async (id: string) => {
    setBusy(id);
    try {
      await api.delete(`/admin/moderation/${id}`);
      setItems((x) => x.filter((i) => i.id !== id));
      window.dispatchEvent(new Event("admin-refresh-badges"));
      toast.success("Item deleted.");
    } catch (e: any) { toast.error(e?.message ?? "Failed"); }
    finally { setBusy(null); }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <Seo title="Admin · Moderation" noindex />

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl">Moderation</h2>
          <p className="text-sm text-muted-foreground">Review items guests have flagged. Approve to clear the flag, or delete the item.</p>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap items-center bg-secondary/20 p-3 rounded-2xl border border-border/50">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Search flagged items, reasons or email…"
            className="pl-9 h-9 rounded-full bg-background" 
          />
        </div>
        <Combobox
          options={[
            { value: "all", label: "All Types" },
            { value: "item", label: "Wish Item" },
            { value: "cheer", label: "Cheer" },
            { value: "wishlist", label: "Wishlist" }
          ]}
          value={type}
          onValueChange={setType}
          placeholder="Type"
          searchPlaceholder="Search type..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
        <Combobox
          options={[
            { value: "all", label: "Any Date" },
            { value: "today", label: "Today" },
            { value: "week", label: "Last 7 Days" },
            { value: "month", label: "Last 30 Days" }
          ]}
          value={dateRange}
          onValueChange={setDateRange}
          placeholder="Date"
          searchPlaceholder="Search date..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-3xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card p-12 text-center">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/10 text-emerald-600 grid place-items-center mb-4"><CheckCircle2 className="h-7 w-7" /></div>
          <h3 className="font-display text-xl mb-1">All clear</h3>
          <p className="text-sm text-muted-foreground">No flagged items to review right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((it) => (
            <div key={it.id} className="rounded-3xl border border-border bg-card p-4 shadow-soft">
              <div className="flex gap-4">
                <div className="h-16 w-16 rounded-2xl bg-secondary overflow-hidden shrink-0 grid place-items-center">
                  {it.image_url ? <img src={it.image_url} alt="Reported content" className="h-full w-full object-cover" /> : <ShieldAlert className="h-6 w-6 text-muted-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-foreground">{it.name}</h3>
                    {it.cost != null && <span className="text-xs text-muted-foreground">₹{Number(it.cost).toLocaleString("en-IN")}</span>}
                  </div>
                  {it.description && <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{it.description}</p>}
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-destructive/5 border border-destructive/20 text-destructive text-xs px-2.5 py-1">
                    <ShieldAlert className="h-3.5 w-3.5" /> {it.flagged_reason || "Flagged"}
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                    <span>On <span className="font-medium text-foreground/80">{it.event_name || "a wishlist"}</span></span>
                    {it.owner_email && <span>· {it.owner_email}</span>}
                    {it.flagged_at && <span>· {fmt(it.flagged_at)}</span>}
                    {it.slug && (
                      <a href={`https://pickabuuu.com/w/${it.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-primary hover:underline">
                        view <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
              {user?.admin_role !== "support" && (
                <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-border">
                  <Button variant="outline" disabled={busy === it.id} onClick={() => remove(it.id)}
                    className="rounded-full h-9 text-destructive border-destructive/30 hover:bg-destructive/5 gap-1.5">
                    <Trash2 className="h-3.5 w-3.5" /> Delete item
                  </Button>
                  <Button disabled={busy === it.id} onClick={() => approve(it.id)} className="rounded-full h-9 gap-1.5">
                    <Check className="h-3.5 w-3.5" /> Public
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
