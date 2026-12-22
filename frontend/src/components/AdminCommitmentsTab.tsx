import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HandHeart, Loader2, CheckCircle2, Clock, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

interface AdminCommitment {
  id: string;
  gifter_name: string;
  gifter_email: string;
  committed_at: string;
  received_at: string | null;
  pledge_amount: number | null;
  item_name: string;
  event_name: string;
  slug: string;
  creator_email: string;
}

function fmtDate(d: string | undefined | null) {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit"
  });
}

export function AdminCommitmentsTab() {
  const [commitments, setCommitments] = useState<AdminCommitment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCommitments();
  }, []);

  const loadCommitments = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ commitments: AdminCommitment[] }>("/admin/commitments");
      setCommitments(res?.commitments || []);
    } catch (e: any) {
      toast.error(e.message || "Failed to load commitments");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-3 text-primary">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
            <HandHeart className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-xl">Platform Commitments</h3>
            <p className="text-sm text-muted-foreground">Global view of all gift commitments and pledges.</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => api.download('/admin/reports/commitments', 'pickabuuu-commitments.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
          <Download className="h-3.5 w-3.5" /> Export CSV
        </Button>
      </div>

      <Card className="border-accent/10 shadow-lg shadow-background/5 overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground text-xs uppercase font-semibold">
                <tr>
                  <th className="px-6 py-4 whitespace-nowrap">Date</th>
                  <th className="px-6 py-4 whitespace-nowrap">Gifter</th>
                  <th className="px-6 py-4 whitespace-nowrap">Gift Details</th>
                  <th className="px-6 py-4 whitespace-nowrap">Amount</th>
                  <th className="px-6 py-4 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                      Loading commitments...
                    </td>
                  </tr>
                ) : commitments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      No commitments found on the platform yet.
                    </td>
                  </tr>
                ) : (
                  commitments.map((c) => {
                    const isReceived = !!c.received_at;
                    return (
                      <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                          {fmtDate(c.committed_at)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-foreground">{c.gifter_name}</div>
                          <div className="text-xs text-muted-foreground">{c.gifter_email}</div>
                        </td>
                        <td className="px-6 py-4 max-w-[250px]">
                          <div className="font-medium text-foreground truncate" title={c.item_name || "General Contribution"}>
                            {c.item_name || "General Contribution"}
                          </div>
                          <div className="text-xs text-muted-foreground truncate flex items-center gap-1" title={c.event_name}>
                            To: <Link to={`/w/${c.slug}`} target="_blank" className="hover:underline text-primary">{c.event_name}</Link>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {c.pledge_amount ? (
                            <span className="font-bold font-display tracking-wide text-xs">
                              ₹{c.pledge_amount.toLocaleString("en-IN")}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">Item Gift</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {isReceived ? (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-100 uppercase tracking-wider">
                              <CheckCircle2 className="h-3 w-3" /> Received
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-100 uppercase tracking-wider">
                              <Clock className="h-3 w-3" /> Pending
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
