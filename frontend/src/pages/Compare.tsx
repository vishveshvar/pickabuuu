import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Check, X, Sparkles, ArrowRight, ShieldCheck, HelpCircle } from "lucide-react";

const COMPARISON_ROWS = [
  {
    feature: "Multi-Store Item Support",
    pickabuuu: "Any Store (Amazon, Flipkart, IKEA, Nykaa, etc.)",
    amazon: "Amazon India Items Only",
    cashEnvelope: "N/A (Cash only)",
    traditional: "Single Store Catalog Only"
  },
  {
    feature: "Real-Time Duplicate Prevention",
    pickabuuu: "Yes — Real-time reservation locks",
    amazon: "Partial (Only within Amazon)",
    cashEnvelope: "No — Duplicate items common",
    traditional: "Yes (Within single store)"
  },
  {
    feature: "Group Gifting (Cost Splitting)",
    pickabuuu: "Yes — Friends split high-value items",
    amazon: "Limited",
    cashEnvelope: "No",
    traditional: "No"
  },
  {
    feature: "WhatsApp & Instant Social Sharing",
    pickabuuu: "Yes — Built for WhatsApp-first sharing",
    amazon: "Basic Link Share",
    cashEnvelope: "Manual",
    traditional: "Email Only"
  },
  {
    feature: "Custom Cash Funds & Experiences",
    pickabuuu: "Yes — Honeymoon, Travel, House funds",
    amazon: "Amazon Gift Cards Only",
    cashEnvelope: "Yes",
    traditional: "No"
  },
  {
    feature: "Passcode & Privacy Controls",
    pickabuuu: "Yes — Public, Unlisted, or Passcode",
    amazon: "Public or Private",
    cashEnvelope: "N/A",
    traditional: "Store Limited"
  }
];

export default function Compare() {
  const compareSD = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "Pickabuuu vs Amazon Wishlist vs Cash Envelopes - Gifting Comparison",
    "description": "Fair, honest comparison of Pickabuuu gift registry against Amazon wishlists, cash envelopes, and traditional single-store registries in India.",
    "url": "https://pickabuuu.com/compare"
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Pickabuuu vs Amazon Wishlist & Alternatives - Honest Comparison"
        description="Compare Pickabuuu gift registry against Amazon wishlists, cash envelopes, and traditional registries. Discover multi-store adding, group gifting, and zero duplicate gifts."
        structuredData={compareSD}
      />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden text-center py-16 md:py-24">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-4xl relative">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/15 text-accent text-xs font-medium mb-6">
            <Sparkles className="h-3.5 w-3.5" /> Honest Gifting Comparison
          </span>
          
          <h1 className="text-primary-foreground leading-tight mb-6">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">Pickabuuu vs</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">The Alternatives.</span>
          </h1>

          <p className="text-primary-foreground/80 max-w-2xl mx-auto text-base sm:text-lg mb-8">
            How does Pickabuuu stack up against Amazon Wishlists, cash envelopes, and traditional store registries in India?
          </p>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="container max-w-6xl py-12 md:py-20">
        <div className="overflow-x-auto border border-border rounded-3xl bg-card shadow-sm">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="p-5 font-display text-base text-foreground w-1/4">Feature</th>
                <th className="p-5 font-display text-base text-primary w-1/4 bg-primary/10">✨ Pickabuuu</th>
                <th className="p-5 font-display text-base text-foreground w-1/4">Amazon Wishlist</th>
                <th className="p-5 font-display text-base text-foreground w-1/4">Traditional Envelopes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {COMPARISON_ROWS.map((row, idx) => (
                <tr key={idx} className="hover:bg-secondary/20 transition-colors">
                  <td className="p-5 font-medium text-foreground">{row.feature}</td>
                  <td className="p-5 bg-primary/5 font-semibold text-foreground">{row.pickabuuu}</td>
                  <td className="p-5 text-muted-foreground">{row.amazon}</td>
                  <td className="p-5 text-muted-foreground">{row.cashEnvelope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Answer-first SEO Section */}
      <section className="container max-w-4xl py-8">
        <div className="bg-card border border-border rounded-3xl p-6 md:p-10">
          <h2 className="font-display text-2xl md:text-3xl text-foreground mb-4">
            Should you use Pickabuuu or an Amazon Wishlist in India?
          </h2>
          <p className="text-muted-foreground leading-relaxed text-base">
            Use Pickabuuu if you want a universal gift registry that allows products from multiple Indian e-commerce stores (Amazon, Flipkart, IKEA, Myntra), custom cash funds, and WhatsApp group gifting with zero duplicate gifts. If all your requested items come exclusively from Amazon, an Amazon wishlist is a simpler choice.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-ink py-16 text-center text-primary-foreground">
        <div className="container max-w-2xl">
          <h2 className="font-display text-3xl mb-4">Try Pickabuuu For Free Today</h2>
          <p className="text-primary-foreground/80 mb-6">Create a multi-store registry in under 2 minutes.</p>
          <Link to="/create">
            <Button size="lg" className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90 font-medium px-8">
              Create Your Free Registry
            </Button>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
