import { useEffect, useState, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { FaqAccordion } from "@/components/FaqAccordion";
import { api } from "@/lib/api";
import { resolveCoverUrl, getEventBanner } from "@/lib/eventBanners";
import {
  Sparkles, ArrowRight, Gift, ShieldCheck, Lock, Coins,
  Calendar, CheckCircle2
} from "lucide-react";

interface OccasionData {
  badge: string;
  heading1: string;
  heading2: string;
  description: string;
  explainerQuestion: string;
  explainerAnswer: string;
  giftIdeas: { name: string; category: string; price: string }[];
  faqs: { q: string; a: string }[];
}

const OCCASIONS_DATA: Record<string, OccasionData> = {
  wedding: {
    badge: "Wedding Registry",
    heading1: "Online Wedding Registry",
    heading2: "For Modern Couples",
    description: "Curate your dream wedding wishlist from Amazon, Nykaa, IKEA, or collect cash and Moi funds via UPI with 0% platform fees.",
    explainerQuestion: "How does a wedding gift registry work in India?",
    explainerAnswer: "Create your free wedding registry in 2 minutes, add items from any online or offline store, and share one elegant link with wedding guests on WhatsApp. Guests reserve items in real-time so you never receive duplicate gifts.",
    giftIdeas: [
      { name: "Wonderchef Granite Cookware Set", category: "Kitchen", price: "₹4,499" },
      { name: "Dyson V8 Cordless Vacuum", category: "Appliances", price: "₹29,900" },
      { name: "Honeymoon & Travel Experience Fund", category: "Cash Fund", price: "Flexible" },
      { name: "Fabindia Handcrafted Silk Bedding", category: "Home", price: "₹6,500" },
      { name: "Philips Digital Air Fryer XL", category: "Kitchen", price: "₹8,999" },
      { name: "Couple's Weekend Getaway Voucher", category: "Experience", price: "₹12,000" }
    ],
    faqs: [
      {
        q: "Is creating a wedding registry on Pickabuuu free?",
        a: "Yes, 100% free forever. There are zero charges for creating or sharing your wishlist, and 0% commission on direct UPI cash gifts."
      },
      {
        q: "Can guests give cash or Moi instead of gifts?",
        a: "Yes! You can link your Google Pay, PhonePe, or UPI QR code directly. Guests send cash straight to your bank account."
      },
      {
        q: "Will our home address be visible to everyone?",
        a: "Never. Pickabuuu includes an encrypted Address Vault. Guests who commit to sending a gift must request permission, and only you can approve."
      },
      {
        q: "Can guests buy from Amazon or local stores?",
        a: "Yes, you can paste links from Amazon, Nykaa, Myntra, or add custom offline boutique gifts."
      }
    ]
  },
  baby_shower: {
    badge: "Baby Registry",
    heading1: "Free Baby Shower Registry",
    heading2: "For New Beginnings",
    description: "Welcome your little one with love. Let family and friends gift exactly what baby needs without duplicate items.",
    explainerQuestion: "Can I use Pickabuuu for Seemantham or Godh Bharai?",
    explainerAnswer: "Yes! Pickabuuu natively supports traditional Indian ceremonies including Seemantham, Godh Bharai, and Annaprashan. Simply add baby essentials, clothes, and nursery gear, and share your link with family.",
    giftIdeas: [
      { name: "Philips Avent Natural Bottle Set", category: "Feeding", price: "₹2,199" },
      { name: "R for Rabbit Baby Cradle & Bassinet", category: "Nursery", price: "₹7,499" },
      { name: "Monthly Diaper & Essentials Fund", category: "Cash Fund", price: "Flexible" },
      { name: "Mamaearth Complete Baby Care Hamper", category: "Bath & Skin", price: "₹1,499" },
      { name: "Baybee 3-in-1 Convertible High Chair", category: "Gear", price: "₹3,799" },
      { name: "First-Year Milestone Photoshoot", category: "Memories", price: "₹8,000" }
    ],
    faqs: [
      {
        q: "Can we keep our baby registry private?",
        a: "Yes! You can choose 'Link Only' or set a secret passcode so only close relatives can access the list."
      },
      {
        q: "What if someone wants to purchase offline?",
        a: "Guests can reserve the item with 1 click so nobody else buys it, then purchase it from any offline store they prefer."
      }
    ]
  },
  house_warming: {
    badge: "Housewarming Registry",
    heading1: "Smart Housewarming Registry",
    heading2: "For Your New Home",
    description: "Moving into a new home? Curate decor, kitchenware, and appliances you actually need for your Griha Pravesh.",
    explainerQuestion: "How do guests contribute to our new house?",
    explainerAnswer: "Guests can view your wishlist, reserve physical decor or appliances, or contribute directly to a home furnishing cash fund via UPI.",
    giftIdeas: [
      { name: "Instant Pot 7-in-1 Electric Cooker", category: "Kitchen", price: "₹6,999" },
      { name: "Philips Hue Smart Lighting Kit", category: "Smart Home", price: "₹4,299" },
      { name: "Chumbak Handcrafted Ceramic Dinner Set", category: "Dining", price: "₹3,499" },
      { name: "Home Decor & Furnishing Fund", category: "Cash Fund", price: "Flexible" },
      { name: "Kent Grand Plus Water Purifier", category: "Appliances", price: "₹15,499" },
      { name: "Indoor Air-Purifying Plants Set", category: "Garden", price: "₹1,899" }
    ],
    faqs: [
      {
        q: "How do I share our Griha Pravesh registry?",
        a: "You receive an elegant short link and printable QR code to add to your housewarming invitations or send via WhatsApp."
      },
      {
        q: "Can multiple friends contribute to high-value items?",
        a: "Yes, you can create group gift funds so friends can chip in any amount they like."
      }
    ]
  },
  birthday: {
    badge: "Birthday Wishlist",
    heading1: "Birthday Gift Wishlist",
    heading2: "Make Wishes Come True",
    description: "Share one simple link with friends and family. Get the gifts, gadgets, and experiences you actually want this year.",
    explainerQuestion: "Do friends need an account to view my wishlist?",
    explainerAnswer: "No! Guests can view your wishlist and reserve a gift without registering an account. It's instant and friction-free.",
    giftIdeas: [
      { name: "Sony WH-1000XM5 Wireless Headphones", category: "Audio", price: "₹26,990" },
      { name: "Kindle Paperwhite 16GB Edition", category: "Reading", price: "₹14,999" },
      { name: "Birthday Dinner & Celebration Fund", category: "Dining", price: "Flexible" },
      { name: "Titan Edge Slim Luxury Watch", category: "Accessories", price: "₹11,995" },
      { name: "Lego Icons Flower Bouquet Set", category: "Creative", price: "₹5,499" },
      { name: "Forest Essentials Skincare Gift Box", category: "Wellness", price: "₹4,250" }
    ],
    faqs: [
      {
        q: "Can I edit my list after sharing?",
        a: "Yes! You can add, edit, or reorder gifts in real-time anytime from your dashboard."
      },
      {
        q: "How does Pickabuuu prevent duplicate gifts?",
        a: "When a guest claims an item, it is instantly marked as reserved so other attendees know not to buy duplicates."
      }
    ]
  },
  anniversary: {
    badge: "Anniversary Registry",
    heading1: "Anniversary Celebration Registry",
    heading2: "For Shared Memories",
    description: "Celebrate your milestone year. Curate couples' experiences, weekend getaways, and sentimental keepsakes.",
    explainerQuestion: "Can both partners manage the list?",
    explainerAnswer: "Yes, Pickabuuu supports co-hosting so both of you can add items, track gifts, and write thank-you notes together.",
    giftIdeas: [
      { name: "Weekend Heritage Resort Staycation", category: "Travel", price: "₹18,000" },
      { name: "Marshall Acton III Bluetooth Speaker", category: "Audio", price: "₹24,999" },
      { name: "Couple's Culinary Cooking Workshop", category: "Experience", price: "₹5,000" },
      { name: "Silver Minted Coin / Auspicious Shagun", category: "Tradition", price: "₹4,500" }
    ],
    faqs: [
      {
        q: "Is it free to use for anniversaries?",
        a: "Yes, 100% free forever for all celebrations."
      }
    ]
  }
};

const PILLARS = [
  {
    icon: Gift,
    title: "Zero Duplicate Gifts",
    description: "Items are marked as reserved the moment a guest commits, eliminating awkward repeats."
  },
  {
    icon: Lock,
    title: "Address Vault",
    description: "Your delivery address stays private. Senders must request permission; you decide."
  },
  {
    icon: Coins,
    title: "Direct 0% UPI Cash",
    description: "Collect cash contributions and Moi directly into your GPay / PhonePe bank account."
  }
];

export default function OccasionLanding() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const normalizedSlug = useMemo(() => {
    return (slug || "").toLowerCase().replace(/[-]/g, "_").trim();
  }, [slug]);

  const rawSlug = slug || "celebration";

  const meta: OccasionData = useMemo(() => {
    if (OCCASIONS_DATA[normalizedSlug]) return OCCASIONS_DATA[normalizedSlug];
    if (normalizedSlug === "housewarming") return OCCASIONS_DATA["house_warming"];
    if (normalizedSlug === "baby_shower" || normalizedSlug === "seemantham") return OCCASIONS_DATA["baby_shower"];
    if (normalizedSlug === "milestone_birthday" || normalizedSlug === "first_birthday") return OCCASIONS_DATA["birthday"];

    const readable = (slug || "Celebration").replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      badge: `${readable} Registry`,
      heading1: `Online ${readable} Registry`,
      heading2: "Celebrate With Meaning",
      description: `Create a free online ${readable.toLowerCase()} registry on Pickabuuu. Add gifts from any store and eliminate duplicate presents.`,
      explainerQuestion: `How do I create a ${readable} registry?`,
      explainerAnswer: `Click 'Create Free Registry', add gifts from Amazon, Nykaa, or local stores, and share one link with guests on WhatsApp.`,
      giftIdeas: [
        { name: "Celebration Gift Hamper", category: "Curated", price: "₹2,500" },
        { name: "Personalised Keepsake", category: "Custom", price: "₹1,800" },
        { name: "Celebration Cash Fund", category: "Cash Fund", price: "Flexible" },
        { name: "Home Living Upgrade", category: "Home", price: "₹4,500" }
      ],
      faqs: [
        {
          q: `Is Pickabuuu free for ${readable}?`,
          a: "Yes, 100% free with zero platform fees on wishlists or UPI cash transfers."
        },
        {
          q: "How do guests reserve gifts?",
          a: "Guests tap 'Commit Gift' to reserve items in real-time so other attendees know not to buy duplicates."
        }
      ]
    };
  }, [normalizedSlug, slug]);

  const [wishlists, setWishlists] = useState<any[]>([]);

  useEffect(() => {
    api.get<any>(`/discover/wishlists?occasion=${normalizedSlug}&limit=3`)
      .then((res) => {
        const items = res?.wishlists ? res.wishlists : Array.isArray(res) ? res : [];
        setWishlists(items);
      })
      .catch(() => setWishlists([]));
  }, [normalizedSlug]);

  const handleCreateRegistry = () => {
    navigate(`/create?occasion=${normalizedSlug}`);
  };

  const pageTitle = `${meta.heading1} ${meta.heading2} | Pickabuuu`;
  const canonicalUrl = `https://pickabuuu.com/occasions/${rawSlug}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": `${meta.heading1} ${meta.heading2}`,
    "description": meta.description,
    "url": canonicalUrl
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title={pageTitle}
        description={meta.description}
        canonical={canonicalUrl}
        structuredData={structuredData}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Discover", url: "/discover" },
          { name: meta.badge, url: `/occasions/${rawSlug}` }
        ]}
      />
      <SiteHeader />

      {/* ── HERO SECTION (Identical structure to HowItWorks / Trends / Glossary) ── */}
      <section className="bg-gradient-ink relative overflow-hidden text-center py-16 md:py-24">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-4xl relative px-4">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/15 text-accent text-xs font-medium mb-6">
            <Sparkles className="h-3.5 w-3.5" /> {meta.badge}
          </span>
          
          <h1 className="text-primary-foreground leading-tight mb-6">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">{meta.heading1}</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">{meta.heading2}.</span>
          </h1>

          <p className="text-primary-foreground/80 max-w-2xl mx-auto text-base sm:text-lg mb-8 leading-relaxed font-light">
            {meta.description}
          </p>

          <Button
            size="lg"
            onClick={handleCreateRegistry}
            className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90 font-medium gap-2 px-8 shadow-sm"
          >
            Create Free Registry <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* ── ANSWER-FIRST SEO OVERVIEW CARD ── */}
      <section className="container max-w-4xl py-12 border-b border-border/60 px-4">
        <div className="bg-card border border-border rounded-3xl p-6 md:p-10 shadow-sm">
          <h2 className="font-display text-2xl md:text-3xl text-foreground mb-4">
            {meta.explainerQuestion}
          </h2>
          <p className="text-muted-foreground leading-relaxed text-base">
            {meta.explainerAnswer}
          </p>
        </div>
      </section>

      {/* ── 3 CORE PILLARS GRID ── */}
      <section className="container max-w-5xl py-14 border-b border-border/60 px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PILLARS.map((p, idx) => {
            const PIcon = p.icon;
            return (
              <div
                key={idx}
                className="bg-card border border-border rounded-3xl p-6 shadow-sm hover:border-primary/30 transition-all hover:shadow-card flex flex-col gap-3"
              >
                <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary grid place-items-center shrink-0">
                  <PIcon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg text-foreground font-semibold">
                  {p.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {p.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── POPULAR GIFT IDEAS ── */}
      <section className="container max-w-5xl py-14 border-b border-border/60 px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-primary font-semibold mb-2">Inspiration</p>
            <h2 className="font-display text-2xl md:text-3xl text-foreground">Trending Gift Ideas</h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCreateRegistry}
            className="rounded-full self-start sm:self-auto gap-2 text-xs"
          >
            Add To Wishlist <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {meta.giftIdeas.map((idea, idx) => (
            <div
              key={idx}
              className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:border-primary/30 transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent/15 text-accent">
                    {idea.category}
                  </span>
                  <span className="font-display font-semibold text-primary text-sm">
                    {idea.price}
                  </span>
                </div>
                <h3 className="font-medium text-sm text-foreground">
                  {idea.name}
                </h3>
              </div>
              <button
                onClick={handleCreateRegistry}
                className="text-xs text-primary hover:underline font-medium text-left pt-2 border-t border-border/60"
              >
                + Add to my wishlist
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ── LIVE REGISTRIES SOCIAL PROOF (If any) ── */}
      {wishlists.length > 0 && (
        <section className="container max-w-5xl py-14 border-b border-border/60 px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="text-xs uppercase tracking-widest text-primary font-semibold mb-1">Community</p>
              <h2 className="font-display text-2xl md:text-3xl text-foreground">Live Public Registries</h2>
            </div>
            <Link to="/discover" className="text-xs uppercase tracking-widest text-primary font-semibold hover:underline">
              View All →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {wishlists.map((w: any) => (
              <Link
                key={w.slug}
                to={`/w/${w.slug}`}
                className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:border-primary/40 hover:shadow-card transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-accent">Active Wishlist</span>
                  <h3 className="font-display text-base text-foreground mt-1 line-clamp-1">
                    {w.event_name || `${w.owner_name}'s Celebration`}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">By {w.owner_name || "Special Host"}</p>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 border-t border-border/60">
                  <span>{w.item_count || 0} items</span>
                  <span className="text-primary font-medium">View List →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── FAQS SECTION (Using native FaqAccordion) ── */}
      <section className="container max-w-3xl py-16 px-4">
        <div className="text-center mb-10">
          <h2 className="font-display text-2xl md:text-3xl text-foreground mb-2">
            Frequently Asked Questions
          </h2>
          <p className="text-muted-foreground text-sm">
            Quick answers about setting up and sharing your registry.
          </p>
        </div>
        <FaqAccordion items={meta.faqs} />
      </section>

      {/* ── BOTTOM CTA BANNER (Native gradient-ink) ── */}
      <section className="bg-gradient-ink relative overflow-hidden text-center py-16 text-primary-foreground border-t border-border px-4">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl relative">
          <h2 className="font-display text-3xl md:text-4xl mb-3">
            Ready To Create Your Wishlist?
          </h2>
          <p className="text-primary-foreground/80 text-base mb-8 max-w-xl mx-auto font-light">
            Create your free registry in under 2 minutes and share one link with loved ones.
          </p>
          <Button
            size="lg"
            onClick={handleCreateRegistry}
            className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90 font-medium gap-2 px-8 shadow-sm"
          >
            Create Free Registry Now <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
