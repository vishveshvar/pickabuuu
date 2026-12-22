import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Search, UserPlus, ShieldCheck, Mail, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { SUPER_ADMIN_EMAIL } from "@/lib/adminConfig";

interface TeamMember {
  id: string; 
  email: string; 
  name?: string; 
  admin_role: string; 
  status: "active" | "pending";
  created_at?: string;
}

const fmtDate = (iso: string | undefined | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export default function AdminTeam() {
  const { user } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("moderator");
  const [inviting, setInviting] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await api.get<TeamMember[]>("/admin/team");
      setMembers(data || []);
    } catch { 
      setMembers([]); 
    }
    if (!silent) setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 5000);
    return () => clearInterval(interval);
  }, [load]);

  const filtered = members.filter(m => 
    m.email.toLowerCase().includes(search.toLowerCase()) || 
    (m.name && m.name.toLowerCase().includes(search.toLowerCase()))
  );

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return toast.error("Enter an email");
    setInviting(true);
    try {
      await api.post("/admin/team/invite", { email: inviteEmail.trim().toLowerCase(), role: inviteRole });
      toast.success("Team member successfully processed (granted or invited)!");
      setInviteOpen(false);
      setInviteEmail("");
      setInviteRole("moderator");
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to invite");
    } finally {
      setInviting(false);
    }
  };

  const handleRevoke = async (id: string, status: string) => {
    try {
      if (status === "pending") {
        await api.delete(`/admin/team/invite/${id}`);
      } else {
        await api.delete(`/admin/team/${id}`);
      }
      toast.success("Access revoked successfully");
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to revoke access");
    }
  };

  const handleRoleChange = async (id: string, newRole: string) => {
    try {
      await api.put(`/admin/team/${id}`, { admin_role: newRole });
      toast.success("Role updated");
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to update role");
    }
  };

  if (user?.admin_role !== 'super_admin') {
    return (
      <div className="p-10 text-center">
        <h2 className="text-2xl font-semibold mb-2">Access Denied</h2>
        <p className="text-muted-foreground">You do not have permission to view or manage the team. Only Super Admins can access this page.</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-6">
      <Seo title="Team Management | Pickabuuu Admin" />
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Team Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage admins and platform moderators.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search team..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button onClick={() => setInviteOpen(true)} className="h-9 gap-2">
            <UserPlus className="h-4 w-4" /> <span className="hidden sm:inline">Add Member</span>
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 border-b border-border text-muted-foreground">
              <tr>
                <th className="px-6 py-3 font-medium">Member</th>
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Joined / Invited</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                    Loading team...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                    No team members found.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={cn("h-8 w-8 rounded-full flex items-center justify-center shrink-0", m.status === 'pending' ? 'bg-orange-100 text-orange-600' : 'bg-primary/10 text-primary')}>
                          {m.status === 'pending' ? <Mail className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                        </div>
                        <div>
                          <div className="font-medium text-foreground">{m.name || m.email.split("@")[0]}</div>
                          <div className="text-xs text-muted-foreground">{m.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {m.admin_role === 'super_admin' || m.email === SUPER_ADMIN_EMAIL ? (
                        <span className="capitalize text-xs font-semibold px-2.5 py-1.5 bg-primary/10 text-primary rounded-md">Super Admin</span>
                      ) : m.status === 'active' ? (
                        <Select
                          value={m.admin_role}
                          onValueChange={(val) => handleRoleChange(m.id, val)}
                        >
                          <SelectTrigger className="w-[140px] h-8 text-xs bg-transparent border-border">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="moderator">Moderator</SelectItem>
                            <SelectItem value="support">Support</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="capitalize text-xs font-medium px-2 py-1 bg-muted rounded-full text-muted-foreground">{m.admin_role?.replace("_", " ")}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium tracking-wide uppercase",
                        m.status === "active" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-orange-500/15 text-orange-700 dark:text-orange-400"
                      )}>
                        {m.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">
                      {fmtDate(m.created_at || new Date().toISOString())}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {m.admin_role === 'super_admin' || m.email === SUPER_ADMIN_EMAIL ? (
                        <span className="text-xs text-muted-foreground italic">Primary Admin</span>
                      ) : (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Revoke Access?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to revoke {m.status === 'pending' ? 'the invite for' : 'access from'} {m.email}? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleRevoke(m.id, m.status)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                Revoke
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleInvite} className="space-y-4 pt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Email Address</label>
              <Input
                type="email"
                required
                placeholder="colleague@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">If they already have an account, they'll be upgraded immediately. Otherwise, we'll email them an invite.</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Role</label>
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="moderator">Moderator (Wishlists & Vendors)</SelectItem>
                  <SelectItem value="support">Support (Read Only)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={inviting}>
                {inviting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Mail className="h-4 w-4 mr-2" />}
                Send Invite
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
