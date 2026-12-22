import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { Sparkles, Trash2, ArrowUp, ArrowDown, Plus, ExternalLink, Flag } from "lucide-react";

interface FeaturedSlot {
  id: string;
  wishlist_id: string;
  scope: string;
  scope_value: string | null;
  position: number;
  expires_at: string | null;
  display_name: string | null;
  event_type: string;
  wishlist_slug: string;
  cover_image_url: string | null;
}

interface FeatureFlag {
  id: string;
  flag_key: string;
  flag_value: number;
  scope: string | null;
  updated_at: string;
}

export default function AdminFeatured() {
  const [slots, setSlots] = useState<FeaturedSlot[]>([]);
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);

  // New slot form
  const [newSlotWishlistId, setNewSlotWishlistId] = useState("");
  const [newSlotScope, setNewSlotScope] = useState("homepage");
  const [newSlotScopeValue, setNewSlotScopeValue] = useState("");
  
  // New flag form
  const [newFlagKey, setNewFlagKey] = useState("");
  const [newFlagScope, setNewFlagScope] = useState("");
  const [newFlagValue, setNewFlagValue] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, fRes] = await Promise.all([
        api.get<FeaturedSlot[]>("/admin/featured"),
        api.get<FeatureFlag[]>("/admin/flags")
      ]);
      setSlots(sRes);
      setFlags(fRes);
    } catch (e: any) {
      toast.error("Failed to load featured data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleAddSlot = async () => {
    if (!newSlotWishlistId) return toast.error("Wishlist ID is required");
    try {
      await api.post("/admin/featured", {
        wishlist_id: newSlotWishlistId,
        scope: newSlotScope,
        scope_value: newSlotScopeValue || null,
        position: slots.filter(s => s.scope === newSlotScope).length
      });
      toast.success("Featured slot added");
      setNewSlotWishlistId("");
      setNewSlotScopeValue("");
      loadData();
    } catch (e: any) {
      toast.error(e.response?.data?.error || "Failed to add slot");
    }
  };

  const handleRemoveSlot = async (id: string) => {
    if (!confirm("Remove this featured slot?")) return;
    try {
      await api.delete(`/admin/featured/${id}`);
      toast.success("Removed slot");
      loadData();
    } catch {
      toast.error("Failed to remove");
    }
  };

  const handleMoveSlot = async (id: string, currentPos: number, direction: 1 | -1) => {
    try {
      await api.patch(`/admin/featured/${id}`, { position: currentPos + direction });
      loadData();
    } catch {
      toast.error("Failed to move");
    }
  };

  const handleAddFlag = async () => {
    if (!newFlagKey) return toast.error("Flag key is required");
    try {
      await api.post("/admin/flags", {
        flag_key: newFlagKey,
        flag_value: newFlagValue,
        scope: newFlagScope || null
      });
      toast.success("Feature flag updated");
      setNewFlagKey("");
      setNewFlagScope("");
      loadData();
    } catch {
      toast.error("Failed to add flag");
    }
  };

  const handleToggleFlag = async (flag: FeatureFlag) => {
    try {
      await api.post("/admin/flags", {
        flag_key: flag.flag_key,
        flag_value: !flag.flag_value,
        scope: flag.scope
      });
      toast.success("Flag toggled");
      loadData();
    } catch {
      toast.error("Failed to toggle flag");
    }
  };

  const handleDeleteFlag = async (id: string) => {
    if (!confirm("Delete this feature flag?")) return;
    try {
      await api.delete(`/admin/flags/${id}`);
      toast.success("Flag deleted");
      loadData();
    } catch {
      toast.error("Failed to delete flag");
    }
  };

  const scopes = Array.from(new Set(slots.map(s => s.scope)));

  if (loading) return <div className="p-8 text-muted-foreground text-sm">Loading...</div>;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight mb-1">Featured & Flags</h1>
        <p className="text-muted-foreground text-sm mb-6">Manage premium featured slots and system feature flags.</p>

        {/* ── Featured Wishlists ── */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-accent" /> Featured Wishlists
            </h2>
          </div>

          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-medium">Add New Featured Slot</h3>
            <div className="flex flex-wrap gap-3 items-end">
              <div className="space-y-1.5 flex-1 min-w-[200px]">
                <Label className="text-xs">Wishlist ID</Label>
                <Input value={newSlotWishlistId} onChange={e => setNewSlotWishlistId(e.target.value)} placeholder="uuid..." className="h-9" />
              </div>
              <div className="space-y-1.5 w-[150px]">
                <Label className="text-xs">Scope</Label>
                <Select value={newSlotScope} onValueChange={setNewSlotScope}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="homepage">Homepage</SelectItem>
                    <SelectItem value="occasion">Occasion</SelectItem>
                    <SelectItem value="city">City</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 flex-1 min-w-[150px]">
                <Label className="text-xs">Scope Value (e.g., 'wedding' or 'mumbai')</Label>
                <Input value={newSlotScopeValue} onChange={e => setNewSlotScopeValue(e.target.value)} placeholder="Optional..." className="h-9" disabled={newSlotScope === 'homepage'} />
              </div>
              <Button onClick={handleAddSlot} className="h-9"><Plus className="h-4 w-4 mr-1.5" /> Add Slot</Button>
            </div>
          </div>

          <div className="grid gap-6">
            {scopes.length === 0 && <div className="text-sm text-muted-foreground">No featured slots active.</div>}
            
            {scopes.map(scope => (
              <div key={scope} className="space-y-3">
                <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground bg-secondary/50 px-3 py-1.5 rounded-lg inline-block">
                  Scope: {scope}
                </h3>
                <div className="grid gap-2">
                  {slots.filter(s => s.scope === scope).sort((a,b) => a.position - b.position).map((slot, i, arr) => (
                    <div key={slot.id} className="flex items-center gap-4 bg-card border border-border rounded-xl p-3">
                      {slot.cover_image_url ? (
                        <img src={slot.cover_image_url} alt="Featured image" className="h-12 w-16 object-cover rounded-md bg-secondary" />
                      ) : (
                        <div className="h-12 w-16 bg-secondary rounded-md grid place-items-center"><Sparkles className="h-4 w-4 text-muted-foreground/50" /></div>
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {slot.display_name || "Wishlist"}
                          {slot.scope_value && <span className="ml-2 text-[10px] bg-secondary px-2 py-0.5 rounded-full">{slot.scope_value}</span>}
                        </p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-[10px] uppercase text-muted-foreground">{slot.event_type}</span>
                          <a href={`/w/${slot.wishlist_slug}`} target="_blank" rel="noreferrer" className="text-[10px] text-primary hover:underline flex items-center gap-1">
                            View <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === 0} onClick={() => handleMoveSlot(slot.id, slot.position, -1)}>
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" disabled={i === arr.length - 1} onClick={() => handleMoveSlot(slot.id, slot.position, 1)}>
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <div className="w-px h-4 bg-border mx-1" />
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemoveSlot(slot.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <hr className="my-10 border-border" />

        {/* ── Feature Flags ── */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Flag className="h-5 w-5 text-primary" /> Feature Flags
            </h2>
          </div>

          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-medium">Add/Update Feature Flag</h3>
            <div className="flex flex-wrap gap-3 items-end">
              <div className="space-y-1.5 flex-1 min-w-[200px]">
                <Label className="text-xs">Flag Key (e.g., 'enable_vendor_booking')</Label>
                <Input value={newFlagKey} onChange={e => setNewFlagKey(e.target.value)} placeholder="key_name" className="h-9" />
              </div>
              <div className="space-y-1.5 flex-1 min-w-[150px]">
                <Label className="text-xs">Scope (Optional, e.g., 'city:mumbai')</Label>
                <Input value={newFlagScope} onChange={e => setNewFlagScope(e.target.value)} placeholder="Leave empty for global" className="h-9" />
              </div>
              <div className="flex items-center gap-2 h-9 px-3">
                <Switch checked={newFlagValue} onCheckedChange={setNewFlagValue} id="new-flag-val" />
                <Label htmlFor="new-flag-val" className="text-sm cursor-pointer">{newFlagValue ? "Enabled" : "Disabled"}</Label>
              </div>
              <Button onClick={handleAddFlag} className="h-9"><Plus className="h-4 w-4 mr-1.5" /> Save Flag</Button>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground w-1/3">Flag Key</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground w-1/4">Scope</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground w-1/4">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {flags.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">No feature flags found.</td></tr>
                )}
                {flags.map(flag => (
                  <tr key={flag.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs">{flag.flag_key}</td>
                    <td className="px-4 py-3">
                      {flag.scope ? <span className="bg-secondary px-2 py-1 rounded-md text-[10px] font-medium">{flag.scope}</span> : <span className="text-muted-foreground text-[10px] italic">Global</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Switch checked={flag.flag_value === 1} onCheckedChange={() => handleToggleFlag(flag)} />
                        <span className={flag.flag_value === 1 ? "text-primary font-medium" : "text-muted-foreground"}>
                          {flag.flag_value === 1 ? "Enabled" : "Disabled"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteFlag(flag.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
