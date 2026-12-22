import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, Gift, Share2, Heart, CheckCircle2, ShieldCheck } from "lucide-react";
import { FaqAccordion } from "@/components/FaqAccordion";

const STEPS = [
  {
    step: "01",
    title: "Choose Your Occasion & Create Registry",
    subtitle: "Wedding, Birthday, Baby Shower, Housewarming & more",
    description: "Start by selecting your event type and date. Give your wishlist a title and personalized message for your family and friends.",
    icon: Gift,
  },
  {
    step: "02",
    title: "Add Items From Any Online Store",
    subtitle: "Amazon, Flipkart, Myntra, IKEA, or custom gifts",
    description: "Paste any URL or add custom gift items, group gifts for high-value items, or cash funds. Organize by priority so guests know what you need most.",
    icon: Sparkles,
  },
  {
    step: "03",
    title: "Share Seamlessly via WhatsApp or Link",
    subtitle: "One-click sharing with privacy controls",
    description: "Share your private or public wishlist link directly with guests on WhatsApp, social media, or event invitations with optional passcode protection.",
    icon: Share2,
  },
  {
    step: "04",
    title: "Receive Exactly What You Want",
    subtitle: "Zero duplicate gifts, 100% satisfaction",
    description: "Guests reserve or fund items in real time. Items marked as gifted won't be bought twice, avoiding awkward returns or duplicate presents.",
    icon: Heart,
  },
];

const FAQS = [
  {
    q: "How do I make a gift registry on Pickabuuu?",
    a: "To make a gift registry on Pickabuuu, click 'Create Wishlist', select your occasion (wedding, birthday, baby shower), add product links from any website, and share your unique wishlist link with friends via WhatsApp."
  },
  {
    q: "Is Pickabuuu completely free to use?",
    a: "Yes, Pickabuuu is 100% free for both hosts creating wishlists and guests reserving gifts. There are no hidden fees or charges."
  },
  {
    q: "Can I add products from multiple websites?",
    a: "Absolutely! You can add products from Amazon, Flipkart, Myntra, IKEA, Nykaa, or any online store into a single unified wishlist."
  },
  {
    q: "How does Pickabuuu prevent duplicate gifts?",
    a: "When a guest reserves or claims a gift from your registry, it is immediately marked as reserved in real-time so other guests cannot buy the same item twice."
  }
];

export default function HowItWorks() {
  const howToSchema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": "How to Create a Gift Registry on Pickabuuu",
    "description": "A step-by-step guide to creating, adding items, sharing, and receiving gifts for any occasion in India without duplicates.",
    "totalTime": "PT5M",
    "step": STEPS.map((s, index) => ({
      "@type": "HowToStep",
      "position": index + 1,
      "name": s.title,
      "itemListElement": [
        {
          "@type": "HowToDirection",
          "during": s.subtitle,
          "text": s.description
        }
      ]
    }))
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="How It Works - Create a Free Gift Registry in Minutes"
        description="Learn how to make an online gift registry in India. Add items from Amazon, Flipkart, or any store, share via WhatsApp, and prevent duplicate gifts effortlessly."
        structuredData={howToSchema}
      />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden text-center py-16 md:py-24">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-4xl relative">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/15 text-accent text-xs font-medium mb-6">
            <Sparkles className="h-3.5 w-3.5" /> Simple 4-Step Guide
          </span>
          
          <h1 className="text-primary-foreground leading-tight mb-6">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">How To Create A</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">Gift Registry.</span>
          </h1>

          <p className="text-primary-foreground/80 max-w-2xl mx-auto text-base sm:text-lg mb-8">
            Pickabuuu helps you curate gifts you actually love, share them with friends on WhatsApp, and eliminate duplicate presents forever.
          </p>

          <Link to="/create">
            <Button size="lg" className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90 font-medium gap-2 px-8">
              Create Your Free Registry <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Answer-first SEO Section */}
      <section className="container max-w-4xl py-12 border-b border-border/60">
        <div className="bg-card border border-border rounded-3xl p-6 md:p-10 shadow-sm">
          <h2 className="font-display text-2xl md:text-3xl text-foreground mb-4">
            How do I make a gift registry in India?
          </h2>
          <p className="text-muted-foreground leading-relaxed text-base">
            Making a gift registry in India takes less than two minutes on Pickabuuu. Simply choose your celebration occasion (like a wedding, birthday, or baby shower), add links to your desired products from any store, and share your private or public wishlist link with guests via WhatsApp. Guests can view and reserve items in real-time, preventing duplicate gifts.
          </p>
        </div>
      </section>

      {/* Steps Grid */}
      <section className="container max-w-5xl py-16 md:py-24">
        <div className="text-center mb-12">
          <p className="text-xs uppercase tracking-widest text-primary font-semibold mb-2">Step By Step</p>
          <h2 className="font-display text-3xl md:text-4xl text-foreground">The Pickabuuu Journey</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.step} className="bg-card border border-border rounded-3xl p-8 relative flex flex-col justify-between group hover:border-primary/30 transition-all hover:shadow-card">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary grid place-items-center">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="font-display text-3xl text-muted-foreground/30 font-bold">{step.step}</span>
                  </div>

                  <h3 className="font-display text-xl text-foreground mb-1 group-hover:text-primary transition-colors">
                    {step.title}
                  </h3>
                  <p className="text-xs font-semibold text-accent mb-3">{step.subtitle}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Benefits checklist */}
      <section className="bg-secondary/40 py-16">
        <div className="container max-w-4xl text-center space-y-8">
          <h2 className="font-display text-2xl md:text-3xl text-foreground">Why Hosts Love Pickabuuu</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
            <div className="bg-card p-6 rounded-2xl border border-border/80">
              <CheckCircle2 className="h-6 w-6 text-accent mb-3" />
              <h3 className="font-medium text-foreground mb-1">100% Free</h3>
              <p className="text-xs text-muted-foreground">No transaction fees, hidden costs, or premium paywalls.</p>
            </div>
            <div className="bg-card p-6 rounded-2xl border border-border/80">
              <ShieldCheck className="h-6 w-6 text-accent mb-3" />
              <h3 className="font-medium text-foreground mb-1">Privacy Controlled</h3>
              <p className="text-xs text-muted-foreground">Passcode protection & unlisted sharing options available.</p>
            </div>
            <div className="bg-card p-6 rounded-2xl border border-border/80">
              <Sparkles className="h-6 w-6 text-accent mb-3" />
              <h3 className="font-medium text-foreground mb-1">Group Gifting</h3>
              <p className="text-xs text-muted-foreground">Friends can split the cost of high-value gifts easily.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="container max-w-4xl py-16 md:py-24">
        <h2 className="font-display text-2xl md:text-3xl text-foreground text-center mb-8">
          Frequently Asked Questions About Gift Registries
        </h2>
        <FaqAccordion items={FAQS} />
      </section>

      {/* CTA */}
      <section className="bg-gradient-ink py-16 text-center text-primary-foreground">
        <div className="container max-w-2xl">
          <h2 className="font-display text-3xl md:text-4xl mb-4">Ready To Build Your Wishlist?</h2>
          <p className="text-primary-foreground/80 mb-8">Start your free registry in under two minutes.</p>
          <Link to="/create">
            <Button size="lg" className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90 font-medium px-8">
              Get Started Now
            </Button>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
