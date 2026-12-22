import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Coins, Loader2, ArrowUpRight, ArrowDownLeft, ReceiptText, Download } from "lucide-react";
import { cn } from "@/lib/utils";

interface CreditTransaction {
  id: string;
  user_id: string;
  name: string;
  email: string;
  transaction_type: string;
  amount: number;
  balance_free: number;
  balance_paid: number;
  reason: string;
  created_at: string;
}

const TX_LABEL: Record<string, string> = {
  free_deduction:    "Wishlist created (free credit)",
  paid_deduction:    "Wishlist created (paid credit)",
  completion_reward: "Completion reward",
  completion_bonus:  "Milestone bonus",
  referral_reward:   "Referral reward",
  admin_grant:       "Admin grant",
  admin_free_grant:  "Admin grant (free)",
  purchase:          "Credit purchase",
};

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit"
  });
}

export function AdminCreditHistoryTab() {
  const [logs, setLogs] = useState<CreditTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get<CreditTransaction[]>("/admin/credit-history");
      setLogs(res || []);
    } catch (e: any) {
      toast.error(e.message || "Failed to load credit history");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-3 text-primary">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-xl">Credit Ledger</h3>
            <p className="text-sm text-muted-foreground">Global view of all credit transactions across the platform.</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => api.download('/admin/reports/credit_logs', 'pickabuuu-credit-logs.csv')} className="h-9 rounded-full px-4 text-xs font-medium gap-1.5 border-border shadow-sm bg-card hover:bg-secondary/50">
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
                  <th className="px-6 py-4 whitespace-nowrap">User</th>
                  <th className="px-6 py-4 whitespace-nowrap">Transaction</th>
                  <th className="px-6 py-4 whitespace-nowrap">Amount</th>
                  <th className="px-6 py-4 whitespace-nowrap">Balance After (F/P)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                      Loading ledger...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      No credit transactions found.
                    </td>
                  </tr>
                ) : (
                  logs.map((tx) => {
                    const isPositive = tx.amount > 0;
                    return (
                      <tr key={tx.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                          {fmtDate(tx.created_at)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-foreground">{tx.name || "Unknown"}</div>
                          <div className="text-xs text-muted-foreground">{tx.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className={cn("p-1.5 rounded-full flex-shrink-0", isPositive ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-600")}>
                              {isPositive ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                            </div>
                            <div>
                              <div className="font-medium">
                                {TX_LABEL[tx.transaction_type] || tx.transaction_type}
                              </div>
                              {tx.reason && <div className="text-xs text-muted-foreground line-clamp-1">{tx.reason}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "font-bold font-display tracking-wide px-2 py-1 rounded-full text-xs",
                            isPositive ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-600"
                          )}>
                            {isPositive ? "+" : ""}{tx.amount}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex gap-2">
                            <span title="Free Balance After" className="bg-blue-50 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-100">
                              {tx.balance_free}F
                            </span>
                            <span title="Paid Balance After" className="bg-amber-50 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-100">
                              {tx.balance_paid}P
                            </span>
                          </div>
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
