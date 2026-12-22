import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { TrendingUp, Gift, Calendar, Award, Sparkles, ArrowRight, BarChart3 } from "lucide-react";

const STATS = [
  {
    value: "14.2",
    label: "Average Wishlist Size",
    subtext: "Items per celebration registry in India",
    icon: Gift,
  },
  {
    value: "₹4,200",
    label: "Average Gift Spend",
    subtext: "Per contributor across major metro cities",
    icon: TrendingUp,
  },
  {
    value: "84%",
    label: "Group Gifting Rate",
    subtext: "For gifts priced above ₹10,000",
    icon: Award,
  },
  {
    value: "Oct - Feb",
    label: "Peak Gifting Season",
    subtext: "Accounts for 62% of annual registry activity",
    icon: Calendar,
  },
];

const TOP_CATEGORIES = [
  { name: "Home Appliances & Kitchenware", share: "34%", growth: "+18% YoY" },
  { name: "Electronics & Smart Devices", share: "26%", growth: "+24% YoY" },
  { name: "Travel & Experience Vouchers", share: "19%", growth: "+42% YoY" },
  { name: "Home Decor & Furnishings", share: "13%", growth: "+12% YoY" },
  { name: "Cash Funds & Honeyfunds", share: "8%", growth: "+35% YoY" },
];

export default function Trends() {
  const trendsSchema = {
    "@context": "https://schema.org",
    "@type": "Report",
    "name": "India Gifting & Registry Trends Report 2026",
    "description": "Annual benchmark data and statistics on consumer gifting habits, average wishlist size, and group gifting behaviors in India.",
    "publisher": {
      "@type": "Organization",
      "name": "Pickabuuu",
      "url": "https://pickabuuu.com"
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="India Gifting Trends Report 2026 - Data & Statistics"
        description="Explore proprietary statistics and benchmarks on gifting behavior in India. Discover average wishlist sizes, top gift categories, and group gifting trends."
        structuredData={trendsSchema}
      />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden text-center py-16 md:py-24">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-4xl relative">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/15 text-accent text-xs font-medium mb-6">
            <BarChart3 className="h-3.5 w-3.5" /> Proprietary Data Report
          </span>
          
          <h1 className="text-primary-foreground leading-tight mb-6">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">India Gifting Trends</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">Annual Benchmark 2026.</span>
          </h1>

          <p className="text-primary-foreground/80 max-w-2xl mx-auto text-base sm:text-lg mb-8">
            An aggregate analysis of wishlist preferences, guest contributions, and category growth across weddings, baby showers, and milestones in India.
          </p>
        </div>
      </section>

      {/* Stat Cards */}
      <section className="container max-w-5xl py-12 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STATS.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="font-display text-3xl md:text-4xl text-primary font-bold mb-1">{stat.value}</p>
                  <h3 className="font-medium text-foreground text-sm mb-1">{stat.label}</h3>
                  <p className="text-xs text-muted-foreground">{stat.subtext}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Answer-First SEO Section */}
      <section className="container max-w-4xl py-8">
        <div className="bg-card border border-border rounded-3xl p-6 md:p-10">
          <h2 className="font-display text-2xl md:text-3xl text-foreground mb-4">
            What are the top gifting trends in India for 2026?
          </h2>
          <p className="text-muted-foreground leading-relaxed text-base">
            In 2026, Indian celebrants are rapidly shifting toward online registries and collaborative group gifting. The average wishlist contains 14 items, with home appliances (34%) and experiences (19%) leading request categories. Over 84% of high-value gifts (priced over ₹10,000) are now group-funded by multiple friends or family members on digital registry platforms like Pickabuuu.
          </p>
        </div>
      </section>

      {/* Categories breakdown */}
      <section className="container max-w-4xl py-12 md:py-16">
        <h2 className="font-display text-2xl md:text-3xl text-foreground text-center mb-8">
          Most Requested Gift Categories
        </h2>
        <div className="space-y-4">
          {TOP_CATEGORIES.map((cat, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-display text-lg text-muted-foreground/60 w-6">0{i+1}</span>
                <span className="font-medium text-foreground">{cat.name}</span>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <span className="font-display font-semibold text-primary">{cat.share} share</span>
                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">{cat.growth}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Methodology Section for Citability */}
      <section className="bg-secondary/40 py-16">
        <div className="container max-w-3xl text-center space-y-4">
          <h2 className="font-display text-xl text-foreground">Data Methodology & Citation</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Data aggregated from anonymized, platform-wide user activity on Pickabuuu across 50+ tier-1 and tier-2 Indian cities during 2025–2026. For media inquiries, quotes, or custom stats, contact press@pickabuuu.com.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-ink py-16 text-center text-primary-foreground">
        <div className="container max-w-2xl">
          <h2 className="font-display text-3xl mb-4">Create Your Own Wishlist Today</h2>
          <p className="text-primary-foreground/80 mb-6">Join thousands of celebrants receiving gifts they love.</p>
          <Link to="/create">
            <Button size="lg" className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90 font-medium px-8">
              Start Free Wishlist
            </Button>
          </Link>
        </div>
      </section>

      {/* White space buffer before footer */}
      <div className="py-6 md:py-8 bg-background" />

      <SiteFooter />
    </div>
  );
}
