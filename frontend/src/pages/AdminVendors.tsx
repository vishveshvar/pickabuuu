import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Combobox } from '@/components/ui/combobox';
import { Search, Loader2, CheckCircle2, AlertTriangle, Trash2, Eye, Download, Users } from 'lucide-react';
import { toast } from 'sonner';
import { VENDOR_CATEGORIES, VENDOR_CITIES } from '@/lib/vendorCategories';
import { cn } from '@/lib/utils';
import { Seo } from '@/components/Seo';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";

function TableSkeleton() {
  return (
    <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
      <div className="p-4 border-b border-border bg-secondary/40 flex items-center gap-4">
        <Skeleton className="h-4 w-24 bg-muted/60" />
        <Skeleton className="h-4 w-32 bg-muted/60" />
        <Skeleton className="h-4 w-20 bg-muted/60" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="p-4 flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-lg bg-muted/60" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-1/3 bg-muted/60" />
              <Skeleton className="h-3 w-1/4 bg-muted/60" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full bg-muted/60" />
            <Skeleton className="h-8 w-24 rounded-lg bg-muted/60" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── VendorsTab ───────────────────────────────────────────────────────────────

interface AdminVendor {
  id: number; slug: string; business_name: string; category: string; city: string;
  banner_url: string | null; is_active: boolean; is_featured: boolean; is_verified: boolean;
  total_leads: number; contact_name: string; contact_email: string; created_at: string;
}

interface VendorRegistration {
  id: number; business_name: string; category: string; city: string;
  contact_name: string; contact_phone: string; contact_email: string;
  subcategory: string | null; areas_served: string | null; about: string | null;
  website_url: string | null; whatsapp_number: string; instagram_url: string | null;
  banner_url: string | null; notes: string | null;
  status: "pending" | "approved" | "rejected"; created_at: string;
}

function VendorsTab() {
  const [subTab, setSubTab] = useState<"active" | "registrations">("active");
  const [vendors, setVendors] = useState<AdminVendor[]>([]);
  const [vendorPage, setVendorPage] = useState(1);
  const [vendorTotalPages, setVendorTotalPages] = useState(1);
  const [regs, setRegs] = useState<VendorRegistration[]>([]);
  const [regPage, setRegPage] = useState(1);
  const [regTotalPages, setRegTotalPages] = useState(1);
  const [regFilter, setRegFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadingMoreVendors, setLoadingMoreVendors] = useState(false);
  const [loadingMoreRegs, setLoadingMoreRegs] = useState(false);
  const [vendorLeads, setVendorLeads] = useState<any[]>([]);
  const [leadsVendor, setLeadsVendor] = useState<AdminVendor | null>(null);
  const [leadsOpen, setLeadsOpen] = useState(false);
  const [regViewOpen, setRegViewOpen] = useState(false);
  const [regViewing, setRegViewing] = useState<VendorRegistration | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [vendorSearch, setVendorSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [vendorCategory, setVendorCategory] = useState("all");
  const [vendorCity, setVendorCity] = useState("all");
  const [vendorStatus, setVendorStatus] = useState("all");
  const [vendorDate, setVendorDate] = useState("all");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(vendorSearch), 400);
    return () => clearTimeout(timer);
  }, [vendorSearch]);

  const refresh = async () => {
    setLoading(true);
    try {
      const [vData, rData] = await Promise.all([
        api.get<any>(`/admin/vendors?page=1&limit=${vendorPage * 10}&search=${encodeURIComponent(debouncedSearch)}&category=${vendorCategory}&city=${vendorCity}&status=${vendorStatus}&date_range=${vendorDate}`),
        api.get<any>(`/admin/vendor-registrations?status=${regFilter}&page=1&limit=${regPage * 10}&search=${encodeURIComponent(debouncedSearch)}&category=${vendorCategory}&city=${vendorCity}&date_range=${vendorDate}`),
      ]);
      setVendors(vData.data ?? []);
      setVendorTotalPages(Math.ceil((vData.total || 0) / 10) || 1);
      setRegs(rData.data ?? []);
      setRegTotalPages(Math.ceil((rData.total || 0) / 10) || 1);
      window.dispatchEvent(new Event("admin-refresh-badges"));
    } catch { toast.error("Failed to load vendor data"); }
    setLoading(false);
  };

  // Hard refresh on mount, filter change, or search change
  useEffect(() => {
    // Reset pagination when search or filters change
    setVendorPage(1);
    setRegPage(1);
    refresh();
  }, [regFilter, debouncedSearch, vendorCategory, vendorCity, vendorStatus, vendorDate]); 
  
  // Background polling needs latest state without triggering hard refresh
  useEffect(() => {
    const interval = setInterval(() => {
      // Background silent refresh (no loading state)
      Promise.all([
        api.get<any>(`/admin/vendors?page=1&limit=${vendorPage * 10}&search=${encodeURIComponent(debouncedSearch)}&category=${vendorCategory}&city=${vendorCity}&status=${vendorStatus}&date_range=${vendorDate}`),
        api.get<any>(`/admin/vendor-registrations?status=${regFilter}&page=1&limit=${regPage * 10}&search=${encodeURIComponent(debouncedSearch)}&category=${vendorCategory}&city=${vendorCity}&date_range=${vendorDate}`),
      ]).then(([vData, rData]) => {
        setVendors(vData.data ?? []);
        setVendorTotalPages(Math.ceil((vData.total || 0) / 10) || 1);
        setRegs(rData.data ?? []);
        setRegTotalPages(Math.ceil((rData.total || 0) / 10) || 1);
        window.dispatchEvent(new Event("admin-refresh-badges"));
      }).catch(() => {});
    }, 5000); // 5 seconds
    return () => clearInterval(interval);
  }, [vendorPage, regPage, regFilter, debouncedSearch, vendorCategory, vendorCity, vendorStatus, vendorDate]);

  const loadMoreVendors = async () => {
    if (vendorPage >= vendorTotalPages || loadingMoreVendors) return;
    setLoadingMoreVendors(true);
    const nextPage = vendorPage + 1;
    try {
      const vData = await api.get<any>(`/admin/vendors?page=${nextPage}&limit=10&search=${encodeURIComponent(debouncedSearch)}&category=${vendorCategory}&city=${vendorCity}&status=${vendorStatus}&date_range=${vendorDate}`);
      setVendors(prev => [...prev, ...(vData.data ?? [])]);
      setVendorPage(nextPage);
      setVendorTotalPages(Math.ceil((vData.total || 0) / 10) || 1);
    } catch {}
    setLoadingMoreVendors(false);
  };

  const loadMoreRegs = async () => {
    if (regPage >= regTotalPages || loadingMoreRegs) return;
    setLoadingMoreRegs(true);
    const nextPage = regPage + 1;
    try {
      const rData = await api.get<any>(`/admin/vendor-registrations?status=${regFilter}&page=${nextPage}&limit=10&search=${encodeURIComponent(debouncedSearch)}&category=${vendorCategory}&city=${vendorCity}&date_range=${vendorDate}`);
      setRegs(prev => [...prev, ...(rData.data ?? [])]);
      setRegPage(nextPage);
      setRegTotalPages(Math.ceil((rData.total || 0) / 10) || 1);
    } catch {}
    setLoadingMoreRegs(false);
  };

  const toggle = async (id: number, field: "active" | "featured" | "verified") => {
    try {
      await api.put(`/admin/vendors/${id}/toggle-${field}`, {});
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const deleteVendor = async (id: number) => {
    try {
      await api.delete(`/admin/vendors/${id}`);
      toast.success("Vendor deleted");
      setDeleteId(null);
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const openLeads = async (v: AdminVendor) => {
    setLeadsVendor(v);
    setLeadsOpen(true);
    try {
      const data = await api.get<any[]>(`/admin/vendors/${v.id}/leads`);
      setVendorLeads(data ?? []);
    } catch { setVendorLeads([]); }
  };

  const approveReg = async (id: number) => {
    try {
      await api.put(`/admin/vendor-registrations/${id}/approve`, {});
      toast.success("Approved. Now add them as a vendor from the Active Vendors tab.");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const pendingReg = async (id: number) => {
    try {
      await api.put(`/admin/vendor-registrations/${id}/pending`, {});
      toast.success("Vendor moved back to pending status.");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const rejectReg = async (id: number) => {
    try {
      await api.put(`/admin/vendor-registrations/${id}/reject`, {});
      toast.success("Registration rejected");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const filteredRegs = regFilter === "all" ? regs : regs.filter(r => r.status === regFilter);
  const pendingCount = regs.filter(r => r.status === "pending").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-display text-xl">Vendor Directory</h3>
          <p className="text-xs text-muted-foreground">Manage active vendors and review incoming registrations.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => api.download('/admin/reports/vendors', 'pickabuuu-vendors.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
          <Button
            size="sm"
            variant={subTab === "active" ? "default" : "outline"}
            className="rounded-full h-9"
            onClick={() => setSubTab("active")}
          >
            Active Vendors ({vendors.length})
          </Button>
          <Button
            size="sm"
            variant={subTab === "registrations" ? "default" : "outline"}
            className="rounded-full h-9 gap-1"
            onClick={() => setSubTab("registrations")}
          >
            Registrations
            {pendingCount > 0 && (
              <span className="bg-amber-500 text-white text-[10px] rounded-full px-1.5 py-0.5">{pendingCount}</span>
            )}
          </Button>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap items-center bg-secondary/20 p-3 rounded-2xl border border-border/50">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search business, email, city..." 
            className="pl-9 h-9 rounded-full bg-background"
            value={vendorSearch}
            onChange={e => setVendorSearch(e.target.value)}
          />
        </div>
        <Combobox
          options={[
            { value: "all", label: "All Categories" },
            ...VENDOR_CATEGORIES.map(c => ({ value: c.label, label: c.label }))
          ]}
          value={vendorCategory}
          onValueChange={setVendorCategory}
          placeholder="Category"
          searchPlaceholder="Search categories..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
        <Combobox
          options={[
            { value: "all", label: "All Cities" },
            ...VENDOR_CITIES.map(c => ({ value: c, label: c }))
          ]}
          value={vendorCity}
          onValueChange={setVendorCity}
          placeholder="City"
          searchPlaceholder="Search cities..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
        <Combobox
          options={[
            { value: "all", label: "Any Date" },
            { value: "today", label: "Today" },
            { value: "week", label: "Last 7 Days" },
            { value: "month", label: "Last 30 Days" }
          ]}
          value={vendorDate}
          onValueChange={setVendorDate}
          placeholder="Date"
          searchPlaceholder="Search date..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
        {subTab === "active" ? (
          <Combobox
            options={[
              { value: "all", label: "All Status" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" }
            ]}
            value={vendorStatus}
            onValueChange={setVendorStatus}
            placeholder="Status"
            searchPlaceholder="Search status..."
            className="w-32 h-9 text-xs rounded-full bg-background border-input"
          />
        ) : (
          <Combobox
            options={[
              { value: "all", label: "All Status" },
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" }
            ]}
            value={regFilter}
            onValueChange={(val) => { setRegFilter(val); setRegPage(1); }}
            placeholder="Status"
            searchPlaceholder="Search status..."
            className="w-32 h-9 text-xs rounded-full bg-background border-input"
          />
        )}
      </div>

      {loading ? (
        <TableSkeleton />
      ) : subTab === "active" ? (
        <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-secondary/40 text-muted-foreground border-b border-border uppercase tracking-wider text-[10px]">
                  <th className="p-4 font-semibold">Business</th>
                  <th className="p-4 font-semibold">Category</th>
                  <th className="p-4 font-semibold">City</th>
                  <th className="p-4 font-semibold text-center">Active</th>
                  <th className="p-4 font-semibold text-center">Featured</th>
                  <th className="p-4 font-semibold text-center">Verified</th>
                  <th className="p-4 font-semibold text-center">Leads</th>
                  <th className="p-4 font-semibold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {vendors.map(v => (
                  <tr key={v.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-secondary overflow-hidden shrink-0">
                          {v.banner_url
                            ? <img src={v.banner_url} alt="Vendor banner" className="w-full h-full object-cover" />
                            : <div className="w-full h-full grid place-items-center text-muted-foreground/40"><Users className="h-4 w-4" /></div>
                          }
                        </div>
                        <div>
                          <div className="font-medium text-foreground">{v.business_name}</div>
                          <div className="text-muted-foreground text-[10px]">{v.contact_email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-muted-foreground">{v.category}</td>
                    <td className="p-4 text-muted-foreground">{v.city}</td>
                    <td className="p-4 text-center">
                      <Switch checked={v.is_active} onCheckedChange={() => toggle(v.id, "active")} />
                    </td>
                    <td className="p-4 text-center">
                      <Switch checked={v.is_featured} onCheckedChange={() => toggle(v.id, "featured")} />
                    </td>
                    <td className="p-4 text-center">
                      <Switch checked={v.is_verified} onCheckedChange={() => toggle(v.id, "verified")} />
                    </td>
                    <td className="p-4 text-center font-medium">{v.total_leads}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 justify-center">
                        <Button size="sm" variant="outline" className="h-8 px-2 rounded-lg text-[11px]" onClick={() => openLeads(v)}>
                          Leads
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteId(v.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {vendors.length === 0 && (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No vendors yet. Use the registration flow to add the first vendor.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {vendorPage < vendorTotalPages && (
            <div className="p-4 flex justify-center border-t border-border bg-secondary/10">
              <Button disabled={loadingMoreVendors} size="sm" variant="outline" className="h-8 text-xs rounded-full px-6 transition-all" onClick={loadMoreVendors}>
                {loadingMoreVendors ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading...
                  </span>
                ) : "Load More..."}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-secondary/40 text-muted-foreground border-b border-border uppercase tracking-wider text-[10px]">
                    <th className="p-4 font-semibold">Business</th>
                    <th className="p-4 font-semibold">Category</th>
                    <th className="p-4 font-semibold">City</th>
                    <th className="p-4 font-semibold">Contact</th>
                    <th className="p-4 font-semibold">Submitted</th>
                    <th className="p-4 font-semibold text-center">Status</th>
                    <th className="p-4 font-semibold text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {regs.map(r => (
                    <tr key={r.id} className="hover:bg-secondary/20 transition-colors">
                      <td className="p-4 font-medium text-foreground">{r.business_name}</td>
                      <td className="p-4 text-muted-foreground">{r.category}</td>
                      <td className="p-4 text-muted-foreground">{r.city}</td>
                      <td className="p-4">
                        <div>{r.contact_name}</div>
                        <div className="text-muted-foreground">{r.contact_phone}</div>
                      </td>
                      <td className="p-4 text-muted-foreground">
                        {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                      <td className="p-4 text-center">
                        <span className={cn(
                          "inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide",
                          r.status === "pending" && "bg-amber-500/10 text-amber-700",
                          r.status === "approved" && "bg-emerald-500/10 text-emerald-700",
                          r.status === "rejected" && "bg-destructive/10 text-destructive",
                        )}>{r.status}</span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 justify-center">
                          <Button size="sm" variant="outline" className="h-8 px-2 rounded-lg text-[11px]" onClick={() => { setRegViewing(r); setRegViewOpen(true); }}>
                            View
                          </Button>
                          {r.status === "pending" && (
                            <>
                              <Button size="sm" className="h-8 px-2 rounded-lg text-[11px] bg-primary text-primary-foreground" onClick={() => approveReg(r.id)}>
                                Approve
                              </Button>
                              <Button size="sm" variant="ghost" className="h-8 px-2 rounded-lg text-[11px] text-destructive hover:text-destructive" onClick={() => rejectReg(r.id)}>
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {regs.length === 0 && (
                    <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No registrations in this status.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {regPage < regTotalPages && (
              <div className="p-4 flex justify-center border-t border-border bg-secondary/10">
                <Button disabled={loadingMoreRegs} size="sm" variant="outline" className="h-8 text-xs rounded-full px-6 transition-all" onClick={loadMoreRegs}>
                  {loadingMoreRegs ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading...
                    </span>
                  ) : "Load More..."}
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Leads dialog */}
      <Dialog open={leadsOpen} onOpenChange={setLeadsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Leads — {leadsVendor?.business_name}</DialogTitle>
          </DialogHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-secondary/40 border-b border-border text-muted-foreground uppercase tracking-wider text-[10px]">
                  <th className="p-3 text-left font-semibold">Name</th>
                  <th className="p-3 text-left font-semibold">Phone</th>
                  <th className="p-3 text-left font-semibold">Email</th>
                  <th className="p-3 text-left font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {vendorLeads.map((l, i) => (
                  <tr key={i}>
                    <td className="p-3">{l.user_name ?? "Anonymous"}</td>
                    <td className="p-3 text-muted-foreground">{l.user_phone ?? "Not provided"}</td>
                    <td className="p-3 text-muted-foreground">{l.user_email}</td>
                    <td className="p-3 text-muted-foreground">{new Date(l.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                  </tr>
                ))}
                {vendorLeads.length === 0 && (
                  <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No leads yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>

      {/* Registration view dialog */}
      <Dialog open={regViewOpen} onOpenChange={setRegViewOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{regViewing?.business_name}</DialogTitle>
          </DialogHeader>
          {regViewing && (
            <>
              <div className="space-y-3 text-sm max-h-[65vh] overflow-y-auto p-1 pr-3">
              {regViewing.banner_url && (
                <img src={regViewing.banner_url} alt="Banner" className="w-full aspect-square object-cover rounded-xl" />
              )}
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["Category", regViewing.category],
                  ["Subcategory", regViewing.subcategory],
                  ["City", regViewing.city],
                  ["Areas Served", regViewing.areas_served],
                  ["WhatsApp", regViewing.whatsapp_number],
                  ["Website", regViewing.website_url],
                  ["Instagram", regViewing.instagram_url],
                  ["Contact Name", regViewing.contact_name],
                  ["Contact Email", regViewing.contact_email],
                  ["Contact Phone", regViewing.contact_phone],
                ].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k as string}>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{k as string}</div>
                    <div className="font-medium text-foreground">{v as string}</div>
                  </div>
                ))}
              </div>
              {regViewing.about && (
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">About</div>
                  <p className="text-muted-foreground whitespace-pre-line">{regViewing.about}</p>
                </div>
              )}
              {regViewing.notes && (
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Notes</div>
                  <p className="text-muted-foreground">{regViewing.notes}</p>
                </div>
              )}
            </div>
            
            {regViewing.status === "pending" && (
              <div className="flex items-center gap-3 pt-4 border-t border-border/80">
                <Button 
                  className="flex-1 bg-primary text-primary-foreground h-11" 
                  onClick={() => { approveReg(regViewing.id); setRegViewOpen(false); }}
                >
                  Approve Registration
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1 text-destructive hover:text-destructive hover:bg-destructive/10 h-11" 
                  onClick={() => { rejectReg(regViewing.id); setRegViewOpen(false); }}
                >
                  Reject
                </Button>
              </div>
            )}
            {regViewing.status === "rejected" && (
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/80">
                <Button variant="outline" onClick={() => { pendingReg(regViewing.id); setRegViewOpen(false); }}>Move to Pending</Button>
              </div>
            )}
          </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete vendor?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove the vendor and all their leads. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteVendor(deleteId)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}


export default function AdminVendors() {
  return (
    <>
      <Seo title="Vendors | Pickabuuu Admin" noindex />
      <div className="max-w-7xl mx-auto p-2">
        <VendorsTab />
      </div>
    </>
  );
}