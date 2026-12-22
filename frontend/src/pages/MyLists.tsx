import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getEventLabel, publicOrigin } from "@/lib/constants";
import { getEventBanner, resolveCoverUrl } from "@/lib/eventBanners";
import { shareOrCopy } from "@/lib/share";
import { Plus, Calendar, ArrowRight, Sparkles, Share2, Lock, Globe, EyeOff, Gift } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Wishlist {
  id: string; slug: string; event_type: string; event_name: string | null;
  event_type_custom: string | null;
  event_date: string; closing_date: string; status: string;
  visibility?: "public" | "unlisted" | "private";
  cover_image_url?: string | null; hero_image_url?: string | null;
  items_count?: number; fulfilled_count?: number; committed_count?: number; views_count?: number;
}

export default function MyLists() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [lists, setLists] = useState<Wishlist[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => { if (!loading && !user) navigate("/auth"); }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const data = await api.get<Wishlist[]>("/wishlists");
        setLists(data ?? []);
      } catch { /* ignore */ }
      setFetching(false);
    })();
  }, [user]);

  const daysUntil = (d: string) => Math.ceil((new Date(d).getTime() - Date.now()) / 86_400_000);

  // Share the public wishlist link (native share sheet, or copy as fallback).
  const shareList = async (l: Wishlist) => {
    const url = `${publicOrigin()}/w/${l.slug}`;
    const title = l.event_name || l.event_type_custom || getEventLabel(l.event_type)?.label || "My Pickabuuu wishlist";
    const text = `Check out my wishlist "${title}" on Pickabuuu — pick a gift you'd love to give:`;
    await shareOrCopy({ url, title, text, copyText: `${text} ${url}` });
  };

  return (
    <div className="min-h-screen bg-background pb-nav md:pb-0">
      <Seo title="My Wishlists" noindex />
      <SiteHeader />
      <main className="container max-w-5xl py-6 md:py-10 space-y-6">

        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-display text-3xl md:text-4xl">My wishlists</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {lists.length} {lists.length === 1 ? "list" : "lists"} in total
            </p>
          </div>
          <Link to="/create">
            <Button className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5">
              <Plus className="h-4 w-4" /> New wishlist
            </Button>
          </Link>
        </div>

        {fetching ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-3xl" />)}
          </div>
        ) : lists.length === 0 ? (
          <div className="border border-dashed border-border rounded-3xl p-12 sm:p-16 text-center bg-card">
            <Sparkles className="h-9 w-9 text-primary mx-auto mb-4" strokeWidth={1.5} />
            <h3 className="font-display text-xl mb-2">No wishlists yet</h3>
            <p className="text-muted-foreground mb-5">Create your first wishlist for any occasion.</p>
            <Button onClick={() => navigate("/create")} className="rounded-full bg-foreground text-background hover:bg-foreground/90">
              <Plus className="mr-1 h-4 w-4" /> Create a wishlist
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {lists.map(l => {
              const ev = getEventLabel(l.event_type);
              const Icon = ev?.icon || Gift;
              const days = daysUntil(l.event_date);
              const items = l.items_count ?? 0;
              const fulfilled = l.fulfilled_count ?? 0;
              const progress = items > 0 ? Math.round((fulfilled / items) * 100) : 0;
              const isActive = l.status === "active" || l.status === "closing";
              const bannerUrl = resolveCoverUrl(l.cover_image_url || l.hero_image_url, l.event_type);

              return (
                <div key={l.id} 
                  onClick={() => navigate(`/dashboard/list/${l.id}`)}
                  className="bg-card border border-border rounded-3xl overflow-hidden hover:shadow-card hover:border-primary/30 transition-all group cursor-pointer flex flex-col justify-between h-full">
                  
                  {/* Wrap top area so image doesn't bleed into the footer */}
                  <div className="relative flex-1 flex flex-col justify-between overflow-hidden">
                    {/* Event cover backdrop on the right */}
                  {bannerUrl && (
                    <>
                      <img
                        src={bannerUrl}
                        alt="List cover"
                        className="absolute right-0 top-0 h-full w-[65%] sm:w-[75%] object-cover object-center pointer-events-none select-none opacity-100 group-hover:scale-105 transition-all duration-300"
                        style={{ WebkitMaskImage: "linear-gradient(to left, black 50%, transparent 100%)", maskImage: "linear-gradient(to left, black 50%, transparent 100%)" }}
                      />
                      {/* Gradient overlay for text legibility */}
                      <div 
                        className="absolute inset-0 pointer-events-none" 
                        style={{ background: "linear-gradient(to right, hsl(var(--card)) 30%, hsl(var(--card) / 0.6) 45%, transparent 70%)" }} 
                      />
                    </>
                  )}

                  <div className="relative z-10 flex flex-col justify-between flex-1">
                    <div>
                      <div className="p-5 flex gap-4">
                        <div className="h-12 w-12 rounded-xl flex-shrink-0 grid place-items-center bg-secondary border border-border/40 shadow-xs">
                          {Icon && <Icon className="h-5 w-5 text-primary" strokeWidth={1.5} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-display text-lg leading-tight truncate flex-1 group-hover:text-primary transition">
                              {l.event_name || l.event_type_custom || ev?.label}
                            </h3>

                            {l.visibility && (
                              <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-accent text-accent-foreground flex items-center gap-1 shrink-0 shadow-sm">
                                {l.visibility === "private" && <><Lock className="h-3 w-3" /> Private</>}
                                {l.visibility === "public" && <><Globe className="h-3 w-3" /> Public</>}
                                {l.visibility === "unlisted" && <><EyeOff className="h-3 w-3" /> Unlisted</>}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            <span>{days > 0 ? `In ${days} days` : days === 0 ? "Today" : `${Math.abs(days)}d ago`}</span>
                            <span>·</span>
                            <span>{fulfilled}/{items} gifted</span>
                          </div>
                        </div>
                      </div>

                      {/* Progress bar (always rendered for uniform height across all cards) */}
                      <div className="px-5 pt-5 pb-4">
                        <div className="h-1.5 rounded-full overflow-hidden bg-secondary">
                          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                    </div>

                    </div>
                  </div>

                  {/* View list link (Footer) */}
                  <div className="relative z-10 px-5 py-3 border-t border-border mt-0 flex items-center justify-between gap-3 bg-card">
                      <Link to={`/dashboard/list/${l.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1.5">
                        View list <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <button onClick={(e) => { e.stopPropagation(); shareList(l); }}
                        className="text-sm font-medium text-muted-foreground hover:text-primary inline-flex items-center gap-1.5">
                        <Share2 className="h-3.5 w-3.5" /> Share
                      </button>
                    </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
