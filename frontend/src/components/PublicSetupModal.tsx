import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "@/components/ImageUpload";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface PublicSetupData {
  cover_image_url?: string;
  display_name?: string;
  city_id?: string;
  bio?: string;
  consent_version?: string;
}

export function PublicSetupModal({ 
  open, 
  onClose,
  onComplete,
  defaultData,
  privacyMode = "link_only",
}: { 
  open: boolean;
  onClose: () => void;
  onComplete: (data: PublicSetupData) => void;
  defaultData?: PublicSetupData;
  privacyMode?: "password" | "link_only" | "public";
}) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<PublicSetupData>(defaultData || {});
  const [consent, setConsent] = useState(privacyMode !== "public");
  const [cities, setCities] = useState<{slug: string, name: string}[]>([]);
  const [openCity, setOpenCity] = useState(false);
  const [isCustomCity, setIsCustomCity] = useState(false);
  const [citySearch, setCitySearch] = useState("");

  useEffect(() => {
    if (open) {
      api.get<any[]>("/discover/cities").then((c) => setCities(c ?? [])).catch(() => {});
    }
  }, [open]);

  const update = (partial: Partial<PublicSetupData>) => setData(d => ({ ...d, ...partial }));

  const steps = ["Cover", "Name", "City", "Confirm"];

  const handleNext = () => {
    if (step < 4) {
      setStep(s => s + 1);
    } else {
      if (!consent) return;
      onComplete({ ...data, consent_version: "v1_2026_07_14" });
    }
  };

  const modalTitle = privacyMode === "public" 
    ? "Public Discovery Setup" 
    : privacyMode === "password" 
      ? "Private Wishlist Setup" 
      : "Wishlist Profile Setup";

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-xl max-h-[85dvh] overflow-y-auto p-4 sm:p-6 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)]">
        <DialogHeader>
          <div className="flex gap-1.5 mb-2.5 mr-6 sm:mr-8">
            {steps.map((s, i) => (
              <div key={s} className={`h-1.5 flex-1 rounded-full ${step > i ? 'bg-primary' : 'bg-border'}`} />
            ))}
          </div>
          <DialogTitle className="text-base sm:text-lg font-semibold pr-6 leading-tight">
            {modalTitle} <span className="text-muted-foreground font-normal">· {steps[step - 1]}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="py-3 sm:py-4 flex flex-col md:flex-row gap-4 sm:gap-6">
          <div className="flex-1 min-w-0 space-y-4">
            {step === 1 && (
              <div>
                <Label>Cover Image</Label>
                <div className="mt-2 h-40">
                  <ImageUpload value={data.cover_image_url} onChange={(url) => update({ cover_image_url: url })} label="Upload Cover" />
                </div>
              </div>
            )}
            
            {step === 2 && (
              <>
                <div>
                  <Label>Display Name</Label>
                  <Input value={data.display_name || ""} onChange={e => update({ display_name: e.target.value })} placeholder="e.g. Rahul's Birthday" />
                </div>
                <div>
                  <Label>Bio (Optional)</Label>
                  <Textarea value={data.bio || ""} onChange={e => update({ bio: e.target.value })} placeholder="Tell us about this celebration..." />
                </div>
              </>
            )}

            {step === 3 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Event City</Label>
                  <button
                    type="button"
                    onClick={() => setIsCustomCity(!isCustomCity)}
                    className="text-[11px] text-primary hover:underline font-medium"
                  >
                    {isCustomCity ? "Select from list" : "Other (Type manually)"}
                  </button>
                </div>

                {isCustomCity ? (
                  <div className="space-y-1.5">
                    <Input
                      placeholder="Enter your town or city name..."
                      value={data.city_id === "all-india" ? "" : (data.city_id || "")}
                      onChange={(e) => update({ city_id: e.target.value })}
                      className="h-10 text-xs rounded-xl"
                      autoFocus
                    />
                    <p className="text-[10px] text-muted-foreground">Type your city or town name if it wasn't in the list.</p>
                  </div>
                ) : (
                  <Popover open={openCity} onOpenChange={setOpenCity}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={openCity}
                        className="w-full justify-between h-10 rounded-xl bg-background border-border/80 text-xs font-normal shadow-none px-3 hover:bg-accent/40"
                      >
                        <span className="truncate">
                          {data.city_id === "all-india" || !data.city_id
                            ? "All India (Nationwide)"
                            : cities.find((c) => c.slug === data.city_id)?.name || data.city_id || "Select your city"}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[260px] p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search city..." value={citySearch} onValueChange={setCitySearch} className="h-9 text-xs" />
                        <CommandList className="max-h-56">
                          <CommandEmpty className="py-4 text-center px-2">
                            <p className="text-xs text-muted-foreground mb-2">No city found.</p>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              className="text-xs h-7 rounded-lg"
                              onClick={() => {
                                setIsCustomCity(true);
                                if (citySearch.trim()) update({ city_id: citySearch.trim() });
                                setOpenCity(false);
                              }}
                            >
                              Type manually
                            </Button>
                          </CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="All India (Nationwide)"
                              onSelect={() => {
                                update({ city_id: "all-india" });
                                setOpenCity(false);
                              }}
                              className="text-xs flex items-center justify-between cursor-pointer"
                            >
                              <span>All India (Nationwide)</span>
                              {(data.city_id === "all-india" || !data.city_id) && <Check className="h-4 w-4 text-primary" />}
                            </CommandItem>
                            {cities.map((c) => (
                              <CommandItem
                                key={c.slug}
                                value={c.name}
                                onSelect={() => {
                                  update({ city_id: c.slug === data.city_id ? "all-india" : c.slug });
                                  setOpenCity(false);
                                }}
                                className="text-xs flex items-center justify-between cursor-pointer"
                              >
                                <span>{c.name}</span>
                                {data.city_id === c.slug && <Check className="h-4 w-4 text-primary" />}
                              </CommandItem>
                            ))}
                            <CommandItem
                              value="Other (Type manually)"
                              onSelect={() => {
                                setIsCustomCity(true);
                                setOpenCity(false);
                              }}
                              className="text-xs flex items-center justify-between cursor-pointer border-t border-border/50 text-primary font-medium"
                            >
                              <span>Other (Type manually)</span>
                            </CommandItem>
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                )}
                <p className="text-xs text-muted-foreground mt-1">Helps nearby discover searchers find your wishlist.</p>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <p className="text-sm font-medium">
                  {privacyMode === "public"
                    ? "Before you publish, here's what will be shown and hidden:"
                    : privacyMode === "password"
                      ? "Here's how your private wishlist will be protected:"
                      : "Here's how your unlisted wishlist will be shared:"}
                </p>
                <ul className="text-xs sm:text-sm text-muted-foreground list-disc pl-4 space-y-1">
                  <li>✓ Shown to guests: your display name, cover image, items, bio</li>
                  {privacyMode === "public" ? (
                    <>
                      <li>✓ Discoverable: indexed on Google & Pickabuuu public feeds</li>
                      <li>✗ Hidden: your phone, email, and exact address</li>
                    </>
                  ) : privacyMode === "password" ? (
                    <>
                      <li>✓ Locked: guests must enter your passcode to view</li>
                      <li>✗ Hidden: completely hidden from search & uninvited visitors</li>
                    </>
                  ) : (
                    <>
                      <li>✓ Shareable: accessible only to people with your direct link</li>
                      <li>✗ Hidden: completely hidden from search engines & public feeds</li>
                    </>
                  )}
                </ul>
                <div className="flex items-start gap-2 bg-primary/5 p-3 rounded-xl border border-primary/20">
                  <Checkbox id="consent" checked={consent} onCheckedChange={(c) => setConsent(!!c)} className="mt-0.5" />
                  <Label htmlFor="consent" className="text-xs font-medium leading-tight cursor-pointer">
                    {privacyMode === "public"
                      ? "I understand my wishlist will be visible to anyone on Google and discoverable on Pickabuuu."
                      : privacyMode === "password"
                        ? "I understand guests will need my passcode to unlock and view this wishlist."
                        : "I understand only people with my link can view this wishlist."}
                  </Label>
                </div>
              </div>
            )}
          </div>

          <div className="w-full md:w-48 shrink-0 bg-muted/30 rounded-xl border border-border p-3">
            {/* Live Preview Card */}
            <div className="flex md:flex-col items-center md:items-stretch gap-3">
              <div 
                className="w-16 h-14 sm:w-20 sm:h-16 md:w-full md:h-24 bg-muted rounded-lg bg-cover bg-center shrink-0 border border-border/50" 
                style={{ backgroundImage: `url(${data.cover_image_url || ''})` }}
              >
                {!data.cover_image_url && (
                  <div className="w-full h-full flex items-center justify-center text-[10px] sm:text-xs text-muted-foreground">
                    No Cover
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider mb-0.5 md:hidden">Live Preview</p>
                <p className="font-medium text-xs sm:text-sm truncate">{data.display_name || "Your Event"}</p>
                <p className="text-[11px] sm:text-xs text-muted-foreground truncate mt-0.5">City: {data.city_id || "Anywhere"}</p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex flex-row justify-between items-center sm:justify-between w-full gap-2 pt-2 border-t border-border/40 sm:border-0">
          <div>
            {step < 4 ? (
              <Button variant="ghost" size="sm" onClick={handleNext} className="text-xs px-2 sm:px-3 text-muted-foreground hover:text-foreground">
                Skip for now
              </Button>
            ) : <div />}
          </div>
          <div className="flex items-center gap-2">
            {step > 1 && (
              <Button variant="outline" size="sm" onClick={() => setStep(s => s - 1)} className="text-xs sm:text-sm h-8 sm:h-9">
                Back
              </Button>
            )}
            <Button 
              size="sm" 
              onClick={handleNext} 
              disabled={step === 4 && !consent}
              className="text-xs sm:text-sm h-8 sm:h-9"
            >
              {step === 4 ? "Save & Continue" : "Next"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

