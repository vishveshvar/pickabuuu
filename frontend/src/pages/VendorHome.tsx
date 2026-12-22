import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { VendorCard, type VendorSummary } from "@/components/VendorCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { api } from "@/lib/api";
import { VENDOR_CATEGORIES, VENDOR_CITIES } from "@/lib/vendorCategories";
import { FaqAccordion } from "@/components/FaqAccordion";
import { VendorCardSkeleton } from "@/components/Skeletons";
import {
  Building2, Camera, UtensilsCrossed, Flower2, Music2, Sparkles,
  ClipboardList, Gift, Star, Truck, Mail, Shirt, Search, ArrowRight, Store,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  "Venues": Building2,
  "Photography & Video": Camera,
  "Food & Beverage": UtensilsCrossed,
  "Decoration": Flower2,
  "Entertainment": Music2,
  "Beauty & Wellness": Sparkles,
  "Planning & Coordination": ClipboardList,
  "Gifts & Return Gifts": Gift,
  "Ceremony & Rituals": Star,
  "Rentals": Truck,
  "Stationery & Invitations": Mail,
  "Fashion & Styling": Shirt,
};

function SectionLabel({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center gap-5 mb-7">
      <div className="h-px w-14" style={{ background: "hsl(var(--accent)/0.5)" }} />
      <span className="text-[10px] uppercase tracking-[0.38em] text-muted-foreground">{text}</span>
      <div className="h-px w-14" style={{ background: "hsl(var(--accent)/0.5)" }} />
    </div>
  );
}

export default function VendorHome() {
  const navigate = useNavigate();
  const [searchCategory, setSearchCategory] = useState("all");
  const [searchCity, setSearchCity] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [featured, setFeatured] = useState<VendorSummary[]>([]);
  const [topVendors, setTopVendors] = useState<VendorSummary[]>([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const [loadingTop, setLoadingTop] = useState(true);

  useEffect(() => {
    api.get<any>("/vendors/featured")
      .then(d => setFeatured(d ?? []))
      .catch(() => {})
      .finally(() => setLoadingFeatured(false));

    api.get<any>("/vendors?sort=leads&limit=6")
      .then(d => setTopVendors(d?.vendors ?? []))
      .catch(() => {})
      .finally(() => setLoadingTop(false));
  }, []);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchCategory !== "all") params.set("category", searchCategory);
    if (searchCity !== "all") params.set("city", searchCity);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    navigate(`/vendors/all?${params.toString()}`);
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Why should I list my business on Pickabuuu?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Listing your business connects you with thousands of highly-intent users actively planning events and searching for gifts or services."
        }
      },
      {
        "@type": "Question",
        "name": "What types of vendors can join the directory?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "We welcome event planners, gifting brands, photographers, bakers, and any business related to celebrations and gifting."
        }
      },
      {
        "@type": "Question",
        "name": "How do I track my return on investment (ROI)?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Your vendor dashboard provides detailed, real-time analytics on profile views, link clicks, and wishlist additions."
        }
      },
      {
        "@type": "Question",
        "name": "Can I offer exclusive discounts to Pickabuuu users?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, you can feature special promo codes directly on your profile to incentivize buyers and increase conversions."
        }
      },
      {
        "@type": "Question",
        "name": "How long does it take to get my profile approved?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Once you register and complete your profile, our moderation team reviews and approves it within 24 to 48 hours."
        }
      }
    ]
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Event Vendors in India"
        description="Find photographers, caterers, decorators and more for your celebration. Browse verified vendors in your city."
        structuredData={faqSchema}
      />
      <SiteHeader />

      {/* Hero */}
      <section className="relative bg-gradient-ink overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl py-20 md:py-24 text-center relative">

          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>

          <p className="text-[10px] uppercase tracking-[0.38em] text-primary-foreground/50 mb-5">
            Vendor Directory
          </p>

          <h1 className="text-primary-foreground leading-tight mb-5">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">Find the right people</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">for your celebration.</span>
          </h1>

          <p className="text-primary-foreground/60 font-light text-base max-w-lg mx-auto mb-8">
            Photographers, caterers, decorators and more — verified and based in your city.
          </p>

          {/* Search bar */}
          <div className="max-w-2xl mx-auto bg-card/10 backdrop-blur border border-primary-foreground/20 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
            <Combobox
              options={[
                { value: "all", label: "All Categories" },
                ...VENDOR_CATEGORIES.map(c => ({ value: c.label, label: c.label }))
              ]}
              value={searchCategory}
              onValueChange={setSearchCategory}
              placeholder="What are you looking for?"
              searchPlaceholder="Search categories..."
              className="flex-1 bg-card text-foreground border-border h-11 rounded-xl truncate"
            />

            <Combobox
              options={[
                { value: "all", label: "All Cities" },
                ...VENDOR_CITIES.map(c => ({ value: c, label: c }))
              ]}
              value={searchCity}
              onValueChange={setSearchCity}
              placeholder="All Cities"
              searchPlaceholder="Search cities..."
              className="flex-1 sm:w-44 h-11 rounded-xl bg-card text-foreground border-border truncate"
            />

            <Input 
              placeholder="Search by company name..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 sm:w-56 h-11 rounded-xl bg-card text-foreground border-border"
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />

            <Button onClick={handleSearch} className="h-11 px-6 rounded-xl gap-2 bg-accent text-accent-foreground hover:bg-accent/90 font-semibold shrink-0">
              <Search className="h-4 w-4" /> Search
            </Button>
          </div>

          <div className="flex items-center justify-center gap-5 mt-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>

          {/* Vendor self-serve CTA */}
          <div className="mt-8">
            <p className="text-primary-foreground/55 text-sm mb-3 font-light">Are you a vendor?</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild variant="outline"
                className="rounded-xl h-11 px-7 border-primary-foreground/35 bg-transparent text-primary-foreground hover:bg-accent hover:text-accent-foreground hover:border-accent text-[11px] font-semibold tracking-[0.18em] uppercase gap-2 transition-all">
                <Link to="/vendors/register">
                  Register your business <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild variant="outline"
                className="rounded-xl h-11 px-7 border-primary-foreground/35 bg-transparent text-primary-foreground hover:bg-accent hover:text-accent-foreground hover:border-accent text-[11px] font-semibold tracking-[0.18em] uppercase gap-2 transition-all">
                <Link to="/vendor/login">
                  Login <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by category */}
      <section className="container max-w-6xl py-12 md:py-24">
        <div className="text-center mb-8 md:mb-14">
          <SectionLabel text="Browse by category" />
          <h2 className="font-display text-3xl md:text-5xl leading-tight text-foreground">
            What are you{" "}
            <span className="font-accent text-accent" style={{ fontStyle: "italic" }}>looking for?</span>
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 max-w-5xl mx-auto">
          {VENDOR_CATEGORIES.map(({ label }) => {
            const Icon = CATEGORY_ICONS[label] ?? Store;
            return (
              <button
                key={label}
                onClick={() => navigate(`/vendors/all?category=${encodeURIComponent(label)}`)}
                className="group bg-card border border-border rounded-2xl p-4 md:p-8 flex flex-col items-center gap-3 md:gap-5 hover:border-primary/40 hover:bg-primary/[0.04] hover:shadow-card transition-all text-center"
              >
                <Icon className="h-12 w-12 text-primary group-hover:scale-105 transition-transform" strokeWidth={1.25} />
                <span className="font-display text-base md:text-lg text-center text-foreground group-hover:text-primary transition-colors leading-snug">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Handpicked */}
      {(loadingFeatured || featured.length > 0) && (
        <section className="bg-card border-y border-border py-12 md:py-20">
          <div className="container max-w-6xl">
            <SectionLabel text="Handpicked by Pickabuuu" />
            <h2 className="font-display text-3xl md:text-4xl text-center text-primary mb-6 md:mb-12">Vendors we personally recommend.</h2>
            {loadingFeatured ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {[1,2,3].map(i => <VendorCardSkeleton key={i} />)}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {featured.map(v => <VendorCard key={v.id} vendor={v} />)}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Top vendors */}
      <section className="container max-w-6xl py-12 md:py-20">
        <SectionLabel text="Most requested" />
        <h2 className="font-display text-3xl md:text-4xl text-center text-primary mb-6 md:mb-12">Vendors people love.</h2>
        {loadingTop ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {[1,2,3,4,5,6].map(i => <VendorCardSkeleton key={i} />)}
          </div>
        ) : topVendors.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {topVendors.map(v => <VendorCard key={v.id} vendor={v} />)}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <Store className="h-10 w-10 mx-auto mb-4 text-muted-foreground/40" strokeWidth={1.25} />
            <p>Vendors are being added. Check back soon.</p>
          </div>
        )}
      </section>

      {/* View all strip */}
      <section className="border-y border-border bg-secondary/30 py-12">
        <div className="container max-w-6xl text-center">
          <p className="text-muted-foreground mb-4 font-light">Browse the full directory</p>
          <Button onClick={() => navigate("/vendors/all")} className="rounded-full px-8 h-12 gap-2">
            View All Vendors <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* Register CTA */}
      <section className="bg-gradient-ink py-12 md:py-20 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl text-center relative">
          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-14" style={{ background: "hsl(var(--accent)/0.4)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-14" style={{ background: "hsl(var(--accent)/0.4)" }} />
          </div>
          <h2 className="font-display text-3xl md:text-4xl text-primary-foreground mb-3">List your business on Pickabuuu.</h2>
          <p className="text-primary-foreground/60 mb-8 font-light max-w-md mx-auto">Reach people actively planning events in your city. It's free to list.</p>
          <div className="flex flex-col items-center justify-center gap-3">
            <Button asChild variant="outline"
              className="rounded-xl h-11 px-8 border-primary-foreground/35 bg-transparent text-primary-foreground hover:bg-accent hover:text-accent-foreground hover:border-accent text-[11px] font-semibold tracking-[0.18em] uppercase gap-2 transition-all"
            >
              <Link to="/vendors/register">
                Register your business <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild variant="outline"
              className="rounded-xl h-11 px-8 border-primary-foreground/35 bg-transparent text-primary-foreground hover:bg-accent hover:text-accent-foreground hover:border-accent text-[11px] font-semibold tracking-[0.18em] uppercase gap-2 transition-all">
              <Link to="/vendor/login">
                Login to Dashboard <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-16 md:py-24 bg-muted/30">
        <div className="container max-w-3xl">
          <h2 className="font-display text-3xl md:text-4xl text-primary mb-8 text-center">Vendor FAQs</h2>
          <FaqAccordion items={[
            {
              q: "Why should I list my business on Pickabuuu?",
              a: "Listing your business connects you with thousands of highly-intent users actively planning events and searching for gifts or services."
            },
            {
              q: "What types of vendors can join the directory?",
              a: "We welcome event planners, gifting brands, photographers, bakers, and any business related to celebrations and gifting."
            },
            {
              q: "How do I track my return on investment (ROI)?",
              a: "Your vendor dashboard provides detailed, real-time analytics on profile views, link clicks, and wishlist additions."
            },
            {
              q: "Can I offer exclusive discounts to Pickabuuu users?",
              a: "Yes, you can feature special promo codes directly on your profile to incentivize buyers and increase conversions."
            },
            {
              q: "How long does it take to get my profile approved?",
              a: "Once you register and complete your profile, our moderation team reviews and approves it within 24 to 48 hours."
            }
          ]} />
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
