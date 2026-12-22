import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ImageUpload } from "@/components/ImageUpload";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Loader2, FileText, ArrowLeft, Eye, EyeOff, Calendar, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SUPER_ADMIN_EMAIL } from "@/lib/adminConfig";

interface AdminPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  category: string | null;
  image: string | null;
  author: string;
  readTime: number;
  date: string;
  is_published: number;
}

interface FormState {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  image_url: string;
  author: string;
  read_time: number;
  content: string;
  is_published: boolean;
}

const EMPTY: FormState = {
  title: "", slug: "", excerpt: "", category: "", image_url: "",
  author: "Pickabuuu Editorial", read_time: 5, content: "", is_published: true,
};



function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function AdminBlog() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const isAdmin = useMemo(() => !!user && (user.email === SUPER_ADMIN_EMAIL || user.is_admin), [user]);

  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [fetching, setFetching] = useState(true);
  const [open, setOpen] = useState(false);

  const allPosts = useMemo(() => {
    const map = new Map<string, AdminPost>();
    posts.forEach(p => {
      map.set(p.slug, p);
    });
    // Sort by date (reverted sorting)
    return [...map.values()].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [posts]);

  const categories = useMemo(() => {
    return Array.from(new Set(allPosts.map(p => p.category).filter(Boolean))).sort() as string[];
  }, [allPosts]);

  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const filteredPosts = useMemo(() => {
    let result = allPosts;
    if (filterCategory !== "all") result = result.filter(p => p.category === filterCategory);
    if (filterStatus !== "all") {
      if (filterStatus === "live") result = result.filter(p => p.is_published);
      if (filterStatus === "draft") result = result.filter(p => !p.is_published);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(p => p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q) || (p.author && p.author.toLowerCase().includes(q)));
    }
    return result;
  }, [allPosts, search, filterCategory, filterStatus]);

  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<AdminPost | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate("/admin/login"); return; }
    if (!isAdmin) { navigate("/admin/login"); return; }
  }, [loading, user, isAdmin, navigate]);

  const load = () => {
    setFetching(true);
    api.get<AdminPost[]>("/blog/admin").then(r => setPosts(r ?? [])).catch(() => {}).finally(() => setFetching(false));
  };
  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const openNew = () => { setForm(EMPTY); setOpen(true); };
  const openEdit = (p: AdminPost) => {
    setForm({
      id: p.id, title: p.title, slug: p.slug, excerpt: p.excerpt ?? "",
      category: p.category ?? "", image_url: p.image ?? "", author: p.author ?? "Pickabuuu Editorial",
      read_time: p.readTime ?? 5, content: p.content, is_published: !!p.is_published,
    });
    setOpen(true);
  };

  const set = <K extends keyof FormState>(k: K) => (v: FormState[K]) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (form.title.trim().length < 3) return toast.error("Title is too short");
    if (form.content.trim().length < 20) return toast.error("Content must be at least 20 characters");
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim() || undefined,
      excerpt: form.excerpt.trim() || undefined,
      content: form.content.trim(),
      category: form.category.trim() || undefined,
      image_url: form.image_url.trim() || undefined,
      author: form.author.trim() || undefined,
      read_time: Number(form.read_time) || 5,
      is_published: form.is_published,
    };
    try {
      if (form.id) await api.put(`/blog/${form.id}`, payload);
      else await api.post("/blog", payload);
      toast.success(form.id ? "Post updated" : "Post published");
      setOpen(false);
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Couldn't save the post");
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await api.delete(`/blog/${toDelete.id}`);
      toast.success("Post deleted", { action: { label: "Undo", onClick: () => window.location.href = "/admin/history" }});
      setToDelete(null);
      load();
    } catch (e: any) {
      toast.error(e.message ?? "Couldn't delete the post");
    }
  };

  if (loading || !isAdmin) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Manage Blog" description="Admin blog editor" />

      <div className="container max-w-6xl py-10">
        <button onClick={() => navigate("/admin")}
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-muted-foreground hover:text-primary mb-6 transition-colors">
          <ArrowLeft className="h-3 w-3" /> Admin
        </button>

        <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
          <div>
            <h1 className="font-display text-3xl text-primary">Blog</h1>
            <p className="text-sm text-muted-foreground mt-1">Write and manage articles for the Pickabuuu Journal.</p>
          </div>
          <Button onClick={openNew} className="gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="h-4 w-4" /> New post
          </Button>
        </div>

        <div className="flex gap-3 flex-wrap items-center bg-secondary/20 p-3 rounded-2xl border border-border/50 mb-8">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              placeholder="Search posts..."
              className="pl-9 h-9 rounded-full bg-background border-border" 
            />
          </div>
          <Combobox
            options={[
              { value: "all", label: "All Categories" },
              ...categories.map(c => ({ value: c, label: c }))
            ]}
            value={filterCategory}
            onValueChange={setFilterCategory}
            placeholder="Category"
            searchPlaceholder="Search category..."
            className="w-36 h-9 text-xs rounded-full bg-background border-border"
          />
          <Combobox
            options={[
              { value: "all", label: "All Status" },
              { value: "live", label: "Live" },
              { value: "draft", label: "Draft" }
            ]}
            value={filterStatus}
            onValueChange={setFilterStatus}
            placeholder="Status"
            searchPlaceholder="Search status..."
            className="w-32 h-9 text-xs rounded-full bg-background border-border"
          />
        </div>

        {fetching ? (
          <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-2xl">
            <FileText className="h-9 w-9 text-primary/40 mx-auto mb-3" strokeWidth={1.5} />
            <p className="font-medium">No posts yet</p>
            <p className="text-sm text-muted-foreground mb-5">Write your first article — it appears on the public blog instantly.</p>
            <Button onClick={openNew} className="gap-1.5 rounded-full"><Plus className="h-4 w-4" /> New post</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border">
            {filteredPosts.map(p => (
              <div key={p.slug} className="group bg-background flex flex-col hover:bg-secondary/20 transition-colors">
                <div className="aspect-[16/9] overflow-hidden bg-secondary relative">
                  {p.image ? (
                    <img src={p.image} alt={p.title} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 pointer-events-none" />
                  ) : null}
                  <div className="absolute top-3 right-3 flex gap-2">
                    {p.is_published
                        ? <span className="bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-md text-[9px] uppercase tracking-wider flex items-center gap-1 font-semibold"><Eye className="h-3 w-3" /> Live</span>
                        : <span className="bg-secondary/90 backdrop-blur text-muted-foreground border border-border px-2 py-1 rounded-md text-[9px] uppercase tracking-wider flex items-center gap-1 font-semibold"><EyeOff className="h-3 w-3" /> Draft</span>}
                  </div>
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <div className="text-[10px] uppercase tracking-[0.28em] text-accent mb-3">
                    {p.category || "Uncategorized"}
                  </div>
                  <h3 className="font-display text-lg leading-[1.25] mb-3 group-hover:text-primary transition-colors flex-1 line-clamp-3">
                    {p.title}
                  </h3>
                  <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-muted-foreground mb-5">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(p.date)}
                    </span>
                  </div>
                  <div className="flex gap-2 border-t border-border pt-4 mt-auto">
                    <Button variant="outline" size="sm" className="flex-1 rounded-full text-xs h-8" onClick={() => openEdit(p)}>
                      <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
                    </Button>
                    <Button variant="outline" size="sm" className="text-destructive hover:bg-destructive/10 rounded-full h-8 w-10 px-0" onClick={() => setToDelete(p)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]">
          <DialogHeader><DialogTitle>{form.id ? "Edit post" : "New post"}</DialogTitle></DialogHeader>
          <form onSubmit={e => { e.preventDefault(); handleSave(); }}>
            <div className="space-y-4">
            <div>
              <Label className="mb-1.5 block">Title *</Label>
              <Input required minLength={3} value={form.title} onChange={e => set("title")(e.target.value)} placeholder="How to plan the perfect Diwali gifting" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">Slug</Label>
                <Input value={form.slug} onChange={e => set("slug")(e.target.value)} placeholder="auto from title" />
                <p className="text-[11px] text-muted-foreground mt-1">URL: /blog/{form.slug || "auto-generated"}</p>
              </div>
              <div>
                <Label className="mb-1.5 block">Category</Label>
                <Select value={form.category || undefined} onValueChange={v => set("category")(v)}>
                  <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                  <SelectContent>
                    {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">Cover image</Label>
              <Input 
                value={form.image_url} 
                onChange={e => set("image_url")(e.target.value)} 
                placeholder="Paste image URL here..." 
                className="mb-3"
              />
              <ImageUpload value={form.image_url || null} onChange={url => set("image_url")(url ?? "")} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">Author</Label>
                <Input value={form.author} onChange={e => set("author")(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1.5 block">Read time (min)</Label>
                <Input type="number" min={1} max={120} value={form.read_time}
                  onChange={e => set("read_time")(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">Excerpt</Label>
              <textarea value={form.excerpt} onChange={e => set("excerpt")(e.target.value)} rows={2}
                placeholder="Short summary shown on the blog list."
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
            </div>
            <div>
              <Label className="mb-1.5 block">Content *</Label>
              <textarea required minLength={20} value={form.content} onChange={e => set("content")(e.target.value)} rows={12}
                placeholder={"Write your article…\n\nSeparate paragraphs with a blank line.\n\n**A line wrapped in double asterisks becomes a heading.**\n\nUse **bold** inline for emphasis."}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm font-light leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring resize-y" />
              <p className="text-[11px] text-muted-foreground mt-1">Blank line = new paragraph · **text** on its own line = heading · **text** inline = bold.</p>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <p className="text-sm font-medium">Published</p>
                <p className="text-xs text-muted-foreground">Off = saved as a draft (hidden from the public blog).</p>
              </div>
              <Switch checked={form.is_published} onCheckedChange={v => set("is_published")(v)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} 
              className={cn("gap-1.5 transition duration-300", 
                !(form.title.trim().length >= 3 && form.content.trim().length >= 20) ? "opacity-50 grayscale cursor-not-allowed hover:bg-primary" : ""
              )}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {form.id ? "Save changes" : "Publish"}
            </Button>
          </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={o => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>"{toDelete?.title}" will be permanently removed from the blog. This cannot be undone.</AlertDialogDescription>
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
