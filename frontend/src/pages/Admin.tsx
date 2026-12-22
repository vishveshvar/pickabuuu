import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { getEventLabel } from "@/lib/constants";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Plus, Pencil, Trash2, Flag, ShieldCheck, Loader2,
  Users, Gift, Coins, TrendingUp, Search, CheckCircle2,
  AlertTriangle, UserCheck, UserPlus, UserMinus, Download, Star,
} from "lucide-react";
import { toast } from "sonner";
import { SUPER_ADMIN_EMAIL, ADMIN_ROLES, type AdminRole } from "@/lib/adminConfig";
import { cn } from "@/lib/utils";
import { AdminAnalyticsTab } from "@/components/AdminAnalyticsTab";
import { AdminAuditTab } from "@/components/AdminAuditTab";
import { AdminCreditHistoryTab } from "@/components/AdminCreditHistoryTab";
import { AdminCommitmentsTab } from "@/components/AdminCommitmentsTab";
import { AdminSettingsTab } from "@/components/AdminSettingsTab";
// ── Interfaces ────────────────────────────────────────────────────────────────

interface Occasion {
  id: string; value: string; label: string; group_name: string;
  theme_primary: string; theme_bg: string; position: number; is_active: boolean;
}

interface FlaggedItem {
  id: string; name: string; description: string | null;
  flagged_reason: string | null; flagged_at: string | null; wishlist_id: string;
}

interface PlatformUser {
  id: string; name: string; email: string; city: string; created_at: string;
  wishlists_count: number;
  credits: { free: number; earned: number; paid: number };
  is_admin: boolean; admin_role: string | null;
}

interface PlatformWishlist {
  id: string; event_name: string; user_email: string; event_type: string;
  event_date: string; status: string; items_count: number; items_fulfilled: number;
}

interface PaymentLog {
  id: string; email: string; pack_name: string; amount: number;
  payment_method: string; created_at: string; status: string;
}

interface AdminMember {
  id: string; email: string; name: string; admin_role: string | null; status?: string;
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function Admin() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { section } = useParams();
  const active = section || "analytics"; // active tab from the URL (sidebar drives it)
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole>("support");

  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [flagged, setFlagged] = useState<FlaggedItem[]>([]);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [wishlists, setWishlists] = useState<PlatformWishlist[]>([]);
  const [payments, setPayments] = useState<PaymentLog[]>([]);
  const [adminMembers, setAdminMembers] = useState<AdminMember[]>([]);
  const [pendingVendors, setPendingVendors] = useState(0);

  const [editing, setEditing] = useState<Occasion | null>(null);
  const [occasionOpen, setOccasionOpen] = useState(false);
  const [grantOpen, setGrantOpen] = useState(false);
  const [viewUserOpen, setViewUserOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<PlatformUser | null>(null);
  const [grantType, setGrantType] = useState<"free" | "paid">("paid");
  const [grantAmount, setGrantAmount] = useState<number>(5);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>("moderator");
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [deletingWishlistId, setDeletingWishlistId] = useState<string | null>(null);
  
  const [viewWishlistOpen, setViewWishlistOpen] = useState(false);
  const [wishlistDetails, setWishlistDetails] = useState<any>(null);
  const [loadingWishlistDetails, setLoadingWishlistDetails] = useState(false);

  const [userSearch, setUserSearch] = useState("");
  const [wishlistSearch, setWishlistSearch] = useState("");

  const isSuperAdmin = user?.admin_role === "super_admin" || user?.email === SUPER_ADMIN_EMAIL;
  const allowedTabs: readonly string[] = ADMIN_ROLES[adminRole]?.tabs ?? [];
  const canAccess = (tab: string) => allowedTabs.includes(tab);

  const fetchWishlistDetails = async (id: string) => {
    setLoadingWishlistDetails(true);
    setViewWishlistOpen(true);
    setWishlistDetails(null);
    try {
      const res = await api.get(`/admin/wishlists/${id}`);
      setWishlistDetails(res);
    } catch (e: any) {
      toast.error(e.response?.data?.error || "Failed to fetch wishlist details");
      setViewWishlistOpen(false);
    } finally {
      setLoadingWishlistDetails(false);
    }
  };

  // Auth + admin check — reads is_admin / admin_role from JWT user, no extra API call needed
  useEffect(() => {
    if (loading) return;
    if (!user) { navigate("/admin/login"); return; }

    if (user.admin_role === "super_admin" || user.email === SUPER_ADMIN_EMAIL) {
      setIsAdmin(true);
      setAdminRole("super_admin");
    } else if (user.is_admin) {
      setIsAdmin(true);
      setAdminRole((user.admin_role as AdminRole) ?? "support");
    } else {
      setIsAdmin(false);
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (isAdmin === false) navigate("/admin/login");
    if (isAdmin === true) {
      refresh();
      const interval = setInterval(() => {
        // Silent background refresh for sidebar badges
        Promise.all([
          canAccess("occasions") ? api.get<Occasion[]>("/admin/occasions").catch(() => []) : Promise.resolve([]),
          canAccess("moderation") ? api.get<FlaggedItem[]>("/admin/moderation").catch(() => []) : Promise.resolve([]),
          canAccess("users") ? api.get<any[]>("/admin/users").catch(() => []) : Promise.resolve([]),
          canAccess("wishlists") ? api.get<any[]>("/admin/wishlists").catch(() => []) : Promise.resolve([]),
          canAccess("team") ? api.get<AdminMember[]>("/admin/team").catch(() => []) : Promise.resolve([]),
          canAccess("payments") ? api.get<PaymentLog[]>("/admin/payments").catch(() => []) : Promise.resolve([]),
          canAccess("vendors") ? api.get<any[]>("/admin/vendor-registrations").catch(() => []) : Promise.resolve([]),
        ]).then(([occData, modData, usersData, wlData, teamData, payData, regData]) => {
          setPendingVendors((regData || []).filter((r: any) => r.status === "pending").length);
        }).catch(() => {});
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isAdmin]); // eslint-disable-line

  const refresh = async () => {
    try {
      const [occData, modData, usersData, wlData, teamData, payData, regData] = await Promise.all([
        canAccess("occasions") ? api.get<Occasion[]>("/admin/occasions").catch(() => []) : Promise.resolve([]),
        canAccess("moderation") ? api.get<FlaggedItem[]>("/admin/moderation").catch(() => []) : Promise.resolve([]),
        canAccess("users") ? api.get<any[]>("/admin/users").catch(() => []) : Promise.resolve([]),
        canAccess("wishlists") ? api.get<any[]>("/admin/wishlists").catch(() => []) : Promise.resolve([]),
        canAccess("team") ? api.get<AdminMember[]>("/admin/team").catch(() => []) : Promise.resolve([]),
        canAccess("payments") ? api.get<PaymentLog[]>("/admin/payments").catch(() => []) : Promise.resolve([]),
        canAccess("vendors") ? api.get<any[]>("/admin/vendor-registrations").catch(() => []) : Promise.resolve([]),
      ]);

      setOccasions(occData ?? []);
      setFlagged(modData ?? []);
      setPayments(payData ?? []);
      setPendingVendors((regData || []).filter(r => r.status === "pending").length);

      const mappedUsers: PlatformUser[] = (usersData ?? []).map((u) => ({
        id: u.id,
        name: u.name ?? "Anonymous",
        email: u.email ?? "—",
        city: u.city ?? "—",
        created_at: u.created_at,
        wishlists_count: u.list_count ?? 0,
        credits: {
          free: u.free_uses_remaining ?? 0,
          earned: u.earned_count ?? 0,
          paid: u.credits_balance ?? 0,
        },
        is_admin: !!u.is_admin,
        admin_role: u.admin_role ?? null,
      }));
      setUsers(mappedUsers);

      const mappedWishlists: PlatformWishlist[] = (wlData ?? []).map((w) => ({
        id: w.id,
        event_name: w.event_name || getEventLabel(w.event_type)?.label || "Unnamed Event",
        user_email: w.creator_email ?? "—",
        event_type: w.event_type,
        event_date: w.event_date,
        status: w.status,
        items_count: w.items_count ?? 0,
        items_fulfilled: 0,
      }));
      setWishlists(mappedWishlists);
      setAdminMembers(teamData ?? []);
    } catch {
      toast.error("Failed to load platform data");
    }
  };

  // ── Handlers ──────────────────────────────────────────────────────────────

  const removeOccasion = async (id: string) => {
    try {
      await api.delete(`/admin/occasions/${id}`);
      toast.success("Occasion removed");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const toggleActive = async (o: Occasion) => {
    try {
      await api.put(`/admin/occasions/${o.id}`, { is_active: !o.is_active });
      refresh();
    } catch { /* ignore */ }
  };

  const unflag = async (id: string) => {
    try {
      await api.post(`/admin/moderation/dismiss/${id}`, {});
      toast.success("Item approved and unflagged");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const removeItem = async (id: string) => {
    try {
      await api.delete(`/admin/moderation/${id}`);
      toast.success("Item permanently deleted");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleGrantCredits = async () => {
    if (!selectedUser) return;
    try {
      await api.post("/admin/credits", {
        user_id: selectedUser.id,
        type: grantType,
        amount: Number(grantAmount),
      });
      toast.success(`Granted ${grantAmount} ${grantType} credits to ${selectedUser.name}`);
      setGrantOpen(false);
      refresh();
    } catch (err: any) {
      toast.error(err.message ?? "Could not grant credits");
    }
  };

  const handleDeleteWishlist = async (id: string) => {
    try {
      await api.delete(`/admin/wishlists/${id}`);
      toast.success("Wishlist deleted");
      setDeletingWishlistId(null);
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleAddAdmin = async () => {
    if (!newAdminEmail.trim()) return toast.error("Enter an email address");
    setAddingAdmin(true);
    try {
      await api.post("/admin/team/invite", { email: newAdminEmail.trim(), role: newAdminRole });
      toast.success(`Invitation sent to ${newAdminEmail}`);
      setNewAdminEmail("");
      refresh();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to invite team member");
    } finally {
      setAddingAdmin(false);
    }
  };

  const handleRevokeAdmin = async (userId: string, name: string, isInvite?: boolean) => {
    try {
      if (isInvite) {
        await api.delete(`/admin/team/invite/${userId}`);
        toast.success(`Invitation cancelled for ${name}`);
      } else {
        await api.delete(`/admin/team/${userId}`);
        toast.success(`Admin access revoked from ${name}`);
      }
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleUpdateRole = async (userId: string, role: AdminRole) => {
    try {
      await api.put(`/admin/team/${userId}`, { admin_role: role });
      toast.success("Role updated");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  // ── Stats ──────────────────────────────────────────────────────────────────

  const stats = {
    totalUsers: users.length,
    totalWishlists: wishlists.length,
    totalCredits: users.reduce((a, u) => a + u.credits.free + u.credits.earned + u.credits.paid, 0),
    totalRevenue: payments.reduce((a, p) => a + p.amount, 0),
  };

  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.city.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredWishlists = wishlists.filter((w) =>
    w.event_name.toLowerCase().includes(wishlistSearch.toLowerCase()) ||
    w.event_type.toLowerCase().includes(wishlistSearch.toLowerCase())
  );

  // ── Loading / Access guards ────────────────────────────────────────────────

  if (loading || isAdmin === null) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div>
      <Seo title="Admin" noindex />

      <div className="max-w-6xl mx-auto space-y-8 animate-fade-up">

        {/* Legacy dashboard metrics removed (now in AdminOverview) */}

        {/* Tabs */}
        <Tabs value={active} className="space-y-6">
          <TabsList className="hidden">
            {canAccess("analytics") && (
              <TabsTrigger value="analytics" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Analytics
              </TabsTrigger>
            )}
            {canAccess("users") && (
              <TabsTrigger value="users" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Users &amp; Credits
              </TabsTrigger>
            )}
            {canAccess("wishlists") && (
              <TabsTrigger value="wishlists" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Wishlists ({wishlists.length})
              </TabsTrigger>
            )}
            {canAccess("occasions") && (
              <TabsTrigger value="occasions" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Occasions ({occasions.length})
              </TabsTrigger>
            )}
            {canAccess("moderation") && (
              <TabsTrigger value="moderation" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium flex gap-1">
                Moderation {flagged.length > 0 && (
                  <span className="bg-destructive text-destructive-foreground text-[10px] rounded-full px-1.5 py-0.5">{flagged.length}</span>
                )}
              </TabsTrigger>
            )}
            {canAccess("payments") && (
              <TabsTrigger value="payments" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Payments Log
              </TabsTrigger>
            )}
            {canAccess("team") && (
              <TabsTrigger value="team" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Team ({adminMembers.length})
              </TabsTrigger>
            )}
            {canAccess("vendors") && (
              <TabsTrigger value="vendors" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium flex gap-1">
                Vendors {pendingVendors > 0 && (
                  <span className="bg-destructive text-destructive-foreground text-[10px] rounded-full px-1.5 py-0.5">{pendingVendors}</span>
                )}
              </TabsTrigger>
            )}
            {canAccess("audit") && (
              <TabsTrigger value="audit" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Audit Logs
              </TabsTrigger>
            )}
            {canAccess("credit_logs") && (
              <TabsTrigger value="credit_logs" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Credit Logs
              </TabsTrigger>
            )}
            {canAccess("commitments") && (
              <TabsTrigger value="commitments" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Platform Commitments
              </TabsTrigger>
            )}
            {isSuperAdmin && (
              <TabsTrigger value="settings" className="rounded-full py-2 px-4 data-[state=active]:bg-foreground data-[state=active]:text-background text-xs font-medium">
                Settings
              </TabsTrigger>
            )}
          </TabsList>

          {/* ── TAB: ANALYTICS ─────────────────────────────────────────────────── */}
          {canAccess("analytics") && (
            <TabsContent value="analytics" className="space-y-4 animate-fade-up outline-none">
              <AdminAnalyticsTab />
            </TabsContent>
          )}
          {/* ── TAB: AUDIT LOGS ────────────────────────────────────────────────── */}
          {canAccess("audit") && (
            <TabsContent value="audit" className="space-y-4 animate-fade-up outline-none">
              <AdminAuditTab />
            </TabsContent>
          )}
          {/* ── TAB: CREDIT LOGS ───────────────────────────────────────────────── */}
          {canAccess("credit_logs") && (
            <TabsContent value="credit_logs" className="space-y-4 animate-fade-up outline-none">
              <AdminCreditHistoryTab />
            </TabsContent>
          )}
          {/* ── TAB: COMMITMENTS ───────────────────────────────────────────────── */}
          {canAccess("commitments") && (
            <TabsContent value="commitments" className="space-y-4 animate-fade-up outline-none">
              <AdminCommitmentsTab />
            </TabsContent>
          )}
          {/* ── TAB: SETTINGS ──────────────────────────────────────────────────── */}
          {isSuperAdmin && (
            <TabsContent value="settings" className="space-y-4 animate-fade-up outline-none">
              <AdminSettingsTab />
            </TabsContent>
          )}
          {/* ── TAB: USERS ───────────────────────────────────────────────────── */}
          {canAccess("users") && (
            <TabsContent value="users" className="space-y-4 animate-fade-up outline-none">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="font-display text-xl">User Directory</h3>
                  <p className="text-xs text-muted-foreground">Manage accounts, view credit balances, and grant bonus credits.</p>
                </div>
                <div className="flex gap-2 w-full max-w-md justify-end">
                  <div className="relative w-full max-w-xs">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input value={userSearch} onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, email, or city..."
                      className="pl-9 h-9 text-xs rounded-full" />
                  </div>
                  <Button variant="outline" onClick={() => api.download('/admin/reports/users', 'pickabuuu-users.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </Button>
                </div>
              </div>
              <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-secondary/40 text-muted-foreground border-b border-border uppercase tracking-wider text-[10px]">
                        <th className="p-4 font-semibold">User</th>
                        <th className="p-4 font-semibold">City</th>
                        <th className="p-4 font-semibold">Joined</th>
                        <th className="p-4 font-semibold text-center">Credits</th>
                        <th className="p-4 font-semibold text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredUsers.map((u) => (
                        <tr 
                          key={u.id} 
                          className="hover:bg-secondary/15 transition-colors cursor-pointer"
                          onClick={() => { setSelectedUser(u); setViewUserOpen(true); }}
                        >
                          <td className="p-4">
                            <div className="font-semibold text-foreground text-sm">{u.name}</div>
                            <div className="text-muted-foreground text-xs">{u.email}</div>
                          </td>
                          <td className="p-4 text-muted-foreground">{u.city}</td>
                          <td className="p-4 text-muted-foreground">
                            {new Date(u.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </td>
                          <td className="p-4">
                            <div className="flex items-center justify-center gap-1.5">
                              <span title="Free Credits" className="bg-blue-50 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full">{u.credits.free}F</span>
                              <span title="Earned Credits" className="bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">{u.credits.earned}E</span>
                              <span title="Paid Credits" className="bg-amber-50 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">{u.credits.paid}P</span>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <Button
                              onClick={(e) => { e.stopPropagation(); setSelectedUser(u); setGrantOpen(true); }}
                              className="rounded-full h-8 text-[11px] bg-foreground text-background hover:bg-foreground/90 px-4 mx-auto flex items-center gap-1.5"
                            >
                              <UserCheck className="h-3.5 w-3.5" /> Grant Credits
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {filteredUsers.length === 0 && (
                        <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No users matched your search.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>
          )}

          {/* ── TAB: WISHLISTS ───────────────────────────────────────────────── */}
          {canAccess("wishlists") && (
            <TabsContent value="wishlists" className="space-y-4 animate-fade-up outline-none">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="font-display text-xl">Platform Wishlists</h3>
                  <p className="text-xs text-muted-foreground">Monitor and moderate all registered celebrations.</p>
                </div>
                <div className="flex gap-2 w-full max-w-md justify-end">
                  <div className="relative w-full max-w-xs">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input value={wishlistSearch} onChange={(e) => setWishlistSearch(e.target.value)}
                      placeholder="Search by event name or type..."
                      className="pl-9 h-9 text-xs rounded-full" />
                  </div>
                  <Button variant="outline" onClick={() => api.download('/admin/reports/wishlists', 'pickabuuu-wishlists.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </Button>
                </div>
              </div>
              <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-secondary/40 text-muted-foreground border-b border-border uppercase tracking-wider text-[10px]">
                        <th className="p-4 font-semibold">Event</th>
                        <th className="p-4 font-semibold">Type</th>
                        <th className="p-4 font-semibold">Date</th>
                        <th className="p-4 font-semibold text-center">Status</th>
                        <th className="p-4 font-semibold text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredWishlists.map((w) => (
                        <tr 
                          key={w.id} 
                          className="hover:bg-secondary/15 transition-colors cursor-pointer"
                          onClick={() => fetchWishlistDetails(w.id)}
                        >
                          <td className="p-4">
                            <div className="font-semibold text-foreground text-sm">{w.event_name}</div>
                            <div className="text-muted-foreground text-xs">{w.user_email}</div>
                          </td>
                          <td className="p-4">
                            <span className="capitalize bg-secondary/80 px-2 py-0.5 rounded text-[11px] font-medium">
                              {w.event_type.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="p-4 text-muted-foreground">
                            {new Date(w.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </td>
                          <td className="p-4 text-center">
                            <span className={cn("text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full",
                              w.status === "active" ? "bg-emerald-50 text-emerald-800" :
                              w.status === "closed" ? "bg-secondary text-muted-foreground" : "bg-blue-50 text-blue-800"
                            )}>
                              {w.status}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <Button
                              variant="ghost" size="icon"
                              className="rounded-full text-destructive hover:bg-destructive/10"
                              onClick={(e) => { e.stopPropagation(); setDeletingWishlistId(w.id); }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {filteredWishlists.length === 0 && (
                        <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No wishlists yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>
          )}

          {/* ── TAB: OCCASIONS ───────────────────────────────────────────────── */}
          {canAccess("occasions") && (
            <TabsContent value="occasions" className="space-y-4 animate-fade-up outline-none">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="font-display text-xl">Occasion Templates</h3>
                  <p className="text-xs text-muted-foreground">Configure occasion categories, themes, and positions.</p>
                </div>
                <div className="flex gap-2 w-full max-w-md justify-end">
                  <Button variant="outline" onClick={() => api.download('/admin/reports/occasions', 'pickabuuu-occasions.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </Button>
                  <Dialog open={occasionOpen} onOpenChange={(o) => { setOccasionOpen(o); if (!o) setEditing(null); }}>
                    <DialogTrigger asChild>
                      <Button onClick={() => setEditing(null)} className="rounded-full bg-foreground text-background hover:bg-foreground/90 text-xs px-4 h-9 flex items-center gap-1">
                        <Plus className="h-4 w-4" /> Add template
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="font-display text-2xl">{editing ? "Edit" : "New"} Occasion</DialogTitle>
                      </DialogHeader>
                      <OccasionForm initial={editing} onSaved={() => { setOccasionOpen(false); setEditing(null); refresh(); }} />
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {occasions.map((o) => (
                  <div key={o.id} className="bg-card border border-border rounded-3xl p-5 shadow-soft hover:shadow-card transition-all flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="h-10 w-10 rounded-2xl border border-border/60 grid place-items-center font-semibold text-lg"
                          style={{ background: `hsl(${o.theme_bg})`, color: `hsl(${o.theme_primary})` }}>
                          {o.label[0]}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span>Active</span>
                          <Switch checked={o.is_active} onCheckedChange={() => toggleActive(o)} />
                        </div>
                      </div>
                      <div>
                        <h4 className="font-display text-lg font-semibold">{o.label}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">Group: <span className="font-medium text-foreground">{o.group_name}</span></p>
                        <p className="text-xs text-muted-foreground">Slug: <code className="bg-secondary/60 rounded px-1 text-[10px]">{o.value}</code></p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-border/80 pt-4 mt-5">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Pos {o.position}</span>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full"
                          onClick={() => { setEditing(o); setOccasionOpen(true); }}>
                          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10"
                          onClick={() => removeOccasion(o.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                {occasions.length === 0 && (
                  <div className="col-span-full border border-dashed border-border rounded-3xl p-12 text-center text-muted-foreground">
                    No occasions defined yet.
                  </div>
                )}
              </div>
            </TabsContent>
          )}

          {/* ── TAB: MODERATION ──────────────────────────────────────────────── */}
          {canAccess("moderation") && (
            <TabsContent value="moderation" className="space-y-4 animate-fade-up outline-none">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                <div>
                  <h3 className="font-display text-xl">Flagged Items</h3>
                  <p className="text-xs text-muted-foreground">Review products flagged by the system or co-hosts.</p>
                </div>
                <Button variant="outline" onClick={() => api.download('/admin/reports/moderation', 'pickabuuu-moderation.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </Button>
              </div>
              {flagged.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-border p-12 text-center bg-card">
                  <CheckCircle2 className="h-10 w-10 mx-auto mb-3 text-emerald-500" />
                  <h4 className="font-display text-lg font-semibold mb-1">Queue Clear</h4>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">No flagged items awaiting review.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {flagged.map((it) => (
                    <div key={it.id} className="bg-card border border-border rounded-3xl p-5 flex flex-col justify-between shadow-soft">
                      <div className="flex items-start gap-4">
                        <span className="h-10 w-10 rounded-2xl bg-destructive/15 text-destructive grid place-items-center shrink-0">
                          <AlertTriangle className="h-5 w-5" />
                        </span>
                        <div className="space-y-1.5 min-w-0">
                          <div className="font-semibold text-foreground truncate">{it.name}</div>
                          {it.description && <p className="text-xs text-muted-foreground line-clamp-2">{it.description}</p>}
                          <div className="p-3 bg-destructive/5 border border-destructive/10 text-xs text-destructive rounded-2xl flex items-start gap-2">
                            <Flag className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                            <div><span className="font-semibold">Reason:</span> {it.flagged_reason}</div>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 border-t border-border/80 pt-4 mt-5">
                        <Button size="sm" variant="outline" className="flex-1 rounded-full text-xs h-9" onClick={() => unflag(it.id)}>
                          Approve Item
                        </Button>
                        <Button size="sm" className="flex-1 rounded-full text-xs h-9 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() => removeItem(it.id)}>
                          Delete Item
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          )}

          {/* ── TAB: PAYMENTS ────────────────────────────────────────────────── */}
          {canAccess("payments") && (
            <TabsContent value="payments" className="space-y-4 animate-fade-up outline-none">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                <div>
                  <h3 className="font-display text-xl">Payment Transactions</h3>
                  <p className="text-xs text-muted-foreground">Settlements via Razorpay or Stripe for credit packs.</p>
                </div>
                <Button variant="outline" onClick={() => api.download('/admin/reports/payments', 'pickabuuu-payments.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </Button>
              </div>
              <div className="rounded-3xl border border-dashed border-border p-12 text-center bg-card text-muted-foreground">
                No payment records yet. Wire up Razorpay to log transactions here.
              </div>
            </TabsContent>
          )}

          {/* ── TAB: TEAM ────────────────────────────────────────────────────── */}
          {canAccess("team") && (
            <TabsContent value="team" className="space-y-6 animate-fade-up outline-none">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                <div>
                  <h3 className="font-display text-xl">Admin Team</h3>
                  <p className="text-xs text-muted-foreground">
                    Grant or revoke admin access. Each role controls which tabs an admin can see.
                  </p>
                </div>
                <Button variant="outline" onClick={() => api.download('/admin/reports/team', 'pickabuuu-team.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(Object.entries(ADMIN_ROLES) as [AdminRole, typeof ADMIN_ROLES[AdminRole]][]).map(([key, r]) => (
                  <div key={key} className="bg-card border border-border rounded-2xl p-4">
                    <p className="font-display text-base font-semibold mb-1">{r.label}</p>
                    <p className="text-xs text-muted-foreground">Tabs: {r.tabs.join(", ")}</p>
                  </div>
                ))}
              </div>

              <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                <h4 className="font-display text-lg flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-primary" /> Add admin
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="their@email.com"
                    className="rounded-xl"
                  />
                  <Select value={newAdminRole} onValueChange={(v) => setNewAdminRole(v as AdminRole)}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.entries(ADMIN_ROLES) as [AdminRole, typeof ADMIN_ROLES[AdminRole]][])
                        .filter(([k]) => k !== "super_admin")
                        .map(([key, r]) => (
                          <SelectItem key={key} value={key}>{r.label}</SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Button
                    onClick={handleAddAdmin}
                    disabled={addingAdmin}
                    className="rounded-full bg-foreground text-background hover:bg-foreground/90"
                  >
                    {addingAdmin ? <Loader2 className="h-4 w-4 animate-spin" /> : <><UserPlus className="mr-1 h-4 w-4" /> Grant access</>}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  An invitation email will be sent. They can create an account if they don't have one.
                </p>
              </div>

              <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-secondary/40 text-muted-foreground border-b border-border uppercase tracking-wider text-[10px]">
                        <th className="p-4 font-semibold">Admin</th>
                        <th className="p-4 font-semibold">Role</th>
                        <th className="p-4 font-semibold text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      <tr className="hover:bg-secondary/15">
                        <td className="p-4">
                          <div className="font-semibold text-foreground text-sm">{SUPER_ADMIN_EMAIL}</div>
                          <div className="text-muted-foreground text-xs">Primary owner</div>
                        </td>
                        <td className="p-4">
                          <span className="bg-primary/10 text-primary text-[11px] font-bold px-2 py-0.5 rounded-full">Super Admin</span>
                        </td>
                        <td className="p-4 text-center text-muted-foreground text-[11px]">Cannot be removed</td>
                      </tr>
                      {adminMembers.filter((m) => m.email !== SUPER_ADMIN_EMAIL).map((m) => (
                        <tr key={m.id} className="hover:bg-secondary/15">
                          <td className="p-4">
                            <div className="font-semibold text-foreground text-sm">{m.name || "Pending Invite"}</div>
                            <div className="text-muted-foreground text-xs">{m.email} {m.status === "pending" && "(Invited)"}</div>
                          </td>
                          <td className="p-4">
                            {m.status === "pending" ? (
                              <span className="bg-secondary/60 text-muted-foreground text-[11px] font-medium px-2 py-0.5 rounded-full capitalize">
                                {m.admin_role} (Pending)
                              </span>
                            ) : (
                              <Select
                                value={m.admin_role ?? "support"}
                                onValueChange={(v) => handleUpdateRole(m.id, v as AdminRole)}
                              >
                                <SelectTrigger className="h-8 text-xs rounded-full border-border w-36">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {(Object.entries(ADMIN_ROLES) as [AdminRole, typeof ADMIN_ROLES[AdminRole]][])
                                    .filter(([k]) => k !== "super_admin")
                                    .map(([key, r]) => (
                                      <SelectItem key={key} value={key}>{r.label}</SelectItem>
                                    ))}
                                </SelectContent>
                              </Select>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <Button
                              variant="ghost" size="icon"
                              className="rounded-full text-destructive hover:bg-destructive/10 h-8 w-8"
                              onClick={() => handleRevokeAdmin(m.id, m.name || m.email, m.status === "pending")}
                            >
                              <UserMinus className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {adminMembers.filter((m) => m.email !== SUPER_ADMIN_EMAIL).length === 0 && (
                        <tr>
                          <td colSpan={3} className="p-8 text-center text-muted-foreground">
                            No additional admins yet. Use the form above to add one.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </TabsContent>
          )}

          {/* ── TAB: VENDORS ─────────────────────────────────────────────────── */}
          {canAccess("vendors") && (
            <TabsContent value="vendors" className="animate-fade-up outline-none">
              <VendorsTab />
            </TabsContent>
          )}
        </Tabs>
      </div>

      {/* ── View User Dialog ─────────────────────────────────────────────────── */}
      <Dialog open={viewUserOpen} onOpenChange={setViewUserOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">User Details</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4 pt-3">
              <div className="flex flex-col gap-1">
                <span className="font-semibold text-lg text-foreground">{selectedUser.name}</span>
                <span className="text-sm text-muted-foreground">{selectedUser.email}</span>
                <span className="text-sm text-muted-foreground">{selectedUser.city}</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-secondary/30 rounded-xl">
                  <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Joined</div>
                  <div className="font-medium text-foreground">
                    {new Date(selectedUser.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                  </div>
                </div>
                <div className="p-3 bg-secondary/30 rounded-xl">
                  <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Wishlists Created</div>
                  <div className="font-medium text-foreground">
                    {selectedUser.wishlists_count} lists
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Credit Balance</div>
                <div className="flex gap-2">
                  <div className="flex-1 bg-blue-50 text-blue-900 rounded-xl p-3 flex flex-col items-center">
                    <span className="font-display text-2xl">{selectedUser.credits.free}</span>
                    <span className="text-[10px] uppercase tracking-wider font-semibold">Free</span>
                  </div>
                  <div className="flex-1 bg-emerald-50 text-emerald-900 rounded-xl p-3 flex flex-col items-center">
                    <span className="font-display text-2xl">{selectedUser.credits.earned}</span>
                    <span className="text-[10px] uppercase tracking-wider font-semibold">Earned</span>
                  </div>
                  <div className="flex-1 bg-amber-50 text-amber-900 rounded-xl p-3 flex flex-col items-center">
                    <span className="font-display text-2xl">{selectedUser.credits.paid}</span>
                    <span className="text-[10px] uppercase tracking-wider font-semibold">Paid</span>
                  </div>
                </div>
              </div>
              <div className="pt-2 flex flex-col gap-2">
                <Button 
                  onClick={() => { setViewUserOpen(false); setGrantOpen(true); }}
                  className="rounded-full w-full"
                >
                  <UserCheck className="h-4 w-4 mr-2" /> Grant Credits
                </Button>
                <div className="text-xs text-center text-muted-foreground mt-2">
                  Moderation actions (Ban, Warn) can be managed by Super Admins.
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── View Wishlist Details Dialog ─────────────────────────────────────── */}
      <Dialog open={viewWishlistOpen} onOpenChange={setViewWishlistOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Wishlist Details</DialogTitle>
          </DialogHeader>
          {loadingWishlistDetails ? (
            <div className="py-12 flex justify-center items-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : wishlistDetails ? (
            <div className="space-y-6 pt-2">
              <div className="p-4 bg-secondary/30 rounded-2xl border border-border">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-display text-xl font-semibold">{wishlistDetails.wishlist.event_name}</h3>
                    <div className="text-sm text-muted-foreground mt-1 capitalize">
                      {wishlistDetails.wishlist.event_type.replace(/_/g, " ")} • {new Date(wishlistDetails.wishlist.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                    </div>
                  </div>
                  <span className={cn("text-xs uppercase font-bold tracking-wider px-3 py-1 rounded-full",
                    wishlistDetails.wishlist.status === "active" ? "bg-emerald-50 text-emerald-800" :
                    wishlistDetails.wishlist.status === "closed" ? "bg-secondary text-muted-foreground" : "bg-blue-50 text-blue-800"
                  )}>
                    {wishlistDetails.wishlist.status}
                  </span>
                </div>
                <div className="mt-4 pt-4 border-t border-border flex items-center gap-2">
                  <div className="h-8 w-8 bg-foreground text-background rounded-full flex items-center justify-center font-bold text-xs uppercase">
                    {wishlistDetails.wishlist.creator_name?.charAt(0) || wishlistDetails.wishlist.creator_email.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{wishlistDetails.wishlist.creator_name || "Unknown"}</div>
                    <div className="text-xs text-muted-foreground">{wishlistDetails.wishlist.creator_email}</div>
                  </div>
                </div>
              </div>

              {wishlistDetails.wishlist.testimonial_text && (
                <div className="bg-amber-50/50 border border-amber-100 rounded-2xl p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-display text-lg font-semibold text-amber-900">Testimonial</h4>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="publish-testimonial" className="text-xs text-amber-800 font-medium">Published</Label>
                      <Switch 
                        id="publish-testimonial" 
                        checked={!!wishlistDetails.wishlist.testimonial_published}
                        onCheckedChange={async (checked) => {
                          try {
                            await api.put(`/admin/wishlists/${wishlistDetails.wishlist.id}/testimonial/publish`, { published: checked });
                            setWishlistDetails({
                              ...wishlistDetails,
                              wishlist: { ...wishlistDetails.wishlist, testimonial_published: checked ? 1 : 0 }
                            });
                            toast.success(`Testimonial ${checked ? "published" : "unpublished"}`);
                          } catch (e: any) {
                            toast.error(e.response?.data?.error || "Failed to update testimonial status");
                          }
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex gap-1 mb-2 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={cn("h-4 w-4", i < (wishlistDetails.wishlist.testimonial_rating || 5) ? "fill-current" : "opacity-30")} />
                    ))}
                  </div>
                  <p className="text-sm text-amber-950/80 italic">"{wishlistDetails.wishlist.testimonial_text}"</p>
                </div>
              )}

              <div>
                <h4 className="font-display text-lg font-semibold mb-3">Items Requested ({wishlistDetails.items?.length || 0})</h4>
                {wishlistDetails.items?.length === 0 ? (
                  <div className="text-sm text-muted-foreground italic">No items added to this wishlist yet.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {wishlistDetails.items.map((item: any) => (
                      <div key={item.id} className="p-3 bg-card border border-border rounded-xl flex gap-3 items-center">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name} className="h-12 w-12 rounded-lg object-cover" />
                        ) : (
                          <div className="h-12 w-12 rounded-lg bg-secondary flex items-center justify-center">
                            <Gift className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold truncate">{item.name}</div>
                          <div className="text-xs text-muted-foreground">₹{item.price} • Qty: {item.quantity}</div>
                        </div>
                        <span className={cn("text-[10px] uppercase font-bold px-2 py-0.5 rounded-full",
                          item.status === "received" ? "bg-emerald-50 text-emerald-800" :
                          item.status === "committed" ? "bg-blue-50 text-blue-800" : "bg-secondary text-muted-foreground"
                        )}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-display text-lg font-semibold mb-3">Commitments / Cheers ({wishlistDetails.commitments?.length || 0})</h4>
                {wishlistDetails.commitments?.length === 0 ? (
                  <div className="text-sm text-muted-foreground italic">No commitments made yet.</div>
                ) : (
                  <div className="overflow-x-auto border border-border rounded-2xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-secondary/40 text-muted-foreground uppercase tracking-wider text-[10px] border-b border-border">
                          <th className="p-3 font-semibold">Gifter</th>
                          <th className="p-3 font-semibold">Date</th>
                          <th className="p-3 font-semibold text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {wishlistDetails.commitments.map((c: any) => (
                          <tr key={c.id}>
                            <td className="p-3">
                              <div className="font-semibold text-sm">{c.gifter_name}</div>
                              <div className="text-muted-foreground text-xs">{c.gifter_email || "No email"}</div>
                            </td>
                            <td className="p-3 text-muted-foreground">
                              {new Date(c.committed_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            </td>
                            <td className="p-3 text-right font-medium">
                              ₹{c.amount_committed || 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">Could not load details.</div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Grant Credits Dialog ─────────────────────────────────────────────── */}
      <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Grant Credits</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4 pt-3">
              <div className="p-4 rounded-2xl bg-secondary/40 border border-border/80">
                <div className="text-xs text-muted-foreground font-semibold uppercase">Recipient</div>
                <div className="font-display text-lg font-semibold mt-0.5">{selectedUser.name}</div>
                <div className="text-xs text-muted-foreground">{selectedUser.email}</div>
              </div>
              <div className="space-y-2">
                <Label>Credit type</Label>
                <Select value={grantType} onValueChange={(v: any) => setGrantType(v)}>
                  <SelectTrigger className="rounded-xl h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paid">Paid credits</SelectItem>
                    <SelectItem value="free">Free credits</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input type="number" min={1} value={grantAmount}
                  onChange={(e) => setGrantAmount(Number(e.target.value))}
                  className="rounded-xl h-11" />
              </div>
              <div className="flex gap-2.5 pt-3">
                <Button onClick={handleGrantCredits} className="flex-1 rounded-full h-11 bg-foreground text-background hover:bg-foreground/90 font-semibold">
                  Confirm &amp; Grant
                </Button>
                <Button variant="outline" onClick={() => setGrantOpen(false)} className="rounded-full h-11">Cancel</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Delete Wishlist AlertDialog ───────────────────────────────────────── */}
      <AlertDialog open={!!deletingWishlistId} onOpenChange={(o) => !o && setDeletingWishlistId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this wishlist?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the wishlist and all its items. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deletingWishlistId && handleDeleteWishlist(deletingWishlistId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
  const [regs, setRegs] = useState<VendorRegistration[]>([]);
  const [regFilter, setRegFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [vendorLeads, setVendorLeads] = useState<any[]>([]);
  const [leadsVendor, setLeadsVendor] = useState<AdminVendor | null>(null);
  const [leadsOpen, setLeadsOpen] = useState(false);
  const [regViewOpen, setRegViewOpen] = useState(false);
  const [regViewing, setRegViewing] = useState<VendorRegistration | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const [v, r] = await Promise.all([
        api.get<AdminVendor[]>("/admin/vendors"),
        api.get<VendorRegistration[]>("/admin/vendor-registrations"),
      ]);
      setVendors(v ?? []);
      setRegs(r ?? []);
      window.dispatchEvent(new Event("admin-refresh-badges"));
    } catch { toast.error("Failed to load vendor data"); }
    setLoading(false);
  };

  useEffect(() => {
    refresh();
    const interval = setInterval(() => {
      // Background silent refresh (no loading state)
      Promise.all([
        api.get<AdminVendor[]>("/admin/vendors"),
        api.get<VendorRegistration[]>("/admin/vendor-registrations"),
      ]).then(([v, r]) => {
        setVendors(v ?? []);
        setRegs(r ?? []);
        window.dispatchEvent(new Event("admin-refresh-badges"));
      }).catch(() => {});
    }, 3000); // 3 seconds
    return () => clearInterval(interval);
  }, []); // eslint-disable-line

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

      {loading ? (
        <div className="py-16 grid place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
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
        </div>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap">
            {["all", "pending", "approved", "rejected"].map(s => (
              <button
                key={s}
                onClick={() => setRegFilter(s)}
                className={cn(
                  "h-8 px-3 rounded-full text-xs font-medium capitalize transition",
                  regFilter === s
                    ? "bg-foreground text-background"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >{s} {s === "all" ? `(${regs.length})` : `(${regs.filter(r => r.status === s).length})`}</button>
            ))}
          </div>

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
                  {filteredRegs.map(r => (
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
                  {filteredRegs.length === 0 && (
                    <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No registrations in this status.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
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
            <div className="space-y-3 text-sm">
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
              {regViewing.status === "pending" && (
                <div className="flex items-center gap-3 pt-4 mt-2 border-t border-border/80">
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
                <div className="flex items-center justify-end gap-3 pt-4 mt-2 border-t border-border/80">
                  <Button variant="outline" onClick={() => { pendingReg(regViewing.id); setRegViewOpen(false); }}>Move to Pending</Button>
                </div>
              )}
            </div>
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

// ── OccasionForm ──────────────────────────────────────────────────────────────

function OccasionForm({ initial, onSaved }: { initial: Occasion | null; onSaved: () => void }) {
  const [value, setValue] = useState(initial?.value ?? "");
  const [label, setLabel] = useState(initial?.label ?? "");
  const [group, setGroup] = useState(initial?.group_name ?? "Other");
  const [primary, setPrimary] = useState(initial?.theme_primary ?? "0 60% 32%");
  const [bg, setBg] = useState(initial?.theme_bg ?? "40 35% 96%");
  const [position, setPosition] = useState(initial?.position ?? 50);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!value.trim() || !label.trim()) return toast.error("Value and label are required");
    setSaving(true);
    const payload = { value: value.trim(), label: label.trim(), group_name: group.trim(), theme_primary: primary, theme_bg: bg, position };
    try {
      if (initial) {
        await api.put(`/admin/occasions/${initial.id}`, payload);
      } else {
        await api.post("/admin/occasions", payload);
      }
      toast.success("Occasion saved");
      onSaved();
    } catch (e: any) {
      toast.error(e.message ?? "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 pt-3">
      <div className="space-y-1">
        <Label>Label (visible to users)</Label>
        <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Baby Shower" className="rounded-xl h-11" />
      </div>
      <div className="space-y-1">
        <Label>Slug (unique identifier)</Label>
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. baby_shower" disabled={!!initial} className="rounded-xl h-11" />
      </div>
      <div className="space-y-1">
        <Label>Group / Category</Label>
        <Input value={group} onChange={(e) => setGroup(e.target.value)} placeholder="e.g. Life Milestones" className="rounded-xl h-11" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Primary HSL</Label>
          <Input value={primary} onChange={(e) => setPrimary(e.target.value)} placeholder="350 65% 35%" className="rounded-xl h-11" />
        </div>
        <div className="space-y-1">
          <Label>Background HSL</Label>
          <Input value={bg} onChange={(e) => setBg(e.target.value)} placeholder="350 40% 97%" className="rounded-xl h-11" />
        </div>
      </div>
      <div className="space-y-1">
        <Label>Position index</Label>
        <Input type="number" value={position} onChange={(e) => setPosition(Number(e.target.value))} className="rounded-xl h-11" />
      </div>
      <Button onClick={save} disabled={saving} className="w-full rounded-full h-11 bg-foreground text-background hover:bg-foreground/90 font-semibold mt-4">
        {saving ? "Saving…" : "Save Occasion"}
      </Button>
    </div>
  );
}
