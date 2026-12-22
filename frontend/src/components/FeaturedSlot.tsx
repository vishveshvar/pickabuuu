import { Link } from "react-router-dom";
import { Gift, Eye, Users, ArrowRight, Sparkles, type LucideIcon } from "lucide-react";
import { differenceInDays } from "date-fns";
import { OwnerAvatar } from "@/components/OwnerAvatar";

interface FeaturedWishlist {
  id: string;
  slug: string;
  event_type: string;
  event_date: string;
  display_name: string | null;
  cover_image_url: string | null;
  cover_variants: any;
  bio: string | null;
  view_count: number;
  gifted_count: number;
  item_count: number;
  city_name: string | null;
  occasion_name: string | null;
  owner_name: string | null;
  owner_photo_url: string | null;
}

interface FeaturedSlotProps {
  wishlist: FeaturedWishlist;
  variant?: "card" | "banner";
}

/**
 * FeaturedSlot — A premium, editorial-style card for featured wishlists.
 * Used on discover page, occasion pages, and homepage carousel.
 * Admin-configurable via the admin panel.
 */
export function FeaturedSlot({ wishlist, variant = "card" }: FeaturedSlotProps) {
  const w = wishlist;
  const coverUrl = w.cover_variants?.["1024w"] || w.cover_variants?.["640w"] || w.cover_image_url;
  const d = differenceInDays(new Date(w.event_date), new Date());
  const dLabel = d < 0 ? "Recently celebrated" : d === 0 ? "Today!" : d === 1 ? "Tomorrow" : `in ${d} days`;

  if (variant === "banner") {
    return (
      <Link
        to={`/w/${w.slug}`}
        className="group relative block rounded-2xl overflow-hidden border border-accent/20 bg-card hover:shadow-lg transition-all duration-300"
      >
        <div className="flex flex-col md:flex-row">
          {/* Cover */}
          <div className="relative w-full md:w-1/2 aspect-[3/2] md:aspect-auto overflow-hidden">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={`${w.display_name || "Featured"} wishlist cover`}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-accent/10 to-primary/10 grid place-items-center min-h-[200px]">
                <Sparkles className="h-16 w-16 text-accent/30" strokeWidth={1} />
              </div>
            )}
            {/* Featured badge */}
            <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent text-accent-foreground">
              <Sparkles className="h-3 w-3" />
              <span className="text-[9px] font-bold uppercase tracking-[0.2em]">Featured</span>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 md:p-8 flex flex-col justify-center">
            {w.occasion_name && (
              <p className="text-[10px] uppercase tracking-[0.25em] text-accent font-semibold mb-2">
                {w.occasion_name} · {dLabel}
              </p>
            )}
            <h3 className="font-display text-2xl md:text-3xl text-primary leading-tight mb-2 group-hover:text-primary/90 transition-colors">
              {w.display_name || `${w.owner_name}'s Wishlist`}
            </h3>
            {w.bio && (
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{w.bio}</p>
            )}

            <div className="flex items-center gap-4 text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-4">
              <span className="flex items-center gap-1"><Gift className="h-3 w-3" /> {w.item_count} items</span>
              <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {w.gifted_count} gifted</span>
              <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {w.view_count} views</span>
            </div>

            {w.owner_name && (
              <div className="flex items-center gap-2">
                <OwnerAvatar name={w.owner_name} photo={w.owner_photo_url} size="h-6 w-6" />
                <span className="text-xs text-muted-foreground">by {w.owner_name}</span>
              </div>
            )}

            <div className="mt-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent group-hover:text-accent/80 transition-colors">
                View wishlist <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // Default card variant
  return (
    <Link
      to={`/w/${w.slug}`}
      className="group bg-card border border-accent/15 rounded-2xl overflow-hidden hover:border-accent/40 hover:shadow-card hover:-translate-y-0.5 transition-all duration-240 flex flex-col"
    >
      <div className="relative aspect-[3/2] bg-secondary overflow-hidden">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={`${w.display_name || "Featured"} wishlist cover`}
            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-240"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-accent/10 to-primary/10 grid place-items-center">
            <Sparkles className="h-12 w-12 text-accent/20" strokeWidth={1} />
          </div>
        )}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2.5 py-1 rounded-xl bg-accent text-accent-foreground">
          <Sparkles className="h-2.5 w-2.5" />
          <span className="text-[9px] font-bold uppercase tracking-[0.2em]">Featured</span>
        </div>
        {w.city_name && (
          <span className="absolute bottom-2.5 right-2.5 text-[9px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-xl bg-black/50 text-white backdrop-blur-sm">
            {w.city_name}
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col gap-2">
        <h3 className="font-display text-base text-primary leading-snug group-hover:text-primary transition-colors line-clamp-2">
          {w.display_name || `${w.owner_name}'s Wishlist`}
        </h3>
        {w.occasion_name && (
          <p className="text-[10px] uppercase tracking-[0.22em] text-accent font-semibold">
            {w.occasion_name} · {dLabel}
          </p>
        )}

        <div className="flex items-center gap-3 pt-2 mt-auto border-t border-border/60 text-[10px] text-muted-foreground font-medium">
          <span className="flex items-center gap-1"><Gift className="h-3 w-3" /> {w.item_count || 0}</span>
          <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {w.gifted_count || 0}</span>
          <span className="flex items-center gap-1 ml-auto"><Eye className="h-3 w-3" /> {w.view_count || 0}</span>
        </div>
      </div>
    </Link>
  );
}
