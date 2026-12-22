// Comprehensive list of major Indian occasions — names in English only.
// Used inside CreateWishlist (event picker). NOT shown on landing page.

export interface OccasionEntry {
  value: string;
  label: string;
  group: string;
  themePrimary: string; // HSL components
  themeBg: string;
}

// OCCASIONS and OCCASION_GROUPS are now fetched dynamically from the backend API.

/**
 * Vivid, evocative add-prompts shown in the "Don't forget to add" rail.
 * Always show at least 4. Event-aware where possible — the rest fall back to evergreen prompts.
 */
export const EVERGREEN_PROMPTS: { name: string; category: string; hint: string }[] = [
  { name: "Something I'll use every day", category: "other", hint: "A daily-use upgrade" },
  { name: "A small luxury", category: "beauty", hint: "Something I'd never buy for myself" },
  { name: "A fun weekend experience", category: "experiences", hint: "Movies, brunch, a class" },
  { name: "Something for my desk or room", category: "home", hint: "Decor that brings joy" },
  { name: "A hobby upgrade", category: "experiences", hint: "Tools or kit for what I love doing" },
  { name: "A personalised keepsake", category: "other", hint: "Something engraved or hand-made" },
  { name: "A book I've been meaning to read", category: "books", hint: "Fiction, memoir, anything" },
  { name: "A cosy evening", category: "home", hint: "A throw, candles, a diffuser" },
];

const OCCASION_PROMPTS: Record<string, { name: string; category: string; hint: string }[]> = {
  wedding: [
    { name: "Honeymoon fund contribution", category: "experiences", hint: "Help us start married life with a memory" },
    { name: "Heirloom kitchenware", category: "home", hint: "Brass, copper or hand-thrown ceramic" },
    { name: "Gold coin / shagun", category: "cash", hint: "Traditional and always treasured" },
    { name: "Couple's experience", category: "experiences", hint: "Spa day, dinner, a workshop together" },
  ],
  house_warming: [
    { name: "Statement vase or art piece", category: "home", hint: "A focal point for our new walls" },
    { name: "A plant we'll watch grow", category: "home", hint: "Easy-care indoor friends" },
    { name: "Premium kitchenware", category: "home", hint: "Knives, board, pour-over kit" },
    { name: "Smart home gadget", category: "electronics", hint: "Speaker, lights, doorbell" },
  ],
  baby_shower: [
    { name: "Diaper fund contribution", category: "cash", hint: "The most-needed gift, honestly" },
    { name: "First-year clothing set", category: "fashion", hint: "0-12 month essentials" },
    { name: "Storybook library starter", category: "books", hint: "Build a love of reading early" },
    { name: "Baby monitor or tech", category: "electronics", hint: "Peace of mind for new parents" },
  ],
  diwali: [
    { name: "Gold coin or silver bar", category: "jewellery", hint: "The auspicious classic" },
    { name: "Artisanal sweets hamper", category: "food", hint: "Mithai from a beloved store" },
    { name: "Brass diya or pooja set", category: "home", hint: "Festive home essentials" },
    { name: "Designer kandil / lights", category: "home", hint: "Light up the home in style" },
  ],
  birthday: [
    { name: "Something I'll use every day", category: "other", hint: "Make it a daily reminder" },
    { name: "A small luxury", category: "beauty", hint: "Premium skincare or fragrance" },
    { name: "A fun weekend experience", category: "experiences", hint: "Concert, dinner, escape room" },
    { name: "Tech I've been eyeing", category: "electronics", hint: "Gadget upgrade" },
  ],
  anniversary: [
    { name: "A romantic dinner experience", category: "experiences", hint: "A restaurant we've been saving" },
    { name: "Personalised jewellery", category: "jewellery", hint: "Engraved or with our date" },
    { name: "A weekend getaway fund", category: "experiences", hint: "Pool together for a stay" },
    { name: "Photo book of memories", category: "other", hint: "Curated keepsake" },
  ],
};

export function getSmartPrompts(eventValue: string, exclude: string[] = []): { name: string; category: string; hint: string }[] {
  const occasion = OCCASION_PROMPTS[eventValue] ?? [];
  const fallback = EVERGREEN_PROMPTS;
  const merged = [...occasion, ...fallback];
  const seen = new Set(exclude.map((s) => s.toLowerCase().trim()));
  const filtered = merged.filter((p) => !seen.has(p.name.toLowerCase().trim()));
  // Always return at least 4 unique
  return filtered.slice(0, Math.max(4, filtered.length > 8 ? 8 : filtered.length));
}
