import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { broadcastWishlistUpdate } from "@/lib/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Lock, Globe, Eye, EyeOff, Trash2, Shield, MapPin, Check, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { ImageUpload } from "@/components/ImageUpload";

type Visibility = "public" | "unlisted" | "private";
type AddrVis = "hidden" | "on_request" | "auto_share";

interface PendingRequest {
  id: string;
  gifter_name: string;
  reveal_name: boolean;
  wish_item_name: string | null;
}

interface BlockEntry {
  id: string;
  email: string | null;
  phone: string | null;
  reason: string | null;
}

export function PrivacyPanel({ wishlistId }: { wishlistId: string }) {
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [passcode, setPasscode] = useState("");
  const [currentPasscode, setCurrentPasscode] = useState("");
  const [hasPasscode, setHasPasscode] = useState(false);
  const [isChangingPasscode, setIsChangingPasscode] = useState(false);
  const [showPasscode, setShowPasscode] = useState(false);
  const [shippingAddress, setShippingAddress] = useState("");
  const [addressVisibility, setAddressVisibility] = useState<AddrVis>("on_request");
  const [initialShippingAddress, setInitialShippingAddress] = useState("");
  const [initialAddressVisibility, setInitialAddressVisibility] = useState<AddrVis>("on_request");
  const [pending, setPending] = useState<PendingRequest[]>([]);
  const [blocks, setBlocks] = useState<BlockEntry[]>([]);
  const [newBlockEmail, setNewBlockEmail] = useState("");
  const [newBlockPhone, setNewBlockPhone] = useState("");
  const [newBlockReason, setNewBlockReason] = useState("");
  const [saving, setSaving] = useState(false);

  // Finishing touches for public
  const [cities, setCities] = useState<{slug: string, name: string}[]>([]);
  const [heroImageUrl, setHeroImageUrl] = useState<string | null>(null);
  const [cityId, setCityId] = useState<string>("");
  const [openCity, setOpenCity] = useState(false);
  const [wishmakerMessage, setWishmakerMessage] = useState<string>("");

  const load = async () => {
    try {
      const [wl, pend, bl, cityList] = await Promise.all([
        api.get<any>(`/wishlists/${wishlistId}`),
        api.get<PendingRequest[]>(`/address/pending/${wishlistId}`),
        api.get<BlockEntry[]>(`/blocklist/${wishlistId}`),
        api.get<any[]>("/discover/cities").catch(() => []),
      ]);
      if (wl) {
        setVisibility(wl.visibility);
        setHasPasscode(!!wl.passcode_hash);
        setShippingAddress(wl.shipping_address ?? "");
        setInitialShippingAddress(wl.shipping_address ?? "");
        setAddressVisibility(wl.address_visibility);
        setInitialAddressVisibility(wl.address_visibility);
        setHeroImageUrl(wl.hero_image_url ?? null);
        setCityId(wl.city_id ?? "");
        setWishmakerMessage(wl.wishmaker_message ?? "");
      }
      setPending(pend ?? []);
      setBlocks(bl ?? []);
      setCities(cityList ?? []);
    } catch { /* ignore */ }
  };

  const [isCurrentValid, setIsCurrentValid] = useState(false);

  useEffect(() => {
    if (currentPasscode.length >= 4) {
      const timer = setTimeout(async () => {
        try {
          const res = await api.post<{valid: boolean}>("/passcode/verify-current", { wishlist_id: wishlistId, current_passcode: currentPasscode });
          setIsCurrentValid(res.valid);
        } catch {
          setIsCurrentValid(false);
        }
      }, 400);
      return () => clearTimeout(timer);
    } else {
      setIsCurrentValid(false);
    }
  }, [currentPasscode, wishlistId]);

  useEffect(() => { load(); }, [wishlistId]); // eslint-disable-line

  const saveVisibility = async (v: Visibility) => {
    setSaving(true);
    try {
      await api.put(`/wishlists/${wishlistId}`, { visibility: v });
      setVisibility(v);
      toast.success(`Wishlist set to ${v}`);
      broadcastWishlistUpdate();
    } catch (e: any) { toast.error(e.message); }
    setSaving(false);
  };

  const savePublicSettings = async () => {
    setSaving(true);
    try {
      await api.put(`/wishlists/${wishlistId}`, {
        hero_image_url: heroImageUrl,
        city_id: cityId || null,
        wishmaker_message: wishmakerMessage.trim() || null,
      });
      toast.success("Public settings saved");
      broadcastWishlistUpdate();
    } catch (e: any) { toast.error(e.message); }
    setSaving(false);
  };

  const savePasscode = async () => {
    if (!passcode || passcode.length < 4) return toast.error("Passcode must be at least 4 characters");
    if (hasPasscode && !currentPasscode) return toast.error("Current passcode is required");
    setSaving(true);
    try {
      await api.post("/passcode/set", { wishlist_id: wishlistId, passcode, current_passcode: currentPasscode });
      setPasscode("");
      setCurrentPasscode("");
      setHasPasscode(true);
      setIsChangingPasscode(false);
      toast.success("Passcode set");
    } catch (e: any) { toast.error(e.message ?? "Could not set passcode"); }
    setSaving(false);
  };

  const saveAddress = async () => {
    setSaving(true);
    try {
      await api.put(`/wishlists/${wishlistId}`, {
        shipping_address: shippingAddress.trim() || null,
        address_visibility: addressVisibility,
      });
      setInitialShippingAddress(shippingAddress);
      setInitialAddressVisibility(addressVisibility);
      toast.success("Address vault updated");
    } catch (e: any) { toast.error(e.message); }
    setSaving(false);
  };

  const decideRequest = async (id: string, approve: boolean) => {
    try {
      await api.put(`/address/respond/${id}`, { action: approve ? "approve" : "deny" });
      toast.success(approve ? "Address shared" : "Request denied");
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const addBlock = async () => {
    if (!newBlockEmail.trim() && !newBlockPhone.trim()) return toast.error("Enter an email or phone");
    try {
      await api.post("/blocklist", {
        wishlist_id: wishlistId,
        email: newBlockEmail.trim() || undefined,
        phone: newBlockPhone.trim() || undefined,
        reason: newBlockReason.trim() || undefined,
      });
      setNewBlockEmail(""); setNewBlockPhone(""); setNewBlockReason("");
      toast.success("Added to blocklist");
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const removeBlock = async (id: string) => {
    try {
      await api.delete(`/blocklist/${id}`);
      load();
    } catch (e: any) { toast.error(e.message); }
  };

  const renderVisCard = (value: Visibility, Icon: any, title: string, desc: string) => (
    <button
      type="button"
      onClick={() => saveVisibility(value)}
      disabled={saving}
      className={cn(
        "text-left rounded-2xl border p-4 transition flex gap-3 items-start",
        visibility === value ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
      )}
    >
      <Icon className="h-5 w-5 mt-0.5 text-primary shrink-0" strokeWidth={1.5} />
      <div>
        <div className="font-medium text-sm">{title}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
      </div>
    </button>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl">Privacy & trust</h2>
        <p className="text-sm text-muted-foreground mt-1">Control who can see your wishlist and how your address is shared.</p>
      </div>

      {/* Visibility */}
      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          <h3 className="font-medium">Who can view this list</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {renderVisCard("public", Globe, "Public", "Indexable, anyone with the link can view.")}
          {renderVisCard("unlisted", EyeOff, "Unlisted", "Only people with the link. Hidden from search.")}
          {renderVisCard("private", Lock, "Private", "Requires a passcode to view.")}
        </div>
        {visibility === "private" && (
          <div className="rounded-xl bg-secondary/40 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-sm">Passcode {hasPasscode && <span className="text-xs text-primary ml-2 tracking-[0.1em] font-black">••••</span>}</Label>
              {hasPasscode && !isChangingPasscode && (
                <Button 
                  size="sm" 
                  onClick={() => setIsChangingPasscode(true)}
                  className="h-8 rounded-full bg-foreground text-background hover:bg-foreground/90"
                >
                  Change password
                </Button>
              )}
            </div>
            
            {hasPasscode ? (
              isChangingPasscode && (
                <div className="space-y-3 pt-2">
                  <div className="relative">
                    <Input
                      type={showPasscode ? "text" : "password"}
                      placeholder="Current passcode"
                      value={currentPasscode}
                      onChange={(e) => setCurrentPasscode(e.target.value)}
                      autoComplete="new-password"
                      className={cn("pr-10", currentPasscode.length >= 4 && !isCurrentValid ? "border-destructive focus-visible:ring-destructive" : "")}
                    />
                    <button type="button" onClick={() => setShowPasscode(!showPasscode)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none">
                      {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={showPasscode ? "text" : "password"}
                        placeholder="New passcode (min 4 chars)"
                        value={passcode}
                        onChange={(e) => setPasscode(e.target.value)}
                        autoComplete="new-password"
                        disabled={!isCurrentValid || saving}
                        className="pr-10"
                      />
                      <button type="button" onClick={() => setShowPasscode(!showPasscode)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none">
                        {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <Button onClick={savePasscode} disabled={saving || !isCurrentValid || passcode.length < 4} className="rounded-full shrink-0">
                      Update
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    You must enter your current passcode to set a new one. Anyone with the old one will lose access.
                  </p>
                </div>
              )
            ) : (
              <>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type={showPasscode ? "text" : "password"}
                      placeholder="At least 4 characters"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      autoComplete="new-password"
                      className="pr-10"
                    />
                    <button type="button" onClick={() => setShowPasscode(!showPasscode)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none">
                      {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <Button onClick={savePasscode} disabled={saving || passcode.length < 4} className="rounded-full shrink-0">
                    Save
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Share the passcode privately with friends and family. Brute-force guesses are blocked after 5 wrong tries.
                </p>
              </>
            )}
          </div>
        )}

        {visibility === "public" && (
          <div className="rounded-xl bg-primary/5 border border-primary/20 p-5 space-y-5 mt-4">
            <div>
              <h4 className="font-medium text-sm">Public details (Finishing touches)</h4>
              <p className="text-xs text-muted-foreground">This helps guests and searchers find your wishlist.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label className="text-sm">Cover Image</Label>
                <ImageUpload value={heroImageUrl} onChange={setHeroImageUrl} label="Upload Cover (3:2 ratio recommended)" />
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm">Event City</Label>
                  <Popover open={openCity} onOpenChange={setOpenCity}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openCity}
                        className="w-full justify-between"
                      >
                        {cityId ? cities.find((c) => c.slug === cityId)?.name : "Select a city..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[300px] p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search city..." />
                        <CommandList>
                          <CommandEmpty>No city found.</CommandEmpty>
                          <CommandGroup>
                            {cities.map((c) => (
                              <CommandItem
                                key={c.slug}
                                value={c.name}
                                onSelect={() => {
                                  setCityId(c.slug === cityId ? "" : c.slug);
                                  setOpenCity(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    cityId === c.slug ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {c.name}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-sm">Short Bio</Label>
                  <Textarea
                    placeholder="E.g., We're so excited to celebrate with you!"
                    rows={2}
                    maxLength={140}
                    value={wishmakerMessage}
                    onChange={(e) => setWishmakerMessage(e.target.value)}
                  />
                  <div className="text-[10px] text-right text-muted-foreground">{wishmakerMessage.length}/140</div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end">
              <Button onClick={savePublicSettings} disabled={saving} className="rounded-full h-9 text-xs">Save public details</Button>
            </div>
          </div>
        )}
      </div>

      {/* Address vault */}
      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          <h3 className="font-medium">Shipping address vault</h3>
        </div>
        <Textarea
          rows={3}
          maxLength={500}
          placeholder="Your delivery address (optional)"
          value={shippingAddress}
          onChange={(e) => setShippingAddress(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Label className="text-sm shrink-0">Share with gifters:</Label>
          <Select value={addressVisibility} onValueChange={(v) => setAddressVisibility(v as AddrVis)}>
            <SelectTrigger className="w-[220px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="on_request">Only when I approve</SelectItem>
              <SelectItem value="hidden">Never share</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            onClick={saveAddress} 
            disabled={saving || (shippingAddress === initialShippingAddress && addressVisibility === initialAddressVisibility)} 
            className="rounded-full ml-auto bg-foreground text-background hover:bg-foreground/90 disabled:opacity-100 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed disabled:pointer-events-auto"
          >
            Save
          </Button>
        </div>

        {pending.length > 0 && (
          <div className="rounded-xl bg-accent/30 p-4 space-y-2">
            <div className="text-sm font-medium">Pending address requests ({pending.length})</div>
            {pending.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate">
                  <span className="font-medium">{p.reveal_name ? p.gifter_name : "Someone special"}</span>
                  <span className="text-muted-foreground"> · {p.wish_item_name ?? "a gift"}</span>
                </span>
                <div className="flex gap-2 shrink-0">
                  <Button size="sm" variant="outline" className="rounded-full" onClick={() => decideRequest(p.id, false)}>Deny</Button>
                  <Button size="sm" className="rounded-full bg-foreground text-background hover:bg-foreground/90" onClick={() => decideRequest(p.id, true)}>Share</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Blocklist */}
      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <EyeOff className="h-4 w-4 text-primary" />
          <h3 className="font-medium">Gifter blocklist</h3>
        </div>
        <p className="text-xs text-muted-foreground">Block specific email addresses or phone numbers from committing to your wishes.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Input placeholder="Email" value={newBlockEmail} onChange={(e) => setNewBlockEmail(e.target.value)} />
          <Input placeholder="Phone" value={newBlockPhone} onChange={(e) => setNewBlockPhone(e.target.value)} />
          <Input placeholder="Reason (private)" value={newBlockReason} onChange={(e) => setNewBlockReason(e.target.value)} />
        </div>
        <Button onClick={addBlock} variant="outline" className="rounded-full">Add to blocklist</Button>

        {blocks.length > 0 && (
          <div className="divide-y divide-border border border-border rounded-xl">
            {blocks.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-3 text-sm gap-2">
                <div className="min-w-0">
                  <div className="truncate font-medium">{b.email || b.phone}</div>
                  {b.reason && <div className="text-xs text-muted-foreground truncate">{b.reason}</div>}
                </div>
                <Button size="sm" variant="ghost" onClick={() => removeBlock(b.id)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
