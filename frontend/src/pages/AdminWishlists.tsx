import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Search, Download, Trash2, Loader2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { Combobox } from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";

interface Row {
  id: string; event_name: string; creator_email: string; event_type: string;
  event_date: string; status: string; items_count: number;
  testimonial_text: string | null; testimonial_published: boolean; testimonial_private: boolean;
}

const mapRow = (w: any): Row => ({
  id: w.id,
  event_name: w.event_name || w.event_type_custom || w.event_type?.replace(/_/g, " ") || "Unnamed event",
  creator_email: w.creator_email ?? "—",
  event_type: w.event_type ?? "",
  event_date: w.event_date,
  status: w.status ?? "",
  items_count: w.items_count ?? 0,
  testimonial_text: w.testimonial_text ?? null,
  testimonial_published: !!w.testimonial_published,
  testimonial_private: !!w.testimonial_private,
});

const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full",
      status === "active" || status === "closing" ? "bg-emerald-50 text-emerald-800" :
      status === "closed" ? "bg-secondary text-muted-foreground" : "bg-blue-50 text-blue-800")}>
      {status}
    </span>
  );
}

export default function AdminWishlists() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [status, setStatus] = useState("all");
  const [eventType, setEventType] = useState("all");
  const [dateRange, setDateRange] = useState("all");

  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [occasions, setOccasions] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    api.get<any[]>("/occasions").then(res => {
      setOccasions(res.map(o => ({ value: o.value, label: o.label })));
    }).catch(() => {});
  }, []);

  const load = useCallback(async (q?: string, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (q) qs.set("search", q);
      if (visibility !== "all") qs.set("visibility", visibility);
      if (status !== "all") qs.set("status", status);
      if (eventType !== "all") qs.set("event_type", eventType);
      if (dateRange !== "all") qs.set("date_range", dateRange);
      
      const data = await api.get<any[]>(`/admin/wishlists?${qs.toString()}`);
      setRows((data ?? []).map(mapRow));
    } catch { setRows([]); }
    if (!silent) setLoading(false);
  }, [visibility, status, eventType, dateRange]);

  useEffect(() => {
    const t = setTimeout(() => load(search.trim() || undefined), 350);
    const interval = setInterval(() => load(search.trim() || undefined, true), 30000);
    return () => { clearTimeout(t); clearInterval(interval); };
  }, [search, visibility, status, eventType, dateRange, load]);

  const openDetail = async (id: string) => {
    setOpenId(id); setDetail(null); setDetailLoading(true);
    try { setDetail(await api.get(`/admin/wishlists/${id}`)); }
    catch { toast.error("Could not load wishlist details"); setOpenId(null); }
    finally { setDetailLoading(false); }
  };

  const del = async (id: string) => {
    try {
      await api.delete(`/admin/wishlists/${id}`);
      toast.success("Wishlist deleted");
      setOpenId(null);
      load(search.trim() || undefined);
    } catch (e: any) { toast.error(e?.message ?? "Could not delete"); }
  };

  const togglePublish = async (checked: boolean) => {
    if (!detail) return;
    try {
      await api.put(`/admin/wishlists/${detail.wishlist.id}/testimonial/publish`, { published: checked });
      setDetail({ ...detail, wishlist: { ...detail.wishlist, testimonial_published: checked, testimonial_private: false } });
      load(search.trim() || undefined);
      toast.success(checked ? "Testimonial published" : "Testimonial unpublished");
    } catch (e: any) { toast.error(e?.message ?? "Could not update"); }
  };

  const togglePrivate = async (checked: boolean) => {
    if (!detail) return;
    try {
      await api.put(`/admin/wishlists/${detail.wishlist.id}/testimonial/private`, { is_private: checked });
      setDetail({ ...detail, wishlist: { ...detail.wishlist, testimonial_private: checked, testimonial_published: false } });
      load(search.trim() || undefined);
      toast.success(checked ? "Testimonial marked as private" : "Testimonial unmarked as private");
    } catch (e: any) { toast.error(e?.message ?? "Could not update"); }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <Seo title="Admin · Wishlists" noindex />

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl">Platform Wishlists</h2>
          <p className="text-sm text-muted-foreground">Monitor, inspect, and moderate every celebration.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => api.download("/admin/reports/wishlists", "pickabuuu-wishlists.csv")}
            className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap items-center bg-secondary/20 p-3 rounded-2xl border border-border/50">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Search event name or email…"
            className="pl-9 h-9 rounded-full bg-background" 
          />
        </div>
        <Combobox
          options={[
            { value: "all", label: "All Visibilities" },
            { value: "public", label: "Public" },
            { value: "private", label: "Private" }
          ]}
          value={visibility}
          onValueChange={setVisibility}
          placeholder="Visibility"
          searchPlaceholder="Search visibility..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
        <Combobox
          options={[
            { value: "all", label: "All Events" },
            ...occasions
          ]}
          value={eventType}
          onValueChange={setEventType}
          placeholder="Event Type"
          searchPlaceholder="Search event type..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
        <Combobox
          options={[
            { value: "all", label: "All Status" },
            { value: "active", label: "Active" },
            { value: "closing", label: "Closing" },
            { value: "closed", label: "Closed" }
          ]}
          value={status}
          onValueChange={setStatus}
          placeholder="Status"
          searchPlaceholder="Search status..."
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

      <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-secondary/40 text-muted-foreground border-b border-border uppercase tracking-wider text-[10px]">
                <th className="p-4 font-semibold">Event</th>
                <th className="p-4 font-semibold">Type</th>
                <th className="p-4 font-semibold">Date</th>
                <th className="p-4 font-semibold text-center">Items</th>
                <th className="p-4 font-semibold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td className="p-4"><Skeleton className="h-5 w-32 mb-1" /><Skeleton className="h-3 w-40" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-24" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-20" /></td>
                    <td className="p-4 text-center"><Skeleton className="h-4 w-6 mx-auto" /></td>
                    <td className="p-4 text-center"><Skeleton className="h-5 w-16 rounded-full mx-auto" /></td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">No wishlists matched your search.</td></tr>
              ) : (
                rows.map((w) => (
                  <tr key={w.id} className="hover:bg-secondary/20 transition-colors cursor-pointer" onClick={() => openDetail(w.id)}>
                    <td className="p-4">
                      <div className="font-semibold text-foreground capitalize flex items-center gap-2">
                        {w.event_name}
                        {w.testimonial_text && !w.testimonial_published && !w.testimonial_private && (
                          <span className="w-2 h-2 rounded-full bg-red-500 shrink-0 shadow-sm" title="New Testimonial" />
                        )}
                      </div>
                      <div className="text-muted-foreground text-xs">{w.creator_email}</div>
                    </td>
                    <td className="p-4 text-muted-foreground capitalize">{w.event_type.replace(/_/g, " ")}</td>
                    <td className="p-4 text-muted-foreground text-xs">{fmtDate(w.event_date)}</td>
                    <td className="p-4 text-center tabular-nums">{w.items_count}</td>
                    <td className="p-4 text-center"><StatusBadge status={w.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail drawer */}
      <Sheet open={!!openId} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader><SheetTitle className="font-display text-2xl">Wishlist details</SheetTitle></SheetHeader>
          {detailLoading ? (
            <div className="py-16 flex justify-center"><Loader2 className="h-7 w-7 animate-spin text-muted-foreground" /></div>
          ) : detail ? (
            <div className="mt-4 space-y-5">
              <div className="rounded-2xl border border-border p-4 bg-secondary/20">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg capitalize">{detail.wishlist.event_name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 capitalize">
                      {detail.wishlist.event_type?.replace(/_/g, " ")} · {fmtDate(detail.wishlist.event_date)}
                    </p>
                  </div>
                  <StatusBadge status={detail.wishlist.status} />
                </div>
                <div className="mt-3 pt-3 border-t border-border text-sm">
                  <span className="text-muted-foreground">by </span>
                  <span className="font-medium">{detail.wishlist.creator_name || detail.wishlist.creator_email}</span>
                </div>
              </div>

              {detail.wishlist.testimonial_text && (
                <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-amber-900">Testimonial</p>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-amber-800">Private</span>
                        <Switch disabled={user?.admin_role === "support"} checked={!!detail.wishlist.testimonial_private} onCheckedChange={togglePrivate} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-amber-800">Published</span>
                        <Switch disabled={user?.admin_role === "support"} checked={!!detail.wishlist.testimonial_published} onCheckedChange={togglePublish} />
                      </div>
                      {user?.admin_role !== 'support' && (
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:bg-destructive/10" onClick={async () => {
                            try {
                              await api.put(`/admin/wishlists/${detail.wishlist.id}/testimonial/delete`, {});
                              setDetail({ ...detail, wishlist: { ...detail.wishlist, testimonial_text: null, testimonial_rating: null, testimonial_published: false, testimonial_private: false } });
                              load(search.trim() || undefined);
                              toast.success("Testimonial deleted", { action: { label: "Undo", onClick: () => window.location.href = "/admin/history" }});
                            } catch(e) {
                              toast.error("Could not delete");
                            }
                          }}>
                            Delete
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-amber-900/80 italic">"{detail.wishlist.testimonial_text}"</p>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  Items ({detail.items?.length ?? 0})
                </p>
                <div className="space-y-2">
                  {(detail.items ?? []).map((it: any) => (
                    <div key={it.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                      <span className="truncate">{it.name}</span>
                      <span className="text-muted-foreground text-xs shrink-0 ml-2">
                        {it.cost ? `₹${Number(it.cost).toLocaleString("en-IN")}` : "—"} · {it.status}
                      </span>
                    </div>
                  ))}
                  {(detail.items?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">No items.</p>}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 mt-6">
                  Commitments ({detail.commitments?.length ?? 0})
                </p>
                <div className="space-y-2">
                  {(detail.commitments ?? []).map((c: any) => {
                    const item = (detail.items ?? []).find((i: any) => i.id === c.wish_item_id);
                    return (
                      <div key={c.id} className="flex flex-col gap-2 rounded-xl border border-border p-3 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-medium truncate">{c.reveal_name || c.gifter_name || c.gifter_email || "Anonymous"}</span>
                          <span className="text-muted-foreground text-xs shrink-0 ml-2">
                            {c.pledge_amount ? `₹${Number(c.pledge_amount).toLocaleString("en-IN")}` : "—"}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          For: <span className="text-foreground">{item?.name || "Unknown item"}</span>
                        </div>
                        {c.message && (
                          <div className="bg-secondary/50 rounded-lg p-2 text-xs italic mt-1">
                            "{c.message}"
                          </div>
                        )}
                        {c.thank_you_message && (
                          <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-2 text-xs mt-1">
                            <span className="font-semibold text-amber-900 block mb-0.5">Thank You Note:</span>
                            <span className="text-amber-900/80 italic">"{c.thank_you_message}"</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {(detail.commitments?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">No commitments yet.</p>}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4">
                <a href={`https://pickabuuu.com/w/${detail.wishlist.slug}`} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
                  View public page <ExternalLink className="h-3.5 w-3.5" />
                </a>
                {user?.admin_role !== "support" && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" className="ml-auto rounded-full h-9 text-destructive border-destructive/30 hover:bg-destructive/5 gap-1.5">
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this wishlist?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete the wishlist "{detail.wishlist.event_name}", its items, and all associated commitments. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => del(detail.wishlist.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
