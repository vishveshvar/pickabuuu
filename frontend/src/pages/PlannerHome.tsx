import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import {
  CalendarCheck, Plus, MapPin, Users, Trash2, MoreHorizontal,
  PartyPopper, Heart, Baby, Home, GraduationCap, Star, Sparkles,
  CheckSquare, Wallet, Gift, ArrowRight,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { format, differenceInDays } from "date-fns";

const EVENT_ICONS: Record<string, React.ElementType> = {
  birthday: PartyPopper, wedding: Heart, baby_shower: Baby,
  house_warming: Home, graduation: GraduationCap, anniversary: Star,
  naamkaran: Sparkles, seemantham: Sparkles, engagement: Heart,
};
function eventIcon(type: string): React.ElementType {
  return EVENT_ICONS[type.toLowerCase().replace(/\s+/g, "_")] ?? CalendarCheck;
}

function daysLabel(dateStr: string): string {
  const d = differenceInDays(new Date(dateStr), new Date());
  if (d < 0) return "Past";
  if (d === 0) return "Today";
  return `${d} day${d === 1 ? "" : "s"} to go`;
}

export default function PlannerHome() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteSlug, setDeleteSlug] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setLoading(false); return; }
    api.get<any>("/plans")
      .then(d => setPlans(d ?? []))
      .catch(() => toast.error("Failed to load plans"))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const handleDelete = async () => {
    if (!deleteSlug) return;
    try {
      await api.delete(`/plans/${deleteSlug}`);
      setPlans(p => p.filter(x => x.slug !== deleteSlug));
      toast.success("Plan deleted");
    } catch { toast.error("Failed to delete"); }
    setDeleteSlug(null);
  };

  if (authLoading) return <div className="min-h-screen bg-background"><SiteHeader /></div>;

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Event Planner" noindex />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden min-h-[50vh] flex flex-col justify-center">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl py-10 text-center relative w-full">

          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>

          <p className="text-[10px] uppercase tracking-[0.38em] text-primary-foreground/50 mb-5">
            Event Planner
          </p>

          <h1 className="text-primary-foreground leading-tight mb-5">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">Plan every celebration</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">with Pickabuuu.</span>
          </h1>

          <p className="text-primary-foreground/60 font-light text-base max-w-lg mx-auto mb-8">
            A personalised checklist, budget breakdown, and vendor list — built in minutes for any Indian celebration, big or small.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <Button onClick={() => navigate("/planner/new")} className="rounded-xl h-11 px-8 gap-2 bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.18em] uppercase shadow-none">
                <Plus className="h-4 w-4" /> Start a new plan
              </Button>
            ) : (
              <>
                <Button onClick={() => navigate("/auth?mode=signup")} className="rounded-xl h-11 px-8 gap-2 bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.18em] uppercase shadow-none">
                  Get started free <ArrowRight className="h-4 w-4" />
                </Button>
                <Button onClick={() => navigate("/auth?mode=signin")} variant="outline" className="rounded-xl h-11 px-8 text-[11px] font-semibold tracking-[0.18em] uppercase bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                  Sign in
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center justify-center gap-5 mt-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="border-b border-border bg-card">
        <div className="container max-w-5xl py-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
            {[
              { icon: CheckSquare, label: "Smart checklists", desc: "Auto-generated task timelines based on your event type and date." },
              { icon: Wallet, label: "Budget planner", desc: "Realistic budget ranges broken down by category and guest count." },
              { icon: Gift, label: "Wishlist + planner", desc: "Link your Pickabuuu wishlist to your event plan — gifting and planning in one place." },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label}>
                <div className="h-10 w-10 rounded-2xl bg-primary/8 border border-primary/10 grid place-items-center mx-auto mb-3">
                  <Icon className="h-5 w-5 text-primary" strokeWidth={1.5} />
                </div>
                <p className="font-display text-base text-primary mb-1">{label}</p>
                <p className="text-xs text-muted-foreground font-light">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {user && (
      <main className="container max-w-5xl py-14">

        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-2">Your Plans</div>
            <h2 className="font-display text-3xl md:text-4xl text-primary">Event Plans</h2>
          </div>
          <Button onClick={() => navigate("/planner/new")} className="rounded-full gap-2 bg-gradient-hero text-primary-foreground shadow-pop hover:shadow-glow">
            <Plus className="h-4 w-4" /> New Plan
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map(i => <div key={i} className="h-52 bg-secondary rounded-2xl animate-pulse" />)}
          </div>
        ) : plans.length === 0 ? (
          <div className="text-center py-24">
            <div className="h-20 w-20 rounded-full bg-primary/8 border border-primary/10 grid place-items-center mx-auto mb-6">
              <CalendarCheck className="h-10 w-10 text-primary/60" strokeWidth={1.25} />
            </div>
            <h2 className="font-display text-2xl text-primary mb-3">No plans yet.</h2>
            <p className="text-muted-foreground mb-8 font-light">Start planning your next event. It's free.</p>
            <Button onClick={() => navigate("/planner/new")} className="rounded-full px-8 h-12 gap-2 bg-gradient-hero text-primary-foreground shadow-pop">
              <Plus className="h-4 w-4" /> Create a Plan
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {plans.map(plan => {
              const Icon = eventIcon(plan.event_type);
              const total = Number(plan.total_tasks) || 0;
              const done = Number(plan.done_tasks) || 0;
              const pct = total ? Math.round(done / total * 100) : 0;
              return (
                <div
                  key={plan.slug}
                  className="bg-card border border-border rounded-2xl p-5 hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group relative"
                  onClick={() => navigate(`/planner/${plan.slug}`)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="h-11 w-11 rounded-full bg-primary/8 border border-primary/10 grid place-items-center">
                      <Icon className="h-5 w-5 text-primary" strokeWidth={1.5} />
                    </div>
                    <div className="flex items-center gap-2">
                      {plan.is_published && (
                        <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-accent bg-accent/10 border border-accent/20 rounded-full px-2 py-0.5">Shared</span>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button onClick={e => e.stopPropagation()} className="h-7 w-7 rounded-full hover:bg-secondary grid place-items-center text-muted-foreground opacity-0 group-hover:opacity-100 transition">
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={e => { e.stopPropagation(); navigate(`/planner/${plan.slug}`); }}>
                            Open Plan
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={e => { e.stopPropagation(); setDeleteSlug(plan.slug); }}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <h3 className="font-display text-lg text-primary leading-snug mb-1">
                    {plan.event_name || plan.event_type}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{plan.city}</span>
                    <span className="flex items-center gap-1"><Users className="h-3 w-3" />{plan.guest_count_range}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mb-2">
                    {format(new Date(plan.event_date), "d MMM yyyy")} &nbsp;·&nbsp; {daysLabel(plan.event_date)}
                  </div>

                  {total > 0 && (
                    <div>
                      <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
                        <span>{done} of {total} tasks done</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
      )}

      <AlertDialog open={!!deleteSlug} onOpenChange={o => !o && setDeleteSlug(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this plan?</AlertDialogTitle>
            <AlertDialogDescription>All tasks, guests, and inspiration pins will be permanently deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SiteFooter />
    </div>
  );
}
