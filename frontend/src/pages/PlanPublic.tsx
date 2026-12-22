import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import {
  CalendarCheck, MapPin, Users, CheckCircle2, Circle,
  PartyPopper, Heart, Baby, Home, GraduationCap, Star, Sparkles, ArrowRight,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";

const EVENT_ICONS: Record<string, React.ElementType> = {
  birthday: PartyPopper, wedding: Heart, baby_shower: Baby,
  house_warming: Home, graduation: GraduationCap, anniversary: Star,
  naamkaran: Sparkles, seemantham: Sparkles, engagement: Heart,
};
function eventIcon(type: string): React.ElementType {
  return EVENT_ICONS[type.toLowerCase().replace(/\s+/g, "_")] ?? CalendarCheck;
}

const BUCKET_LABELS: Record<string, string> = {
  "90_days": "90 Days Before", "60_days": "60 Days Before", "30_days": "30 Days Before",
  "2_weeks": "2 Weeks Before", "1_week": "1 Week Before", "day_before": "Day Before", "day_of": "Day Of",
};
const BUCKET_ORDER = ["90_days", "60_days", "30_days", "2_weeks", "1_week", "day_before", "day_of"];

function fmt(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

function daysLabel(dateStr: string): string {
  const d = differenceInDays(new Date(dateStr), new Date());
  if (d < 0) return "Past";
  if (d === 0) return "Today";
  return `${d} day${d === 1 ? "" : "s"} to go`;
}

export default function PlanPublic() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api.get<any>(`/plans/public/${slug}`)
      .then(setData)
      .catch(() => setMissing(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main className="container max-w-3xl py-14">
          <div className="h-7 w-40 bg-secondary rounded animate-pulse mb-3" />
          <div className="h-10 w-64 bg-secondary rounded animate-pulse mb-8" />
          {[1, 2, 3].map(i => <div key={i} className="h-28 bg-secondary rounded-2xl animate-pulse mb-4" />)}
        </main>
      </div>
    );
  }

  if (missing || !data) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main className="container max-w-3xl py-24 text-center">
          <div className="h-20 w-20 rounded-full bg-primary/8 border border-primary/10 grid place-items-center mx-auto mb-6">
            <CalendarCheck className="h-10 w-10 text-primary/50" strokeWidth={1.25} />
          </div>
          <h1 className="font-display text-3xl text-primary mb-3">Plan not found</h1>
          <p className="text-muted-foreground mb-8">This plan may be private or has been removed.</p>
          <Button asChild className="rounded-full px-8 h-11 bg-gradient-hero text-primary-foreground shadow-pop">
            <Link to="/planner/new">Create your own plan</Link>
          </Button>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const { plan, tasks, guest_summary } = data;
  const Icon = eventIcon(plan.event_type);
  const services: string[] = (() => {
    try { return JSON.parse(plan.selected_services ?? "[]"); } catch { return []; }
  })();

  const byBucket: Record<string, any[]> = {};
  for (const t of tasks) {
    if (!byBucket[t.due_bucket]) byBucket[t.due_bucket] = [];
    byBucket[t.due_bucket].push(t);
  }
  const orderedBuckets = BUCKET_ORDER.filter(b => byBucket[b]?.length);

  const total = tasks.length;
  const done = tasks.filter((t: any) => t.is_done).length;
  const pct = total ? Math.round(done / total * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title={plan.event_name || plan.event_type}
        description={`Planning a ${plan.event_type} in ${plan.city}? Track the checklist, budget, and guest list for this event on Pickabuuu.`}
      />
      <SiteHeader />
      <main className="container max-w-3xl py-14">

        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-12 w-12 rounded-full bg-primary/8 border border-primary/10 grid place-items-center shrink-0">
              <Icon className="h-6 w-6 text-primary" strokeWidth={1.5} />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-0.5">{plan.event_type}</div>
              <h1 className="font-display text-2xl md:text-3xl text-primary leading-tight">
                {plan.event_name || plan.event_type}
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground mb-4">
            <span className="flex items-center gap-1.5">
              <CalendarCheck className="h-3.5 w-3.5" />
              {format(new Date(plan.event_date), "d MMMM yyyy")}
            </span>
            <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{plan.city}</span>
            <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" />{plan.guest_count_range} guests</span>
            <span className="text-[11px] bg-primary/8 text-primary border border-primary/10 rounded-full px-2.5 py-0.5 font-medium">
              {daysLabel(plan.event_date)}
            </span>
          </div>
          {total > 0 && (
            <div>
              <div className="flex justify-between text-[11px] text-muted-foreground mb-1.5">
                <span>{done} of {total} tasks completed</span>
                <span>{pct}%</span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Checklist */}
        {tasks.length > 0 && (
          <section className="mb-10">
            <h2 className="font-display text-xl text-primary mb-4">Planning Checklist</h2>
            <div className="space-y-6">
              {orderedBuckets.map(bucket => (
                <div key={bucket}>
                  <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-2">
                    {BUCKET_LABELS[bucket]}
                  </div>
                  <div className="space-y-1.5">
                    {byBucket[bucket].map((task: any) => (
                      <div key={task.id} className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl">
                        {task.is_done
                          ? <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                          : <Circle className="h-4 w-4 text-muted-foreground/40 shrink-0" />}
                        <span className={`text-sm flex-1 ${task.is_done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                          {task.title}
                        </span>
                        {task.category && (
                          <span className="text-[10px] text-muted-foreground bg-secondary rounded-full px-2 py-0.5 shrink-0">
                            {task.category}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Budget */}
        {(plan.total_budget || plan.budget_tier) && (
          <section className="mb-10">
            <h2 className="font-display text-xl text-primary mb-4">Budget</h2>
            <div className="bg-card border border-border rounded-2xl p-5 flex items-center justify-between">
              {plan.total_budget ? (
                <>
                  <span className="text-muted-foreground text-sm">Total budget</span>
                  <span className="font-display text-2xl text-primary">{fmt(plan.total_budget)}</span>
                </>
              ) : (
                <>
                  <span className="text-muted-foreground text-sm">Budget tier</span>
                  <span className="font-display text-xl text-primary capitalize">{plan.budget_tier}</span>
                </>
              )}
            </div>
          </section>
        )}

        {/* Services */}
        {services.length > 0 && (
          <section className="mb-10">
            <h2 className="font-display text-xl text-primary mb-4">Services Planned</h2>
            <div className="flex flex-wrap gap-2">
              {services.map((s: string) => (
                <span key={s} className="text-sm bg-secondary text-foreground border border-border rounded-full px-3 py-1.5">
                  {s}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Guest summary */}
        {guest_summary.total > 0 && (
          <section className="mb-10">
            <h2 className="font-display text-xl text-primary mb-4">Guests</h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Invited", value: guest_summary.total, sub: "total invited" },
                { label: "Confirmed", value: guest_summary.confirmed, sub: "coming" },
                { label: "Declined", value: guest_summary.declined, sub: "can't make it" },
              ].map(({ label, value, sub }) => (
                <div key={label} className="bg-card border border-border rounded-2xl p-4 text-center">
                  <div className="font-display text-3xl text-primary mb-1">{value}</div>
                  <div className="text-xs text-muted-foreground">{sub}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CTA */}
        <div className="bg-primary/5 border border-primary/10 rounded-2xl p-8 text-center">
          <h3 className="font-display text-2xl text-primary mb-2">Planning your own event?</h3>
          <p className="text-muted-foreground mb-6 text-sm font-light">
            Create a free plan on Pickabuuu and keep everything organised in one place.
          </p>
          <Button asChild className="rounded-full px-8 h-11 gap-2 bg-gradient-hero text-primary-foreground shadow-pop hover:shadow-glow">
            <Link to="/planner/new">Get Started <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>

      </main>
      <SiteFooter />
    </div>
  );
}
