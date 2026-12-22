import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Search, Download, UserCheck, ShieldCheck, Gift, Loader2, AlertCircle, Ban, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { Combobox } from "@/components/ui/combobox";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { VENDOR_CITIES } from "@/lib/vendorCategories";

interface AdminUser {
  id: string; name: string; email: string; city: string; created_at: string;
  wishlists_count: number; credits: { free: number; earned: number; paid: number };
  is_admin: boolean; admin_role: string | null; status: string;
}

const mapUser = (u: any): AdminUser => ({
  id: u.id, name: u.name || u.email?.split("@")[0] || "—", email: u.email, city: u.city ?? "—",
  created_at: u.created_at, wishlists_count: u.list_count ?? 0,
  credits: { free: u.free_uses_remaining ?? 0, earned: u.earned_count ?? 0, paid: u.credits_balance ?? 0 },
  is_admin: !!u.is_admin, admin_role: u.admin_role ?? null, status: u.status || "active",
});

const fmtDate = (iso: string | undefined | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export default function AdminUsers() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [city, setCity] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const limit = 10;
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantType, setGrantType] = useState<"free" | "paid">("paid");
  const [grantAmount, setGrantAmount] = useState(5);
  const [granting, setGranting] = useState(false);
  
  const [activity, setActivity] = useState<{ wishlists: any[], credits: any[] } | null>(null);
  const [loadingActivity, setLoadingActivity] = useState(false);

  const load = useCallback(async (q?: string, silent = false, pageNum = page) => {
    if (!silent) setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set("page", String(pageNum));
      qs.set("limit", String(limit));
      if (q) qs.set("search", q);
      if (role !== "all") qs.set("role", role);
      if (dateRange !== "all") qs.set("date_range", dateRange);
      if (city !== "all") qs.set("city", city);
      if (status !== "all") qs.set("status", status);
      
      const res = await api.get<any>(`/admin/users?${qs.toString()}`);
      if (res && res.data) {
        setUsers((res.data ?? []).map(mapUser));
        setTotalUsers(res.total || 0);
        setTotalPages(res.totalPages || 1);
      } else if (Array.isArray(res)) {
        setUsers(res.map(mapUser));
        setTotalUsers(res.length);
        setTotalPages(1);
      }
    } catch { setUsers([]); }
    if (!silent) setLoading(false);
  }, [role, dateRange, city, status, page]);

  useEffect(() => {
    setPage(1);
    const t = setTimeout(() => load(search.trim() || undefined, false, 1), 350);
    return () => clearTimeout(t);
  }, [search, role, dateRange, city, status]);

  // Periodic silent refresh
  useEffect(() => {
    const interval = setInterval(() => load(search.trim() || undefined, true, page), 8000);
    return () => clearInterval(interval);
  }, [search, role, dateRange, city, status, page, load]);

  useEffect(() => {
    if (!selected || !viewOpen) {
      setActivity(null);
      return;
    }
    setLoadingActivity(true);
    api.get(`/admin/users/${selected.id}/activity`)
      .then((data: any) => setActivity(data))
      .catch(() => setActivity(null))
      .finally(() => setLoadingActivity(false));
  }, [selected, viewOpen]);

  const openGrant = (u: AdminUser) => { setSelected(u); setGrantType("paid"); setGrantAmount(5); setGrantOpen(true); };

  const grant = async () => {
    if (!selected) return;
    setGranting(true);
    try {
      await api.post("/admin/credits", { user_id: selected.id, type: grantType, amount: Number(grantAmount) });
      toast.success(`Granted ${grantAmount} ${grantType} credit${grantAmount === 1 ? "" : "s"} to ${selected.name}`);
      setGrantOpen(false);
      load(search.trim() || undefined);
    } catch (e: any) {
      toast.error(e?.message ?? "Could not grant credits");
    } finally {
      setGranting(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selected) return;
    try {
      await api.patch(`/admin/users/${selected.id}/status`, { status: newStatus });
      toast.success(`User status updated to ${newStatus}`);
      setSelected({ ...selected, status: newStatus });
      setUsers(users.map(u => u.id === selected.id ? { ...u, status: newStatus } : u));
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to update status");
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    try {
      await api.delete(`/admin/users/${selected.id}`);
      toast.success("User deleted permanently", { action: { label: "Undo", onClick: () => window.location.href = "/admin/history" }});
      setViewOpen(false);
      load(search.trim() || undefined);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to delete user");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <Seo title="Admin · Users" noindex />

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl">User Directory</h2>
          <p className="text-sm text-muted-foreground">Manage accounts, view credit balances, and grant bonus credits.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => api.download("/admin/reports/users", "pickabuuu-users.csv")}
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
            placeholder="Search name, email, or city…"
            className="pl-9 h-9 rounded-full bg-background" 
          />
        </div>
        <Combobox
          options={[
            { value: "all", label: "All Roles" },
            { value: "regular", label: "Regular User" },
            { value: "admin", label: "Admin" }
          ]}
          value={role}
          onValueChange={setRole}
          placeholder="Role"
          searchPlaceholder="Search role..."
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
        <Combobox
          options={[
            { value: "all", label: "All Cities" },
            ...VENDOR_CITIES.map(c => ({ value: c, label: c }))
          ]}
          value={city}
          onValueChange={setCity}
          placeholder="City"
          searchPlaceholder="Search city..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
        <Combobox
          options={[
            { value: "all", label: "All Status" },
            { value: "active", label: "Active" },
            { value: "suspended", label: "Suspended" },
            { value: "banned", label: "Banned" }
          ]}
          value={status}
          onValueChange={setStatus}
          placeholder="Status"
          searchPlaceholder="Search status..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
      </div>

      <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-secondary/40 text-muted-foreground border-b border-border uppercase tracking-wider text-[10px]">
                <th className="p-4 font-semibold">User</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">City</th>
                <th className="p-4 font-semibold">Joined</th>
                <th className="p-4 font-semibold text-center">Lists</th>
                <th className="p-4 font-semibold text-center">Credits</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td className="p-4"><Skeleton className="h-5 w-32 mb-1" /><Skeleton className="h-3 w-40" /></td>
                    <td className="p-4"><Skeleton className="h-5 w-16 rounded-full" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-20" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-24" /></td>
                    <td className="p-4 text-center"><Skeleton className="h-4 w-6 mx-auto" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-12" /></td>
                    <td className="p-4 text-right"><Skeleton className="h-8 w-20 ml-auto rounded-md" /></td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr><td colSpan={7} className="p-10 text-center text-muted-foreground">No users matched your search.</td></tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-secondary/20 transition-colors cursor-pointer"
                    onClick={() => { setSelected(u); setViewOpen(true); }}>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5">
                        <span className={cn("font-semibold", u.status !== 'active' ? "text-muted-foreground line-through" : "text-foreground")}>{u.name}</span>
                        {u.is_admin && <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-label="Admin" />}
                      </div>
                      <div className="text-muted-foreground text-xs">{u.email}</div>
                    </td>
                    <td className="p-4">
                      <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full uppercase", 
                        u.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700')}>
                        {u.status}
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground">{u.city}</td>
                    <td className="p-4 text-muted-foreground text-xs">{fmtDate(u.created_at)}</td>
                    <td className="p-4 text-center tabular-nums">{u.wishlists_count}</td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <CreditPill n={u.credits.free} suffix="F" title="Free" className="bg-blue-50 text-blue-800" />
                        <CreditPill n={u.credits.earned} suffix="E" title="Earned" className="bg-emerald-50 text-emerald-800" />
                        <CreditPill n={u.credits.paid} suffix="P" title="Paid" className="bg-amber-50 text-amber-800" />
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      {user?.admin_role !== "support" && (
                        <Button onClick={(e) => { e.stopPropagation(); openGrant(u); }}
                          className="rounded-full h-8 text-[11px] bg-foreground text-background hover:bg-foreground/90 px-3.5 gap-1.5">
                          <Gift className="h-3.5 w-3.5" /> Grant
                        </Button>
                      )}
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
                load(search.trim() || undefined, false, newPage);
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
                load(search.trim() || undefined, false, newPage);
              }}
              className="h-8 px-3 rounded-lg text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="font-display text-2xl">Grant credits</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">To <span className="font-medium text-foreground">{selected.name}</span> ({selected.email})</p>
              <div className="grid grid-cols-2 gap-2">
                {(["free", "paid"] as const).map((tp) => (
                  <button key={tp} onClick={() => setGrantType(tp)}
                    className={cn("rounded-xl border p-3 text-sm font-medium capitalize transition",
                      grantType === tp ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-primary/40")}>
                    {tp} credits
                  </button>
                ))}
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Amount</label>
                <Input type="number" min={1} value={grantAmount} onChange={(e) => setGrantAmount(Math.max(1, Number(e.target.value)))} className="mt-1 h-10 rounded-xl" />
              </div>
              <Button onClick={grant} disabled={granting} className="w-full rounded-full h-11">
                {granting ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Gift className="h-4 w-4 mr-1.5" /> Grant {grantAmount} {grantType} credit{grantAmount === 1 ? "" : "s"}</>}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Sheet open={viewOpen} onOpenChange={setViewOpen}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader><SheetTitle className="font-display text-2xl">{selected?.name}</SheetTitle></SheetHeader>
          {selected && (
            <div className="mt-4 space-y-6">
              <div className="text-sm">
                <p className="text-muted-foreground">{selected.email}</p>
                {selected.is_admin && <p className="mt-1 inline-flex items-center gap-1 text-xs text-primary font-medium"><ShieldCheck className="h-3.5 w-3.5" /> Admin{selected.admin_role ? ` · ${selected.admin_role}` : ""}</p>}
              </div>

              {/* Status & Moderation */}
              <div className="p-4 rounded-xl border border-destructive/20 bg-destructive/5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-destructive mb-2 flex items-center gap-1"><Ban className="w-3.5 h-3.5"/> Moderation</p>
                <div className="flex items-center gap-2">
                  <Select value={selected.status} onValueChange={handleStatusChange} disabled={user?.admin_role === "support"}>
                    <SelectTrigger className="w-[180px] h-9 text-xs">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                      <SelectItem value="banned">Banned</SelectItem>
                    </SelectContent>
                  </Select>

                  {user?.admin_role !== "support" && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="h-9 text-xs gap-1"><Trash2 className="w-3.5 h-3.5"/> Delete User</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete {selected.name}'s account and remove their data from our servers.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Info label="City" value={selected.city} />
                <Info label="Joined" value={fmtDate(selected.created_at)} />
                <Info label="Wishlists" value={String(selected.wishlists_count)} />
                <Info label="Total credits" value={String(selected.credits.free + selected.credits.earned + selected.credits.paid)} />
              </div>
              
              <div className="rounded-2xl border border-border p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Credit breakdown</p>
                <div className="flex items-center justify-between text-sm"><span>Free</span><span className="font-semibold">{selected.credits.free}</span></div>
                <div className="flex items-center justify-between text-sm mt-1.5"><span>Earned</span><span className="font-semibold">{selected.credits.earned}</span></div>
                <div className="flex items-center justify-between text-sm mt-1.5"><span>Paid</span><span className="font-semibold">{selected.credits.paid}</span></div>
                {user?.admin_role !== "support" && (
                  <Button onClick={() => openGrant(selected)} variant="outline" className="w-full h-8 mt-3 text-xs gap-1 rounded-lg">
                    <Gift className="h-3.5 w-3.5" /> Grant credits
                  </Button>
                )}
              </div>

              {/* Activity Section */}
              <div className="space-y-4 pt-2">
                <h4 className="font-semibold text-lg border-b pb-2">User Activity</h4>
                {loadingActivity ? (
                  <div className="flex items-center justify-center p-4"><Loader2 className="animate-spin w-5 h-5 text-muted-foreground" /></div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent Wishlists</p>
                      {activity?.wishlists.length === 0 ? (
                        <p className="text-sm text-muted-foreground italic">No wishlists created.</p>
                      ) : (
                        <div className="space-y-2">
                          {activity?.wishlists.map((w, i) => (
                            <div key={i} className="text-sm border rounded p-2 flex justify-between items-center bg-secondary/10">
                              <div>
                                <p className="font-medium">{w.event_name}</p>
                                <p className="text-xs text-muted-foreground">{w.event_type} · {w.status}</p>
                              </div>
                              <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-0.5 rounded-full">{w.commitment_count} gifts</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-2 pt-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Credit History</p>
                      {activity?.credits.length === 0 ? (
                        <p className="text-sm text-muted-foreground italic">No credit transactions.</p>
                      ) : (
                        <div className="space-y-2">
                          {activity?.credits.map((c, i) => (
                            <div key={i} className="text-sm border rounded p-2 bg-secondary/10">
                              <div className="flex justify-between">
                                <p className="font-medium capitalize">{c.type.replace(/_/g, " ")}</p>
                                <p className={cn("font-bold", c.amount > 0 ? "text-emerald-600" : "text-destructive")}>
                                  {c.amount > 0 ? "+" : ""}{c.amount}
                                </p>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">{fmtDate(c.created_at)}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function CreditPill({ n, suffix, title, className }: { n: number; suffix: string; title: string; className: string }) {
  return <span title={title} className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full", className)}>{n}{suffix}</span>;
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold mt-0.5 truncate">{value}</div>
    </div>
  );
}
