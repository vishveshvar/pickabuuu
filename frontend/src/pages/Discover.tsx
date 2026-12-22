import { useEffect, useState, useMemo, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { subscribeWishlistUpdate } from "@/lib/events";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { WishlistCardSkeleton } from "@/components/Skeletons";
import NotFound from "@/pages/NotFound";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { differenceInDays, format } from "date-fns";
import {
  Cake, PartyPopper, Baby, Heart, Gem, Home, GraduationCap,
  Flame, Moon, Star, Sparkles, Gift, ArrowRight, Search, Filter, Check, ChevronsUpDown, MapPin, X, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getEventBanner, resolveCoverUrl } from "@/lib/eventBanners";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
  return EVENT_ICONS[type.toLowerCase()] ?? Gift;
}

const EVENT_LABELS: Record<string, string> = {
  birthday: "Birthday", milestone_birthday: "Milestone Birthday", first_birthday: "1st Birthday",
  anniversary: "Anniversary", engagement: "Engagement",
  baby_shower: "Baby Shower", godh_bharai: "Godh Bharai", naamkaran: "Naamkaran", seemantham: "Seemantham",
  house_warming: "Housewarming", graduation: "Graduation", retirement: "Retirement",
  wedding: "Wedding", reception: "Reception",
  diwali: "Diwali", eid: "Eid", christmas: "Christmas",
};
function eventLabel(type: string): string {
  return EVENT_LABELS[type] ?? type.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

const FILTER_TABS = [
  { label: "All", value: "" },
  { label: "Birthdays", value: "birthday" },
  { label: "Weddings", value: "wedding" },
  { label: "Baby Showers", value: "baby_shower" },
  { label: "Housewarmings", value: "house_warming" },
  { label: "Anniversaries", value: "anniversary" },
  { label: "Diwali", value: "diwali" },
];

interface PublicList {
  slug: string;
  event_type: string;
  event_type_custom?: string | null;
  event_name: string | null;
  event_date: string;
  owner_name: string | null;
  owner_photo_url: string | null;
  item_count: number;
  cover_image_url?: string | null;
}

function daysLabel(dateStr: string): string {
  const d = differenceInDays(new Date(dateStr), new Date());
  if (d < 0) return "Recently celebrated";
  if (d === 0) return "Today!";
  if (d === 1) return "Tomorrow";
  return `in ${d} days`;
}

function WishlistCard({ list }: { list: PublicList }) {
  const Icon = eventIcon(list.event_type);
  const d = differenceInDays(new Date(list.event_date), new Date());

  return (
    <Link
      to={`/w/${list.slug}`}
      className="group relative overflow-hidden bg-card border border-border rounded-2xl p-5 hover:border-primary/40 hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 flex flex-col gap-4"
    >
      {/* Event image — right side backdrop */}
      <img
        src={resolveCoverUrl(list.cover_image_url, list.event_type)}
        alt="Wishlist cover"
        aria-hidden
        onError={(e) => {
          const fallback = getEventBanner(list.event_type);
          if (e.currentTarget.src !== fallback) {
            e.currentTarget.src = fallback;
          }
        }}
        className="absolute right-0 top-0 h-full w-[55%] sm:w-[65%] object-cover object-center pointer-events-none select-none opacity-100 transition-opacity"
        style={{ WebkitMaskImage: "linear-gradient(to left, black 50%, transparent 100%)", maskImage: "linear-gradient(to left, black 50%, transparent 100%)" }}
      />
      {/* Gradient: solid card bg on left, fades to transparent on right */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(to right, hsl(var(--card)) 30%, hsl(var(--card) / 0.6) 45%, transparent 70%)" }} />

      <div className="relative z-10 flex flex-col h-full gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="h-11 w-11 rounded-full bg-primary/8 border border-primary/10 grid place-items-center shrink-0 group-hover:border-primary/30 transition-colors">
            <Icon className="h-5 w-5 text-primary" strokeWidth={1.5} />
          </div>
          <span className={cn(
            "text-[10px] font-semibold uppercase tracking-[0.2em] px-2.5 py-1 rounded-full border shrink-0 bg-background/80 backdrop-blur-sm",
            d < 0
              ? "text-muted-foreground border-border"
              : d <= 7
              ? "text-accent border-accent/20"
              : "text-primary border-primary/10"
          )}>
            {daysLabel(list.event_date)}
          </span>
        </div>

        <div className="flex-1">
          <p className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground mb-1 bg-background/50 inline-block px-1 rounded-sm backdrop-blur-sm">{eventLabel(list.event_type)}</p>
          <h3 className="font-display text-lg text-primary leading-snug group-hover:text-primary transition-colors line-clamp-2 drop-shadow-sm">
            {list.event_name || list.event_type_custom || `${list.owner_name ? list.owner_name + "'s" : "A"} ${eventLabel(list.event_type)}`}
          </h3>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 border-t border-border/60">
          <div className="flex items-center gap-2 min-w-0">
            <OwnerAvatar name={list.owner_name} photo={list.owner_photo_url} />
            <span className="bg-background/50 px-1 rounded-sm backdrop-blur-sm truncate">{list.owner_name ?? "Someone special"}</span>
          </div>
          <span className="flex items-center gap-1 bg-background/50 px-1 rounded-sm backdrop-blur-sm shrink-0">
            <Gift className="h-3 w-3" />
            {Number(list.item_count)} {Number(list.item_count) === 1 ? "wish" : "wishes"}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function Discover() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [lists, setLists] = useState<PublicList[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState(searchParams.get("occasion")?.toLowerCase() || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [cities, setCities] = useState<{slug: string, name: string}[]>([]);
  const [citiesLoaded, setCitiesLoaded] = useState(false);
  
  const initialCity = searchParams.get("city") || "all";
  const [cityFilter, setCityFilter] = useState(initialCity.toLowerCase());
  const [dateRange, setDateRange] = useState("anytime");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [showFilters, setShowFilters] = useState(Boolean(searchParams.get("city") || searchParams.get("occasion")));
  const [openCity, setOpenCity] = useState(false);

  // /wishlists/:occasion 301s here, so the filter has to come from the URL.
  useEffect(() => {
    const occasion = searchParams.get("occasion");
    setActiveFilter(occasion ? occasion.toLowerCase() : "");
  }, [searchParams]);

  // /discover/<city> and /city/<city> both 301 to ?city=, so the URL is the
  // only source for this now.
  useEffect(() => {
    const city = searchParams.get("city");
    setCityFilter(city ? city.toLowerCase() : "all");
  }, [searchParams]);

  useEffect(() => {
    api.get<any[]>("/discover/cities")
      .then(d => setCities(d || []))
      .catch(() => {})
      .finally(() => setCitiesLoaded(true));
  }, []);

  const handleCityChange = (newCitySlug: string) => {
    const formatted = (newCitySlug || "all").toLowerCase();
    setCityFilter(formatted);
    if (formatted === "all") {
      navigate("/discover");
    } else {
      navigate(`/discover?city=${formatted}`);
    }
  };

  const activeCityObj = useMemo(() => {
    if (!cityFilter || cityFilter === "all") return null;
    return cities.find(c => c.slug.toLowerCase() === cityFilter.toLowerCase()) || null;
  }, [cityFilter, cities]);

  const cityName = activeCityObj?.name || "";
  // City now arrives as ?city=, so "is a city requested" comes from the filter
  // rather than a route param.
  const cityRequested = Boolean(cityFilter && cityFilter !== "all");

  const fetchLists = useCallback((showSkeleton = true) => {
    if (showSkeleton) setLoading(true);
    const params = new URLSearchParams();
    params.set("limit", "48");
    if (activeFilter) params.set("occasion", activeFilter);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (cityFilter && cityFilter !== "all") params.set("city", cityFilter);
    if (dateRange && dateRange !== "anytime") params.set("date_range", dateRange);
    if (minBudget) params.set("min_budget", minBudget);
    if (maxBudget) params.set("max_budget", maxBudget);

    api.get<any>(`/discover/wishlists?${params.toString()}`)
      .then(d => setLists(d?.wishlists ? d.wishlists : Array.isArray(d) ? d : []))
      .catch(() => setLists([]))
      .finally(() => {
        if (showSkeleton) setLoading(false);
      });
  }, [activeFilter, searchQuery, cityFilter, dateRange, minBudget, maxBudget]);

  useEffect(() => {
    fetchLists(true);
  }, [fetchLists]);

  useEffect(() => {
    const handleFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchLists(false);
      }
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);
    const unsubscribe = subscribeWishlistUpdate(() => {
      fetchLists(false);
    });

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
      unsubscribe();
    };
  }, [fetchLists]);

  // City-filtered views are never indexed: they are a filter over Discover
  // with no content of their own. /discover itself stays indexable.
  const isIndexedCity = useMemo(() => !activeCityObj, [activeCityObj]);

  const seoData = useMemo(() => {
    if (activeCityObj) {
      return {
        title: `Wishlists from ${cityName} | Pickabuuu`,
        description: `Discover celebrations happening across ${cityName}. Browse public gift registries, weddings, birthdays, and baby showers in ${cityName}.`,
        // A city view is a filter, not a page - point the signal at /discover.
        canonical: `https://pickabuuu.com/discover`,
        noindex: !isIndexedCity,
        structuredData: {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": `Wishlists from ${cityName} — Pickabuuu`,
          "url": `https://pickabuuu.com/discover`,
          "description": `Discover celebrations happening across ${cityName}. Browse public gift registries and wishlists from ${cityName}.`,
          "about": {
            "@type": "Place",
            "name": cityName,
            "address": {
              "@type": "PostalAddress",
              "addressLocality": cityName,
              "addressCountry": "IN",
            },
          },
          "mainEntity": {
            "@type": "ItemList",
            "numberOfItems": lists.length,
            "itemListElement": lists.slice(0, 10).map((l, i) => ({
              "@type": "ListItem",
              "position": i + 1,
              "url": `https://pickabuuu.com/w/${l.slug}`,
              "name": l.event_name || `${l.owner_name}'s ${eventLabel(l.event_type)}`,
            })),
          },
        },
        breadcrumbs: [
          { name: "Home", url: "/" },
          { name: "Discover Wishlists", url: "/discover" },
          { name: cityName, url: `/discover?city=${activeCityObj.slug}` },
        ],
      };
    }

    return {
      title: "Discover Wishlists",
      description: "Browse public Pickabuuu wishlists from real celebrations happening across India. Find gift inspiration or explore what people are wishing for.",
      canonical: "https://pickabuuu.com/discover",
      noindex: false,
      structuredData: {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Discover Wishlists — Pickabuuu",
        "url": "https://pickabuuu.com/discover",
        "description": "Browse public Pickabuuu wishlists from real celebrations happening across India. Find gift inspiration or explore what people are wishing for.",
        "mainEntity": {
          "@type": "ItemList",
          "numberOfItems": lists.length,
          "itemListElement": lists.slice(0, 10).map((l, i) => ({
            "@type": "ListItem",
            "position": i + 1,
            "url": `https://pickabuuu.com/w/${l.slug}`,
            "name": l.event_name || `${l.owner_name}'s ${eventLabel(l.event_type)}`,
          })),
        },
      },
      breadcrumbs: [
        { name: "Home", url: "/" },
        { name: "Discover Wishlists", url: "/discover" },
      ],
    };
  }, [activeCityObj, cityName, lists]);

  if (cityRequested && !citiesLoaded) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <SiteHeader />
        <div className="flex-1 container max-w-6xl py-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <WishlistCardSkeleton key={i} />
            ))}
          </div>
        </div>
        <SiteFooter />
        <BottomNav />
      </div>
    );
  }

  if (cityRequested && citiesLoaded && !activeCityObj) {
    return <NotFound />;
  }

  return (
    <div className="min-h-screen bg-background pb-16 md:pb-0">
      <Seo
        title={seoData.title}
        description={seoData.description}
        canonical={seoData.canonical}
        noindex={seoData.noindex}
        structuredData={seoData.structuredData}
        breadcrumbs={seoData.breadcrumbs}
      />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden min-h-[46vh] flex flex-col justify-center">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl py-10 text-center relative w-full">
          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
          <p className="text-[10px] uppercase tracking-[0.38em] text-primary-foreground/50 mb-5 flex items-center justify-center gap-1.5">
            {activeCityObj && <MapPin className="h-3 w-3 text-accent" />}
            {activeCityObj ? `Celebrations in ${cityName} · Real wishes` : "Real celebrations · Real wishes"}
          </p>
          <h1 className="text-primary-foreground leading-tight mb-5">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">Discover</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">
              {activeCityObj ? `${cityName} wishlists.` : "wishlists."}
            </span>
          </h1>
          <p className="text-primary-foreground/60 font-light text-base max-w-md mx-auto">
            {activeCityObj
              ? `Browse what people across ${cityName} are wishing for — from milestone birthdays to big fat weddings.`
              : "Browse what people across India are wishing for — from milestone birthdays to big fat weddings."}
          </p>
          <div className="flex items-center justify-center gap-5 mt-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
        </div>
      </section>

      {/* Filter tabs and search */}
      <section className="border-b border-border bg-background sticky top-[64px] md:top-[72px] z-30 shadow-sm">
        <div className="container max-w-6xl py-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-hide w-full sm:w-auto">
              {FILTER_TABS.map(tab => (
                <button
                  key={tab.value}
                  onClick={() => setActiveFilter(tab.value)}
                  className={cn(
                    "shrink-0 h-9 px-4 rounded-full text-xs font-medium border transition-all",
                    activeFilter === tab.value
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-transparent text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              {activeCityObj && (
                <button
                  onClick={() => handleCityChange("all")}
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full bg-accent/15 border border-accent/30 text-accent-foreground text-xs font-medium hover:bg-accent/25 transition-colors group shrink-0"
                  title="Clear city filter"
                >
                  <MapPin className="h-3.5 w-3.5 text-accent" />
                  <span>{cityName}</span>
                  <X className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground" />
                </button>
              )}
              <div className="relative flex-1 sm:w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search wishlists..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 pl-9 rounded-full bg-background border-input text-sm"
                />
              </div>
              <Button 
                variant={showFilters ? "default" : "outline"}
                className="h-9 rounded-full px-4 gap-1.5 shrink-0" 
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="h-3.5 w-3.5" /> Filters
              </Button>
            </div>
          </div>
          
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-border flex flex-wrap items-end gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="space-y-1.5 w-full sm:w-48 shrink-0">
                <label className="text-xs font-medium text-muted-foreground ml-1">City</label>
                <Popover open={openCity} onOpenChange={setOpenCity}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={openCity}
                      className="w-full justify-between h-9 rounded-full text-sm font-normal bg-background"
                    >
                      {cityFilter !== "all" 
                        ? cities.find((c) => c.slug === cityFilter)?.name || cityName || "All Cities"
                        : "All Cities"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search city..." />
                      <CommandList>
                        <CommandEmpty>No city found.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            value="All Cities"
                            onSelect={() => {
                              handleCityChange("all");
                              setOpenCity(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                cityFilter === "all" ? "opacity-100" : "opacity-0"
                              )}
                            />
                            All Cities
                          </CommandItem>
                          {cities.map((c) => (
                            <CommandItem
                              key={c.slug}
                              value={c.name}
                              onSelect={() => {
                                handleCityChange(c.slug === cityFilter ? "all" : c.slug);
                                setOpenCity(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  cityFilter === c.slug ? "opacity-100" : "opacity-0"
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

              <div className="space-y-1.5 w-full sm:w-48 shrink-0">
                <label className="text-xs font-medium text-muted-foreground ml-1">Event Date</label>
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="h-9 rounded-full text-sm"><SelectValue placeholder="Anytime" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="anytime">Anytime</SelectItem>
                    <SelectItem value="this_week">This week</SelectItem>
                    <SelectItem value="this_month">This month</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 flex-1 min-w-[200px]">
                <label className="text-xs font-medium text-muted-foreground ml-1">Budget Range (₹)</label>
                <div className="flex items-center gap-2">
                  <Input 
                    type="number" placeholder="Min" 
                    value={minBudget} onChange={e => setMinBudget(e.target.value)}
                    className="h-9 rounded-full text-sm"
                  />
                  <span className="text-muted-foreground text-xs">-</span>
                  <Input 
                    type="number" placeholder="Max" 
                    value={maxBudget} onChange={e => setMaxBudget(e.target.value)}
                    className="h-9 rounded-full text-sm"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Listings */}
      <section className="container max-w-6xl py-10 md:py-14">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 9 }).map((_, i) => (
              <WishlistCardSkeleton key={i} />
            ))}
          </div>
        ) : lists.length === 0 ? (
          <div className="text-center py-24">
            <div className="h-20 w-20 rounded-full bg-primary/8 border border-primary/10 grid place-items-center mx-auto mb-6">
              <Sparkles className="h-10 w-10 text-primary/60" strokeWidth={1.25} />
            </div>
            <h2 className="font-display text-2xl text-primary mb-3">
              {activeCityObj ? `No wishlists in ${cityName} yet.` : "No wishlists here yet."}
            </h2>
            <p className="text-muted-foreground mb-8 font-light max-w-sm mx-auto">
              {activeCityObj
                ? `Be the first person in ${cityName} to create a public wishlist!`
                : "Be the first to create a public wishlist for this occasion."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link to="/create">
                <Button className="rounded-xl h-11 px-8 gap-2 bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.2em] uppercase shadow-none">
                  Create a wishlist <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
              {activeCityObj && (
                <Button
                  variant="outline"
                  onClick={() => handleCityChange("all")}
                  className="rounded-xl h-11 px-6 text-[11px] font-semibold tracking-[0.15em] uppercase"
                >
                  Explore all India wishlists
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {lists.map(list => (
              <WishlistCard key={list.slug} list={list} />
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="border-t border-border">
        <div className="container max-w-2xl py-16 text-center">
          <h2 className="font-display text-3xl text-primary mb-3">Have a celebration coming up?</h2>
          <p className="text-muted-foreground font-light mb-8">
            Create your wishlist in minutes and share it with everyone you love.
          </p>
          <Link to="/create">
            <Button className="h-12 px-10 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.24em] uppercase gap-2 shadow-none">
              Create my wishlist <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </section>

      <SiteFooter />
      <BottomNav />
    </div>
  );
}
