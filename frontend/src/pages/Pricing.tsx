import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Check, Sparkles, Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CREDIT_PLANS } from "@/lib/constants";
import { FaqAccordion } from "@/components/FaqAccordion";

export default function Pricing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [purchasing, setPurchasing] = useState<string | null>(null);

  const purchase = async (plan: typeof CREDIT_PLANS[0]) => {
    if (!user) { navigate("/auth"); return; }
    if (plan.id === "free") return;
    setPurchasing(plan.id);
    await new Promise(r => setTimeout(r, 600));
    setPurchasing(null);
    toast.info("Payment gateway coming soon. Credits will be added automatically after payment.");
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Is Pickabuuu really free for event hosts?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, absolutely! Anyone can create, manage, and share their wishlists completely free of charge."
        }
      },
      {
        "@type": "Question",
        "name": "How do vendors pay to be listed?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Vendors can subscribe to our premium directory listings for a flat, transparent monthly or annual fee."
        }
      },
      {
        "@type": "Question",
        "name": "Are there any hidden transaction fees?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "No. When guests buy gifts from external websites, the transaction happens directly there. We don't take a cut."
        }
      },
      {
        "@type": "Question",
        "name": "Can I upgrade my personal wishlist to a premium tier?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Currently, all wishlist features are completely free. Premium features and pricing apply exclusively to our vendor partners."
        }
      },
      {
        "@type": "Question",
        "name": "How can I cancel my vendor subscription?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Vendors can cancel their subscription at any time directly from their dashboard settings without any penalty fees."
        }
      }
    ]
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Seo
        title="Pricing"
        description="Simple, honest pricing. Get more wishlists with a one-time credit pack or go unlimited for a year."
        structuredData={faqSchema}
      />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl py-20 md:py-24 text-center relative">

          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>

          <p className="text-[10px] uppercase tracking-[0.38em] text-primary-foreground/50 mb-5">
            Pickabuuu · Pricing
          </p>

          <h1 className="text-primary-foreground leading-tight mb-5">
            <span className="font-display text-4xl sm:text-5xl md:text-6xl block">Simple, honest</span>
            <span className="font-accent italic text-accent text-4xl sm:text-5xl md:text-6xl">pricing.</span>
          </h1>

          <p className="text-primary-foreground/60 font-light text-base max-w-md mx-auto mb-2">
            Pay once. Credits never expire. Start free — no card required.
          </p>

          <div className="flex items-center justify-center gap-5 mt-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="container max-w-5xl py-14 md:py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CREDIT_PLANS.map((p) => (
            <div
              key={p.id}
              className={cn(
                "relative flex flex-col rounded-2xl p-6 border-2 transition-all",
                p.highlight
                  ? "border-primary bg-primary/5 shadow-pop"
                  : "border-border bg-card hover:border-primary/30 hover:shadow-card"
              )}
            >
              {p.highlight && (
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.3em] text-primary font-semibold mb-3">
                  <Sparkles className="h-3 w-3" /> Most popular
                </div>
              )}

              <h2 className="font-display text-2xl text-primary mb-1">{p.name}</h2>
              <p className="text-xs text-muted-foreground mb-4 font-light">{p.tagline}</p>

              <div className="mb-5">
                {p.price === 0 ? (
                  <span className="font-display text-4xl text-foreground">Free</span>
                ) : (
                  <div className="flex items-end gap-1">
                    <span className="font-display text-4xl text-foreground">
                      ₹{p.price.toLocaleString("en-IN")}
                    </span>
                    {p.duration_days && (
                      <span className="text-sm text-muted-foreground mb-1">/yr</span>
                    )}
                  </div>
                )}
              </div>

              <ul className="space-y-2 flex-1 mb-6">
                {p.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="text-foreground/80">{f}</span>
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => purchase(p)}
                disabled={purchasing === p.id || p.id === "free"}
                className={cn(
                  "w-full rounded-full h-11 shadow-none text-[11px] font-semibold tracking-[0.14em] uppercase",
                  p.highlight
                    ? "bg-accent text-accent-foreground hover:bg-accent/90"
                    : p.id === "free"
                    ? "bg-secondary text-muted-foreground cursor-default"
                    : "bg-foreground text-background hover:bg-foreground/90"
                )}
                variant="default"
              >
                {purchasing === p.id
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : p.id === "free"
                  ? "Included on signup"
                  : "Buy now"}
              </Button>
            </div>
          ))}
        </div>

        {/* Earn credits free */}
        <div className="mt-10 border border-border rounded-2xl bg-card p-6 md:p-8 max-w-2xl mx-auto">
          <p className="text-[10px] uppercase tracking-[0.3em] text-primary mb-5 font-semibold">Earn credits free</p>
          <div className="space-y-4 text-sm text-muted-foreground">
            <div className="flex items-start gap-3">
              <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <span>
                <span className="text-foreground font-medium">Refer a friend.</span>{" "}
                When someone you refer signs up and creates their first wishlist, you get 1 free credit.
              </span>
            </div>
            <div className="flex items-start gap-3">
              <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <span>
                <span className="text-foreground font-medium">Complete 3 wishlists.</span>{" "}
                Mark all items on 3 past wishlists as received or not received, and earn 1 free credit.
              </span>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8">
          Payments are processed securely.{" "}
          By purchasing you agree to our{" "}
          <Link to="/terms" className="underline hover:text-foreground transition-colors">Terms</Link>{" "}
          and{" "}
          <Link to="/privacy" className="underline hover:text-foreground transition-colors">Privacy Policy</Link>.
        </p>
      </section>

      {/* ── FAQ ── */}
      <section className="border-t border-border bg-muted/30">
        <div className="container max-w-3xl py-16">
          <h2 className="font-display text-3xl text-primary mb-8 text-center">Frequently Asked Questions</h2>
          <FaqAccordion items={[
            {
              q: "Is Pickabuuu really free for event hosts?",
              a: "Yes, absolutely! Anyone can create, manage, and share their wishlists completely free of charge."
            },
            {
              q: "How do vendors pay to be listed?",
              a: "Vendors can subscribe to our premium directory listings for a flat, transparent monthly or annual fee."
            },
            {
              q: "Are there any hidden transaction fees?",
              a: "No. When guests buy gifts from external websites, the transaction happens directly there. We don't take a cut."
            },
            {
              q: "Can I upgrade my personal wishlist to a premium tier?",
              a: "Currently, all wishlist features are completely free. Premium features and pricing apply exclusively to our vendor partners."
            },
            {
              q: "How can I cancel my vendor subscription?",
              a: "Vendors can cancel their subscription at any time directly from their dashboard settings without any penalty fees."
            }
          ]} />
        </div>
      </section>

      {/* CTA */}
      {!user && (
        <section className="border-t border-border">
          <div className="container max-w-2xl py-16 text-center">
            <h2 className="font-display text-3xl text-primary mb-3">Start free today.</h2>
            <p className="text-muted-foreground font-light mb-8">
              Sign up and get 3 free credits — no card needed.
            </p>
            <Link to="/auth?mode=signup">
              <Button className="h-12 px-10 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.24em] uppercase gap-2 shadow-none">
                Create a wishlist <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  );
}
