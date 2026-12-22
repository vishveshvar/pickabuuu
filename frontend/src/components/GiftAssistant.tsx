import { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles, Plus, Loader2, Wand2, Gift } from "lucide-react";
import { toast } from "sonner";
import { ITEM_CATEGORIES } from "@/lib/constants";

interface Suggestion {
  name: string;
  category: string;
  description: string;
  estimated_cost_inr?: number;
  priority: "most_wanted" | "would_love" | "nice_to_have";
  image_url?: string | null;
}

interface Props {
  wishlistId: string;
  eventType: string;
  eventName?: string | null;
  existingItems: string[];
  onAdded: () => void;
}

export function GiftAssistant({ wishlistId, eventType, eventName, existingItems, onAdded }: Props) {
  const [hint, setHint] = useState("");
  const [budget, setBudget] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [adding, setAdding] = useState<string | null>(null);

  const handleHintChange = (val: string) => {
    setHint(val);
    // If budget box is empty, auto-detect if user typed a price like "1000" or "2000" in hint
    if (!budget.trim()) {
      const match = val.match(/(?:under|below|within|upto|up to|around|budget|price|rs\.?|inr|₹)?\s*(\b\d{3,6}\b|\b\d{1,3}k\b)\s*(?:rs|inr|₹|kulla|rupees)?/i);
      if (match) {
        let raw = match[1].toLowerCase();
        let num = raw.endsWith("k") ? parseInt(raw.replace("k", ""), 10) * 1000 : parseInt(raw, 10);
        if (!isNaN(num) && num >= 100 && num <= 500000) {
          setBudget(String(num));
        }
      }
    }
  };

  const generate = async () => {
    setLoading(true);
    setSuggestions([]);

    let effectiveBudget = budget ? Number(budget) : null;
    let effectiveHint = hint.trim();

    // If budget box wasn't filled, extract from hint
    if (!effectiveBudget) {
      const match = effectiveHint.match(/(?:under|below|within|upto|up to|around|budget|price|rs\.?|inr|₹)?\s*(\b\d{3,6}\b|\b\d{1,3}k\b)\s*(?:rs|inr|₹|kulla|rupees)?/i);
      if (match) {
        let raw = match[1].toLowerCase();
        let num = raw.endsWith("k") ? parseInt(raw.replace("k", ""), 10) * 1000 : parseInt(raw, 10);
        if (!isNaN(num) && num >= 100 && num <= 500000) {
          effectiveBudget = num;
          setBudget(String(num));
          effectiveHint = effectiveHint.replace(match[0], "").replace(/\b(under|below|within|upto|up to|around|budget|price|rs|inr|₹|kulla|rupees)\b/gi, "").trim();
        }
      }
    }

    try {
      const data = await api.post<{ suggestions: Suggestion[] }>("/gift-suggest", {
        event_type: eventType,
        event_name: eventName,
        recipient_hint: effectiveHint || null,
        budget: effectiveBudget,
        existing_items: existingItems,
        count: 5,
      });
      setSuggestions((data?.suggestions ?? []) as Suggestion[]);
    } catch (e: any) {
      toast.error(e.message ?? "Could not generate suggestions");
    } finally {
      setLoading(false);
    }
  };

  const addOne = async (s: Suggestion) => {
    setAdding(s.name);
    const valid = ITEM_CATEGORIES.find(c => c.value === s.category) ? s.category : "other";
    try {
      await api.post("/wish-items", {
        wishlist_id: wishlistId,
        name: s.name,
        category: valid,
        description: s.description,
        cost: s.estimated_cost_inr ?? null,
        priority: s.priority,
        image_url: s.image_url ?? null,
      });
    } catch (e: any) {
      setAdding(null);
      return toast.error(e.message ?? "Failed to add item");
    }
    setAdding(null);
    toast.success(`Added "${s.name}"`);
    setSuggestions(prev => prev.filter(x => x.name !== s.name));
    onAdded();
  };

  const addAll = async () => {
    for (const s of suggestions) await addOne(s);
  };

  return (
    <div className="bg-gradient-to-br from-primary/5 via-card to-card border border-primary/20 rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Wand2 className="h-5 w-5 text-primary" strokeWidth={1.5} />
        <h3 className="font-display text-lg">AI gift assistant</h3>
        <span className="text-[10px] uppercase tracking-wider bg-primary/15 text-primary px-2 py-0.5 rounded-full">Beta</span>
      </div>
      <p className="text-sm text-muted-foreground -mt-2">
        Stuck for ideas? Tell us a little, get 5 thoughtful gift suggestions you can add with one tap.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="hint" className="text-xs">Tell us about you (optional)</Label>
          <Input id="hint" value={hint} onChange={(e) => handleHintChange(e.target.value)}
            placeholder="loves cooking, travels often, realme 2000" maxLength={200} />
        </div>
        <div>
          <Label htmlFor="budget" className="text-xs">Budget per item, ₹ (optional)</Label>
          <Input id="budget" type="number" value={budget} onChange={(e) => setBudget(e.target.value)}
            placeholder="2000" min={0} />
        </div>
      </div>

      <Button onClick={generate} disabled={loading} className="rounded-full bg-foreground text-background hover:bg-foreground/90">
        {loading ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Thinking…</> : <><Sparkles className="mr-1.5 h-4 w-4" /> Suggest gifts</>}
      </Button>

      {suggestions.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Suggestions</div>
            <button onClick={addAll} className="text-xs text-primary hover:underline font-medium">Add all</button>
          </div>
          <div className="grid gap-2.5">
            {suggestions.map((s) => (
              <div key={s.name} className="bg-card border border-border rounded-xl p-3 flex items-center gap-3.5 hover:border-primary/30 transition-colors shadow-sm">
                {/* Product Thumbnail */}
                <div className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-xl overflow-hidden bg-secondary/60 border border-border/80 shrink-0 flex items-center justify-center">
                  {s.image_url ? (
                    <img
                      src={s.image_url}
                      alt={s.name}
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        const fb = e.currentTarget.parentElement?.querySelector(".fallback-gift-icon");
                        if (fb) (fb as HTMLElement).style.display = "flex";
                      }}
                    />
                  ) : null}
                  <div className={`h-full w-full items-center justify-center bg-primary/10 text-primary fallback-gift-icon ${s.image_url ? "hidden" : "flex"}`}>
                    <Gift className="h-6 w-6 text-primary/40" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm leading-tight line-clamp-1">{s.name}</div>
                  <div className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{s.description}</div>
                  <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground font-medium">
                    {s.estimated_cost_inr != null && <span className="text-foreground font-semibold">≈ ₹{Number(s.estimated_cost_inr).toLocaleString("en-IN")}</span>}
                    <span className="capitalize">· {s.category}</span>
                  </div>
                </div>

                <Button size="sm" onClick={() => addOne(s)} disabled={adding === s.name}
                  className="rounded-full h-8.5 px-3.5 bg-foreground text-background hover:bg-foreground/90 shrink-0 font-medium shadow-sm">
                  {adding === s.name ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <><Plus className="h-3.5 w-3.5 mr-1" /> Add</>}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
