import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { VendorCard, type VendorSummary } from "@/components/VendorCard";
import { VendorCardSkeleton } from "@/components/Skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { api } from "@/lib/api";
import { VENDOR_CATEGORIES, VENDOR_CITIES } from "@/lib/vendorCategories";
import { Store, X, Loader2, Search } from "lucide-react";

const LIMIT = 12;

export default function VendorDirectory() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const [category, setCategory] = useState(params.get("category") ?? "all");
  const [city, setCity] = useState(params.get("city") ?? "all");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [sort, setSort] = useState(params.get("sort") ?? "leads");

  const [vendors, setVendors] = useState<VendorSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const buildQuery = useCallback((p: number) => {
    const query = new URLSearchParams();
    if (category !== "all") query.set("category", category);
    if (city !== "all") query.set("city", city);
    if (q.trim()) query.set("q", q.trim());
    query.set("sort", sort);
    query.set("page", String(p));
    query.set("limit", String(LIMIT));
    return query.toString();
  }, [category, city, q, sort]);

  const load = useCallback(async (reset = true) => {
    const p = reset ? 1 : page + 1;
    if (reset) setLoading(true); else setLoadingMore(true);
    try {
      const data = await api.get<any>(`/vendors?${buildQuery(p)}`);
      if (reset) {
        setVendors(data?.vendors ?? []);
        setPage(1);
      } else {
        setVendors(prev => [...prev, ...(data?.vendors ?? [])]);
        setPage(p);
      }
      setTotal(data?.total ?? 0);
    } catch {}
    if (reset) setLoading(false); else setLoadingMore(false);
  }, [buildQuery, page]);

  useEffect(() => {
    load(true);
    // Sync URL params
    const query = new URLSearchParams();
    if (category !== "all") query.set("category", category);
    if (city !== "all") query.set("city", city);
    if (q.trim()) query.set("q", q.trim());
    if (sort !== "leads") query.set("sort", sort);
    setParams(query, { replace: true });
  }, [category, city, q, sort]); // eslint-disable-line

  const clearFilter = (key: "category" | "city") => {
    if (key === "category") setCategory("all");
    if (key === "city") setCity("all");
  };

  const hasMore = vendors.length < total;

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Browse All Vendors"
        description="Search photographers, caterers, decorators and more by category and city across India."
      />
      <SiteHeader />

      {/* Filter bar */}
      <div className="sticky top-[96px] md:top-[112px] z-30 bg-background/95 backdrop-blur border-b border-border">
        <div className="container max-w-6xl py-3 flex flex-wrap gap-3 items-center">
          <Combobox
            options={[
              { value: "all", label: "All Categories" },
              ...VENDOR_CATEGORIES.map(c => ({ value: c.label, label: c.label }))
            ]}
            value={category}
            onValueChange={setCategory}
            placeholder="All Categories"
            searchPlaceholder="Search categories..."
            className="w-48 h-10 text-sm rounded-full bg-background border-input truncate"
          />

          <Combobox
            options={[
              { value: "all", label: "All Cities" },
              ...VENDOR_CITIES.map(c => ({ value: c, label: c }))
            ]}
            value={city}
            onValueChange={setCity}
            placeholder="All Cities"
            searchPlaceholder="Search cities..."
            className="w-40 h-10 text-sm rounded-full bg-background border-input truncate"
          />

          <div className="relative w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Company name..." 
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full h-10 pl-9 pr-4 text-sm rounded-full bg-background border-input"
            />
          </div>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-40 h-10 text-sm rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="leads">Most Requested</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="az">A to Z</SelectItem>
            </SelectContent>
          </Select>

          {/* Active filter chips */}
          {category !== "all" && (
            <button
              onClick={() => clearFilter("category")}
              className="flex items-center gap-1.5 h-9 px-3 bg-primary/10 text-primary text-xs rounded-full hover:bg-primary/20 transition"
            >
              {category} <X className="h-3 w-3" />
            </button>
          )}
          {city !== "all" && (
            <button
              onClick={() => clearFilter("city")}
              className="flex items-center gap-1.5 h-9 px-3 bg-primary/10 text-primary text-xs rounded-full hover:bg-primary/20 transition"
            >
              {city} <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <main className="container max-w-6xl py-10">
        {/* Count */}
        <p className="text-sm text-muted-foreground mb-6">
          {loading ? "Loading..." : `${total} vendor${total !== 1 ? "s" : ""}${category !== "all" ? ` in ${category}` : ""}`}
        </p>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <VendorCardSkeleton key={i} />
            ))}
          </div>
        ) : vendors.length === 0 ? (
          <div className="py-24 text-center">
            <Store className="h-12 w-12 mx-auto mb-4 text-muted-foreground/40" strokeWidth={1.25} />
            <p className="font-display text-xl text-foreground mb-2">No vendors found</p>
            <p className="text-muted-foreground text-sm">Try a different category or city. We add more listings regularly.</p>
            <Button variant="outline" className="mt-6 rounded-full" onClick={() => { setCategory("all"); setCity("all"); }}>
              Clear filters
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {vendors.map(v => <VendorCard key={v.id} vendor={v} />)}
            </div>

            {hasMore && (
              <div className="mt-10 text-center">
                <Button
                  variant="outline"
                  className="rounded-full px-8"
                  onClick={() => load(false)}
                  disabled={loadingMore}
                >
                  {loadingMore ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Load more
                </Button>
              </div>
            )}
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
