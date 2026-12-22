import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Loader2, Briefcase, ArrowLeft, Eye, EyeOff, MapPin } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SUPER_ADMIN_EMAIL } from "@/lib/adminConfig";

interface AdminJob {
  id: string;
  title: string;
  type: string | null;
  location: string | null;
  team: string | null;
  description: string;
  requirements: string[];
  apply_email: string | null;
  is_published: number;
}

interface FormState {
  id?: string;
  title: string;
  team: string;
  type: string;
  location: string;
  description: string;
  requirements: string;   // one requirement per line
  apply_email: string;
  is_published: boolean;
}

const EMPTY: FormState = {
  title: "", team: "", type: "Full-time", location: "", description: "",
  requirements: "", apply_email: "", is_published: true,
};

export default function AdminJobs() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const isAdmin = useMemo(() => !!user && (user.email === SUPER_ADMIN_EMAIL || user.is_admin), [user]);

  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [fetching, setFetching] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<AdminJob | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) { navigate("/admin/login"); return; }
  }, [loading, user, isAdmin, navigate]);

  const load = () => {
    setFetching(true);
    api.get<AdminJob[]>("/jobs/admin").then(r => setJobs(r ?? [])).catch(() => {}).finally(() => setFetching(false));
  };
  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const openNew = () => { setForm(EMPTY); setOpen(true); };
  const openEdit = (j: AdminJob) => {
    setForm({
      id: j.id, title: j.title, team: j.team ?? "", type: j.type ?? "", location: j.location ?? "",
      description: j.description, requirements: (j.requirements ?? []).join("\n"),
      apply_email: j.apply_email ?? "", is_published: !!j.is_published,
    });
    setOpen(true);
  };

  const set = <K extends keyof FormState>(k: K) => (v: FormState[K]) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (form.title.trim().length < 2) return toast.error("Title is too short");
    if (form.description.trim().length < 10) return toast.error("Description is too short");
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      team: form.team.trim() || undefined,
      type: form.type.trim() || undefined,
      location: form.location.trim() || undefined,
      description: form.description.trim(),
      requirements: form.requirements.split("\n").map(s => s.trim()).filter(Boolean),
      apply_email: form.apply_email.trim() || undefined,
      is_published: form.is_published,
    };
    try {
      if (form.id) await api.put(`/jobs/${form.id}`, payload);
      else await api.post("/jobs", payload);
      toast.success(form.id ? "Job updated" : "Job posted");
      setOpen(false);
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Couldn't save the job");
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await api.delete(`/jobs/${toDelete.id}`);
      toast.success("Job deleted", { action: { label: "Undo", onClick: () => window.location.href = "/admin/history" }});
      setToDelete(null);
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Couldn't delete the job");
    }
  };

  if (loading || !isAdmin) {
    return <div className="min-h-screen grid place-items-center bg-background"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Manage Jobs" description="Admin careers editor" />

      <div className="container max-w-4xl py-10">
        <button onClick={() => navigate("/admin")}
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-muted-foreground hover:text-primary mb-6 transition-colors">
          <ArrowLeft className="h-3 w-3" /> Admin
        </button>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl text-primary">Careers</h1>
            <p className="text-sm text-muted-foreground mt-1">Post and manage open roles on the public Careers page.</p>
          </div>
          <Button onClick={openNew} className="gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="h-4 w-4" /> New job
          </Button>
        </div>

        {fetching ? (
          <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-20 rounded-xl bg-secondary/40 animate-pulse" />)}</div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-2xl">
            <Briefcase className="h-9 w-9 text-primary/40 mx-auto mb-3" strokeWidth={1.5} />
            <p className="font-medium">No jobs posted yet</p>
            <p className="text-sm text-muted-foreground mb-5">Until you post one, the Careers page shows the built-in sample roles.</p>
            <Button onClick={openNew} className="gap-1.5 rounded-full"><Plus className="h-4 w-4" /> New job</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map(j => (
              <div key={j.id} className="flex items-center gap-4 bg-card border border-border rounded-xl p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-foreground truncate">{j.title}</p>
                    {j.is_published
                      ? <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-emerald-600"><Eye className="h-3 w-3" />Live</span>
                      : <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground"><EyeOff className="h-3 w-3" />Draft</span>}
                  </div>
                  <p className="text-xs text-muted-foreground truncate flex items-center gap-2 mt-0.5">
                    {[j.team, j.type].filter(Boolean).join(" · ")}
                    {j.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{j.location}</span>}
                  </p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => openEdit(j)}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" onClick={() => setToDelete(j)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Editor dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]">
          <DialogHeader><DialogTitle>{form.id ? "Edit job" : "New job"}</DialogTitle></DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleSave(); }}>
            <div className="space-y-4">
            <div>
              <Label className="mb-1.5 block">Job title *</Label>
              <Input required minLength={2} value={form.title} onChange={e => set("title")(e.target.value)} placeholder="e.g. Full-Stack Engineer" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="mb-1.5 block">Team</Label>
                <Input value={form.team} onChange={e => set("team")(e.target.value)} placeholder="Engineering" />
              </div>
              <div>
                <Label className="mb-1.5 block">Type</Label>
                <Input value={form.type} onChange={e => set("type")(e.target.value)} placeholder="Full-time" />
              </div>
              <div>
                <Label className="mb-1.5 block">Location</Label>
                <Input value={form.location} onChange={e => set("location")(e.target.value)} placeholder="Chennai / Remote" />
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">Description *</Label>
              <textarea required minLength={10} value={form.description} onChange={e => set("description")(e.target.value)} rows={4}
                placeholder="What the role is about, who they'll work with, what success looks like."
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-light leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring resize-y" />
            </div>
            <div>
              <Label className="mb-1.5 block">What we're looking for</Label>
              <textarea value={form.requirements} onChange={e => set("requirements")(e.target.value)} rows={6}
                placeholder={"One requirement per line:\n3+ years building production web apps\nStrong with React + TypeScript\nBonus: gifting or e-commerce experience"}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-light leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring resize-y" />
              <p className="text-[11px] text-muted-foreground mt-1">Each line becomes a bullet point.</p>
            </div>
            <div>
              <Label className="mb-1.5 block">Application email</Label>
              <Input type="email" value={form.apply_email} onChange={e => set("apply_email")(e.target.value)} placeholder="careers@pickabuuu.com (default)" />
              <p className="text-[11px] text-muted-foreground mt-1">Where the "Apply" button sends candidates. Defaults to careers@pickabuuu.com.</p>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <p className="text-sm font-medium">Published</p>
                <p className="text-xs text-muted-foreground">Off = saved as a draft (hidden from the Careers page).</p>
              </div>
              <Switch checked={form.is_published} onCheckedChange={v => set("is_published")(v)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} 
              className={cn("gap-1.5 transition duration-300", 
                !(form.title.trim().length >= 2 && form.description.trim().length >= 10) ? "opacity-50 grayscale cursor-not-allowed hover:bg-primary" : ""
              )}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {form.id ? "Save changes" : "Post job"}
            </Button>
          </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!toDelete} onOpenChange={o => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this job?</AlertDialogTitle>
            <AlertDialogDescription>"{toDelete?.title}" will be permanently removed from the Careers page. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
