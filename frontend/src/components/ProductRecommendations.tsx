import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ExternalLink, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface AffiliateProduct {
  id: string;
  category: string;
  title: string;
  description: string | null;
  image_url: string | null;
  affiliate_url: string;
  platform: string | null;
  price: number | null;
}

interface Props {
  category?: string | null;
  limit?: number;
  title?: string;
  emptyHint?: string;
  /** When true, returns null if loading or if no products are available */
  hideIfEmpty?: boolean;
  /** When provided, shows a "Use this" button per product that calls back with the picked item. */
  onPick?: (p: AffiliateProduct) => void;
  className?: string;
  compact?: boolean;
  /** Used for click attribution (e.g. "manage_wishlist", "commit_dialog") */
  source?: string;
  wishlistId?: string;
  /** When true, ranks by recent click count (last 30 days) */
  trending?: boolean;
}

async function trackClick(productId: string, source: string, wishlistId?: string) {
  try {
    await api.post("/products/click", {
      product_id: productId,
      source,
      wishlist_id: wishlistId ?? null,
    });
  } catch { /* fire-and-forget */ }
}

export function ProductRecommendations({
  category,
  limit = 6,
  title = "Recommended picks",
  emptyHint,
  hideIfEmpty = false,
  onPick,
  className,
  compact,
  source = "recommendations",
  wishlistId,
  trending = false,
}: Props) {
  const [products, setProducts] = useState<AffiliateProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        if (trending) {
          const params = new URLSearchParams({ limit: String(limit) });
          if (category) params.set("category", category);
          const data = await api.get<AffiliateProduct[]>(`/products/trending?${params}`);
          if (!cancelled) setProducts(data ?? []);
        } else {
          const params = new URLSearchParams({ limit: String(limit) });
          if (category) params.set("category", category);
          const data = await api.get<AffiliateProduct[]>(`/products?${params}`);
          if (!cancelled) setProducts(data ?? []);
        }
      } catch { /* ignore */ }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [category, limit, trending]);

  if (hideIfEmpty && (loading || products.length === 0)) {
    return null;
  }

  if (loading) {
    return (
      <div className={cn("grid grid-cols-2 sm:grid-cols-3 gap-3", className)}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-40 rounded-xl bg-secondary/50 animate-pulse" />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className={cn("text-sm text-muted-foreground", className)}>
        {emptyHint ?? "No recommendations available yet for this category."}
      </div>
    );
  }

  return (
    <div className={className}>
      {title && (
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="h-4 w-4 text-primary" strokeWidth={1.5} />
          <h3 className="text-sm font-medium">{title}</h3>
        </div>
      )}
      <div className={cn("grid gap-3", compact ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 sm:grid-cols-3")}>
        {products.map((p) => (
          <div key={p.id} className="bg-card border border-border rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-square bg-secondary">
              {p.image_url && <img src={p.image_url} alt={p.title} className="h-full w-full object-cover" loading="lazy" />}
            </div>
            <div className="p-3 flex flex-col flex-1 gap-1.5">
              <div className="text-sm font-medium leading-tight line-clamp-2">{p.title}</div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                {p.price && <span>₹{Number(p.price).toLocaleString("en-IN")}</span>}
                {p.platform && <span>{p.platform}</span>}
              </div>
              <div className="flex gap-1.5 mt-auto pt-2">
                <a
                  href={p.affiliate_url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackClick(p.id, source, wishlistId)}
                  className="flex-1"
                >
                  <Button size="sm" variant="outline" className="w-full h-8 rounded-full text-xs gap-1">
                    <ExternalLink className="h-3 w-3" /> View
                  </Button>
                </a>
                {onPick && (
                  <Button size="sm" onClick={() => { trackClick(p.id, source + ":pick", wishlistId); onPick(p); }} className="h-8 rounded-full text-xs bg-foreground text-background hover:bg-foreground/90">
                    Use
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
