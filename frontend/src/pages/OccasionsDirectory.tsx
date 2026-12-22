import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  Sparkles,
  ArrowRight,
  Heart,
  Baby,
  Home,
  Cake,
  Flame,
  Gift,
  Calendar,
  ChevronRight,
  PartyPopper
} from "lucide-react";

interface OccasionItem {
  slug: string;
  name: string;
  category?: string;
  description?: string;
  badge?: string;
  icon?: any;
}

const CURATED_CATEGORIES = [
  { id: "all", label: "All Celebrations", icon: Sparkles },
  { id: "weddings", label: "Weddings & Love", icon: Heart },
  { id: "baby", label: "Baby & Kids", icon: Baby },
  { id: "milestones", label: "Home & Milestones", icon: Home },
  { id: "festivals", label: "Festivals & Cultural", icon: Flame },
];

// Rich categorization for top Indian occasions
const OCCASION_META: Record<string, { category: string; description: string; badge?: string }> = {
  "wedding": {
    category: "weddings",
    description: "Multi-store wedding registry for modern Indian couples with direct UPI cash fund.",
    badge: "Most Popular"
  },
  "wedding-anniversary": {
    category: "weddings",
    description: "Celebrate years of togetherness with thoughtful shared wishlists.",
    badge: "Classic"
  },
  "anniversary": {
    category: "weddings",
    description: "Curated gift registries for milestone couple celebrations.",
  },
  "engagement-roka": {
    category: "weddings",
    description: "Kick off your wedding journey with an elegant engagement & roka registry.",
    badge: "Trending"
  },
  "haldi-ceremony": {
    category: "weddings",
    description: "Vibrant gifting list for sunny pre-wedding haldi celebrations.",
  },
  "mehendi-ceremony": {
    category: "weddings",
    description: "Festive wishlist for henna, music, and joyful family gatherings.",
  },
  "sangeet": {
    category: "weddings",
    description: "Dance, celebrate, and gift the couple what they truly adore.",
  },
  "reception": {
    category: "weddings",
    description: "Streamlined gift registry and cash envelope collection for guests.",
  },
  "baby-shower": {
    category: "baby",
    description: "Welcome the little bundle of joy with essential baby registry picks.",
    badge: "Top Pick"
  },
  "seemantham-valaikappu": {
    category: "baby",
    description: "Traditional South Indian maternity registry for bangles and newborn blessing gifts.",
    badge: "Traditional"
  },
  "godh-bharai": {
    category: "baby",
    description: "Traditional North Indian baby shower registry celebrating mother and baby.",
  },
  "naming-ceremony-naamkaran": {
    category: "baby",
    description: "Cherish your baby's name announcement with personalized keepsake gifts.",
  },
  "first-birthday": {
    category: "baby",
    description: "Celebrate the milestone 1st year with toys, nursery essentials & clothes.",
    badge: "Milestone"
  },
  "annaprashan-first-rice": {
    category: "baby",
    description: "Sacred first solid food ceremony registry for baby's healthy growth.",
  },
  "mundan-tonsuring": {
    category: "baby",
    description: "Blessing ceremony registry for baby's auspicious first haircut.",
  },
  "thread-ceremony-upanayanam": {
    category: "baby",
    description: "Traditional Upanayanam sacred thread ceremony gift registry.",
  },
  "birthday": {
    category: "milestones",
    description: "Create your personal birthday wishlist and avoid duplicate presents.",
    badge: "Everyday"
  },
  "milestone-birthday-40-50-60": {
    category: "milestones",
    description: "Grand milestone celebrations (40th, 50th, Sashtiabdhapoorthi 60th).",
    badge: "Grand"
  },
  "housewarming": {
    category: "milestones",
    description: "Decor, kitchenware, furniture & electronics wishlist for your new home.",
    badge: "Top Pick"
  },
  "housewarming-griha-pravesh": {
    category: "milestones",
    description: "Auspicious Griha Pravesh home registry for friends and family.",
  },
  "retirement-farewell": {
    category: "milestones",
    description: "Honour a legacy of hard work with memorable retirement group gifts.",
  },
  "farewell": {
    category: "milestones",
    description: "Send off friends or colleagues with pooled gift contributions.",
  },
  "new-job-promotion": {
    category: "milestones",
    description: "Celebrate career leaps and promotions with functional tech & lifestyle gifts.",
  },
  "new-car-pooja": {
    category: "milestones",
    description: "New vehicle blessing celebration and road trip accessory wishlist.",
  },
  "graduation": {
    category: "milestones",
    description: "Celebrate academic triumph with career gear and lifestyle gifts.",
  },
  "diwali": {
    category: "festivals",
    description: "Festival of lights shagun, dry fruits, decor and festive home gifts.",
    badge: "Festive"
  },
  "makar-sankranti-pongal": {
    category: "festivals",
    description: "Harvest festival traditions, festive cookware, and festive gifting.",
    badge: "Harvest"
  },
  "eid-ul-fitr-eid-ul-adha": {
    category: "festivals",
    description: "Festive Eidi wishlists and community blessings for friends & family.",
    badge: "Festive"
  },
  "christmas": {
    category: "festivals",
    description: "Secret Santa and holiday season wishlist for holiday joy.",
  },
  "raksha-bandhan": {
    category: "festivals",
    description: "Sibling love and lifelong bond registry with zero guessing.",
  },
  "ganesh-chaturthi": {
    category: "festivals",
    description: "Welcoming Lord Ganesha with home decor and celebration supplies.",
  },
  "navratri-durga-puja": {
    category: "festivals",
    description: "Nine nights of devotion, music, ethnic wear & festival gifts.",
  },
  "onam": {
    category: "festivals",
    description: "Kerala harvest celebration, traditional attire and home feast gifts.",
  },
  "karwa-chauth": {
    category: "festivals",
    description: "Romantic celebration of marital bond and traditional festive gifting.",
  },
  "holi": {
    category: "festivals",
    description: "Festival of colors celebration supplies and sweets wishlist.",
  },
  "ugadi-gudi-padwa": {
    category: "festivals",
    description: "New Year auspicious beginnings, pooja items and household gifts.",
  },
};

export default function OccasionsDirectory() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [occasions, setOccasions] = useState<OccasionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/discover/occasions")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data && Array.isArray(json.data)) {
          const mapped = json.data.map((item: any) => {
            const meta = OCCASION_META[item.slug] || {
              category: "milestones",
              description: `Create a free ${item.name} gift registry and wishlist with direct 0% UPI cash gifts.`
            };
            return {
              slug: item.slug,
              name: item.name,
              category: meta.category,
              description: meta.description,
              badge: meta.badge
            };
          });
          setOccasions(mapped);
        }
      })
      .catch((err) => console.error("Occasions directory fetch error:", err))
      .finally(() => setLoading(false));
  }, []);

  const filteredOccasions = useMemo(() => {
    return occasions.filter((occ) => {
      const matchesSearch =
        occ.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (occ.description && occ.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory =
        activeCategory === "all" || occ.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [occasions, searchQuery, activeCategory]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Seo
        title="All Celebrations & Occasion Gift Registries | Pickabuuu India"
        description="Browse 50+ Indian occasion gift registries: Wedding, Baby Shower, Seemantham, Housewarming (Griha Pravesh), Birthday, Diwali, and Milestones. 100% free with 0% UPI commission."
      />
      <SiteHeader />

      {/* Hero Banner with Authentic Design System Tokens */}
      <section className="relative overflow-hidden bg-gradient-ink py-16 md:py-24 border-b border-border/40">
        <div className="absolute inset-0 bg-motif opacity-[0.06] pointer-events-none" />
        <div className="container max-w-5xl relative z-10 px-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-medium tracking-[0.2em] uppercase mb-6">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>The Indian Celebration Directory</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-primary-foreground leading-tight tracking-tight mb-4">
            Every Indian Celebration,{" "}
            <span className="font-accent italic text-accent block sm:inline">One Universal Registry.</span>
          </h1>

          <p className="text-primary-foreground/75 font-light text-base sm:text-lg max-w-2xl mx-auto leading-relaxed mb-10">
            From auspicious Griha Pravesh to vibrant Seemantham, weddings to milestone birthdays — choose your celebration to curate your wishlist or receive shagun via direct 0% UPI.
          </p>

          {/* Search Bar */}
          <div className="max-w-xl mx-auto relative mb-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search celebrations (e.g. Wedding, Seemantham, Diwali, 60th Birthday)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-13 pl-12 pr-4 rounded-full bg-background/95 backdrop-blur-md border-primary/20 text-foreground text-sm shadow-lg focus-visible:ring-accent"
            />
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center justify-center gap-2 flex-wrap max-w-2xl mx-auto">
            {CURATED_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-all ${
                    isActive
                      ? "bg-accent text-accent-foreground shadow-md font-semibold"
                      : "bg-white/10 text-white/80 hover:bg-white/15 hover:text-white border border-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Occasions Cards Grid */}
      <main className="flex-1 py-12 md:py-16">
        <div className="container max-w-6xl px-4">
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-border">
            <div>
              <h2 className="font-display text-2xl text-foreground">
                {activeCategory === "all"
                  ? "Explore All Celebrations"
                  : CURATED_CATEGORIES.find((c) => c.id === activeCategory)?.label}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Showing {filteredOccasions.length} occasion registries
              </p>
            </div>

            <Link to="/create?occasion=custom">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full text-xs gap-1.5 border-primary/20 hover:border-primary"
              >
                <PartyPopper className="h-3.5 w-3.5 text-accent" />
                <span>Custom Celebration</span>
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-44 rounded-3xl bg-muted/30 animate-pulse border border-border" />
              ))}
            </div>
          ) : filteredOccasions.length === 0 ? (
            <div className="text-center py-16 bg-card border border-border rounded-3xl p-8 max-w-md mx-auto">
              <Gift className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
              <h3 className="font-display text-lg font-medium">No celebration matched your search</h3>
              <p className="text-xs text-muted-foreground mt-1 mb-6">
                Looking for a private milestone or a unique cultural tradition?
              </p>
              <Link to="/create?occasion=custom">
                <Button className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90 text-xs px-6">
                  Create Custom Event Wishlist →
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {filteredOccasions.map((occ) => (
                <Link
                  key={occ.slug}
                  to={`/occasions/${occ.slug}`}
                  className="group relative bg-card hover:bg-accent/5 border border-border hover:border-accent/40 rounded-2xl p-6 transition-all duration-200 shadow-sm hover:shadow-md flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <h3 className="font-display text-lg font-semibold text-foreground group-hover:text-primary transition-colors leading-snug">
                        {occ.name}
                      </h3>
                      {occ.badge && (
                        <span className="shrink-0 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md bg-accent/15 text-accent border border-accent/20">
                          {occ.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground font-light leading-relaxed line-clamp-2 mb-4">
                      {occ.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs font-medium text-accent group-hover:text-primary transition-colors">
                    <span>View Registry Guide</span>
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Conversion Prompt */}
      <section className="border-t border-border bg-card/40 py-16">
        <div className="container max-w-3xl px-4 text-center">
          <div className="h-10 w-10 rounded-full bg-accent/15 text-accent mx-auto flex items-center justify-center mb-4">
            <Gift className="h-5 w-5" />
          </div>
          <h2 className="font-display text-3xl text-foreground mb-3">
            Have a celebration coming up?
          </h2>
          <p className="text-sm text-muted-foreground font-light max-w-lg mx-auto mb-8">
            Create your wishlist in minutes. Add items from Amazon, Nykaa, IKEA, or collect cash funds via direct UPI with zero platform fees.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              onClick={() => navigate("/create")}
              className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90 font-medium px-8 h-11 gap-2 shadow-sm"
            >
              <span>Create Free Wishlist</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate("/how-it-works")}
              className="rounded-full border-border hover:bg-muted text-xs h-11 px-6 font-medium"
            >
              How It Works
            </Button>
          </div>
        </div>
      </section>

      <SiteFooter />
      <BottomNav />
    </div>
  );
}
