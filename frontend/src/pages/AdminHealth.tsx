import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Database, Clock, Cpu, MemoryStick, Server, RefreshCw, CheckCircle2, XCircle } from "lucide-react";

interface Health {
  db_ok: boolean; db_latency_ms: number; uptime_seconds: number; node_version: string;
  memory: { used_mb: number; total_mb: number; rss_mb: number };
  env: { NODE_ENV: string };
}

const fmtUptime = (s: number) => {
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return [d ? `${d}d` : "", h ? `${h}h` : "", `${m}m`].filter(Boolean).join(" ");
};

export default function AdminHealth() {
  const [h, setH] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);
  const [updated, setUpdated] = useState<string>("");

  const load = useCallback(async () => {
    try { setH(await api.get<Health>("/admin/health")); setUpdated(new Date().toLocaleTimeString("en-IN")); }
    catch { setH(null); }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // auto-refresh every 15s
    return () => clearInterval(t);
  }, [load]);

  const memPct = h && h.memory.total_mb > 0 ? Math.round((h.memory.used_mb / h.memory.total_mb) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <Seo title="Admin · Health" noindex />

      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">System Health</h2>
          <p className="text-sm text-muted-foreground">Live status of the API and database.{updated && ` Updated ${updated}.`}</p>
        </div>
        <Button variant="outline" onClick={load} className="h-10 rounded-full px-4 text-xs gap-1.5"><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-28 rounded-3xl bg-secondary/40 animate-pulse" />)}</div>
      ) : !h ? (
        <div className="rounded-3xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <XCircle className="h-8 w-8 mx-auto text-destructive mb-2" />
          <p className="text-sm text-destructive">Couldn't reach the API health endpoint.</p>
        </div>
      ) : (
        <>
          {/* Status banner */}
          <div className={cn("rounded-3xl border p-5 flex items-center gap-3",
            h.db_ok ? "border-emerald-200 bg-emerald-50/60" : "border-destructive/30 bg-destructive/5")}>
            {h.db_ok ? <CheckCircle2 className="h-6 w-6 text-emerald-600" /> : <XCircle className="h-6 w-6 text-destructive" />}
            <div>
              <div className="font-semibold">{h.db_ok ? "All systems operational" : "Database unreachable"}</div>
              <div className="text-xs text-muted-foreground">API is responding · database {h.db_ok ? `responded in ${h.db_latency_ms} ms` : "is down"}</div>
            </div>
            <span className={cn("ml-auto text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full",
              h.env.NODE_ENV === "production" ? "bg-primary/10 text-primary" : "bg-amber-100 text-amber-800")}>{h.env.NODE_ENV}</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <Metric icon={Database} label="Database" value={h.db_ok ? "Online" : "Offline"} sub={`${h.db_latency_ms} ms latency`} ok={h.db_ok} />
            <Metric icon={Clock} label="Uptime" value={fmtUptime(h.uptime_seconds)} sub="since last restart" />
            <Metric icon={Cpu} label="Node" value={h.node_version} sub="runtime version" />
            <Metric icon={MemoryStick} label="Heap used" value={`${h.memory.used_mb} MB`} sub={`of ${h.memory.total_mb} MB (${memPct}%)`} />
            <Metric icon={Server} label="RSS memory" value={`${h.memory.rss_mb} MB`} sub="resident set size" />
          </div>
        </>
      )}
    </div>
  );
}

function Metric({ icon: Icon, label, value, sub, ok }: { icon: React.ElementType; label: string; value: string; sub: string; ok?: boolean }) {
  return (
    <div className="bg-card border border-border rounded-3xl p-5 shadow-soft">
      <div className="flex items-center justify-between text-muted-foreground mb-3">
        <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
        <Icon className={cn("h-4 w-4", ok === false ? "text-destructive" : ok === true ? "text-emerald-600" : "text-primary")} />
      </div>
      <div className="font-display text-2xl font-semibold leading-none">{value}</div>
      <div className="text-xs text-muted-foreground mt-1.5">{sub}</div>
    </div>
  );
}
