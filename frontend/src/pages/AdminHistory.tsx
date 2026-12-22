import { useState, useEffect } from "react";
import { format } from "date-fns";
import { History, Loader2, RotateCcw, AlertTriangle, User, MessageSquare, Briefcase, CalendarHeart, Store, Gift, List, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox } from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

interface TrashRecord {
  id: number;
  entity_type: string;
  entity_id: string;
  entity_data: any;
  deleted_by: string;
  deleted_at: string;
}

export default function AdminHistory() {
  const [records, setRecords] = useState<TrashRecord[]>([]);
  const [deleters, setDeleters] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deletedBy, setDeletedBy] = useState("all");
  const [type, setType] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const limit = 10;
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchHistory = async (q?: string, pageNum = page) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set("page", String(pageNum));
      qs.set("limit", String(limit));
      if (q) qs.set("search", q);
      if (deletedBy !== "all") qs.set("deleted_by", deletedBy);
      if (type !== "all") qs.set("type", type);
      if (dateRange !== "all") qs.set("date_range", dateRange);
      const res = await api.get<{ records: TrashRecord[], total?: number, totalPages?: number, deleters: string[] }>(`/admin/history?${qs.toString()}`);
      setRecords(res.records || []);
      setDeleters(res.deleters || []);
      setTotalRecords(res.total ?? (res.records?.length || 0));
      setTotalPages(res.totalPages ?? 1);
    } catch (e: any) {
      toast.error(e.message || "Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    const t = setTimeout(() => fetchHistory(search.trim() || undefined, 1), 350);
    return () => clearTimeout(t);
  }, [search, type, dateRange, deletedBy]);

  const handleRestore = async (id: number) => {
    setRestoringId(id);
    try {
      await api.post(`/admin/history/${id}/restore`, {});
      toast.success("Item restored successfully");
      fetchHistory();
    } catch (e: any) {
      toast.error(e.message || "Failed to restore item");
    } finally {
      setRestoringId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to permanently delete this item? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await api.delete(`/admin/history/${id}`);
      toast.success("Item permanently deleted");
      fetchHistory();
    } catch (e: any) {
      toast.error(e.message || "Failed to delete item");
    } finally {
      setDeletingId(null);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "user": return <User className="h-4 w-4" />;
      case "testimonial": return <MessageSquare className="h-4 w-4" />;
      case "job": return <Briefcase className="h-4 w-4" />;
      case "occasion": return <CalendarHeart className="h-4 w-4" />;
      case "vendor": return <Store className="h-4 w-4" />;
      case "wish_item": return <Gift className="h-4 w-4" />;
      case "cheer": return <MessageSquare className="h-4 w-4" />;
      case "wishlist": return <List className="h-4 w-4" />;
      case "registration": return <Store className="h-4 w-4" />;
      default: return <History className="h-4 w-4" />;
    }
  };

  const getTitle = (r: TrashRecord) => {
    const data = typeof r.entity_data === 'string' ? JSON.parse(r.entity_data) : r.entity_data;
    switch (r.entity_type) {
      case "user": return data.name || data.email || "Unknown User";
      case "testimonial": return `Testimonial for ${data.event_name || 'Wishlist'}`;
      case "job": return data.title || "Unknown Job";
      case "occasion": return data.name || "Unknown Occasion";
      case "vendor": return data.business_name || "Unknown Vendor";
      case "registration": return data.business_name || "Unknown Registration";
      case "wish_item": return data.name || "Wishlist Item";
      case "cheer": return `Cheer: ${data.message || 'Message'}`;
      case "wishlist": return `Wishlist: ${data.event_name || 'Event'}`;
      default: return r.entity_id;
    }
  };

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-[1200px] mx-auto pb-24">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-amber-950 dark:text-amber-50">History & Recycle Bin</h1>
          <p className="text-amber-950/60 dark:text-amber-50/60 mt-1">
            View recently deleted items and restore them if necessary.
          </p>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap items-center bg-secondary/20 p-3 rounded-2xl border border-border/50">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Search details…"
            className="pl-9 h-9 rounded-full bg-background border-border" 
          />
        </div>
        <Combobox
          options={[
            { value: "all", label: "All Deleters" },
            ...deleters.map(d => ({ value: d, label: d }))
          ]}
          value={deletedBy}
          onValueChange={setDeletedBy}
          placeholder="Deleted By"
          searchPlaceholder="Search deleter..."
          className="w-36 h-9 text-xs rounded-full bg-background border-border"
        />
        <Combobox
          options={[
            { value: "all", label: "All Types" },
            { value: "user", label: "Users" },
            { value: "vendor", label: "Vendors" },
            { value: "registration", label: "Registrations" },
            { value: "wishlist", label: "Wishlists" },
            { value: "wish_item", label: "Wish Items" },
            { value: "testimonial", label: "Testimonials" },
            { value: "cheer", label: "Cheers" }
          ]}
          value={type}
          onValueChange={setType}
          placeholder="Entity Type"
          searchPlaceholder="Search type..."
          className="w-36 h-9 text-xs rounded-full bg-background border-border"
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
          className="w-32 h-9 text-xs rounded-full bg-background border-border"
        />
      </div>

      <div className="bg-white dark:bg-zinc-950 rounded-2xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase font-semibold">
              <tr>
                <th className="px-6 py-4">Item Type</th>
                <th className="px-6 py-4">Details</th>
                <th className="px-6 py-4">Deleted By</th>
                <th className="px-6 py-4">Deleted At</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Skeleton className="h-4 w-48 mb-2" />
                      <Skeleton className="h-3 w-32" />
                    </td>
                    <td className="px-6 py-4">
                      <Skeleton className="h-4 w-24" />
                    </td>
                    <td className="px-6 py-4">
                      <Skeleton className="h-4 w-32 mb-2" />
                      <Skeleton className="h-3 w-20" />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Skeleton className="h-8 w-20 rounded-md" />
                        <Skeleton className="h-8 w-20 rounded-md" />
                      </div>
                    </td>
                  </tr>
                ))
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center opacity-60">
                      <History className="h-12 w-12 mb-3 text-muted-foreground" />
                      <p>No deleted items found in history.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          {getIcon(r.entity_type)}
                        </div>
                        <span className="capitalize font-medium">{r.entity_type}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium max-w-[300px] truncate">
                      {getTitle(r)}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {r.deleted_by || "System"}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      <div>{format(new Date(r.deleted_at), "MMM d, yyyy h:mm a")}</div>
                      <div className="text-xs text-orange-600/80 mt-0.5">
                        {(() => {
                          const expiryDate = new Date(new Date(r.deleted_at).getTime() + 30 * 24 * 60 * 60 * 1000);
                          const daysLeft = Math.max(0, Math.ceil((expiryDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)));
                          return `Expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`;
                        })()}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(r.id)}
                          disabled={deletingId === r.id || restoringId === r.id}
                        >
                          {deletingId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          Delete
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2 text-primary hover:text-primary hover:bg-primary/10"
                          onClick={() => handleRestore(r.id)}
                          disabled={deletingId === r.id || restoringId === r.id}
                        >
                          {restoringId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                          Restore
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-border bg-secondary/10 flex items-center justify-center text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => {
                const newPage = page - 1;
                setPage(newPage);
                fetchHistory(search.trim() || undefined, newPage);
              }}
              className="h-8 px-3 rounded-lg text-xs"
            >
              Previous
            </Button>
            <span className="px-2 font-medium text-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => {
                const newPage = page + 1;
                setPage(newPage);
                fetchHistory(search.trim() || undefined, newPage);
              }}
              className="h-8 px-3 rounded-lg text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
