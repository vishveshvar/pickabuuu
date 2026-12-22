import {
  Cake, Heart, Baby, Home, GraduationCap, Briefcase, Sparkles, PartyPopper,
  TreePine, Gift, Plane, Flower2, Pencil, Diamond, Sun, Moon, Star,
  Shirt, Footprints, Sparkle, Smartphone, BookOpen, UtensilsCrossed,
  Dumbbell, ToyBrick, Gem, Gamepad2, Compass, Wallet, CreditCard, ShoppingBag,
  type LucideIcon,
} from "lucide-react";

export interface EventType {
  value: string;
  label: string;
  group: string;
  icon: LucideIcon;
  /** Public page primary color in HSL components, e.g. "340 80% 70%" */
  themePrimary: string;
  themeBg: string;
}

export const EVENT_TYPES: EventType[] = [
  // Personal
  { value: "birthday", label: "Birthday", group: "Personal", icon: Cake, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "anniversary", label: "Anniversary", group: "Personal", icon: Heart, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "just_because", label: "Just Because", group: "Personal", icon: Sparkles, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  // Family
  { value: "baby_shower", label: "Baby Shower", group: "Family", icon: Baby, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "naming", label: "Baby Naming (Naamkaran)", group: "Family", icon: Star, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "seemantham", label: "Seemantham", group: "Family", icon: Flower2, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "annaprashan", label: "Annaprashan", group: "Family", icon: UtensilsCrossed, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  // Celebrations
  { value: "wedding", label: "Wedding / Engagement", group: "Celebrations", icon: Heart, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "pre_wedding", label: "Pre-Wedding", group: "Celebrations", icon: Heart, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "reception", label: "Reception", group: "Celebrations", icon: PartyPopper, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  // Milestones
  { value: "house_warming", label: "House Warming", group: "Milestones", icon: Home, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "new_job", label: "New Job / Promotion", group: "Milestones", icon: Briefcase, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "graduation", label: "Graduation", group: "Milestones", icon: GraduationCap, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  // Seasonal
  { value: "festive", label: "Christmas / Festive", group: "Seasonal", icon: TreePine, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "diwali", label: "Diwali", group: "Seasonal", icon: Sun, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "eid", label: "Eid", group: "Seasonal", icon: Moon, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "valentines", label: "Valentine's Day", group: "Seasonal", icon: Heart, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  // Experiences
  { value: "trip", label: "Trip / Travel", group: "Experiences", icon: Plane, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  { value: "retirement", label: "Retirement", group: "Experiences", icon: Compass, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
  // Custom
  { value: "other", label: "Other", group: "Custom", icon: Pencil, themePrimary: "351 84% 21%", themeBg: "38 44% 96%" },
];

export const DEFAULT_THEME = { primary: "351 84% 21%", bg: "38 44% 96%" };

export interface ItemCategory {
  value: string;
  label: string;
  icon: LucideIcon;
}

export const ITEM_CATEGORIES: ItemCategory[] = [
  { value: "fashion", label: "Fashion & Clothing", icon: Shirt },
  { value: "footwear", label: "Footwear", icon: Footprints },
  { value: "beauty", label: "Beauty & Skincare", icon: Sparkle },
  { value: "electronics", label: "Electronics & Gadgets", icon: Smartphone },
  { value: "books", label: "Books & Stationery", icon: BookOpen },
  { value: "home", label: "Home & Kitchen", icon: Home },
  { value: "toys", label: "Toys & Games", icon: ToyBrick },
  { value: "sports", label: "Sports & Fitness", icon: Dumbbell },
  { value: "food", label: "Food & Beverages", icon: UtensilsCrossed },
  { value: "jewellery", label: "Jewellery & Accessories", icon: Gem },
  { value: "gaming", label: "Gaming", icon: Gamepad2 },
  { value: "experiences", label: "Experiences & Activities", icon: Compass },
  { value: "cash", label: "Cash / Gold Contribution", icon: Wallet },
  { value: "gift_cards", label: "Gift Cards", icon: CreditCard },
  { value: "other", label: "Other", icon: ShoppingBag },
];

export const PRIORITIES = [
  { value: "most_wanted", label: "Most Wanted" },
  { value: "would_love", label: "Would Love It" },
  { value: "nice_to_have", label: "Nice to Have" },
] as const;

export function getEventType(value: string): EventType | undefined {
  return EVENT_TYPES.find((e) => e.value === value);
}
export function getEventTheme(value: string) {
  const e = getEventType(value);
  return e ? { primary: e.themePrimary, bg: e.themeBg } : DEFAULT_THEME;
}
export function getCategoryLabel(value: string) {
  return ITEM_CATEGORIES.find((c) => c.value === value);
}
export function getPriorityLabel(value: string) {
  return PRIORITIES.find((p) => p.value === value);
}
export function getEventLabel(value: string) {
  // Backward-compat shim — returns object with label + icon
  return getEventType(value);
}

export function generateSlug(): string {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export const BRAND = {
  name: "Pickabuuu",
  tagline: "Wish it. Share it. Receive it.",
  domain: "pickabuuu.com",
  url: "https://pickabuuu.com",
  email: "support@pickabuuu.com",
  description: "Pickabuuu is India's premier online gift registry and universal wishlist platform for weddings, birthdays, baby showers, and all Indian celebrations.",
};

export const SITE_URL = "https://pickabuuu.com";

/**
 * Origin to use for shareable links + QR codes. Never returns a localhost
 * origin, so a card generated from a dev environment still points at the live
 * site (in production this is just window.location.origin).
 */
export function publicOrigin(): string {
  if (typeof window !== "undefined") {
    const o = window.location.origin;
    if (!/localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]/i.test(o)) return o;
  }
  return SITE_URL;
}

const NON_SHOPPING_DOMAINS = [
  "github.com", "gitlab.com", "google.com", "youtube.com", "youtu.be",
  "facebook.com", "instagram.com", "twitter.com", "x.com", "linkedin.com",
  "medium.com", "reddit.com", "wikipedia.org", "stackoverflow.com"
];

/** Detect the shopping platform from a product URL */
export function detectPlatform(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const trimmed = url.trim();
    const urlObj = /^https?:\/\//i.test(trimmed) ? new URL(trimmed) : new URL(`https://${trimmed}`);
    const host = urlObj.hostname.replace(/^www\./, "").toLowerCase();

    if (NON_SHOPPING_DOMAINS.some(d => host.includes(d))) return null;

    const map: Record<string, string> = {
      "amazon.in": "Amazon", "amazon.com": "Amazon",
      "flipkart.com": "Flipkart",
      "myntra.com": "Myntra",
      "nykaa.com": "Nykaa", "nykaafashion.com": "Nykaa",
      "meesho.com": "Meesho",
      "ajio.com": "Ajio",
      "tatacliq.com": "Tata Cliq",
      "snapdeal.com": "Snapdeal",
      "shopify.com": "Shopify",
      "etsy.com": "Etsy",
      "ikea.com": "IKEA",
      "titan.co.in": "Titan",
      "tanishq.co.in": "Tanishq",
      "fastrack.in": "Fastrack",
      "fossil.com": "Fossil",
      "casioindiashop.com": "Casio",
      "thesouledstore.com": "The Souled Store",
      "bewakoof.com": "Bewakoof",
      "snitch.co.in": "Snitch",
      "zara.com": "Zara",
      "hm.com": "H&M",
      "croma.com": "Croma",
      "reliancedigital.in": "Reliance Digital",
      "boat-lifestyle.com": "boAt",
      "gonoise.com": "Noise",
      "apple.com": "Apple",
      "samsung.com": "Samsung",
      "caratlane.com": "CaratLane",
      "bluestone.com": "BlueStone",
    };
    for (const k of Object.keys(map)) if (host.endsWith(k)) return map[k];
    
    // For unknown domains, verify it has a shopping path or return clean domain name
    const domainName = host.split(".").slice(-2, -1)[0]?.replace(/^\w/, c => c.toUpperCase());
    return domainName ?? null;
  } catch { return null; }
}

/** Smart prompt chips per event type — quick-add suggestions */
export const SMART_PROMPTS: Record<string, { name: string; category: string }[]> = {
  birthday: [
    { name: "Smartwatch or fitness band", category: "electronics" },
    { name: "Outfit voucher", category: "fashion" },
    { name: "Dinner experience for two", category: "experiences" },
    { name: "Skincare or grooming kit", category: "beauty" },
    { name: "Book collection", category: "books" },
    { name: "Wireless earbuds", category: "electronics" },
  ],
  milestone_birthday: [
    { name: "Jewellery piece", category: "jewellery" },
    { name: "Travel experience", category: "experiences" },
    { name: "Designer bag or accessory", category: "fashion" },
    { name: "Premium skincare set", category: "beauty" },
    { name: "Weekend getaway fund", category: "experiences" },
    { name: "Fine dining voucher", category: "experiences" },
  ],
  first_birthday: [
    { name: "Educational toys", category: "toys" },
    { name: "Baby clothing set", category: "fashion" },
    { name: "Baby book collection", category: "books" },
    { name: "Baby play mat", category: "toys" },
    { name: "Gold coin", category: "cash" },
    { name: "Baby memory book", category: "books" },
  ],
  wedding: [
    { name: "Gold contribution", category: "cash" },
    { name: "Honeymoon fund", category: "experiences" },
    { name: "Kitchen appliance", category: "home" },
    { name: "Bedroom linen set", category: "home" },
    { name: "Couple's spa experience", category: "experiences" },
    { name: "Dining crockery set", category: "home" },
    { name: "Coffee or tea machine", category: "home" },
    { name: "Wedding portrait session", category: "experiences" },
  ],
  engagement: [
    { name: "Couple's jewellery", category: "jewellery" },
    { name: "Romantic dinner voucher", category: "experiences" },
    { name: "Photo album or portrait session", category: "experiences" },
    { name: "Couple's watch set", category: "fashion" },
    { name: "Perfume set", category: "beauty" },
  ],
  baby_shower: [
    { name: "Diaper fund", category: "cash" },
    { name: "Baby monitor", category: "electronics" },
    { name: "Newborn clothing bundle", category: "fashion" },
    { name: "Baby feeding set", category: "home" },
    { name: "Breast pump", category: "electronics" },
    { name: "Baby carrier or sling", category: "home" },
    { name: "Board book set", category: "books" },
    { name: "Soft toys collection", category: "toys" },
  ],
  godh_bharai: [
    { name: "Maternity clothing", category: "fashion" },
    { name: "Newborn essentials hamper", category: "home" },
    { name: "Baby clothing set", category: "fashion" },
    { name: "Gold coin for baby", category: "cash" },
    { name: "Baby care kit", category: "beauty" },
  ],
  naamkaran: [
    { name: "Gold coin or jewellery", category: "jewellery" },
    { name: "Baby clothing set", category: "fashion" },
    { name: "Silver bowl or spoon set", category: "home" },
    { name: "Educational toys", category: "toys" },
    { name: "Baby savings contribution", category: "cash" },
  ],
  seemantham: [
    { name: "Maternity wear set", category: "fashion" },
    { name: "Pregnancy wellness kit", category: "beauty" },
    { name: "Newborn essentials bundle", category: "home" },
    { name: "Gold bangle", category: "jewellery" },
    { name: "Baby memory box", category: "books" },
  ],
  house_warming: [
    { name: "Kitchen appliance", category: "home" },
    { name: "Indoor plant or planter", category: "home" },
    { name: "Decorative wall art", category: "home" },
    { name: "Premium linen set", category: "home" },
    { name: "Spice and dry goods hamper", category: "food" },
    { name: "Air purifier", category: "electronics" },
    { name: "Pooja thali set", category: "home" },
  ],
  anniversary: [
    { name: "Romantic dinner voucher", category: "experiences" },
    { name: "Jewellery piece", category: "jewellery" },
    { name: "Couple's spa day", category: "experiences" },
    { name: "Weekend getaway", category: "experiences" },
    { name: "Personalised keepsake", category: "experiences" },
  ],
  graduation: [
    { name: "Laptop or laptop accessories", category: "electronics" },
    { name: "Professional bag", category: "fashion" },
    { name: "Course or certification fund", category: "experiences" },
    { name: "Smart watch", category: "electronics" },
    { name: "Professional clothing voucher", category: "fashion" },
    { name: "Book collection", category: "books" },
  ],
  diwali: [
    { name: "Gold coin", category: "cash" },
    { name: "Premium dry fruits hamper", category: "food" },
    { name: "Pooja items set", category: "home" },
    { name: "Sweets hamper", category: "food" },
    { name: "Diyas and decor set", category: "home" },
    { name: "Clothing voucher", category: "fashion" },
  ],
  eid: [
    { name: "Clothing or ethnic wear", category: "fashion" },
    { name: "Perfume or oud", category: "beauty" },
    { name: "Premium dates hamper", category: "food" },
    { name: "Gold jewellery", category: "jewellery" },
    { name: "Eidi contribution", category: "cash" },
  ],
  holi: [
    { name: "Clothing voucher", category: "fashion" },
    { name: "Sweets and snacks hamper", category: "food" },
    { name: "Skincare set for post-Holi", category: "beauty" },
  ],
  raksha_bandhan: [
    { name: "Fashion voucher", category: "fashion" },
    { name: "Skincare or makeup kit", category: "beauty" },
    { name: "Jewellery piece", category: "jewellery" },
    { name: "Cash or shopping card", category: "cash" },
    { name: "Perfume", category: "beauty" },
  ],
  christmas: [
    { name: "Tech gadget", category: "electronics" },
    { name: "Book collection", category: "books" },
    { name: "Gourmet food hamper", category: "food" },
    { name: "Experience voucher", category: "experiences" },
    { name: "Fashion piece", category: "fashion" },
  ],
  retirement: [
    { name: "Travel experience or voucher", category: "experiences" },
    { name: "Hobby kit", category: "experiences" },
    { name: "Premium watch", category: "fashion" },
    { name: "Gardening set", category: "home" },
    { name: "Gold or jewellery", category: "jewellery" },
  ],
};

export const FREE_CREDITS_ON_SIGNUP = 3;

export const CREDIT_PLANS = [
  {
    id: "free",
    name: "Free",
    price: 0,
    credits: FREE_CREDITS_ON_SIGNUP,
    duration_days: null as number | null,
    tagline: "No card needed.",
    features: ["3 wishlists on sign-up", "Never expires", "All features"],
    badge: null as string | null,
    color: "bg-secondary",
    highlight: false,
  },
  {
    id: "starter",
    name: "Starter",
    price: 199,
    credits: 3,
    duration_days: null as number | null,
    tagline: "Top up whenever you need.",
    features: ["3 more wishlists", "Never expires", "All features"],
    badge: null as string | null,
    color: "bg-gradient-mint",
    highlight: false,
  },
  {
    id: "popular",
    name: "Popular",
    price: 499,
    credits: 10,
    duration_days: null as number | null,
    tagline: "Enough for every occasion.",
    features: ["10 wishlists", "Never expires", "All features"],
    badge: "Most Popular",
    color: "bg-gradient-hero text-white",
    highlight: true,
  },
  {
    id: "unlimited",
    name: "Unlimited",
    price: 1499,
    credits: 999,
    duration_days: 365,
    tagline: "One year. No limits.",
    features: ["Unlimited wishlists for 1 year", "All features included", "Valid from date of purchase"],
    badge: "Best Value",
    color: "bg-gradient-sun",
    highlight: false,
  },
];

export const CANONICAL_ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": BRAND.name,
  "url": BRAND.url,
  "logo": `${BRAND.url}/logo.png`,
  "email": BRAND.email,
  "description": BRAND.description,
  "sameAs": [
    "https://www.instagram.com/pickabuuugifts/",
    "https://www.facebook.com/pickabuuugifts/",
    "https://www.youtube.com/@pickabuuugifts",
    "https://x.com/pickabuuugifts"
  ]
};
