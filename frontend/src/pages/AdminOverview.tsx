import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { cn } from "@/lib/utils";
import {
  Users, Gift, Coins, HandHeart, Store, ShieldAlert, CheckCircle2,
  ArrowRight, TrendingUp, Sparkles, ChevronRight,
} from "lucide-react";

type Stats = { users: number; wishlists: number; credits: number };
type Totals = { total_commitments: number; total_items: number; fulfilled_items: number; avg_items: number };
type Analytics = {
  daily_signups: { date: string; count: number }[];
  daily_wishlists: { date: string; count: number }[];
  daily_views: { date: string; count: number }[];
  top_occasions: { event_type: string; count: number }[];
  totals: Totals;
};
type UserRow = { id: string; email: string; name: string | null; created_at: string; city: string | null };
type WishlistRow = { id: string; event_name: string | null; event_type: string; creator_email: string; created_at: string; items_count: number };

const sum = (arr: { count: number }[]) => arr.reduce((s, x) => s + (x.count || 0), 0);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function AdminOverview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [flagged, setFlagged] = useState(0);
  const [pendingVendors, setPendingVendors] = useState(0);
  const [recentUsers, setRecentUsers] = useState<UserRow[]>([]);
  const [recentWishlists, setRecentWishlists] = useState<WishlistRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [s, a, mod, vend, users, lists] = await Promise.all([
        api.get<Stats>("/admin/stats").catch(() => null),
        api.get<Analytics>("/admin/analytics").catch(() => null),
        api.get<any[]>("/admin/moderation").catch(() => []),
        api.get<any[]>("/admin/vendor-registrations?status=pending").catch(() => []),
        api.get<UserRow[]>("/admin/users").catch(() => []),
        api.get<WishlistRow[]>("/admin/wishlists").catch(() => []),
      ]);
      setStats(s);
      setAnalytics(a);
      setFlagged(mod?.length ?? 0);
      setPendingVendors(vend?.length ?? 0);
      setRecentUsers((users ?? []).slice(0, 6));
      setRecentWishlists((lists ?? []).slice(0, 6));
    };
    
    load().finally(() => setLoading(false));
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, []);

  const t = analytics?.totals;
  const fulfilment = t && t.total_items > 0 ? Math.round((t.fulfilled_items / t.total_items) * 100) : 0;
  const signups30 = analytics ? sum(analytics.daily_signups) : 0;
  const wishlists30 = analytics ? sum(analytics.daily_wishlists) : 0;
  const views30 = analytics ? sum(analytics.daily_views) : 0;

  const kpis = [
    { label: "Registered Users", value: stats?.users ?? 0, icon: Users, tint: "text-primary bg-primary/5" },
    { label: "Total Wishlists", value: stats?.wishlists ?? 0, icon: Gift, tint: "text-emerald-600 bg-emerald-500/5" },
    { label: "Credits in Circulation", value: stats?.credits ?? 0, icon: Coins, tint: "text-amber-600 bg-amber-500/5" },
    { label: "Total Commitments", value: t?.total_commitments ?? 0, icon: HandHeart, tint: "text-indigo-600 bg-indigo-500/5" },
  ];

  const attention = [
    { n: pendingVendors, label: "vendor registration", to: "/admin/vendors", icon: Store, verb: "to review" },
    { n: flagged, label: "flagged item", to: "/admin/moderation", icon: ShieldAlert, verb: "to moderate" },
  ].filter((a) => a.n > 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Seo title="Admin · Dashboard" noindex />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, icon: Icon, tint }) => (
          <div key={label} className="bg-card border border-border rounded-3xl p-5 shadow-soft relative overflow-hidden">
            <div className="flex items-center justify-between text-muted-foreground mb-3">
              <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
              <span className={cn("h-8 w-8 rounded-xl grid place-items-center", tint)}><Icon className="h-4 w-4" /></span>
            </div>
            <div className="font-display text-4xl font-semibold leading-none">{loading ? "—" : value.toLocaleString("en-IN")}</div>
          </div>
        ))}
      </div>

      {/* Needs attention */}
      <div className="bg-card border border-border rounded-3xl p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Needs attention</p>
        {attention.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> All clear — nothing waiting on you.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {attention.map((a) => {
              const Icon = a.icon;
              return (
                <Link key={a.to} to={a.to}
                  className="flex items-center gap-3 rounded-2xl border border-accent/30 bg-accent/5 p-4 hover:bg-accent/10 transition group">
                  <span className="h-10 w-10 rounded-xl bg-accent/15 text-accent grid place-items-center shrink-0"><Icon className="h-5 w-5" /></span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-foreground">{a.n} {a.label}{a.n === 1 ? "" : "s"}</div>
                    <div className="text-xs text-muted-foreground">{a.verb}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 transition" />
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Snapshot + top occasions */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-card border border-border rounded-3xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-primary" />
            <p className="text-sm font-semibold">Platform snapshot</p>
            <span className="text-xs text-muted-foreground ml-auto">last 30 days</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Snap label="New signups" value={signups30} />
            <Snap label="New wishlists" value={wishlists30} />
            <Snap label="Page views" value={views30} />
            <Snap label="Fulfilment" value={`${fulfilment}%`} />
            <Snap label="Total items" value={t?.total_items ?? 0} />
            <Snap label="Avg items / list" value={t?.avg_items ?? 0} />
          </div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4 text-accent" />
            <p className="text-sm font-semibold">Top occasions</p>
          </div>
          <div className="space-y-2.5">
            {(analytics?.top_occasions ?? []).slice(0, 6).map((o) => (
              <div key={o.event_type} className="flex items-center justify-between text-sm">
                <span className="capitalize text-foreground/80 truncate">{o.event_type.replace(/_/g, " ")}</span>
                <span className="font-semibold tabular-nums">{o.count}</span>
              </div>
            ))}
            {(!analytics || analytics.top_occasions.length === 0) && !loading && (
              <p className="text-sm text-muted-foreground">No data yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent activity */}
      <div className="grid lg:grid-cols-2 gap-4">
        <RecentCard title="Recent signups" to="/admin/users" empty="No users yet.">
          {recentUsers.map((u) => (
            <Row key={u.id} left={u.name || u.email.split("@")[0]} sub={u.email} right={fmtDate(u.created_at)} />
          ))}
        </RecentCard>
        <RecentCard title="Recent wishlists" to="/admin/wishlists" empty="No wishlists yet.">
          {recentWishlists.map((w) => (
            <Row key={w.id} left={w.event_name || w.event_type.replace(/_/g, " ")} sub={w.creator_email} right={`${w.items_count} items`} />
          ))}
        </RecentCard>
      </div>
    </div>
  );
}

function Snap({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <div className="font-display text-2xl font-semibold leading-none">{typeof value === "number" ? value.toLocaleString("en-IN") : value}</div>
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground mt-1">{label}</div>
    </div>
  );
}

function RecentCard({ title, to, empty, children }: { title: string; to: string; empty: string; children: React.ReactNode }) {
  const hasItems = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <div className="bg-card border border-border rounded-3xl p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold">{title}</p>
        <Link to={to} className="text-xs text-primary hover:underline inline-flex items-center gap-0.5">
          View all <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
      <div className="divide-y divide-border">
        {hasItems ? children : <p className="text-sm text-muted-foreground py-2">{empty}</p>}
      </div>
    </div>
  );
}

function Row({ left, sub, right }: { left: string; sub: string; right: string }) {
  return (
    <div className="flex items-center justify-between py-2.5 gap-3">
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground truncate capitalize">{left}</div>
        <div className="text-xs text-muted-foreground truncate">{sub}</div>
      </div>
      <div className="text-xs text-muted-foreground shrink-0">{right}</div>
    </div>
  );
}
