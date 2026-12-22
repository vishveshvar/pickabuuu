import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const PARAGRAPHS = [
  "Someone we know got three identical gifts at their birthday.",
  "Three. The same one. From three different people who all guessed.",
  "That is not a gifting problem. That is a communication problem. And it has a simple fix.",
  "We built Pickabuuu because India celebrates more than anyone — and deserves a better way to gift.",
  "Birthdays, weddings, baby showers, housewarmings, namings, Diwali, graduations. The calendar never stops. Neither does the generosity. But generosity without direction ends up in the back of a wardrobe with the tags still on.",
  "The Western registries exist. They work for one occasion, in one country, for one kind of shopping.",
  "India needed something different. WhatsApp-first. Every occasion. Any product from anywhere on the internet. Private by default. Built for the way we actually celebrate.",
  "So we built it.",
  "Pickabuuu lets you create a wishlist for any event, share it with one link, and receive exactly what you wanted — while your gifters finally feel confident they got it right.",
  "Everybody wins. The way it should have always worked.",
];

export default function About() {
  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Our Story"
        description="We built Pickabuuu because gifting in India deserved a better way. No more awkward Amazon links or duplicate toasters."
      />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl py-12 md:py-24 text-center relative">

          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>

          <p className="text-[10px] uppercase tracking-[0.38em] text-primary-foreground/50 mb-6">
            Pickabuuu · Origin
          </p>

          <h1 className="text-primary-foreground leading-tight mb-8">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">Our</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">Story.</span>
          </h1>

          <div className="flex items-center justify-center gap-5">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>

        </div>
      </section>

      {/* Story body */}
      <section className="container max-w-2xl py-12 md:py-24 text-center">
        <div className="space-y-7">
          {PARAGRAPHS.map((para, i) => (
            <p
              key={i}
              className={
                i === 0
                  ? "font-display text-2xl md:text-3xl text-primary leading-snug"
                  : i === 1
                  ? "font-display text-xl text-primary/80 leading-snug"
                  : i === 7
                  ? "font-display text-2xl text-primary italic"
                  : i === 9
                  ? "text-base text-foreground font-medium leading-relaxed"
                  : "text-[15px] md:text-base text-foreground/75 leading-relaxed font-light"
              }
            >
              {para}
            </p>
          ))}
        </div>

        {/* Closing statement */}
        <div className="mt-16 pt-10 border-t border-border">
          <div className="flex items-center gap-5 mb-8">
            <div className="h-px flex-1" style={{ background: "hsl(var(--accent)/0.4)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px flex-1" style={{ background: "hsl(var(--accent)/0.4)" }} />
          </div>
          <p className="text-[10px] uppercase tracking-[0.38em] text-muted-foreground mb-4 text-center">
            Built in India · For every celebration you'll ever have
          </p>
          <p className="font-display text-2xl md:text-3xl text-primary text-center leading-snug">
            Create a wishlist. Share it. Receive exactly what you love.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border">
        <div className="container max-w-2xl py-16 text-center">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/auth?mode=signup">
              <Button className="h-12 px-10 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.24em] uppercase gap-2 shadow-none">
                Create a wishlist <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link to="/pricing">
              <Button variant="outline" className="h-12 px-10 rounded-xl text-[11px] font-semibold tracking-[0.24em] uppercase">
                See pricing
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
