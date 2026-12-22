import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { api } from "@/lib/api";

export default function AdminPayments() {
  return (
    <>
      <Seo title="Payments | Pickabuuu Admin" noindex />
      <div className="max-w-7xl mx-auto p-2 space-y-4 animate-fade-up outline-none">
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
      </div>
    </>
  );
}
