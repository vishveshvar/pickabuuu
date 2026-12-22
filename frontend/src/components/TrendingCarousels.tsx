import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { subscribeWishlistUpdate } from "@/lib/events";
import { differenceInDays } from "date-fns";
import { ArrowRight, Cake, PartyPopper, Baby, Heart, Gem, Home, GraduationCap, Flame, Moon, Star, Sparkles, Gift, type LucideIcon, Users, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { OwnerAvatar } from "@/components/OwnerAvatar";

const EVENT_ICONS: Record<string, LucideIcon> = {
  birthday: Cake, milestone_birthday: PartyPopper, first_birthday: Cake,
  anniversary: Heart, engagement: Gem,
  baby_shower: Baby, godh_bharai: Baby, naamkaran: Baby, seemantham: Sparkles,
  house_warming: Home, graduation: GraduationCap, retirement: Star,
  wedding: Heart, reception: Heart,
  diwali: Flame, eid: Moon, christmas: Gift,
};

function eventIcon(type: string): LucideIcon {
  return EVENT_ICONS[type?.toLowerCase()] ?? Gift;
}

function daysLabel(dateStr: string): string {
  if (!dateStr) return "";
  const d = differenceInDays(new Date(dateStr), new Date());
  if (d < 0) return "Recently celebrated";
  if (d === 0) return "Today!";
  if (d === 1) return "Tomorrow";
  return `in ${d} days`;
}

interface PublicList {
  slug: string;
  event_type: string;
  event_name: string | null;
  event_date: string;
  owner_name: string | null;
  owner_photo_url: string | null;
  item_count: number;
  view_count: number;
  share_count: number;
}

function CompactCard({ list }: { list: PublicList }) {
  const Icon = eventIcon(list.event_type);
  return (
    <Link
      to={`/w/${list.slug}`}
      className="group w-72 shrink-0 bg-card border border-border rounded-2xl p-4 hover:border-primary/40 hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="h-10 w-10 rounded-full bg-primary/8 border border-primary/10 grid place-items-center shrink-0 group-hover:border-primary/30 transition-colors">
          <Icon className="h-4 w-4 text-primary" strokeWidth={1.5} />
        </div>
        <span className="text-[9px] font-semibold uppercase tracking-[0.2em] px-2.5 py-1 rounded-full border border-border text-muted-foreground bg-secondary shrink-0">
          {daysLabel(list.event_date)}
        </span>
      </div>

      <div className="flex-1">
        <h3 className="font-display text-base text-primary leading-snug group-hover:text-primary transition-colors line-clamp-2">
          {list.event_name || `${list.owner_name ? list.owner_name + "'s" : "A"} Wishlist`}
        </h3>
        {list.owner_name && (
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
            <OwnerAvatar name={list.owner_name} photo={list.owner_photo_url} size="h-4 w-4" />
            {list.owner_name}
          </p>
        )}
      </div>
      
      <div className="flex items-center gap-3 pt-2 border-t border-border/60 text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
        <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {list.view_count || 0}</span>
        <span className="flex items-center gap-1"><Share2 className="h-3 w-3" /> {list.share_count || 0}</span>
        <span className="flex items-center gap-1 ml-auto"><Gift className="h-3 w-3" /> {list.item_count || 0}</span>
      </div>
    </Link>
  );
}

export function TrendingCarousels() {
  const [trending, setTrending] = useState<PublicList[]>([]);
  const [cityTrending, setCityTrending] = useState<PublicList[]>([]);
  const [loading, setLoading] = useState(true);

  // Hardcode Chennai as default city for V1 until IP Geolocation is implemented
  const DEFAULT_CITY = "chennai";
  const DEFAULT_CITY_NAME = "Chennai";

  const fetchTrending = useCallback(() => {
    Promise.all([
      api.get<any>("/discover/wishlists?limit=12&sort=trending"),
      api.get<any>(`/discover/wishlists?limit=12&sort=trending&city=${DEFAULT_CITY}`)
    ])
      .then(([trendingRes, cityRes]) => {
        setTrending(trendingRes?.wishlists || (Array.isArray(trendingRes) ? trendingRes : []));
        setCityTrending(cityRes?.wishlists || (Array.isArray(cityRes) ? cityRes : []));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchTrending();
  }, [fetchTrending]);

  useEffect(() => {
    const handleFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchTrending();
      }
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);
    const unsubscribe = subscribeWishlistUpdate(() => {
      fetchTrending();
    });

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
      unsubscribe();
    };
  }, [fetchTrending]);

  if (loading || trending.length === 0) return null;

  const OCCASIONS = [
    { label: "Wedding", slug: "wedding", icon: Heart },
    { label: "Birthday", slug: "birthday", icon: Cake },
    { label: "Baby Shower", slug: "baby_shower", icon: Baby },
    { label: "Housewarming", slug: "house_warming", icon: Home },
    { label: "Diwali", slug: "diwali", icon: Flame },
    { label: "Anniversary", slug: "anniversary", icon: Gem },
    { label: "Retirement", slug: "retirement", icon: Star },
    { label: "Graduation", slug: "graduation", icon: GraduationCap }
  ];

  return (
    <section className="py-16 md:py-24 border-t border-border bg-background overflow-hidden space-y-16">
      
      {/* 1. This week's inspiration */}
      <div>
        <div className="container max-w-[1400px] mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl md:text-4xl text-primary mb-2">This week's inspiration</h2>
            <p className="text-muted-foreground text-sm md:text-base">Trending wishlists across India.</p>
          </div>
          <Link to="/discover" className="hidden sm:flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-accent hover:text-accent/80 transition-colors">
            Explore all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="w-full relative px-6 md:px-10">
          <div className="flex gap-4 md:gap-5 overflow-x-auto pb-6 pt-2 snap-x snap-mandatory scrollbar-hide -mx-6 px-6 md:-mx-10 md:px-10">
            {trending.map(list => (
              <div key={list.slug} className="snap-start shrink-0">
                <CompactCard list={list} />
              </div>
            ))}
          </div>
          <div className="absolute top-0 bottom-0 left-0 w-8 md:w-20 bg-gradient-to-r from-background to-transparent pointer-events-none" />
          <div className="absolute top-0 bottom-0 right-0 w-8 md:w-20 bg-gradient-to-l from-background to-transparent pointer-events-none" />
        </div>
      </div>

      {/* 2. Occasion tile grid */}
      <div className="container max-w-[1400px]">
        <h2 className="font-display text-2xl md:text-3xl text-primary mb-6 text-center">Find inspiration by occasion</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {OCCASIONS.map(occ => {
            const Icon = occ.icon;
            return (
              <Link 
                key={occ.slug} 
                to={`/discover?occasion=${occ.slug}`}
                className="group flex flex-col items-center justify-center p-6 border border-border bg-card rounded-2xl hover:border-primary/40 hover:-translate-y-1 transition-all"
              >
                <div className="h-12 w-12 rounded-full bg-primary/5 border border-primary/10 grid place-items-center mb-3 group-hover:scale-110 transition-transform">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <span className="font-medium text-sm md:text-base">{occ.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 3. Popular in your city */}
      {cityTrending.length > 0 && (
        <div>
          <div className="container max-w-[1400px] mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl md:text-4xl text-primary mb-2">Popular in {DEFAULT_CITY_NAME}</h2>
              <p className="text-muted-foreground text-sm md:text-base">What your neighbors are celebrating.</p>
            </div>
            <Link to={`/discover?city=${DEFAULT_CITY}`} className="hidden sm:flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-accent hover:text-accent/80 transition-colors">
              Explore {DEFAULT_CITY_NAME} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="w-full relative px-6 md:px-10">
            <div className="flex gap-4 md:gap-5 overflow-x-auto pb-6 pt-2 snap-x snap-mandatory scrollbar-hide -mx-6 px-6 md:-mx-10 md:px-10">
              {cityTrending.map(list => (
                <div key={list.slug} className="snap-start shrink-0">
                  <CompactCard list={list} />
                </div>
              ))}
            </div>
            <div className="absolute top-0 bottom-0 left-0 w-8 md:w-20 bg-gradient-to-r from-background to-transparent pointer-events-none" />
            <div className="absolute top-0 bottom-0 right-0 w-8 md:w-20 bg-gradient-to-l from-background to-transparent pointer-events-none" />
          </div>
        </div>
      )}

    </section>
  );
}
