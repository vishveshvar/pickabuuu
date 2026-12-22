import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Input } from "@/components/ui/input";
import { Search, Loader2 } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminCommitment {
  id: string;
  created_at: string;
  gifter_name: string;
  gifter_email: string;
  pledge_amount: string | number | null;
  gift_message: string | null;
  item_name: string;
  item_cost: string | number | null;
  wishlist_slug: string;
  event_name: string;
  event_type: string;
  owner_name: string;
}

const fmtDate = (iso: string | undefined | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export default function AdminCommitments() {
  const [commitments, setCommitments] = useState<AdminCommitment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [amount, setAmount] = useState("all");

  const load = useCallback(async (q?: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (q) qs.set("search", q);
      if (status !== "all") qs.set("status", status);
      if (dateRange !== "all") qs.set("date_range", dateRange);
      if (amount !== "all") qs.set("amount", amount);
      
      const data = await api.get<{ commitments: AdminCommitment[] }>(`/admin/commitments?${qs.toString()}`);
      setCommitments(data.commitments ?? []);
    } catch { 
      setCommitments([]);
    }
    setLoading(false);
  }, [status, dateRange, amount]);

  useEffect(() => {
    const t = setTimeout(() => load(search.trim() || undefined), 350);
    return () => clearTimeout(t);
  }, [search, status, dateRange, amount, load]);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <Seo title="Admin · Gift Activity" noindex />

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl">Global Gift Activity</h2>
          <p className="text-sm text-muted-foreground">Monitor all gift commitments made across the platform.</p>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap items-center bg-secondary/20 p-3 rounded-2xl border border-border/50">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Search gifter, item, or owner…"
            className="pl-9 h-9 rounded-full bg-background" 
          />
        </div>
        <Combobox
          options={[
            { value: "all", label: "All Status" },
            { value: "pending", label: "Pending" },
            { value: "completed", label: "Completed" }
          ]}
          value={status}
          onValueChange={setStatus}
          placeholder="Status"
          searchPlaceholder="Search status..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
        <Combobox
          options={[
            { value: "all", label: "Any Date" },
            { value: "today", label: "Today" },
            { value: "week", label: "Last 7 Days" },
            { value: "month", label: "Last 30 Days" }
          ]}
          value={dateRange}
          onValueChange={setDateRange}
          placeholder="Date"
          searchPlaceholder="Search date..."
          className="w-32 h-9 text-xs rounded-full bg-background border-input"
        />
        <Combobox
          options={[
            { value: "all", label: "Any Amount" },
            { value: "0-500", label: "₹0 - ₹500" },
            { value: "500-2000", label: "₹500 - ₹2,000" },
            { value: "2000-5000", label: "₹2,000 - ₹5,000" },
            { value: "5000+", label: "₹5,000+" }
          ]}
          value={amount}
          onValueChange={setAmount}
          placeholder="Amount"
          searchPlaceholder="Search amount..."
          className="w-36 h-9 text-xs rounded-full bg-background border-input"
        />
      </div>

      {/* Table */}
      <div className="border border-border rounded-3xl bg-card overflow-hidden shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-secondary/40 text-muted-foreground border-b border-border uppercase tracking-wider text-[10px]">
                <th className="p-4 font-semibold">Date</th>
                <th className="p-4 font-semibold">Gifter</th>
                <th className="p-4 font-semibold">Item</th>
                <th className="p-4 font-semibold">Amount</th>
                <th className="p-4 font-semibold">Wishlist Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td className="p-4"><Skeleton className="h-4 w-24" /></td>
                    <td className="p-4"><Skeleton className="h-5 w-32 mb-1" /><Skeleton className="h-3 w-40" /></td>
                    <td className="p-4"><Skeleton className="h-5 w-28 mb-1" /><Skeleton className="h-3 w-36" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-16" /></td>
                    <td className="p-4"><Skeleton className="h-5 w-32 mb-1" /><Skeleton className="h-3 w-40" /></td>
                  </tr>
                ))
              ) : commitments.length === 0 ? (
                <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">No gift commitments found.</td></tr>
              ) : (
                commitments.map((c) => (
                  <tr key={c.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="p-4 text-muted-foreground text-xs">{fmtDate(c.created_at)}</td>
                    <td className="p-4">
                      <div className="font-semibold text-foreground">{c.gifter_name}</div>
                      <div className="text-muted-foreground text-xs">{c.gifter_email}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-foreground">{c.item_name}</div>
                      {c.gift_message && (
                        <div className="text-muted-foreground text-[10px] mt-1 italic truncate max-w-xs">"{c.gift_message}"</div>
                      )}
                    </td>
                    <td className="p-4 font-medium text-emerald-600">
                      {c.pledge_amount ? `₹${Number(c.pledge_amount).toLocaleString("en-IN")}` : "Full Gift"}
                    </td>
                    <td className="p-4">
                      <div className="font-medium">{c.owner_name}</div>
                      <div className="text-muted-foreground text-xs">{c.event_name}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
