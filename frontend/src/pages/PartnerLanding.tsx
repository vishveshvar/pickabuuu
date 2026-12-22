import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { ExternalLink, Sparkles, ShoppingBag } from "lucide-react";

interface AffiliateProduct {
  id: string;
  title: string;
  description: string;
  image_url: string;
  affiliate_url: string;
  price: string;
  currency: string;
}

export default function PartnerLanding() {
  const { platform } = useParams();
  const [products, setProducts] = useState<AffiliateProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!platform) return;
    setLoading(true);
    api.get<AffiliateProduct[]>(`/discover/brands/${platform}`)
      .then(d => setProducts(d))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [platform]);

  const platformName = platform ? platform.charAt(0).toUpperCase() + platform.slice(1) : "Partner";

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="container max-w-6xl py-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-64 bg-secondary rounded-2xl animate-pulse" />
            ))}
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Seo 
        title={`${platformName} x Pickabuuu Partner Store`}
        description={`Discover curated gift ideas and affiliate products from ${platformName} on Pickabuuu.`}
        canonical={`https://pickabuuu.com/brands/${platform}`}
      />
      <SiteHeader />

      <section className="bg-gradient-ink relative overflow-hidden py-16 md:py-24 text-center">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl relative">
          <div className="h-16 w-16 rounded-full bg-primary-foreground/10 border border-primary-foreground/15 grid place-items-center mx-auto mb-6">
            <ShoppingBag className="h-8 w-8 text-accent" />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-primary-foreground mb-4 tracking-tight">
            {platformName} <span className="opacity-60">x</span> Pickabuuu
          </h1>
          <p className="text-primary-foreground/80 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
            Curated gift inspiration from {platformName}. Perfect for your next occasion.
          </p>
        </div>
      </section>

      <main className="flex-1 container max-w-7xl py-12">
        {products.length === 0 ? (
          <div className="text-center py-24">
            <Sparkles className="h-12 w-12 text-primary/30 mx-auto mb-4" />
            <h2 className="text-2xl font-display text-primary mb-2">No products found</h2>
            <p className="text-muted-foreground">Check back later for new curated items from {platformName}.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map(p => (
              <a 
                key={p.id}
                href={p.affiliate_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/40 hover:shadow-card hover:-translate-y-0.5 transition-all duration-240 flex flex-col"
              >
                <div className="relative aspect-square bg-white grid place-items-center p-4">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.title} className="w-full h-full object-contain group-hover:scale-105 transition-transform" />
                  ) : (
                    <ShoppingBag className="h-12 w-12 text-secondary" />
                  )}
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="font-display text-base text-primary line-clamp-2 mb-1 group-hover:text-primary transition-colors">{p.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{p.description}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="font-semibold text-sm">{p.currency} {p.price}</span>
                    <Button size="sm" variant="outline" className="h-8 px-3 rounded-full text-xs">
                      View <ExternalLink className="ml-1.5 h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
