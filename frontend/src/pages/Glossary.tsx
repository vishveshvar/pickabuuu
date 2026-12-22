import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { BookOpen, Sparkles, ArrowRight, CheckCircle2, HelpCircle } from "lucide-react";

const DEFINITIONS = [
  {
    id: "gift-registry",
    term: "Gift Registry",
    definition: "A gift registry is a curated online list created by an event host containing desired products, experience vouchers, or cash funds that guests can view and reserve to avoid duplicate presents.",
    elaboration: "Popular for weddings, baby showers, and milestone birthdays, gift registries give guests confidence that their gifts are wanted, while saving hosts from receiving duplicate items or unwanted presents."
  },
  {
    id: "wishlist",
    term: "Wishlist",
    definition: "A wishlist is a digital collection of desired items saved from any store that can be kept private or shared with family and friends for gifting occasions.",
    elaboration: "Unlike store-specific wishlists, universal wishlists like Pickabuuu allow hosts to combine products from Amazon, Flipkart, IKEA, and local boutique stores into one single shareable link."
  },
  {
    id: "cash-gifting-etiquette",
    term: "Cash Gifting Etiquette in India",
    definition: "Cash gifting etiquette in India involves giving monetary gifts (traditionally ending in an auspicious number like ₹501, ₹1001, or ₹2100) or contributing to registry group funds when hosts prefer flexible cash gifts over physical products.",
    elaboration: "Modern Indian registries allow hosts to create dedicated cash funds (e.g., honeymoon funds, house deposit funds) with transparent contribution tracking for guests."
  },
  {
    id: "group-gifting",
    term: "Group Gifting",
    definition: "Group gifting is a collaborative gifting feature where multiple guests contribute smaller individual amounts toward a high-value item on a host's registry.",
    elaboration: "This enables groups of friends, colleagues, or extended family members to pool funds for premium gifts like laptops, furniture, or international trip tickets."
  }
];

export default function Glossary() {
  const definedTermSD = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    "name": "Gift Registry & Celebrations Glossary India",
    "description": "Plain-language definitions and etiquette guides for gift registries, wishlists, and group gifting in India.",
    "definedTerm": DEFINITIONS.map(d => ({
      "@type": "DefinedTerm",
      "name": d.term,
      "description": d.definition,
      "url": `https://pickabuuu.com/gift-registry-guide#${d.id}`
    }))
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Gift Registry & Celebration Guide - Definitions & Etiquette"
        description="Learn what a gift registry is, how universal wishlists work in India, and cash gifting etiquette. Essential explainer guide for weddings, birthdays & baby showers."
        structuredData={definedTermSD}
      />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden text-center py-16 md:py-24">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-4xl relative">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/15 text-accent text-xs font-medium mb-6">
            <BookOpen className="h-3.5 w-3.5" /> Plain-Language Explainer Guide
          </span>
          
          <h1 className="text-primary-foreground leading-tight mb-6">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">Gift Registry Guide</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">&amp; Etiquette.</span>
          </h1>

          <p className="text-primary-foreground/80 max-w-2xl mx-auto text-base sm:text-lg mb-8">
            Clear, authoritative definitions and etiquette advice for gift registries, wishlists, and group gifting in India.
          </p>
        </div>
      </section>

      {/* Definition Cards */}
      <section className="container max-w-4xl py-12 md:py-20 space-y-10">
        {DEFINITIONS.map((def) => (
          <div id={def.id} key={def.id} className="bg-card border border-border rounded-3xl p-6 md:p-10 shadow-sm scroll-mt-24">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                <HelpCircle className="h-5 w-5" />
              </div>
              <h2 className="font-display text-2xl md:text-3xl text-foreground">
                What is {def.term.toLowerCase().startsWith("what is") ? def.term : `a ${def.term}`}?
              </h2>
            </div>

            {/* Answer-first definition block */}
            <div className="bg-secondary/40 border border-border/80 p-5 rounded-2xl mb-4">
              <p className="text-foreground font-medium leading-relaxed text-base">
                {def.definition}
              </p>
            </div>

            <p className="text-muted-foreground leading-relaxed text-sm">
              {def.elaboration}
            </p>
          </div>
        ))}
      </section>

      {/* CTA */}
      <section className="bg-gradient-ink py-16 text-center text-primary-foreground">
        <div className="container max-w-2xl">
          <h2 className="font-display text-3xl mb-4">Ready To Build Your Registry?</h2>
          <p className="text-primary-foreground/80 mb-6">Create a free wishlist in under two minutes.</p>
          <Link to="/create">
            <Button size="lg" className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90 font-medium px-8">
              Start Free Registry
            </Button>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
