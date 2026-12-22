import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { IndianRupee, Save, Loader2, Calendar, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

interface PricingData { 
  vendor_free_leads_quota: number; 
  vendor_subscription_base_price_paise: number; 
}

const toRupees = (paise: number) => Math.round(paise / 100);

export default function AdminVendorPricing() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const [trialDays, setTrialDays] = useState("");
  const [subPriceRupees, setSubPriceRupees] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api.get<PricingData>("/admin/vendor-pricing");
      setTrialDays(String(d.vendor_free_leads_quota ?? 10));
      setSubPriceRupees(String(toRupees(d.vendor_subscription_base_price_paise ?? 199900)));
    } catch { 
      setTrialDays("10");
      setSubPriceRupees("1999");
    }
    setLoading(false);
  }, []);
  
  useEffect(() => { load(); }, [load]);

  const saveSettings = async () => {
    const trial = Math.round(Number(trialDays));
    const price = Math.round(Number(subPriceRupees));
    if (!Number.isFinite(trial) || trial < 0) return toast.error("Enter a valid trial duration");
    if (!Number.isFinite(price) || price < 0) return toast.error("Enter a valid subscription price");
    setSaving(true);
    try {
      await api.put("/admin/vendor-pricing", { 
        vendor_free_leads_quota: trial, 
        vendor_subscription_base_price_paise: price * 100 
      });
      toast.success("Settings saved");
      setEditing(false);
      load();
    } catch (e: any) { toast.error(e?.message ?? "Failed to save"); }
    setSaving(false);
  };

  const cancelEdit = () => {
    setEditing(false);
    load();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Seo title="Admin · Vendor Subscription" noindex />
      <div>
        <h2 className="font-display text-2xl">Vendor Subscription & Free Leads Settings</h2>
        <p className="text-sm text-muted-foreground">Configure the free leads quota and the yearly subscription price for vendors.</p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-5 relative">
        {loading ? (
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-3 w-48" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-3 w-56" />
            </div>
          </div>
        ) : editing ? (
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Free Leads Quota</Label>
              <Input required type="number" min={0} value={trialDays} onChange={(e) => setTrialDays(e.target.value)} className="h-11 rounded-xl" />
              <p className="text-xs text-muted-foreground">Number of leads a new vendor gets to unlock for free.</p>
            </div>
            
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5"><IndianRupee className="h-3.5 w-3.5" /> Subscription Base Price (₹)</Label>
              <Input required type="number" min={0} value={subPriceRupees} onChange={(e) => setSubPriceRupees(e.target.value)} className="h-11 rounded-xl" />
              <p className="text-xs text-muted-foreground">Yearly subscription price (GST will be calculated automatically).</p>
            </div>
            
            <div className="sm:col-span-2 pt-2 flex items-center gap-3">
              <Button onClick={saveSettings} disabled={saving} className="rounded-full h-11 px-6 gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save settings
              </Button>
              <Button variant="outline" onClick={cancelEdit} disabled={saving} className="rounded-full h-11 px-6 gap-2">
                <X className="h-4 w-4" /> Cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            {user?.admin_role !== "support" && (
              <Button variant="outline" onClick={() => setEditing(true)} className="absolute top-4 right-4 rounded-full h-9 gap-2 text-xs">
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Button>
            )}
            <div className="grid sm:grid-cols-2 gap-6 mt-20">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-muted-foreground"><Calendar className="h-3.5 w-3.5" /> Free Leads Quota</Label>
                <div className="h-11 rounded-xl bg-secondary/40 border border-border flex items-center px-3 font-semibold text-foreground tabular-nums">
                  {trialDays}
                </div>
                <p className="text-xs text-muted-foreground">Number of leads a new vendor gets to unlock for free.</p>
              </div>
              
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-muted-foreground"><IndianRupee className="h-3.5 w-3.5" /> Subscription Base Price (₹)</Label>
                <div className="h-11 rounded-xl bg-secondary/40 border border-border flex items-center px-3 font-semibold text-foreground tabular-nums">
                  ₹{Number(subPriceRupees).toLocaleString("en-IN")}
                </div>
                <p className="text-xs text-muted-foreground">Yearly subscription price (GST will be calculated automatically).</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

