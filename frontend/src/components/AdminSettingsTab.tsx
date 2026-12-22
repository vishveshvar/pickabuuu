import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

interface SettingsData {
  free_tier_credits: number;
  platform_email: string;
  maintenance_mode: boolean;
}

export function AdminSettingsTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<SettingsData>({
    free_tier_credits: 3,
    platform_email: "hello@pickabuuu.com",
    maintenance_mode: false,
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get<SettingsData>("/admin/settings");
      if (res) {
        setSettings(res);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put("/admin/settings", settings);
      toast.success("Settings updated successfully");
    } catch (e: any) {
      toast.error(e.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex justify-center text-primary/40">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl bg-card border border-border/50 rounded-2xl p-6 md:p-8 space-y-8 shadow-sm">
      <div className="space-y-1">
        <h3 className="text-xl font-bold tracking-tight text-foreground">Platform Settings</h3>
        <p className="text-sm text-muted-foreground">Manage global configuration for Pickabuuu. Changes here take effect immediately.</p>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <Label htmlFor="freeCredits" className="font-semibold">Free Tier Credits</Label>
          <p className="text-xs text-muted-foreground">The number of free wishlist creation credits granted to new users upon registration.</p>
          <Input 
            id="freeCredits"
            type="number"
            min={0}
            value={settings.free_tier_credits}
            onChange={(e) => setSettings({ ...settings, free_tier_credits: Number(e.target.value) })}
            className="w-full md:w-48 bg-background/50 border-border/50"
          />
        </div>

        <div className="space-y-3">
          <Label htmlFor="platformEmail" className="font-semibold">Platform Contact Email</Label>
          <p className="text-xs text-muted-foreground">The email address used as the sender (FROM) for all platform notifications.</p>
          <Input 
            id="platformEmail"
            type="email"
            value={settings.platform_email}
            onChange={(e) => setSettings({ ...settings, platform_email: e.target.value })}
            className="w-full bg-background/50 border-border/50"
          />
        </div>

        <div className="flex items-start justify-between p-4 bg-muted/30 border border-border/50 rounded-xl">
          <div className="space-y-1 pr-6">
            <Label className="font-semibold text-base">Maintenance Mode</Label>
            <p className="text-xs text-muted-foreground leading-relaxed">
              If enabled, all standard API requests will be blocked. Super admins and moderators will still be able to log in and use the admin panel to disable it.
            </p>
          </div>
          <div className="pt-1">
            <Switch 
              checked={settings.maintenance_mode}
              onCheckedChange={(checked) => setSettings({ ...settings, maintenance_mode: checked })}
            />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-border/50 flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="min-w-[120px] rounded-xl font-medium">
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save Changes
        </Button>
      </div>
    </div>
  );
}
