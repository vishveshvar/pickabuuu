import { Router, Request, Response } from "express";
import Anthropic from "@anthropic-ai/sdk";
import dotenv from "dotenv";
import path from "path";
import { ok, serverError } from "../utils/response";
import { requireAuth } from "../middleware/auth";

dotenv.config({ path: path.resolve(__dirname, "../../.env"), override: true });
dotenv.config({ path: path.resolve(process.cwd(), ".env"), override: true });

const router = Router();

const ALLOWED_CATEGORIES = [
  "fashion", "footwear", "beauty", "electronics", "books", "home", "toys",
  "sports", "food", "jewellery", "gaming", "experiences", "cash", "gift_cards", "other",
];

export interface Suggestion {
  name: string;
  category: string;
  description: string;
  estimated_cost_inr: number;
  priority: "most_wanted" | "would_love" | "nice_to_have";
  image_url?: string;
}

// Helper to resolve high quality contextual images for dynamic items
function resolveProductImage(rawKeyword: string, category: string): string {
  const kw = (rawKeyword || "").toLowerCase();
  const cat = (category || "").toLowerCase();

  // 1. Audio: Earbuds & In-Ear (CHECK FIRST so "earphone" never matches "phone"!)
  if (/\b(earbuds?|earphones?|airpods?|tws|buds?|in-ear)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80";
  }

  // 2. Audio: Over-Ear Headphones
  if (/\b(headphones?|headset|over-ear)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80";
  }

  // 3. Audio: Speakers
  if (/\b(speakers?|soundbar|bluetooth speaker|subwoofer)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=400&q=80";
  }

  // 4. Lighting, Desk Lamps & Monitor Lightbars
  if (/\b(lamp|light|lightbar|screenbar|lantern|bulb|desk light|led)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=400&q=80";
  }

  // 5. Watches & Smartwatches
  if (/\b(smartwatch|smart\s*watch|fitness tracker|fitbit|garmin)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=400&q=80";
  }
  if (/\b(watch|timepiece|chronograph)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=400&q=80";
  }

  // 6. Wallets, Bags & Luggage
  if (/\b(wallet|cardholder|purse|money clip)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=400&q=80";
  }
  if (/\b(bag|backpack|duffel|tote|luggage|suitcase|briefcase)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&w=400&q=80";
  }

  // 7. Chargers, Power Banks & Docks
  if (/\b(power\s*bank|powerbank|charger|charging|magsafe|dock|stand|wireless charger)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=400&q=80";
  }

  // 8. Cables, Adapters & Hubs
  if (/\b(adapter|cable|cord|usb|hub|converter)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=400&q=80";
  }

  // 9. Phone Cases & Screen Protectors
  if (/\b(case|cover|protector|tempered|sleeve|skin)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=400&q=80";
  }

  // 10. Monitors, Laptops, Keyboards, Mice
  if (/\b(monitor|monitors|screen|display|laptop|macbook|notebook|pc|computer|desktop)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=400&q=80";
  }
  if (/\b(keyboard|keycaps?|mouse|trackpad)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=400&q=80";
  }

  // 11. Books, Reading & Stationery (Also matches books category)
  if (/\b(book|books|novel|hardcover|paperback|guide|reading|journal|diary|notebook|pen)\b/i.test(kw) || cat === "books") {
    return "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80";
  }

  // 12. Phones & Mobile Devices (Checked AFTER accessories so a 'Realme watch' gets watch image!)
  if (/\b(iphone|iphones|apple)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=400&q=80";
  }
  if (/\b(phone|phones|smartphone|smartphones|mobile|mobiles|realme|samsung|oneplus|pixel|xiaomi|redmi|oppo|vivo|iqoo|motorola|android|ios)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80";
  }

  // 14. Cameras & Photography
  if (/\b(camera|photo|lens|tripod|dslr|mirrorless)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80";
  }

  // 15. Gaming & Consoles
  if (/\b(game|gaming|playstation|ps5|xbox|nintendo|controller)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=400&q=80";
  }

  // 16. Coffee & Tea
  if (/\b(coffee|espresso|tea|mug|kettle|brewer)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=400&q=80";
  }

  // 17. Cooking & Kitchen
  if (/\b(cook|kitchen|fryer|airfryer|pan|pot|blender|grinder|knife)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=400&q=80";
  }

  // 18. Fitness, Gym & Sports
  if (/\b(gym|fitness|yoga|dumbbell|workout)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=400&q=80";
  }
  if (/\b(cricket|bat|ball)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80";
  }

  // 19. Jewellery
  if (/\b(jewel|gold|silver|necklace|ring|earring|bracelet)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80";
  }

  // 20. Perfumes & Scents
  if (/\b(perfume|fragrance|cologne|scent)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=400&q=80";
  }

  // 21. Plants & Home Decor
  if (/\b(plant|garden|flower|bonsai|pot|succulent)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80";
  }

  // 22. Baby & Toys
  if (/\b(baby|kid|child|toddler|toy|lego)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=400&q=80";
  }

  // 23. Shoes & Footwear
  if (/\b(shoe|shoes|sneaker|sneakers|footwear|boots)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80";
  }

  // 24. Gift Cards
  if (/\b(gift\s*card|voucher|coupon)\b/i.test(kw)) {
    return "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=400&q=80";
  }

  // Category based fallback
  const catImages: Record<string, string> = {
    electronics: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80",
    fashion: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=400&q=80",
    home: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80",
    beauty: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=400&q=80",
    sports: "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=400&q=80",
    books: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80",
    jewellery: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80",
    gaming: "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=400&q=80",
    toys: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=400&q=80",
    gift_cards: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=400&q=80",
  };

  return catImages[cat] || "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=400&q=80";
}

// Interest & hobby domains with keyword triggers
interface InterestDomain {
  keywords: string[];
  items: Suggestion[];
}

const INTEREST_DOMAINS: Record<string, InterestDomain> = {
  phones_apple: {
    keywords: ["iphone", "apple", "phone", "smartphone", "mobile", "ios", "airpods", "magsafe", "ipad"],
    items: [
      {
        name: "Apple iPhone 15 / 16 Silicone Case with MagSafe",
        category: "electronics",
        description: "Silky soft-touch silicone exterior with built-in magnets for fast wireless alignment and drop protection.",
        estimated_cost_inr: 4900,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Apple AirPods 4 with Active Noise Cancellation",
        category: "electronics",
        description: "Personalized spatial audio with dynamic head tracking and USB-C wireless charging case.",
        estimated_cost_inr: 17900,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Anker MagGo Qi2 Magnetic Wireless Power Bank",
        category: "electronics",
        description: "Ultra-fast 15W wireless charging snapping securely to iPhone with fold-out kickstand.",
        estimated_cost_inr: 4499,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Apple 20W USB-C Fast Power Adapter & Cable",
        category: "electronics",
        description: "Official Apple fast-charging power adapter with durable 1m tangle-free woven USB-C cable.",
        estimated_cost_inr: 1900,
        priority: "would_love",
        image_url: "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Apple iPhone 15 128GB",
        category: "electronics",
        description: "Dynamic Island, 48MP main camera, USB-C, and durable color-infused glass design.",
        estimated_cost_inr: 59900,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Apple Watch SE GPS",
        category: "electronics",
        description: "Essential fitness tracking, heart health notifications, crash detection, and water resistance.",
        estimated_cost_inr: 29900,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Apple AirPods Pro 2nd Gen",
        category: "electronics",
        description: "Active Noise Cancellation, Adaptive Audio, Transparency mode, and USB-C MagSafe case.",
        estimated_cost_inr: 24900,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Apple AirTag 4 Pack",
        category: "electronics",
        description: "Keep track of keys, wallet, luggage, and bag in the Find My app with precision finding.",
        estimated_cost_inr: 11900,
        priority: "would_love",
        image_url: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Apple MagSafe Battery Pack",
        category: "electronics",
        description: "Attaches in a snap for automatic wireless charging on the go without interfering with credit cards.",
        estimated_cost_inr: 10900,
        priority: "would_love",
        image_url: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Belkin 3-in-1 MagSafe Wireless Charging Stand",
        category: "electronics",
        description: "Simultaneously fast-charges iPhone, Apple Watch, and AirPods on a sleek architectural tree stand.",
        estimated_cost_inr: 8999,
        priority: "would_love",
        image_url: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Apple MagSafe Leather Wallet",
        category: "fashion",
        description: "Crafted from specially tanned European leather with strong built-in magnets for iPhone.",
        estimated_cost_inr: 5900,
        priority: "nice_to_have",
        image_url: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Apple 20W USB-C Fast Power Adapter",
        category: "electronics",
        description: "Official Apple fast-charging power adapter for iPhone and iPad.",
        estimated_cost_inr: 1900,
        priority: "nice_to_have",
        image_url: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=400&q=80",
      },
    ],
  },
  phones_android: {
    keywords: ["realme", "samsung", "oneplus", "xiaomi", "redmi", "oppo", "vivo", "iqoo", "pixel", "motorola", "android"],
    items: [
      {
        name: "Realme 12 Pro+ 5G Smartphone",
        category: "electronics",
        description: "Flagship periscope portrait camera with 120Hz curved AMOLED display and Snapdragon power.",
        estimated_cost_inr: 29999,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Realme P1 5G Smartphone",
        category: "electronics",
        description: "Dimensity 7050 5G processor, 120Hz AMOLED display, and 45W SUPERVOOC charge.",
        estimated_cost_inr: 14999,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Realme Narzo 70x 5G Smartphone",
        category: "electronics",
        description: "Smooth 120Hz ultra display, 5000mAh battery with 45W fast charging, and 50MP AI camera.",
        estimated_cost_inr: 11999,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Realme Buds Air 5 Pro TWS Earbuds",
        category: "electronics",
        description: "50dB active noise cancellation with Hi-Res coaxial dual drivers and 40-hour playback.",
        estimated_cost_inr: 4999,
        priority: "most_wanted",
        image_url: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Realme Watch S2 Metallic Smartwatch",
        category: "electronics",
        description: "Premium stainless steel frame with AI voice assistant, sports modes, and AMOLED display.",
        estimated_cost_inr: 4999,
        priority: "would_love",
        image_url: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Realme 33W Two-Way Fast Charge Power Bank",
        category: "electronics",
        description: "10000mAh slim pocket power bank supporting 33W Dart / SuperVOOC ultra-fast charging.",
        estimated_cost_inr: 1999,
        priority: "would_love",
        image_url: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Realme Buds Wireless 3 ANC Neckband",
        category: "electronics",
        description: "Bass-boosted 13.6mm dynamic drivers with 30dB ANC and magnetic instant connection.",
        estimated_cost_inr: 1799,
        priority: "would_love",
        image_url: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Realme Pocket Bluetooth Speaker",
        category: "electronics",
        description: "Compact 3W portable wireless speaker with dynamic bass boost and IPX5 water resistance.",
        estimated_cost_inr: 999,
        priority: "would_love",
        image_url: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Realme Buds 2 Wired Earphones",
        category: "electronics",
        description: "High-fidelity wired earphones featuring 11.2mm bass boost drivers, a tangle-free braided cable, and built-in magnets.",
        estimated_cost_inr: 599,
        priority: "nice_to_have",
        image_url: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80",
      },
    ],
  },
  cooking: {
    keywords: ["cooking", "cook", "cooks", "baking", "bake", "baker", "kitchen", "chef", "foodie", "recipe", "utensil", "culinary", "pan", "pots"],
    items: [
      { name: "Philips Digital Air Fryer 4.1L", category: "home", description: "Rapid Air technology for healthy, oil-free everyday cooking with digital touch control.", estimated_cost_inr: 6999, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=400&q=80" },
      { name: "Prestige Tri-Ply Stainless Steel Frypan", category: "home", description: "Even heat distribution without hot spots for healthy, non-toxic everyday cooking.", estimated_cost_inr: 1895, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=400&q=80" },
      { name: "Japanese Damascus Steel Chef Knife Set", category: "home", description: "Ultra-sharp high-carbon steel knives with ergonomic Pakkawood balance handles.", estimated_cost_inr: 2800, priority: "would_love", image_url: "https://images.unsplash.com/photo-1593618998160-e34014e67546?auto=format&fit=crop&w=400&q=80" },
      { name: "Cast Iron Pre-Seasoned Dutch Oven 4L", category: "home", description: "Heavy cast iron pot ideal for slow simmering, artisan bread baking, and curries.", estimated_cost_inr: 2499, priority: "would_love", image_url: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=400&q=80" },
      { name: "Prestige 750W 3-Jar Mixer Grinder", category: "home", description: "Heavy-duty copper motor with stainless steel jars for authentic Indian masala pastes.", estimated_cost_inr: 3499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?auto=format&fit=crop&w=400&q=80" },
      { name: "Wonderchef Non-Stick Cookware 4-Piece", category: "home", description: "Virgin aluminium cookware set with healthy non-stick coating for daily meals.", estimated_cost_inr: 3299, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=400&q=80" },
      { name: "Gourmet Organic Whole Spices Gift Box", category: "food", description: "Handpicked single-origin whole aromatic spices in luxury sealed glass jars.", estimated_cost_inr: 1250, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  coffee_tea: {
    keywords: ["coffee", "tea", "cappuccino", "espresso", "latte", "chai", "brew", "brewing", "moka", "barista", "cafe"],
    items: [
      { name: "InstaCuppa French Press Coffee Maker 600ml", category: "home", description: "Stainless steel 4-level filtration mesh for rich, aromatic full-bodied coffee brews.", estimated_cost_inr: 1499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&q=80" },
      { name: "Bialetti Moka Express Stovetop Maker", category: "home", description: "Classic Italian stovetop espresso maker for rich, authentic velvety espresso.", estimated_cost_inr: 2890, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80" },
      { name: "Nespresso Essenza Mini Coffee Machine", category: "electronics", description: "Ultra-compact barista-quality espresso and lungo maker with 19-bar pressure pump.", estimated_cost_inr: 14500, priority: "would_love", image_url: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=400&q=80" },
      { name: "Electric Gooseneck Pour-Over Kettle", category: "home", description: "Precise water flow control with ergonomic balance handle for specialty coffee lovers.", estimated_cost_inr: 3299, priority: "would_love", image_url: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=400&q=80" },
      { name: "Artisanal Single-Origin Coffee Sampler", category: "food", description: "Freshly roasted estate Arabica beans from Chikmagalur and Coorg with tasting notes.", estimated_cost_inr: 999, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=400&q=80" },
      { name: "Handcrafted Ceramic Coffee Mug Duo", category: "home", description: "Studio pottery rustic glazed ceramic mugs for comforting morning tea and coffee.", estimated_cost_inr: 799, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  gaming: {
    keywords: ["gaming", "gamer", "games", "game", "ps5", "playstation", "xbox", "pc gaming", "nintendo", "esports", "steam", "switch"],
    items: [
      { name: "Sony DualSense Wireless PS5 Controller", category: "gaming", description: "Immersive haptic feedback and dynamic adaptive triggers for next-generation gameplay.", estimated_cost_inr: 5490, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=400&q=80" },
      { name: "RGB Hot-Swappable Mechanical Keyboard", category: "electronics", description: "Tactile mechanical switches with per-key RGB backlighting and braided detachable cable.", estimated_cost_inr: 3499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=400&q=80" },
      { name: "Logitech G-Series Wireless Gaming Mouse", category: "electronics", description: "Ultra-lightweight high-precision 12,000 DPI optical sensor with zero latency.", estimated_cost_inr: 2295, priority: "would_love", image_url: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=400&q=80" },
      { name: "HyperX Cloud Stinger 7.1 Gaming Headset", category: "electronics", description: "Comfortable memory foam ear cushions with swivel-to-mute noise canceling microphone.", estimated_cost_inr: 4290, priority: "would_love", image_url: "https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=400&q=80" },
      { name: "Extended XXL Speed Surface Mousepad", category: "gaming", description: "Anti-fray stitched edge waterproof cloth gaming desk mat for keyboard and mouse.", estimated_cost_inr: 899, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  tech: {
    keywords: ["tech", "gadget", "gadgets", "electronics", "keyboard", "mouse", "monitor", "charger", "powerbank", "usb", "tablet"],
    items: [
      { name: "OnePlus Nord Buds 2 True Wireless Earbuds", category: "electronics", description: "Active noise cancellation with 12.4mm dynamic titanium drivers and bass boost.", estimated_cost_inr: 2499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?auto=format&fit=crop&w=400&q=80" },
      { name: "Mi 20000mAh 50W Fast Power Bank", category: "electronics", description: "Triple output ports capable of fast charging phones, tablets, and lightweight laptops.", estimated_cost_inr: 2199, priority: "would_love", image_url: "https://images.unsplash.com/photo-1622445262464-84b1456045b6?auto=format&fit=crop&w=400&q=80" },
      { name: "Echo Dot 5th Gen Smart Speaker with Clock", category: "electronics", description: "Voice-controlled Alexa smart speaker with vibrant LED clock display and rich vocals.", estimated_cost_inr: 4499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=400&q=80" },
      { name: "SanDisk Extreme 1TB Portable External SSD", category: "electronics", description: "Blazing 1050MB/s read speeds in an IP55 water- and dust-resistant rugged body.", estimated_cost_inr: 8499, priority: "would_love", image_url: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=400&q=80" },
      { name: "Portronics 6-in-1 USB-C Multiport Hub", category: "electronics", description: "4K HDMI, 100W Power Delivery, USB 3.0, and SD card reader in aluminum finish.", estimated_cost_inr: 1399, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  fitness: {
    keywords: ["gym", "fitness", "workout", "exercise", "sports", "running", "runner", "yoga", "bodybuilding", "crossfit", "training", "diet", "protein"],
    items: [
      { name: "Adjustable Rubber Dumbbell Set (10kg)", category: "sports", description: "Versatile hexagonal cast iron dumbbells with non-slip knurled grip for home training.", estimated_cost_inr: 2799, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=400&q=80" },
      { name: "Eco-Friendly Non-Slip Cork Yoga Mat", category: "sports", description: "6mm high-density natural cork and rubber mat with alignment lines for joint support.", estimated_cost_inr: 1599, priority: "would_love", image_url: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?auto=format&fit=crop&w=400&q=80" },
      { name: "Noise ColorFit Pro AMOLED Smartwatch", category: "electronics", description: "Vibrant screen with Bluetooth calling, 100+ sports modes, and 24/7 heart rate monitor.", estimated_cost_inr: 2499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80" },
      { name: "Deep Tissue Percussion Muscle Massage Gun", category: "electronics", description: "6 speed levels with 4 interchangeable massage heads for fast post-workout recovery.", estimated_cost_inr: 2999, priority: "would_love", image_url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=400&q=80" },
      { name: "Optimum Nutrition Shaker & Gym Duffel", category: "sports", description: "Heavy-duty water-resistant gym bag with separate ventilated shoe compartment and shaker.", estimated_cost_inr: 1299, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  cricket: {
    keywords: ["cricket", "batting", "bowling", "ipl", "batsman", "wicket"],
    items: [
      { name: "English Willow Cricket Bat Grade 1", category: "sports", description: "Handcrafted traditional willow bat with massive edges and lightweight balanced pickup.", estimated_cost_inr: 4499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80" },
      { name: "Heavy-Duty Cricket Kit Bag with Wheels", category: "sports", description: "Spacious multi-compartment kit bag with dual bat holders and tractor wheels.", estimated_cost_inr: 2699, priority: "would_love", image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=80" },
      { name: "SG Club High-Impact Batting Gloves", category: "sports", description: "High-density protective foam fingers with premium sheepskin palms for firm grip.", estimated_cost_inr: 1499, priority: "would_love", image_url: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80" },
      { name: "Professional Steel Visor Cricket Helmet", category: "sports", description: "Impact-resistant outer shell with adjustable steel faceguard and sweat-wicking padding.", estimated_cost_inr: 1850, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80" },
      { name: "Four-Piece Alum-Tanned Match Leather Balls", category: "sports", description: "Pack of 3 tournament-grade hand-stitched leather balls for serious practice.", estimated_cost_inr: 999, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  badminton: {
    keywords: ["badminton", "shuttlecock", "shuttle", "yonex", "lining", "racquet", "racket"],
    items: [
      { name: "Yonex Astrox Carbon Fiber Badminton Racket", category: "sports", description: "Head-heavy balance racket with Rotational Generator System for steep smashes.", estimated_cost_inr: 2999, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=400&q=80" },
      { name: "Li-Ning Feather Shuttlecocks Tube (12 Pcs)", category: "sports", description: "Selected premium duck feathers with natural cork base for accurate flight trajectory.", estimated_cost_inr: 1299, priority: "would_love", image_url: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=400&q=80" },
      { name: "Thermal Badminton Kit Bag with Shoe Pocket", category: "sports", description: "Dual large compartments with thermal lining to protect string tension from temperature.", estimated_cost_inr: 1699, priority: "would_love", image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=80" },
      { name: "Yonex Non-Marking Indoor Badminton Shoes", category: "footwear", description: "Power cushion technology absorbing court shock with high-traction gum rubber soles.", estimated_cost_inr: 3499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80" },
      { name: "Super Tacky Overgrip Tape (Pack of 5)", category: "sports", description: "Anti-slip sweat absorbing grip wrap for ultimate racket handling control.", estimated_cost_inr: 499, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  books: {
    keywords: ["book", "books", "reading", "reader", "novel", "novels", "literature", "author", "kindle", "writing", "journal", "poetry"],
    items: [
      { name: "Kindle Paperwhite 16GB Glare-Free Display", category: "electronics", description: "Paper-like 300 ppi display with adjustable warm light and weeks of battery life.", estimated_cost_inr: 13999, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80" },
      { name: "Handmade Vintage Leather Journal with Lock", category: "books", description: "Deckle edge antique cotton paper encased in genuine rich distressed leather binding.", estimated_cost_inr: 1099, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80" },
      { name: "Warm Eye-Care Rechargeable Clip-On Light", category: "electronics", description: "Amber blue-light blocking reading light with 3 brightness modes and flexible neck.", estimated_cost_inr: 699, priority: "would_love", image_url: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80" },
      { name: "Collector's Classic Literature Boxset", category: "books", description: "Deluxe cloth-bound hardback editions of timeless world classics with gilded edges.", estimated_cost_inr: 1899, priority: "would_love", image_url: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80" },
      { name: "Ergonomic Folding Bamboo Book Reading Stand", category: "home", description: "Sturdy natural bamboo book holder with metal page clips for hands-free reading.", estimated_cost_inr: 899, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  travel: {
    keywords: ["travel", "travels", "traveling", "travelling", "traveler", "trip", "trek", "trekking", "vacation", "hiking", "luggage", "suitcase", "wanderlust", "airport"],
    items: [
      { name: "Safari Hard-Shell Cabin Luggage 55cm", category: "fashion", description: "Scratch-resistant polycarbonate lightweight trolley with 360-degree silent spinner wheels.", estimated_cost_inr: 3299, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&w=400&q=80" },
      { name: "Memory Foam Travel Neck Pillow & Eye Mask", category: "fashion", description: "360-degree orthopedic chin support pillow with breathable washable velvet cover.", estimated_cost_inr: 999, priority: "would_love", image_url: "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&w=400&q=80" },
      { name: "Universal All-in-One 65W GaN Travel Adapter", category: "electronics", description: "Worldwide plug converter working in 150+ countries with fast USB-C PD charging.", estimated_cost_inr: 1799, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1622445262464-84b1456045b6?auto=format&fit=crop&w=400&q=80" },
      { name: "Water-Resistant Compression Packing Cubes", category: "fashion", description: "6-piece travel luggage organizer set to neatly separate clothes, shoes, and toiletries.", estimated_cost_inr: 1199, priority: "would_love", image_url: "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&w=400&q=80" },
      { name: "Weatherproof Electronics Cable Organizer", category: "fashion", description: "Compact double-layer padded travel pouch for chargers, power banks, and cables.", estimated_cost_inr: 799, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  photography: {
    keywords: ["photo", "photography", "photographer", "camera", "vlog", "vlogging", "lens", "gimbal", "tripod", "youtube", "videography", "creator"],
    items: [
      { name: "DJI Osmo Mobile 6 Smartphone Gimbal", category: "electronics", description: "3-axis stabilization with built-in extension rod, magnetic clamp, and ActiveTrack 6.0.", estimated_cost_inr: 11990, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80" },
      { name: "18-Inch LED Ring Light with 7ft Tripod", category: "electronics", description: "Bi-color dimmable studio lighting with smartphone mounts and wireless shutter remote.", estimated_cost_inr: 2499, priority: "would_love", image_url: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80" },
      { name: "SanDisk Extreme Pro 128GB SDXC Card", category: "electronics", description: "High-speed 200MB/s UHS-I card optimized for continuous burst shots and 4K UHD video.", estimated_cost_inr: 1699, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=400&q=80" },
      { name: "Waterproof Camera Backpack with Rain Cover", category: "fashion", description: "Customizable shockproof dividers with dedicated tripod holder and 15-inch laptop pocket.", estimated_cost_inr: 2899, priority: "would_love", image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=80" },
      { name: "Professional Optical Lens & Sensor Cleaning Kit", category: "electronics", description: "Anti-static hurricane air blower, cleaning pen, micro-fiber cloths, and sensor fluid.", estimated_cost_inr: 599, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  music: {
    keywords: ["music", "audio", "song", "songs", "singing", "guitar", "speaker", "headphones", "headphone", "earphones", "vinyl", "turntable", "instrument"],
    items: [
      { name: "JBL Flip 6 Waterproof Bluetooth Speaker", category: "electronics", description: "Bold JBL Original Pro Sound with 2-way speaker system and IP67 waterproof design.", estimated_cost_inr: 8999, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=400&q=80" },
      { name: "Sony WH-CH520 Wireless Over-Ear Headphones", category: "electronics", description: "50-hour marathon battery life with customizable equalizer and multipoint Bluetooth.", estimated_cost_inr: 3990, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80" },
      { name: "Saregama Carvaan Portable Music Player", category: "electronics", description: "Preloaded with 5000 classic Hindi evergreen songs, FM/AM radio, and stereo speakers.", estimated_cost_inr: 6790, priority: "would_love", image_url: "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=400&q=80" },
      { name: "Kadence Acoustic Guitar Padded Gig Bag", category: "other", description: "Heavy foam-padded tear-resistant guitar case with dual backpack straps and front pocket.", estimated_cost_inr: 1299, priority: "would_love", image_url: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=400&q=80" },
      { name: "Vintage 3-Speed Turntable Vinyl Player", category: "electronics", description: "Suitcase-style record player with built-in stereo speakers and Bluetooth receiver.", estimated_cost_inr: 6499, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  fashion_grooming: {
    keywords: ["fashion", "clothes", "clothing", "dress", "saree", "kurta", "shirt", "wallet", "belt", "sunglasses", "perfume", "fragrance", "cologne", "watch", "grooming", "beard", "style", "traditional", "wear"],
    items: [
      { name: "Pure Silk Festive Handloom Saree with Zari", category: "fashion", description: "Traditional woven silk saree with ornate temple borders and rich matching blouse piece.", estimated_cost_inr: 4500, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80" },
      { name: "Titan Classic Minimalist Analog Watch", category: "fashion", description: "Refined stainless steel timepiece with scratch-resistant mineral glass for everyday style.", estimated_cost_inr: 4295, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=400&q=80" },
      { name: "Skinn by Titan Raw & Verge Luxury EDP Duo", category: "beauty", description: "Premium French-crafted long-lasting eau de parfum duo with citrus and woody notes.", estimated_cost_inr: 2895, priority: "would_love", image_url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=400&q=80" },
      { name: "WildHorn Genuine Leather Wallet & Belt Set", category: "fashion", description: "Handcrafted top-grain leather bi-fold wallet and reversible formal pin-buckle belt.", estimated_cost_inr: 1299, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=400&q=80" },
      { name: "Bombay Shaving Company 6-in-1 Grooming Kit", category: "beauty", description: "Precision trimmer with multiple attachments, beard growth oil, and cedarwood shampoo.", estimated_cost_inr: 1399, priority: "would_love", image_url: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=400&q=80" },
      { name: "Polarized UV400 Wayfarer Sunglasses", category: "fashion", description: "Timeless lightweight metal-reinforced sunglasses with glare-reducing polarized lenses.", estimated_cost_inr: 1899, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  jewellery: {
    keywords: ["jewellery", "jewelry", "gold", "silver", "pendant", "necklace", "bangle", "bracelet", "kada", "jhumka", "earrings", "ring"],
    items: [
      { name: "Pure Silver Pooja Thali Set", category: "jewellery", description: "Auspicious traditional pure silver engraved thali for prayers and new beginnings.", estimated_cost_inr: 5500, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80" },
      { name: "Pure Silver (925) Handcrafted Kada", category: "jewellery", description: "Solid sterling silver embossed ethnic bangle with antique oxidized finish.", estimated_cost_inr: 3499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80" },
      { name: "Antique Gold-Plated Temple Jhumka Earrings", category: "jewellery", description: "Traditional handcrafted chandelier jhumkas with ruby-tinted stones and pearl drops.", estimated_cost_inr: 1499, priority: "would_love", image_url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80" },
      { name: "Solitaire Crystal Pendant with Silver Chain", category: "jewellery", description: "Minimalist sparkling brilliant-cut stone pendant set in hallmarked 925 silver.", estimated_cost_inr: 2199, priority: "would_love", image_url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80" },
      { name: "Silver Lakshmi-Ganesh Blessing Coins (10g)", category: "jewellery", description: "999 pure silver minted coins in velvet presentation box for festive blessings.", estimated_cost_inr: 1250, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  beauty_skincare: {
    keywords: ["beauty", "skincare", "skin", "makeup", "cosmetics", "facial", "serum", "hair", "dryer", "styler"],
    items: [
      { name: "Forest Essentials Ayurvedic Bath & Body Box", category: "beauty", description: "Luxury honey, vanilla and almond body oils, shower wash, and body mist hamper.", estimated_cost_inr: 3250, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=400&q=80" },
      { name: "Philips Ionic Hair Dryer & Styler", category: "beauty", description: "ThermoProtect temperature setting with dual ionic conditioning for frizz-free shiny hair.", estimated_cost_inr: 2195, priority: "would_love", image_url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=400&q=80" },
      { name: "Rose Quartz Natural Facial Roller & Gua Sha", category: "beauty", description: "Authentic cooling gemstone face sculpting tool for lymphatic drainage and circulation.", estimated_cost_inr: 799, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=400&q=80" },
      { name: "Laneige Lip & Water Sleeping Mask Duo", category: "beauty", description: "Intense overnight hydrating moisture barrier repair for soft, plump radiant skin.", estimated_cost_inr: 1650, priority: "would_love", image_url: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=400&q=80" },
      { name: "Ultrasonic Deep Pore Face Cleansing Brush", category: "beauty", description: "Waterproof silicone vibrating sonic face cleanser with multiple intensity settings.", estimated_cost_inr: 1199, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  baby_kids: {
    keywords: ["baby", "infant", "newborn", "kid", "kids", "child", "children", "toddler", "pram", "stroller", "diaper", "crib", "onesie", "cot"],
    items: [
      { name: "Wooden Convertible Baby Crib & Rocker Cot", category: "home", description: "Multi-stage solid wood baby crib with smooth rocking cradle motion and mattress.", estimated_cost_inr: 7500, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
      { name: "LuvLap Sunshine Baby Stroller Pram", category: "toys", description: "Comfortable multi-position reclining safety stroller with 5-point safety harness.", estimated_cost_inr: 4199, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
      { name: "Philips Avent Electric Steam Sterilizer", category: "home", description: "Advanced natural steam sterilization eliminating 99.9% of germs in 6 minutes.", estimated_cost_inr: 4295, priority: "would_love", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
      { name: "12-Piece Certified Organic Cotton Newborn Hamper", category: "fashion", description: "Ultra-soft chemical-free organic cotton essentials set gentle on sensitive baby skin.", estimated_cost_inr: 1999, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
      { name: "Ergonomic 4-in-1 Baby Hipseat Carrier", category: "toys", description: "Padded lumbar support carrier evenly distributing baby weight for comfortable travel.", estimated_cost_inr: 2199, priority: "would_love", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
      { name: "Montessori Wooden Sensory Activity Toy Set", category: "toys", description: "Non-toxic natural wooden shapes, rattles, and stacking toys for cognitive development.", estimated_cost_inr: 999, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  plants_gardening: {
    keywords: ["plant", "plants", "garden", "gardening", "bonsai", "flower", "flowers", "planter", "pots", "nature", "greenery"],
    items: [
      { name: "Set of 3 Ceramic Self-Watering Planters", category: "home", description: "Minimalist glazed stoneware indoor plant pots with sub-irrigation reservoir.", estimated_cost_inr: 1299, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
      { name: "Heavy-Duty Cast Aluminum Garden Tool Set", category: "home", description: "Ergonomic soft-grip trowel, transplanter, cultivator, pruner, and garden bag.", estimated_cost_inr: 999, priority: "would_love", image_url: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=400&q=80" },
      { name: "Japanese Juniper Live Bonsai Tree in Pot", category: "home", description: "Thriving 3-year-old miniature evergreen bonsai tree symbolizing peace and balance.", estimated_cost_inr: 1499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
      { name: "Solid Brass Houseplant Mist Spray Bottle", category: "home", description: "Vintage press-pump mist sprayer for delicate indoor ferns, succulents, and orchids.", estimated_cost_inr: 699, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
      { name: "Multi-Tier Foldable Bamboo Plant Stand", category: "home", description: "Natural weather-resistant bamboo ladder shelf displaying multiple potted plants.", estimated_cost_inr: 1899, priority: "would_love", image_url: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
    ],
  },
  home_decor: {
    keywords: ["home", "decor", "interior", "living", "bedroom", "diffuser", "lamp", "lights", "bedsheet", "pillow", "diya", "pooja"],
    items: [
      { name: "Aroma Diffuser & Humidifier with 6 Oils", category: "home", description: "Ultrasonic cool mist aromatherapy diffuser with 7 ambient LED mood lighting colors.", estimated_cost_inr: 1599, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80" },
      { name: "Handcrafted Pure Brass Peacock Diya Set", category: "home", description: "Traditional south Indian auspicious brass oil lamps for the home entrance and pooja room.", estimated_cost_inr: 2450, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80" },
      { name: "Luxury Egyptian Cotton 400TC Bedding Set", category: "home", description: "Silky soft king-size sateen bedsheet with matching pillow covers.", estimated_cost_inr: 2800, priority: "would_love", image_url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80" },
      { name: "Solimo Memory Foam Orthopedic Pillows (Pair)", category: "home", description: "Ergonomic contour neck support pillows with breathable, washable jacquard covers.", estimated_cost_inr: 1699, priority: "would_love", image_url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80" },
      { name: "Smart Ambient WiFi RGB Light Bar Pair", category: "electronics", description: "Syncs with music and screen colors for immersive TV and room mood lighting.", estimated_cost_inr: 2299, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=400&q=80" },
    ],
  },
};

const OCCASION_CATALOG: Record<string, Suggestion[]> = {
  wedding: [
    { name: "Philips Digital Air Fryer 4.1L", category: "home", description: "Rapid Air technology for healthy, oil-free everyday cooking with digital touch control.", estimated_cost_inr: 6999, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=400&q=80" },
    { name: "Corelle 16-Piece Dinnerware Set", category: "home", description: "Chip-resistant, elegant triple-layer Vitrelle glass dinner set for special family gatherings.", estimated_cost_inr: 4200, priority: "would_love", image_url: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=400&q=80" },
    { name: "Pure Silver Pooja Thali Set", category: "jewellery", description: "Auspicious traditional pure silver engraved thali for prayers and new beginnings.", estimated_cost_inr: 5500, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80" },
    { name: "Prestige 3-Jar Mixer Grinder", category: "home", description: "Heavy-duty 750W copper motor with stainless steel jars for authentic Indian recipes.", estimated_cost_inr: 3499, priority: "would_love", image_url: "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?auto=format&fit=crop&w=400&q=80" },
    { name: "Luxury Egyptian Cotton Bedding Set", category: "home", description: "Silky soft 400 thread-count king size bedsheet with matching pillow covers.", estimated_cost_inr: 2800, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80" },
    { name: "Echo Dot Smart Speaker with Clock", category: "electronics", description: "Voice-controlled smart speaker with Alexa for music, smart home routines, and alarms.", estimated_cost_inr: 4499, priority: "would_love", image_url: "https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=400&q=80" },
  ],
  baby_shower: [
    { name: "Wooden Baby Crib & Rocker Cot", category: "home", description: "Convertible multi-stage solid wood baby crib with smooth rocking cradle motion.", estimated_cost_inr: 7500, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
    { name: "Philips Avent Electric Steam Sterilizer", category: "home", description: "Advanced natural steam sterilization kills 99.9% of harmful germs in just 6 minutes.", estimated_cost_inr: 4295, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
    { name: "Organic Cotton Newborn Hamper (12 Pcs)", category: "fashion", description: "Ultra-soft chemical-free certified organic cotton essentials set for gentle baby skin.", estimated_cost_inr: 1999, priority: "would_love", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
    { name: "LuvLap Sunshine Baby Stroller Pram", category: "toys", description: "Comfortable reclining safety stroller with 5-point harness and UV protective canopy.", estimated_cost_inr: 4199, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
    { name: "Quick-Dry Waterproof Baby Bed Protector", category: "home", description: "Breathable skin-friendly waterproof mattress sheet set for restful, hygienic sleep.", estimated_cost_inr: 899, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80" },
  ],
  birthday: [
    { name: "Noise ColorFit Pro Smartwatch", category: "electronics", description: "Vibrant AMOLED display with Bluetooth calling, 100+ sports modes, and health tracking.", estimated_cost_inr: 2499, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80" },
    { name: "Sony WH-CH520 Wireless Headphones", category: "electronics", description: "Lightweight over-ear headphones with 50-hour battery life and customizable equalizer.", estimated_cost_inr: 3990, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80" },
    { name: "Titan Classic Minimalist Analog Watch", category: "fashion", description: "Refined stainless steel timepiece with scratch-resistant mineral glass for everyday style.", estimated_cost_inr: 4295, priority: "would_love", image_url: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=400&q=80" },
    { name: "Kindle Paperwhite 16GB Display", category: "electronics", description: "Glare-free 300 ppi paper-like display with adjustable warm light and weeks of battery.", estimated_cost_inr: 13999, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80" },
    { name: "WildHorn Genuine Leather Gift Set", category: "fashion", description: "Handcrafted top-grain leather bi-fold wallet and reversible formal pin buckle belt.", estimated_cost_inr: 1299, priority: "would_love", image_url: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=400&q=80" },
    { name: "JBL Go 4 Portable Bluetooth Speaker", category: "electronics", description: "Punchy Pro Sound in an ultra-compact IP67 waterproof and dustproof grab-and-go body.", estimated_cost_inr: 2999, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=400&q=80" },
  ],
  house_warming: [
    { name: "Handcrafted Pure Brass Peacock Diya Set", category: "home", description: "Traditional south Indian auspicious brass oil lamps for the home entrance and pooja room.", estimated_cost_inr: 2450, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80" },
    { name: "Prestige Induction Cooktop 1600W", category: "home", description: "Energy-efficient automatic temperature control induction stove with Indian menu presets.", estimated_cost_inr: 2895, priority: "would_love", image_url: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=400&q=80" },
    { name: "Mi Smart Air Purifier 4 Compact", category: "electronics", description: "True HEPA filtration removes 99.97% of dust and allergens with real-time air quality indicator.", estimated_cost_inr: 8999, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?auto=format&fit=crop&w=400&q=80" },
    { name: "Solimo Memory Foam Orthopedic Pillows", category: "home", description: "Ergonomic contour neck support pillows with breathable, washable jacquard covers.", estimated_cost_inr: 1699, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80" },
    { name: "Wonderchef Nutri-Blend High Speed Blender", category: "home", description: "Compact smoothie maker and dry grinder with surgical-grade stainless steel blades.", estimated_cost_inr: 2799, priority: "would_love", image_url: "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?auto=format&fit=crop&w=400&q=80" },
  ],
  anniversary: [
    { name: "Titan Couple's Band Leather Watch Set", category: "fashion", description: "Timeless matching stainless steel and leather analog couple watches in luxury gift box.", estimated_cost_inr: 7995, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=400&q=80" },
    { name: "Nespresso Essenza Mini Coffee Machine", category: "electronics", description: "Ultra-compact barista-quality espresso and lungo maker with 19-bar pressure pump.", estimated_cost_inr: 14500, priority: "would_love", image_url: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=400&q=80" },
    { name: "Saregama Carvaan Portable Music Player", category: "electronics", description: "Pre-loaded with 5000 evergreen classic songs, FM radio, and high-fidelity stereo sound.", estimated_cost_inr: 6790, priority: "most_wanted", image_url: "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=400&q=80" },
    { name: "Aroma Diffuser & Humidifier with 6 Oils", category: "home", description: "Ultrasonic cool mist aromatherapy diffuser with 7 ambient LED mood lighting colors.", estimated_cost_inr: 1599, priority: "nice_to_have", image_url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80" },
  ],
};

function capitalize(s: string): string {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Generate tailored items if user asked for a specific product keyword (e.g. drone, telescope, saree, realme, etc.)
function synthesizeCustomKeywordItems(rawKeyword: string, budget?: number | null): Suggestion[] {
  const kw = capitalize(rawKeyword.trim().toLowerCase());
  const b = budget && budget > 0 ? budget : 2500;
  const isTechBrand = /^(realme|apple|iphone|samsung|oneplus|xiaomi|redmi|oppo|vivo|iqoo|pixel|sony|boat|noise|fireboltt)$/i.test(rawKeyword.trim());
  const category = isTechBrand ? "electronics" : "other";

  if (isTechBrand) {
    return [
      {
        name: `${kw} True Wireless Noise-Cancelling Earbuds`,
        category: "electronics",
        description: `Premium wireless earbuds featuring active noise cancellation, low-latency gaming mode, and deep bass.`,
        estimated_cost_inr: Math.min(b, Math.max(799, Math.round(b * 0.95))),
        priority: "most_wanted",
        image_url: resolveProductImage(`${kw} earbuds`, "electronics"),
      },
      {
        name: `${kw} Smart Fitness Watch with AMOLED Display`,
        category: "electronics",
        description: `Sleek smartwatch with continuous heart rate monitoring, sports modes, Bluetooth calling, and vibrant display.`,
        estimated_cost_inr: Math.min(b, Math.max(999, Math.round(b * 0.98))),
        priority: "most_wanted",
        image_url: resolveProductImage(`${kw} smartwatch`, "electronics"),
      },
      {
        name: `${kw} Portable Dynamic Bass Bluetooth Speaker`,
        category: "electronics",
        description: `Rugged compact wireless speaker delivering punchy sound, long battery life, and IPX5 splash resistance.`,
        estimated_cost_inr: Math.min(b, Math.max(699, Math.round(b * 0.88))),
        priority: "would_love",
        image_url: resolveProductImage(`${kw} speaker`, "electronics"),
      },
      {
        name: `${kw} Fast Charge Power Bank 20000mAh`,
        category: "electronics",
        description: `High-capacity portable battery with two-way quick charging and dual device power delivery.`,
        estimated_cost_inr: Math.min(b, Math.max(899, Math.round(b * 0.82))),
        priority: "would_love",
        image_url: resolveProductImage(`${kw} power bank`, "electronics"),
      },
      {
        name: `${kw} Wireless Stereo Neckband Earphones`,
        category: "electronics",
        description: `Lightweight flexible neckband with magnetic instant buds, fast charge support, and crystal clear call audio.`,
        estimated_cost_inr: Math.min(b, Math.max(599, Math.round(b * 0.75))),
        priority: "nice_to_have",
        image_url: resolveProductImage(`${kw} neckband`, "electronics"),
      },
    ];
  }

  return [
    {
      name: `${kw} Premium Edition Bundle`,
      category: category,
      description: `High-quality ${kw.toLowerCase()} tailored for enthusiasts with premium finish and gift packaging.`,
      estimated_cost_inr: Math.min(b, Math.round(b * 0.95)),
      priority: "most_wanted",
      image_url: resolveProductImage(rawKeyword, category),
    },
    {
      name: `Ergonomic ${kw} Starter Kit`,
      category: category,
      description: `Complete user-friendly ${kw.toLowerCase()} bundle with quick-start guide and essential gear.`,
      estimated_cost_inr: Math.min(b, Math.max(499, Math.round(b * 0.75))),
      priority: "most_wanted",
      image_url: resolveProductImage(rawKeyword, category),
    },
    {
      name: `Deluxe Protective ${kw} Travel Case`,
      category: category,
      description: `Waterproof shock-absorbing padded hard-shell case to securely store your ${kw.toLowerCase()}.`,
      estimated_cost_inr: Math.min(b, Math.max(399, Math.round(b * 0.5))),
      priority: "would_love",
      image_url: resolveProductImage(`${kw} bag case`, category),
    },
    {
      name: `Precision ${kw} Care & Maintenance Kit`,
      category: category,
      description: `Dedicated cleaning and upkeep accessories to maintain peak performance for your ${kw.toLowerCase()}.`,
      estimated_cost_inr: Math.min(b, Math.max(299, Math.round(b * 0.35))),
      priority: "nice_to_have",
      image_url: resolveProductImage(rawKeyword, category),
    },
    {
      name: `Compact Everyday ${kw} Set`,
      category: category,
      description: `Portable travel-friendly edition designed for daily convenience.`,
      estimated_cost_inr: Math.min(b, Math.max(349, Math.round(b * 0.6))),
      priority: "would_love",
      image_url: resolveProductImage(rawKeyword, category),
    },
  ];
}

function getCuratedGiftSuggestions(
  eventType: string,
  hint?: string,
  budget?: number | null,
  existingItems: string[] = [],
  count: number = 5
): Suggestion[] {
  const existingSet = new Set(existingItems.map(i => i.toLowerCase().trim()));
  const searchTokens = (hint || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(t => t.length > 2 && !["and", "the", "for", "with", "like", "likes", "love", "loves"].includes(t));

  const candidateMap = new Map<string, { item: Suggestion; score: number }>();

  const addOrScoreItem = (item: Suggestion, bonusScore: number) => {
    const key = item.name.toLowerCase().trim();
    if (existingSet.has(key)) return;

    // Ensure image_url is populated
    const enrichedItem: Suggestion = {
      ...item,
      image_url: item.image_url || resolveProductImage(item.name, item.category),
    };

    const current = candidateMap.get(key);
    if (current) {
      current.score += bonusScore;
    } else {
      let baseScore = bonusScore;
      if (budget && budget > 0) {
        const ratio = item.estimated_cost_inr / budget;
        if (ratio >= 0.5 && ratio <= 1.0) baseScore += 500; // Strong boost for exact budget fit!
        else if (ratio >= 0.2 && ratio <= 1.2) baseScore += 200;
        else if (ratio > 1.3) baseScore -= 400; // Penalize items above budget!
      }
      candidateMap.set(key, { item: enrichedItem, score: baseScore });
    }
  };

  // 1. Check matching interest domains based on search tokens
  if (searchTokens.length > 0) {
    for (const domain of Object.values(INTEREST_DOMAINS)) {
      let domainMatches = 0;
      for (const token of searchTokens) {
        if (domain.keywords.some(k => k === token || (k.length > 3 && token.length > 3 && (k.startsWith(token) || token.startsWith(k))))) {
          domainMatches += 1;
        }
      }

      if (domainMatches > 0) {
        for (const it of domain.items) {
          addOrScoreItem(it, 100 * domainMatches);
        }
      }
    }

    // Direct name / description word match across ALL items
    for (const domain of Object.values(INTEREST_DOMAINS)) {
      for (const it of domain.items) {
        const nameLower = it.name.toLowerCase();
        const descLower = it.description.toLowerCase();
        for (const token of searchTokens) {
          if (nameLower.includes(token)) {
            addOrScoreItem(it, 400); // Massive boost for exact item name match!
          } else if (descLower.includes(token)) {
            addOrScoreItem(it, 150); // Strong boost for description match!
          }
        }
      }
    }
  }

  // 2. If user provided a specific keyword hint but we found fewer than count items, synthesize custom items!
  if (searchTokens.length > 0 && candidateMap.size < count) {
    const primaryKeyword = searchTokens[0];
    const synthesized = synthesizeCustomKeywordItems(primaryKeyword, budget);
    for (const synth of synthesized) {
      addOrScoreItem(synth, 120);
    }
  }

  // 3. Supplement with Occasion catalog ONLY if user didn't ask for a specific keyword
  if (searchTokens.length === 0) {
    const normEvent = (eventType || "birthday").toLowerCase().replace(/[-]/g, "_");
    const occasionList = OCCASION_CATALOG[normEvent] || OCCASION_CATALOG.birthday || [];
    for (const it of occasionList) {
      addOrScoreItem(it, 10);
    }

    // 4. If still under count, supplement from general home/tech domains
    for (const domain of Object.values(INTEREST_DOMAINS)) {
      for (const it of domain.items) {
        addOrScoreItem(it, 1);
        if (candidateMap.size >= count * 3) break;
      }
      if (candidateMap.size >= count * 3) break;
    }
  }

  // Sort candidates by score descending
  const sortedList = Array.from(candidateMap.values()).sort((a, b) => b.score - a.score);

  let pool = sortedList;

  // If user searched for a specific brand/topic keyword, enforce topic relevance!
  if (searchTokens.length > 0) {
    const relevantOnly = sortedList.filter(c => {
      const name = c.item.name.toLowerCase();
      const desc = c.item.description.toLowerCase();
      return searchTokens.some(tok => name.includes(tok) || desc.includes(tok));
    });

    const relevantWithinBudget = budget && budget > 0
      ? relevantOnly.filter(c => c.item.estimated_cost_inr <= budget)
      : relevantOnly;

    if (relevantWithinBudget.length >= count) {
      pool = relevantWithinBudget;
    } else {
      const primaryKeyword = searchTokens[0];
      const synths = synthesizeCustomKeywordItems(primaryKeyword, budget);
      const combined = [...relevantWithinBudget];
      for (const s of synths) {
        if (!combined.some(c => c.item.name.toLowerCase() === s.name.toLowerCase())) {
          combined.push({ item: s, score: 50 });
        }
        if (combined.length >= count) break;
      }
      pool = combined;
    }
  } else if (budget && budget > 0) {
    const withinBudget = sortedList.filter(c => c.item.estimated_cost_inr <= budget);
    if (withinBudget.length >= count) {
      pool = withinBudget;
    }
  }

  // Return the top count suggestions
  const results = pool.slice(0, count).map(c => c.item);

  // If budget was explicitly specified, strictly ensure nothing exceeds budget!
  if (budget && budget > 0) {
    return results.map(r => ({
      ...r,
      estimated_cost_inr: Math.min(r.estimated_cost_inr, budget),
    }));
  }

  return results;
}

let lastGeminiError: any = null;

// Fetch AI suggestions using Google Gemini 3.6 Flash
async function fetchGeminiSuggestions(
  apiKey: string,
  modelName: string,
  eventType?: string,
  eventName?: string,
  recipientHint?: string,
  budget?: number,
  existingItems?: string[],
  count: number = 5
): Promise<Suggestion[] | null> {
  const hasBudget = budget && budget > 0;
  const targetBudget = hasBudget ? budget : 2500;
  const minTarget = hasBudget ? Math.round(budget * 0.55) : 500;

  const budgetInstruction = hasBudget
    ? `\nRULE #2: STRICT BUDGET TARGETING (₹${budget} INR).
- Target Budget: Each gift should ideally be priced between ₹${minTarget} INR and ₹${budget} INR.
- NEVER suggest any item that exceeds ₹${budget} INR!
- DO NOT suggest low-value minor accessories, cheap cables, screen protectors, or phone cases (e.g., if budget is ₹${budget}, do NOT suggest ₹199 cables or cases). Maximize gift impact with substantial, desirable standalone gifts within ₹${minTarget} to ₹${budget}.`
    : `\nRULE #2: AUTHENTIC PRICING.
- Provide genuine current Indian market prices in INR.`;

  const systemInstruction = `You are an expert, thoughtful gift advisor for 'Pickabuuu', an Indian social wishlist app.
RULE #1: 100% TOPIC RELEVANCE & STANDALONE GIFTS FIRST.
- User's Topic/Interest: "${recipientHint || 'general'}"
- Every single suggestion MUST be 100% directly related to "${recipientHint || 'this category'}".
- PRIORITIZE MAIN, STANDALONE GIFTS:
  * For tech/gadgets (like "realme", "iphone", "samsung", etc.):
    - If the user specifies or asks for a phone, and budget allows (or budget is flexible), suggest ACTUAL SMARTPHONES (e.g. Realme Narzo, Realme P1, Realme 12, iPhone 15/14/13, etc.)!
    - Also suggest major standalone electronics: Wireless Earbuds, Smartwatches, Tablets, Bluetooth Speakers, Power Banks.
    - NEVER suggest cheap cables, phone cases, screen protectors, or gaming finger sleeves unless the user explicitly asked for them!
  * For other categories (e.g. "cooking", "books", "shoes", "fashion"):
    - Suggest the core, high-impact items that someone would love to receive as a celebratory gift.
${budgetInstruction}
- Suggest authentic brand products readily available on Amazon.in, Flipkart, or official brand stores.
- Names must be concise and recognizable (max 6 words).
Return ONLY a valid JSON array of ${count} objects with schema:
[
  {
    "name": "Exact product name (max 6 words)",
    "category": "one of: fashion, footwear, beauty, electronics, books, home, toys, sports, food, jewellery, gaming, experiences, cash, gift_cards, other",
    "description": "1-2 sentence compelling description highlighting top features",
    "estimated_cost_inr": ${targetBudget},
    "priority": "one of: most_wanted, would_love, nice_to_have"
  }
]`;

  let userPrompt = `Event: ${eventType ?? "celebration"}${eventName ? ` (${eventName})` : ""}\n`;
  if (hasBudget) {
    userPrompt += `STRICT MAXIMUM BUDGET: ₹${budget} INR per gift. Every item must be priced between ₹${minTarget} and ₹${budget} INR.\n`;
  }
  if (existingItems?.length) {
    userPrompt += `Already on the list: ${existingItems.join(", ")}\n`;
  }

  if (recipientHint && recipientHint.trim()) {
    userPrompt += `\nTarget Focus / User's Topic: "${recipientHint.trim()}"
Suggest exactly ${count} substantial, standalone gifts (no cheap cables, cases, or minor accessories) that are 100% strictly about "${recipientHint.trim()}" and strictly between ₹${minTarget} and ₹${budget || "flexible"} each.`;
  } else {
    userPrompt += `\nSuggest exactly ${count} popular, thoughtful, standalone gifts for this occasion that fit the budget.`;
  }

  let activeModel = modelName || process.env.GEMINI_MODEL || "gemini-3.5-flash";
  let url = `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:generateContent?key=${apiKey}`;

  const requestBody = JSON.stringify({
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      { role: "user", parts: [{ text: userPrompt }] },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  });

  try {
    let response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: requestBody,
    });

    // If model is temporarily busy or quota-limited, try flash-lite immediately
    if (response.status === 429 || response.status === 503) {
      console.warn(`Gemini ${activeModel} busy (${response.status}), retrying with gemini-3.5-flash-lite...`);
      activeModel = "gemini-3.5-flash-lite";
      url = `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:generateContent?key=${apiKey}`;
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
      });
    }

    if (!response.ok) {
      const errText = await response.text();
      lastGeminiError = { step: "response_not_ok", status: response.status, text: errText };
      console.warn("Gemini API error status:", response.status, errText);
      return null;
    }

    const data: any = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      lastGeminiError = { step: "no_raw_text", data };
      return null;
    }

    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed) ? parsed : (parsed.suggestions || parsed.items || []);
    if (!Array.isArray(list) || list.length === 0) {
      lastGeminiError = { step: "empty_list", parsed };
      return null;
    }

    return list.slice(0, count).map((item: any) => {
      const cat = (item.category || "other").toLowerCase();
      const validCat = ALLOWED_CATEGORIES.includes(cat) ? cat : "other";
      const prio = (item.priority || "would_love").toLowerCase();
      const validPrio = ["most_wanted", "would_love", "nice_to_have"].includes(prio)
        ? prio as "most_wanted" | "would_love" | "nice_to_have"
        : "would_love";

      let rawCost = Number(item.estimated_cost_inr);
      let finalCost = rawCost && rawCost > 0 ? rawCost : (budget || 1500);

      // STRICT CAP: If user specified a budget, ensure item NEVER exceeds budget!
      if (budget && budget > 0 && finalCost > budget) {
        finalCost = Math.round(budget * (0.85 + Math.random() * 0.1));
      }

      return {
        name: String(item.name || "").slice(0, 80),
        category: validCat,
        description: String(item.description || ""),
        estimated_cost_inr: finalCost,
        priority: validPrio,
        image_url: item.image_url || resolveProductImage(item.name, validCat),
      };
    });
  } catch (err: any) {
    lastGeminiError = { step: "catch_block", message: err?.message || err };
    console.warn("Gemini suggestion processing failed:", err?.message || err);
    return null;
  }
}

// POST /api/gift-suggest
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const { event_type, event_name, recipient_hint, budget, existing_items, count } = req.body;
  const n = Math.min(Math.max(count ?? 5, 3), 8);

  // Auto-extract budget if user typed price in hint (e.g. "realme 1000", "realme under 2000", "iphone 50000", "shoes 1500 rs", "watch below 3000")
  let effectiveBudget = budget && Number(budget) > 0 ? Number(budget) : null;
  let effectiveHint = (recipient_hint || "").trim();

  if (!effectiveBudget) {
    const priceMatch = effectiveHint.match(/(?:under|below|within|upto|up to|around|budget|price|rs\.?|inr|₹)?\s*(\b\d{3,6}\b|\b\d{1,3}k\b)\s*(?:rs|inr|₹|kulla|rupees)?/i);
    if (priceMatch) {
      let rawVal = priceMatch[1].toLowerCase();
      let extracted = 0;
      if (rawVal.endsWith("k")) {
        extracted = parseInt(rawVal.replace("k", ""), 10) * 1000;
      } else {
        extracted = parseInt(rawVal, 10);
      }
      if (!isNaN(extracted) && extracted >= 100 && extracted <= 500000) {
        effectiveBudget = extracted;
        effectiveHint = effectiveHint
          .replace(priceMatch[0], "")
          .replace(/\b(under|below|within|upto|up to|around|budget|price|rs|inr|₹|kulla|rupees)\b/gi, "")
          .replace(/\s+/g, " ")
          .trim();
      }
    }
  } else {
    effectiveHint = effectiveHint
      .replace(/\b(under|below|within|upto|up to|around|budget|price|rs|inr|₹|kulla|rupees)\b/gi, "")
      .replace(/\b\d{3,6}\b/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  const fallback = () => getCuratedGiftSuggestions(event_type, effectiveHint, effectiveBudget, existing_items, n);

  // 1. First priority: Google Gemini AI (if key provided)
  const geminiKey = process.env.GEMINI_API_KEY;
  console.log("[DEBUG giftSuggest] geminiKey:", geminiKey ? `${geminiKey.slice(0, 8)}... (${geminiKey.length})` : "NONE");
  if (geminiKey && geminiKey.length > 20) {
    const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash";
    const geminiSuggestions = await fetchGeminiSuggestions(
      geminiKey,
      geminiModel,
      event_type,
      event_name,
      effectiveHint,
      effectiveBudget ?? undefined,
      existing_items,
      n
    );
    console.log("[DEBUG giftSuggest] geminiSuggestions count:", geminiSuggestions?.length);
    if (geminiSuggestions && geminiSuggestions.length > 0) {
      return ok(res, { suggestions: geminiSuggestions, _source: "gemini" });
    }
  }

  // 2. Second priority: Anthropic Claude (if key provided & valid)
  if (process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.length >= 30 && process.env.ANTHROPIC_API_KEY.startsWith("sk-ant-api")) {
    try {
      const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      const modelName = process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-20241022";

      const message = await client.messages.create({
        model: modelName,
        max_tokens: 1024,
        system: `You are a thoughtful gift advisor for an Indian wishlist app called Pickabuuu.
Suggest concrete, varied, realistic gift ideas a person would actually love matching their interests.
Keep names short (max 6 words), friendly, and relevant to Indian shopping culture.`,
        messages: [{
          role: "user",
          content: `Event: ${event_type ?? "celebration"}${event_name ? ` (${event_name})` : ""}
Recipient context: ${recipient_hint || "no extra context"}
Budget per item (INR): ${budget ?? "any"}
Already on the list: ${existing_items?.length ? existing_items.join(", ") : "nothing yet"}
Suggest exactly ${n} gift ideas.`,
        }],
        tools: [{
          name: "suggest_gifts",
          description: "Return a list of thoughtful gift ideas for the occasion",
          input_schema: {
            type: "object" as const,
            properties: {
              suggestions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string", description: "Short gift name, max 6 words" },
                    category: { type: "string", enum: ALLOWED_CATEGORIES },
                    description: { type: "string", description: "1-2 sentence description" },
                    estimated_cost_inr: { type: "number" },
                    priority: { type: "string", enum: ["most_wanted", "would_love", "nice_to_have"] },
                    image_url: { type: "string", description: "Optional image url" },
                  },
                  required: ["name", "category", "description", "priority"],
                },
              },
            },
            required: ["suggestions"],
          },
        }],
        tool_choice: { type: "tool", name: "suggest_gifts" },
      });

      const toolBlock = message.content.find(
        (c): c is Anthropic.ToolUseBlock => c.type === "tool_use" && c.name === "suggest_gifts"
      );
      const rawSuggestions = (toolBlock?.input as any)?.suggestions ?? [];
      if (Array.isArray(rawSuggestions) && rawSuggestions.length > 0) {
        const suggestions = rawSuggestions.map((s: any) => ({
          ...s,
          image_url: s.image_url || resolveProductImage(s.name, s.category),
        }));
        return ok(res, { suggestions });
      }
    } catch (e: any) {
      console.warn("Anthropic API call failed, serving smart matched suggestions:", e?.message || e);
    }
  }

  // 3. Robust instant fallback to curated local catalog
  return ok(res, { suggestions: fallback(), _source: "fallback", _hasKey: Boolean(process.env.GEMINI_API_KEY), _lastGeminiError: lastGeminiError });
});

export default router;
