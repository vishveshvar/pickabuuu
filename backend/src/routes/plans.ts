import { Router, Request, Response } from "express";
import path from "path";
import Anthropic from "@anthropic-ai/sdk";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { upload, verifyImageMagicBytes } from "../middleware/upload";
import { ok, created, badRequest, notFound, forbidden, serverError, noContent } from "../utils/response";

const router = Router();

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeSlug(eventType: string, eventName?: string): string {
  const base = [eventType, eventName].filter(Boolean).join(" ")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 8);
  return base ? `${base}-${suffix}` : suffix;
}

function bucketOffset(bucket: string): number {
  const map: Record<string, number> = {
    "90_days": 90, "60_days": 60, "30_days": 30,
    "2_weeks": 14, "1_week": 7, "day_before": 1, "day_of": 0,
  };
  return map[bucket] ?? 0;
}

function addDays(date: Date, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function computeDueDate(eventDate: Date, bucket: string): string {
  return addDays(eventDate, -bucketOffset(bucket));
}

interface RawTask { title: string; category: string; bucket: string }

const BASE_TASKS: RawTask[] = [
  { title: "Set your event date and lock it in", category: "Admin", bucket: "90_days" },
  { title: "Create a contact list of all guests to invite", category: "Admin", bucket: "60_days" },
  { title: "Send invitations", category: "Admin", bucket: "30_days" },
  { title: "Confirm final guest count", category: "Admin", bucket: "2_weeks" },
  { title: "Prepare a run-of-day timeline", category: "Admin", bucket: "1_week" },
  { title: "Charge all devices and camera equipment", category: "Admin", bucket: "day_before" },
];

const EVENT_TYPE_TASKS: Record<string, RawTask[]> = {
  BIRTHDAY: [
    { title: "Book venue or confirm home setup", category: "Venue", bucket: "60_days" },
    { title: "Plan decoration theme", category: "Decoration", bucket: "30_days" },
    { title: "Order birthday cake", category: "Food", bucket: "2_weeks" },
    { title: "Arrange return gifts for guests", category: "Gifts", bucket: "2_weeks" },
    { title: "Confirm cake delivery time", category: "Food", bucket: "day_before" },
    { title: "Set up decoration", category: "Decoration", bucket: "day_before" },
    { title: "Welcome guests and manage entry", category: "Admin", bucket: "day_of" },
    { title: "Cake cutting ceremony", category: "Admin", bucket: "day_of" },
    { title: "Distribute return gifts", category: "Gifts", bucket: "day_of" },
  ],
  WEDDING: [
    { title: "Book venue", category: "Venue", bucket: "90_days" },
    { title: "Finalize guest list", category: "Admin", bucket: "90_days" },
    { title: "Book caterer", category: "Food", bucket: "90_days" },
    { title: "Book photographer and videographer", category: "Photography", bucket: "90_days" },
    { title: "Book pandit and confirm muhurtam", category: "Ceremony", bucket: "90_days" },
    { title: "Bridal wear shopping", category: "Fashion", bucket: "90_days" },
    { title: "Groom wear shopping", category: "Fashion", bucket: "60_days" },
    { title: "Book mehendi artist", category: "Beauty", bucket: "60_days" },
    { title: "Book DJ or live band", category: "Entertainment", bucket: "60_days" },
    { title: "Book decorator", category: "Decoration", bucket: "60_days" },
    { title: "Finalize menu with caterer", category: "Food", bucket: "30_days" },
    { title: "Send wedding invitations", category: "Admin", bucket: "30_days" },
    { title: "Arrange accommodation for outstation guests", category: "Admin", bucket: "30_days" },
    { title: "Order return gifts", category: "Gifts", bucket: "30_days" },
    { title: "Confirm all vendor bookings", category: "Admin", bucket: "2_weeks" },
    { title: "Bridal trial makeup and hair", category: "Beauty", bucket: "1_week" },
    { title: "Prepare wedding day timeline and share with vendors", category: "Admin", bucket: "1_week" },
    { title: "Prepare payment envelopes for vendors", category: "Admin", bucket: "day_before" },
    { title: "Mehendi ceremony", category: "Ceremony", bucket: "day_before" },
    { title: "Wedding ceremony", category: "Ceremony", bucket: "day_of" },
    { title: "Pheras and rituals", category: "Ceremony", bucket: "day_of" },
    { title: "Reception", category: "Admin", bucket: "day_of" },
  ],
  BABY_SHOWER: [
    { title: "Book venue or confirm home setup", category: "Venue", bucket: "60_days" },
    { title: "Decide theme and colour palette", category: "Decoration", bucket: "60_days" },
    { title: "Send invitations", category: "Admin", bucket: "30_days" },
    { title: "Book caterer or arrange homemade food", category: "Food", bucket: "30_days" },
    { title: "Order cake", category: "Food", bucket: "2_weeks" },
    { title: "Arrange baby shower games and activities", category: "Entertainment", bucket: "2_weeks" },
    { title: "Arrange return gifts", category: "Gifts", bucket: "2_weeks" },
    { title: "Set up decoration", category: "Decoration", bucket: "day_before" },
    { title: "Arrange seating and gift table", category: "Admin", bucket: "day_of" },
    { title: "Run shower games and activities", category: "Entertainment", bucket: "day_of" },
  ],
  HOUSE_WARMING: [
    { title: "Book pandit and confirm puja muhurtam", category: "Ceremony", bucket: "60_days" },
    { title: "Arrange puja items and samagri", category: "Ceremony", bucket: "30_days" },
    { title: "Send invitations", category: "Admin", bucket: "30_days" },
    { title: "Book caterer or arrange food", category: "Food", bucket: "30_days" },
    { title: "Order return gifts", category: "Gifts", bucket: "2_weeks" },
    { title: "Deep clean and decorate the home", category: "Decoration", bucket: "day_before" },
    { title: "Arrange fresh flowers and rangoli", category: "Decoration", bucket: "day_before" },
    { title: "Griha pravesh puja", category: "Ceremony", bucket: "day_of" },
    { title: "Serve food and receive blessings", category: "Food", bucket: "day_of" },
    { title: "Distribute return gifts", category: "Gifts", bucket: "day_of" },
  ],
  GRADUATION: [
    { title: "Book restaurant or venue for celebration dinner", category: "Venue", bucket: "30_days" },
    { title: "Arrange photographer", category: "Photography", bucket: "30_days" },
    { title: "Send invitations to close family and friends", category: "Admin", bucket: "2_weeks" },
    { title: "Order graduation cake", category: "Food", bucket: "2_weeks" },
    { title: "Plan special gift or keepsake", category: "Gifts", bucket: "2_weeks" },
    { title: "Confirm restaurant reservation", category: "Venue", bucket: "day_before" },
    { title: "Photograph in graduation robe", category: "Photography", bucket: "day_of" },
  ],
  ANNIVERSARY: [
    { title: "Book restaurant or venue", category: "Venue", bucket: "30_days" },
    { title: "Plan a surprise element or special gift", category: "Gifts", bucket: "30_days" },
    { title: "Book photographer if doing a photoshoot", category: "Photography", bucket: "30_days" },
    { title: "Arrange flowers and decoration", category: "Decoration", bucket: "day_before" },
    { title: "Confirm reservation", category: "Venue", bucket: "day_before" },
    { title: "Celebrate", category: "Admin", bucket: "day_of" },
  ],
  NAAMKARAN: [
    { title: "Book pandit and confirm naming ceremony muhurtam", category: "Ceremony", bucket: "60_days" },
    { title: "Select the baby's name", category: "Admin", bucket: "60_days" },
    { title: "Book venue or confirm home setup", category: "Venue", bucket: "60_days" },
    { title: "Arrange traditional outfit for baby", category: "Fashion", bucket: "30_days" },
    { title: "Send invitations", category: "Admin", bucket: "30_days" },
    { title: "Arrange puja items", category: "Ceremony", bucket: "2_weeks" },
    { title: "Order return gifts", category: "Gifts", bucket: "2_weeks" },
    { title: "Set up decoration", category: "Decoration", bucket: "day_before" },
    { title: "Naming ceremony ritual", category: "Ceremony", bucket: "day_of" },
    { title: "Distribute return gifts", category: "Gifts", bucket: "day_of" },
  ],
  SEEMANTHAM: [
    { title: "Book pandit and confirm valaikappu muhurtam", category: "Ceremony", bucket: "60_days" },
    { title: "Book venue or confirm home setup", category: "Venue", bucket: "60_days" },
    { title: "Send invitations to family and close friends", category: "Admin", bucket: "30_days" },
    { title: "Arrange traditional bangles and valaikappu items", category: "Ceremony", bucket: "30_days" },
    { title: "Book caterer or arrange homemade food", category: "Food", bucket: "30_days" },
    { title: "Arrange traditional outfit for mother-to-be", category: "Fashion", bucket: "2_weeks" },
    { title: "Arrange return gifts (vethala pakku, sarees, sweets)", category: "Gifts", bucket: "2_weeks" },
    { title: "Set up decoration", category: "Decoration", bucket: "day_before" },
    { title: "Valaikappu ceremony ritual", category: "Ceremony", bucket: "day_of" },
    { title: "Distribute return gifts and prasadam", category: "Gifts", bucket: "day_of" },
  ],
  ENGAGEMENT: [
    { title: "Book venue for engagement ceremony", category: "Venue", bucket: "60_days" },
    { title: "Finalise engagement rings", category: "Admin", bucket: "60_days" },
    { title: "Book photographer and videographer", category: "Photography", bucket: "60_days" },
    { title: "Send invitations", category: "Admin", bucket: "30_days" },
    { title: "Book caterer and finalise menu", category: "Food", bucket: "30_days" },
    { title: "Book decorator and confirm floral setup", category: "Decoration", bucket: "30_days" },
    { title: "Shop for outfits", category: "Fashion", bucket: "30_days" },
    { title: "Arrange return gifts", category: "Gifts", bucket: "2_weeks" },
    { title: "Confirm all vendor bookings", category: "Admin", bucket: "1_week" },
    { title: "Bridal trial makeup and hair", category: "Beauty", bucket: "1_week" },
    { title: "Ring exchange ceremony", category: "Ceremony", bucket: "day_of" },
    { title: "Photo session", category: "Photography", bucket: "day_of" },
  ],
  DIWALI: [
    { title: "Plan guest list and send invitations", category: "Admin", bucket: "30_days" },
    { title: "Order diyas, candles, and lights for decoration", category: "Decoration", bucket: "30_days" },
    { title: "Plan or order mithai and snacks", category: "Food", bucket: "2_weeks" },
    { title: "Buy or arrange Diwali gift hampers", category: "Gifts", bucket: "2_weeks" },
    { title: "Plan rangoli designs", category: "Decoration", bucket: "2_weeks" },
    { title: "Shop for traditional outfits", category: "Fashion", bucket: "2_weeks" },
    { title: "Set up lights and decoration outside home", category: "Decoration", bucket: "day_before" },
    { title: "Prepare rangoli at entrance", category: "Decoration", bucket: "day_of" },
    { title: "Perform Lakshmi puja", category: "Ceremony", bucket: "day_of" },
    { title: "Distribute sweets and gifts to guests", category: "Gifts", bucket: "day_of" },
  ],
  EID: [
    { title: "Plan guest list and send invitations for Eid gathering", category: "Admin", bucket: "30_days" },
    { title: "Plan or order biryani and traditional Eid dishes", category: "Food", bucket: "2_weeks" },
    { title: "Buy Eidi gifts and envelopes", category: "Gifts", bucket: "2_weeks" },
    { title: "Shop for new traditional outfits (kurta, sherwani, abaya)", category: "Fashion", bucket: "2_weeks" },
    { title: "Arrange seviyan and desserts", category: "Food", bucket: "1_week" },
    { title: "Set up decoration and table arrangement", category: "Decoration", bucket: "day_before" },
    { title: "Eid prayers", category: "Ceremony", bucket: "day_of" },
    { title: "Distribute Eidi to children", category: "Gifts", bucket: "day_of" },
    { title: "Host family feast and celebrate", category: "Food", bucket: "day_of" },
  ],
  OTHER: [
    { title: "Define the purpose and theme of your event", category: "Admin", bucket: "60_days" },
    { title: "Book venue or confirm home setup", category: "Venue", bucket: "60_days" },
    { title: "Send invitations", category: "Admin", bucket: "30_days" },
    { title: "Arrange food and beverages", category: "Food", bucket: "30_days" },
    { title: "Arrange decoration", category: "Decoration", bucket: "2_weeks" },
    { title: "Confirm all arrangements", category: "Admin", bucket: "1_week" },
    { title: "Manage setup and guest welcome", category: "Admin", bucket: "day_of" },
  ],
};

// normalise event type to a lookup key
function normaliseType(t: string): string {
  return t.toUpperCase().replace(/[^A-Z]/g, "_");
}

const SERVICE_TASKS: Record<string, RawTask[]> = {
  "Photography & Video": [
    { title: "Research and shortlist photographers", category: "Photography", bucket: "60_days" },
    { title: "Book photographer and confirm package", category: "Photography", bucket: "30_days" },
    { title: "Share event timeline with photographer", category: "Photography", bucket: "1_week" },
    { title: "Prepare list of must-have shots", category: "Photography", bucket: "day_before" },
  ],
  "Food & Beverage": [
    { title: "Shortlist caterers and request quotes", category: "Food", bucket: "60_days" },
    { title: "Do a food tasting with your preferred caterer", category: "Food", bucket: "30_days" },
    { title: "Confirm final menu and headcount with caterer", category: "Food", bucket: "2_weeks" },
    { title: "Confirm caterer arrival time and setup requirements", category: "Food", bucket: "day_before" },
    { title: "Ensure food setup and service is running smoothly", category: "Food", bucket: "day_of" },
  ],
  "Decoration": [
    { title: "Browse decoration ideas and pick a theme", category: "Decoration", bucket: "60_days" },
    { title: "Book decorator and confirm theme", category: "Decoration", bucket: "30_days" },
    { title: "Share inspiration images with decorator", category: "Decoration", bucket: "2_weeks" },
    { title: "Confirm decoration setup time", category: "Decoration", bucket: "day_before" },
  ],
  "Entertainment": [
    { title: "Research and shortlist entertainment options", category: "Entertainment", bucket: "60_days" },
    { title: "Book DJ, band, or performer", category: "Entertainment", bucket: "30_days" },
    { title: "Share event timeline and song preferences", category: "Entertainment", bucket: "1_week" },
    { title: "Confirm sound and equipment setup time", category: "Entertainment", bucket: "day_before" },
  ],
  "Beauty & Wellness": [
    { title: "Book makeup artist and hair stylist", category: "Beauty", bucket: "60_days" },
    { title: "Do a trial run for bridal or event look", category: "Beauty", bucket: "2_weeks" },
    { title: "Confirm appointment time on event day", category: "Beauty", bucket: "day_before" },
  ],
  "Ceremony & Rituals": [
    { title: "Book pandit or officiant", category: "Ceremony", bucket: "60_days" },
    { title: "Confirm muhurtam and ritual list", category: "Ceremony", bucket: "30_days" },
    { title: "Arrange all puja items and samagri", category: "Ceremony", bucket: "1_week" },
    { title: "Set up puja space", category: "Ceremony", bucket: "day_before" },
  ],
  "Planning & Coordination": [
    { title: "Research and hire an event coordinator", category: "Planning", bucket: "90_days" },
    { title: "Share full event plan with coordinator", category: "Planning", bucket: "30_days" },
    { title: "Final walkthrough with coordinator", category: "Planning", bucket: "day_before" },
  ],
  "Gifts & Return Gifts": [
    { title: "Decide on return gift idea", category: "Gifts", bucket: "30_days" },
    { title: "Order return gifts", category: "Gifts", bucket: "2_weeks" },
    { title: "Pack and label return gifts", category: "Gifts", bucket: "day_before" },
    { title: "Distribute return gifts to guests", category: "Gifts", bucket: "day_of" },
  ],
  "Stationery & Invitations": [
    { title: "Design and finalise invitation", category: "Stationery", bucket: "30_days" },
    { title: "Send digital or printed invitations", category: "Stationery", bucket: "30_days" },
    { title: "Send reminder message to guests", category: "Stationery", bucket: "1_week" },
  ],
  "Venues": [
    { title: "Visit and shortlist venues", category: "Venue", bucket: "90_days" },
    { title: "Book venue and sign agreement", category: "Venue", bucket: "60_days" },
    { title: "Confirm parking and access details with venue", category: "Venue", bucket: "1_week" },
    { title: "Do a final venue walkthrough", category: "Venue", bucket: "day_before" },
  ],
  "Fashion & Styling": [
    { title: "Shortlist outfits for the event", category: "Fashion", bucket: "60_days" },
    { title: "Finalise and purchase or rent outfit", category: "Fashion", bucket: "30_days" },
    { title: "Do a full outfit trial including accessories", category: "Fashion", bucket: "1_week" },
  ],
  "Rentals": [
    { title: "Identify rental needs (tables, chairs, AV, crockery)", category: "Rentals", bucket: "30_days" },
    { title: "Book rental vendor and confirm delivery time", category: "Rentals", bucket: "2_weeks" },
    { title: "Confirm rental delivery and setup", category: "Rentals", bucket: "day_before" },
  ],
};

const LARGE_CROWD_TASKS: RawTask[] = [
  { title: "Hire a day-of coordinator", category: "Planning", bucket: "30_days" },
  { title: "Arrange valet or parking attendants", category: "Admin", bucket: "2_weeks" },
  { title: "Set up multiple food counters", category: "Food", bucket: "day_before" },
];

function generateTasks(
  eventDate: Date,
  eventType: string,
  services: string[],
  hasCatering: boolean,
  guestCountRange: string,
): { title: string; category: string; due_bucket: string; due_date: string; sort_order: number }[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const key = normaliseType(eventType);
  const allRaw: RawTask[] = [
    ...BASE_TASKS,
    ...(EVENT_TYPE_TASKS[key] ?? []),
  ];

  for (const svc of services) {
    if (svc === "Food & Beverage" && hasCatering && SERVICE_TASKS["Food & Beverage"]) {
      allRaw.push(...SERVICE_TASKS["Food & Beverage"]);
    } else if (svc !== "Food & Beverage" && SERVICE_TASKS[svc]) {
      allRaw.push(...SERVICE_TASKS[svc]);
    }
  }

  if (guestCountRange === "200+") {
    allRaw.push(...LARGE_CROWD_TASKS);
  }

  // deduplicate by title
  const seen = new Set<string>();
  const unique = allRaw.filter(t => { if (seen.has(t.title)) return false; seen.add(t.title); return true; });

  // compute due dates, sort ascending
  const withDates = unique.map(t => ({
    title: t.title,
    category: t.category,
    due_bucket: t.bucket,
    due_date: computeDueDate(eventDate, t.bucket),
  })).sort((a, b) => a.due_date.localeCompare(b.due_date));

  return withDates.map((t, i) => ({ ...t, sort_order: i }));
}

// ─── Budget helpers ──────────────────────────────────────────────────────────

const BUDGET_WEIGHTS: Record<string, Record<string, number>> = {
  WEDDING:      { Venue: 0.25, Catering: 0.30, Decoration: 0.15, Photography: 0.12, Beauty: 0.05, Entertainment: 0.05, Fashion: 0.04, "Return Gifts": 0.02, Ceremony: 0.01, Miscellaneous: 0.01 },
  BIRTHDAY:     { Venue: 0.20, Catering: 0.35, Decoration: 0.20, Photography: 0.12, Cake: 0.05, Entertainment: 0.05, "Return Gifts": 0.03 },
  BABY_SHOWER:  { Venue: 0.20, Catering: 0.35, Decoration: 0.20, Photography: 0.10, "Return Gifts": 0.10, Miscellaneous: 0.05 },
  HOUSE_WARMING:{ Catering: 0.40, Decoration: 0.20, Ceremony: 0.15, "Return Gifts": 0.10, Invitations: 0.05, Miscellaneous: 0.10 },
  GRADUATION:   { Venue: 0.35, Catering: 0.35, Photography: 0.15, Cake: 0.05, Gifts: 0.10 },
  ANNIVERSARY:  { Venue: 0.35, Catering: 0.30, Decoration: 0.15, Photography: 0.10, Gifts: 0.10 },
  NAAMKARAN:    { Catering: 0.35, Decoration: 0.20, Ceremony: 0.20, "Return Gifts": 0.15, Fashion: 0.10 },
  SEEMANTHAM:   { Catering: 0.35, Decoration: 0.20, Ceremony: 0.20, "Return Gifts": 0.15, Fashion: 0.10 },
  ENGAGEMENT:   { Venue: 0.25, Catering: 0.30, Decoration: 0.15, Photography: 0.12, Beauty: 0.05, Fashion: 0.08, "Return Gifts": 0.05 },
  DIWALI:       { Decoration: 0.30, Food: 0.30, Gifts: 0.20, Fashion: 0.10, Ceremony: 0.10 },
  EID:          { Food: 0.40, Gifts: 0.25, Fashion: 0.20, Decoration: 0.10, Miscellaneous: 0.05 },
  OTHER:        { Venue: 0.25, Catering: 0.35, Decoration: 0.20, Miscellaneous: 0.20 },
};
function getWeights(eventType: string) {
  return BUDGET_WEIGHTS[normaliseType(eventType)] ?? BUDGET_WEIGHTS.BIRTHDAY;
}

const MARKET_RANGES: Record<string, Record<string, [number, number]>> = {
  metro: {
    Venue: [30000, 200000], Catering: [400, 1200], Decoration: [20000, 100000],
    Photography: [20000, 80000], Beauty: [10000, 40000], Entertainment: [15000, 60000],
    "Return Gifts": [100, 500], Ceremony: [5000, 25000], Fashion: [15000, 80000],
  },
  tier2: {
    Venue: [20000, 140000], Catering: [280, 840], Decoration: [14000, 70000],
    Photography: [14000, 56000], Beauty: [7000, 28000], Entertainment: [10500, 42000],
    "Return Gifts": [70, 350], Ceremony: [3500, 17500], Fashion: [10500, 56000],
  },
};
const METRO_CITIES = ["Chennai", "Bangalore", "Mumbai", "Delhi", "Hyderabad"];
function cityTier(city: string) { return METRO_CITIES.includes(city) ? "metro" : "tier2"; }

function computeBudgetBreakdown(totalBudget: number, eventType: string, city: string, cateringBudget?: number) {
  const weights = getWeights(eventType);
  const ranges = MARKET_RANGES[cityTier(city)];
  let remaining = totalBudget;
  const rows: any[] = [];

  if (cateringBudget) {
    remaining -= cateringBudget;
    rows.push({ category: "Catering", recommended_amount: cateringBudget, percentage: Math.round(cateringBudget / totalBudget * 100), user_set: true });
  }

  for (const [cat, pct] of Object.entries(weights)) {
    if (cateringBudget && cat === "Catering") continue;
    const adj = cateringBudget ? pct / (1 - (weights["Catering"] ?? 0)) : pct;
    const amount = Math.round((cateringBudget ? remaining : totalBudget) * adj);
    const [lo, hi] = ranges[cat] ?? [0, 0];
    const status = amount >= hi ? "on_track" : amount >= lo ? "on_track" : amount >= lo * 0.7 ? "tight" : "low";
    rows.push({ category: cat, recommended_amount: amount, percentage: Math.round(adj * 100), market_low: lo, market_high: hi, status });
  }
  return rows;
}

// Tier estimates: [budgetTotal, standardTotal, premiumTotal] per guest bucket per city tier
const TIER_ESTIMATES: Record<string, Record<string, Record<string, [number, number, number]>>> = {
  BIRTHDAY: {
    metro: { "Under 25": [15000, 30000, 60000], "25–50": [30000, 60000, 120000], "50–100": [50000, 100000, 200000], "100–200": [80000, 160000, 320000], "200+": [130000, 260000, 520000] },
    tier2: { "Under 25": [10000, 20000, 40000], "25–50": [20000, 40000, 80000], "50–100": [35000, 70000, 140000], "100–200": [56000, 112000, 224000], "200+": [90000, 182000, 364000] },
  },
  WEDDING: {
    metro: { "Under 25": [150000, 300000, 600000], "25–50": [250000, 500000, 1000000], "50–100": [400000, 800000, 1600000], "100–200": [600000, 1200000, 2400000], "200+": [900000, 1800000, 3600000] },
    tier2: { "Under 25": [105000, 210000, 420000], "25–50": [175000, 350000, 700000], "50–100": [280000, 560000, 1120000], "100–200": [420000, 840000, 1680000], "200+": [630000, 1260000, 2520000] },
  },
};
function getTierEstimates(eventType: string, guestRange: string, city: string) {
  const key = normaliseType(eventType);
  const t = (TIER_ESTIMATES[key] ?? TIER_ESTIMATES.BIRTHDAY)[cityTier(city)];
  const g = t[guestRange] ?? t["50–100"] ?? [50000, 100000, 200000];
  const guests = { "Under 25": 20, "25–50": 37, "50–100": 75, "100–200": 150, "200+": 250 }[guestRange] ?? 75;
  return [
    { tier_name: "Budget", total_estimate: g[0], per_head_estimate: Math.round(g[0] / guests), description: "Essential setup, home catering, simple decoration" },
    { tier_name: "Standard", total_estimate: g[1], per_head_estimate: Math.round(g[1] / guests), description: "Rented venue, outside caterer, themed decoration, photographer" },
    { tier_name: "Premium", total_estimate: g[2], per_head_estimate: Math.round(g[2] / guests), description: "Hotel or premium venue, full buffet, elaborate decoration, photo + video" },
  ];
}

// ─── Routes ─────────────────────────────────────────────────────────────────

// POST /api/plans — create plan + generate tasks
router.post("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const { event_type, event_name, culture_style, event_date, city, guest_count_range, venue_type, venue_name,
      has_catering, food_preference, catering_spread, catering_budget, total_budget, selected_services } = req.body;

    if (!event_type || !event_date || !city || !guest_count_range || !venue_type)
      return badRequest(res, "event_type, event_date, city, guest_count_range and venue_type are required");

    const slug = makeSlug(event_type, event_name);
    const services: string[] = Array.isArray(selected_services) ? selected_services : [];
    const eventDateObj = new Date(event_date);

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `INSERT INTO event_plans (slug, user_id, event_type, event_name, culture_style, event_date, city, guest_count_range,
          venue_type, venue_name, has_catering, food_preference, catering_spread, catering_budget,
          total_budget, selected_services)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [slug, req.user!.user_id, event_type, event_name ?? null, culture_style ?? null, event_date, city, guest_count_range,
         venue_type, venue_name ?? null, has_catering ? 1 : 0, food_preference ?? null,
         catering_spread ?? null, catering_budget ?? null, total_budget ?? null, JSON.stringify(services)]
      );

      const [rows] = await conn.query("SELECT id FROM event_plans WHERE slug = ?", [slug]) as any;
      const planId = rows[0].id;

      const tasks = generateTasks(eventDateObj, event_type, services, !!has_catering, guest_count_range);
      if (tasks.length) {
        const vals = tasks.map(t => [planId, t.title, t.category, t.due_bucket, t.due_date, t.sort_order]);
        await conn.query(
          "INSERT INTO plan_tasks (plan_id, title, category, due_bucket, due_date, sort_order) VALUES ?",
          [vals]
        );
      }

      await conn.commit();
      return created(res, { slug });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (e) { return serverError(res, e); }
});

// GET /api/plans — list user's plans
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const [plans] = await db.query(
      `SELECT p.*,
        COUNT(t.id) AS total_tasks,
        SUM(t.is_done) AS done_tasks
       FROM event_plans p
       LEFT JOIN plan_tasks t ON t.plan_id = p.id
       WHERE p.user_id = ?
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      [req.user!.user_id]
    ) as any;
    return ok(res, plans);
  } catch (e) { return serverError(res, e); }
});

// GET /api/plans/public/:slug — public view (no auth)
router.get("/public/:slug", async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM event_plans WHERE slug = ? AND is_published = 1", [req.params.slug]) as any;
    if (!rows.length) return notFound(res, "Plan not found or not published");
    const plan = rows[0];

    const [tasks] = await db.query("SELECT * FROM plan_tasks WHERE plan_id = ? ORDER BY sort_order", [plan.id]) as any;
    const [guests] = await db.query(
      "SELECT rsvp_status, COUNT(*) AS cnt FROM plan_guests WHERE plan_id = ? GROUP BY rsvp_status",
      [plan.id]
    ) as any;

    const guestSummary = { invited: 0, confirmed: 0, declined: 0, total: 0 };
    for (const g of guests) { guestSummary[g.rsvp_status as keyof typeof guestSummary] = Number(g.cnt); guestSummary.total += Number(g.cnt); }

    return ok(res, { plan, tasks, guest_summary: guestSummary });
  } catch (e) { return serverError(res, e); }
});

// GET /api/plans/:slug — owner view
router.get("/:slug", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM event_plans WHERE slug = ?", [req.params.slug]) as any;
    if (!rows.length) return notFound(res, "Plan not found");
    const plan = rows[0];
    if (plan.user_id !== req.user!.user_id) return forbidden(res);

    const [tasks] = await db.query("SELECT * FROM plan_tasks WHERE plan_id = ? ORDER BY sort_order", [plan.id]) as any;
    const [guests] = await db.query("SELECT * FROM plan_guests WHERE plan_id = ? ORDER BY created_at", [plan.id]) as any;
    const [inspiration] = await db.query("SELECT * FROM plan_inspiration WHERE plan_id = ? ORDER BY sort_order", [plan.id]) as any;

    const services: string[] = Array.isArray(plan.selected_services)
      ? plan.selected_services
      : JSON.parse(plan.selected_services ?? "[]");
    let budget: any = null;
    if (plan.total_budget) {
      budget = { type: "breakdown", rows: computeBudgetBreakdown(plan.total_budget, plan.event_type, plan.city, plan.catering_budget ?? undefined) };
    } else if (!plan.budget_tier) {
      budget = { type: "tiers", tiers: getTierEstimates(plan.event_type, plan.guest_count_range, plan.city) };
    } else {
      const tiers = getTierEstimates(plan.event_type, plan.guest_count_range, plan.city);
      const chosen = tiers.find(t => t.tier_name.toLowerCase() === plan.budget_tier);
      if (chosen) budget = { type: "breakdown", rows: computeBudgetBreakdown(chosen.total_estimate, plan.event_type, plan.city) };
    }

    return ok(res, { plan, tasks, guests, inspiration, budget, vendor_services: services });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/plans/:slug — update plan details
router.put("/:slug", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM event_plans WHERE slug = ?", [req.params.slug]) as any;
    if (!rows.length) return notFound(res, "Plan not found");
    if (rows[0].user_id !== req.user!.user_id) return forbidden(res);

    const body = req.body;
    const sets: string[] = [];
    const vals: any[] = [];

    if ("event_name"       in body) { sets.push("event_name = ?");       vals.push(body.event_name ?? null); }
    if ("culture_style"    in body) { sets.push("culture_style = ?");    vals.push(body.culture_style ?? null); }
    if ("event_date"       in body) { sets.push("event_date = ?");       vals.push(body.event_date ?? null); }
    if ("city"             in body) { sets.push("city = ?");             vals.push(body.city ?? null); }
    if ("guest_count_range" in body){ sets.push("guest_count_range = ?");vals.push(body.guest_count_range ?? null); }
    if ("venue_type"       in body) { sets.push("venue_type = ?");       vals.push(body.venue_type ?? null); }
    if ("venue_name"       in body) { sets.push("venue_name = ?");       vals.push(body.venue_name ?? null); }
    if ("has_catering"     in body) { sets.push("has_catering = ?");     vals.push(body.has_catering ? 1 : 0); }
    if ("food_preference"  in body) { sets.push("food_preference = ?");  vals.push(body.food_preference ?? null); }
    if ("catering_spread"  in body) { sets.push("catering_spread = ?");  vals.push(body.catering_spread ?? null); }
    if ("catering_budget"  in body) { sets.push("catering_budget = ?");  vals.push(body.catering_budget ?? null); }
    if ("total_budget"     in body) { sets.push("total_budget = ?");     vals.push(body.total_budget ?? null); }
    if ("selected_services" in body){ sets.push("selected_services = ?");vals.push(body.selected_services ? JSON.stringify(body.selected_services) : null); }
    if ("budget_tier"      in body) { sets.push("budget_tier = ?");      vals.push(body.budget_tier ?? null); }

    if (sets.length) {
      vals.push(req.params.slug);
      await db.query(`UPDATE event_plans SET ${sets.join(", ")} WHERE slug = ?`, vals);
    }
    return ok(res, { slug: req.params.slug });
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/plans/:slug
router.delete("/:slug", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM event_plans WHERE slug = ?", [req.params.slug]) as any;
    if (!rows.length) return notFound(res, "Plan not found");
    if (rows[0].user_id !== req.user!.user_id) return forbidden(res);
    await db.query("DELETE FROM event_plans WHERE slug = ?", [req.params.slug]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

// PUT /api/plans/:slug/publish
router.put("/:slug/publish", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM event_plans WHERE slug = ?", [req.params.slug]) as any;
    if (!rows.length) return notFound(res, "Plan not found");
    if (rows[0].user_id !== req.user!.user_id) return forbidden(res);
    await db.query("UPDATE event_plans SET is_published = 1 WHERE slug = ?", [req.params.slug]);
    const publicUrl = `${process.env.FRONTEND_URL || "http://localhost:8080"}/plan/${req.params.slug}`;
    return ok(res, { slug: req.params.slug, public_url: publicUrl });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/plans/:slug/unpublish
router.put("/:slug/unpublish", requireAuth, async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM event_plans WHERE slug = ?", [req.params.slug]) as any;
    if (!rows.length) return notFound(res, "Plan not found");
    if (rows[0].user_id !== req.user!.user_id) return forbidden(res);
    await db.query("UPDATE event_plans SET is_published = 0 WHERE slug = ?", [req.params.slug]);
    return ok(res, { slug: req.params.slug });
  } catch (e) { return serverError(res, e); }
});

// ── Tasks ────────────────────────────────────────────────────────────────────

async function getPlanBySlug(slug: string, userId: string, res: Response): Promise<any | null> {
  const [rows] = await db.query("SELECT * FROM event_plans WHERE slug = ?", [slug]) as any;
  if (!rows.length) { notFound(res, "Plan not found"); return null; }
  if (rows[0].user_id !== userId) { forbidden(res); return null; }
  return rows[0];
}

router.post("/:slug/tasks", requireAuth, async (req: Request, res: Response) => {
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;
    const { title, category, due_bucket, due_date, cost } = req.body;
    if (!title || !due_bucket) return badRequest(res, "title and due_bucket required");
    // Calculate sort_order from due_bucket so custom tasks sort correctly among generated ones
    const bucketSortOrder: Record<string, number> = {
      "90_days": 100, "60_days": 200, "30_days": 300,
      "2_weeks": 400, "1_week": 500, "day_before": 600, "day_of": 700,
    };
    const sortOrder = bucketSortOrder[due_bucket] ?? 999;
    const [r] = await db.query(
      "INSERT INTO plan_tasks (plan_id, title, category, due_bucket, due_date, cost, is_custom, sort_order) VALUES (?,?,?,?,?,?,1,?)",
      [plan.id, title, category ?? null, due_bucket, due_date ?? null, cost ?? null, sortOrder]
    ) as any;
    return created(res, { id: r.insertId });
  } catch (e) { return serverError(res, e); }
});

router.put("/:slug/tasks/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;
    const { title, category, is_done, due_bucket, due_date, cost } = req.body;

    const sets: string[] = [];
    const vals: any[] = [];
    if (title !== undefined)     { sets.push("title = ?");      vals.push(title); }
    if (category !== undefined)  { sets.push("category = ?");   vals.push(category); }
    if (is_done !== undefined)   { sets.push("is_done = ?");    vals.push(is_done ? 1 : 0); }
    if (due_bucket !== undefined){ sets.push("due_bucket = ?"); vals.push(due_bucket); }
    if (due_date !== undefined)  { sets.push("due_date = ?");   vals.push(due_date || null); }
    if (cost !== undefined)      { sets.push("cost = ?");       vals.push(cost === "" || cost === null ? null : Number(cost)); }

    if (sets.length) {
      vals.push(req.params.id, plan.id);
      await db.query(`UPDATE plan_tasks SET ${sets.join(", ")} WHERE id = ? AND plan_id = ?`, vals);
    }
    return ok(res, { id: req.params.id });
  } catch (e) { return serverError(res, e); }
});

router.delete("/:slug/tasks/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;
    await db.query("DELETE FROM plan_tasks WHERE id = ? AND plan_id = ?", [req.params.id, plan.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

// ── Guests ───────────────────────────────────────────────────────────────────

router.post("/:slug/guests", requireAuth, async (req: Request, res: Response) => {
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;
    const { name, phone, email, rsvp_status } = req.body;
    if (!name) return badRequest(res, "name required");
    const [r] = await db.query(
      "INSERT INTO plan_guests (plan_id, name, phone, email, rsvp_status) VALUES (?,?,?,?,?)",
      [plan.id, name, phone ?? null, email ?? null, rsvp_status ?? "invited"]
    ) as any;
    return created(res, { id: r.insertId });
  } catch (e) { return serverError(res, e); }
});

// POST /plans/:slug/guests/bulk — import multiple guests at once
router.post("/:slug/guests/bulk", requireAuth, async (req: Request, res: Response) => {
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;
    const { guests } = req.body as { guests: { name: string; phone?: string; email?: string }[] };
    if (!Array.isArray(guests) || !guests.length) return badRequest(res, "guests array required");

    const rows = guests
      .filter(g => g.name?.trim())
      .map(g => [plan.id, g.name.trim(), g.phone?.trim() || null, g.email?.trim() || null, "invited"]);

    if (!rows.length) return badRequest(res, "No valid guests found");

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const inserted: { id: number; name: string; phone: string | null; email: string | null; rsvp_status: string }[] = [];
      for (const row of rows) {
        const [r] = await conn.query(
          "INSERT INTO plan_guests (plan_id, name, phone, email, rsvp_status) VALUES (?,?,?,?,?)",
          row
        ) as any;
        inserted.push({ id: r.insertId, name: row[1] as string, phone: row[2] as string | null, email: row[3] as string | null, rsvp_status: "invited" });
      }
      await conn.commit();
      return created(res, { imported: inserted.length, guests: inserted });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (e) { return serverError(res, e); }
});

router.put("/:slug/guests/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;
    const gBody = req.body;
    const gSets: string[] = [];
    const gVals: any[] = [];
    if ("name"        in gBody) { gSets.push("name = ?");        gVals.push(gBody.name ?? null); }
    if ("phone"       in gBody) { gSets.push("phone = ?");       gVals.push(gBody.phone ?? null); }
    if ("email"       in gBody) { gSets.push("email = ?");       gVals.push(gBody.email ?? null); }
    if ("rsvp_status" in gBody) { gSets.push("rsvp_status = ?"); gVals.push(gBody.rsvp_status ?? null); }
    if (gSets.length) {
      gVals.push(req.params.id, plan.id);
      await db.query(`UPDATE plan_guests SET ${gSets.join(", ")} WHERE id = ? AND plan_id = ?`, gVals);
    }
    return ok(res, { id: req.params.id });
  } catch (e) { return serverError(res, e); }
});

router.delete("/:slug/guests/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;
    await db.query("DELETE FROM plan_guests WHERE id = ? AND plan_id = ?", [req.params.id, plan.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

// ── Inspiration ──────────────────────────────────────────────────────────────

router.post("/:slug/inspiration", requireAuth, upload.single("image"), verifyImageMagicBytes, async (req: Request, res: Response) => {
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;
    const { source_url, caption } = req.body;
    let image_url: string | null = null;
    if (req.file) {
      const base = process.env.UPLOAD_BASE_URL || "http://localhost:4000/uploads";
      image_url = `${base}/${path.basename(req.file.path)}`;
    }
    const [[{ max_sort }]] = await db.query(
      "SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM plan_inspiration WHERE plan_id = ?",
      [plan.id]
    ) as any;
    const [r] = await db.query(
      "INSERT INTO plan_inspiration (plan_id, image_url, source_url, caption, sort_order) VALUES (?,?,?,?,?)",
      [plan.id, image_url, source_url ?? null, caption ?? null, (max_sort as number) + 1]
    ) as any;
    return created(res, { id: r.insertId, image_url });
  } catch (e) { return serverError(res, e); }
});

router.delete("/:slug/inspiration/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;
    await db.query("DELETE FROM plan_inspiration WHERE id = ? AND plan_id = ?", [req.params.id, plan.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

// ── AI Chat ──────────────────────────────────────────────────────────────────

router.post("/:slug/ai-chat", requireAuth, async (req: Request, res: Response) => {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.length > 20);
  const hasAnthropic = Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.length >= 30 && process.env.ANTHROPIC_API_KEY.startsWith("sk-ant-api"));

  if (!hasGemini && !hasAnthropic) return badRequest(res, "AI not configured");
  try {
    const plan = await getPlanBySlug(req.params.slug, req.user!.user_id, res);
    if (!plan) return;

    const { message, history } = req.body as {
      message: string;
      history?: { role: "user" | "assistant"; content: string }[];
    };
    if (!message?.trim()) return badRequest(res, "message required");

    const services: string[] = Array.isArray(plan.selected_services)
      ? plan.selected_services
      : JSON.parse(plan.selected_services ?? "[]");

    const daysToEvent = Math.ceil((new Date(plan.event_date).getTime() - Date.now()) / 86400000);
    const METRO_CITIES = ["Chennai", "Bangalore", "Mumbai", "Delhi", "Hyderabad", "Kolkata", "Pune"];
    const cityTier = METRO_CITIES.includes(plan.city) ? "metro" : "tier-2";

    const systemPrompt = `You are Pika, an expert Indian event planning assistant for Pickabuuu.

== PLAN CONTEXT ==
Event type: ${plan.event_type.replace(/_/g, " ")}
Event name: ${plan.event_name || "Not named"}
Cultural style: ${plan.culture_style || "Not specified"}
Date: ${plan.event_date} (${daysToEvent > 0 ? `${daysToEvent} days away` : daysToEvent === 0 ? "today" : "past"})
City: ${plan.city} (${cityTier} city)
Guests: ${plan.guest_count_range}
Venue type: ${plan.venue_type.replace(/_/g, " ")}${plan.venue_name ? ` — ${plan.venue_name}` : ""}
Catering: ${plan.has_catering ? `Yes (${plan.catering_spread || "spread TBD"}, food pref: ${plan.food_preference || "any"})` : "No catering"}
Total budget: ${plan.total_budget ? `₹${Number(plan.total_budget).toLocaleString("en-IN")}` : "Not specified"}
Services needed: ${services.length ? services.join(", ") : "None selected"}

== YOUR ROLE ==
Answer any question about this plan: vendor recommendations, pricing, rituals, timeline, checklists, what to prioritise, cultural traditions, etc.

Be concrete and specific:
- Give real INR price ranges for ${plan.city} (${cityTier} pricing)
- Metro cities (Mumbai, Delhi, Bangalore, Chennai, Hyderabad): higher costs
- Tier-2 cities: roughly 25–35% lower than metro
- Mention specific vendor types to look for in ${plan.city}
- If cultural style is specified, tailor ritual/decoration/food advice to that community
- Be friendly, warm, conversational — not formal
- Keep answers focused and practical, under 200 words unless a detailed breakdown is needed
- Use ₹ and Indian formats (lakhs, etc.)`;

    // 1. First priority: Google Gemini
    if (hasGemini) {
      const geminiModel = process.env.GEMINI_MODEL || "gemini-3.6-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${process.env.GEMINI_API_KEY}`;

      const contents = (history ?? []).map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }));
      contents.push({ role: "user", parts: [{ text: message }] });

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }]
            },
            contents,
            generationConfig: {
              maxOutputTokens: 600,
              temperature: 0.7,
            }
          })
        });

        if (response.ok) {
          const data: any = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
          return ok(res, { reply: text });
        }
        console.warn("Gemini event chat error:", response.status, await response.text());
      } catch (geminiErr: any) {
        console.warn("Gemini fetch failed:", geminiErr?.message || geminiErr);
      }
    }

    // 2. Fallback: Anthropic
    if (hasAnthropic) {
      const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
      const priorMessages: Anthropic.MessageParam[] = (history ?? []).map(m => ({
        role: m.role,
        content: m.content,
      }));
      priorMessages.push({ role: "user", content: message });

      const modelName = process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-20241022";
      const response = await client.messages.create({
        model: modelName,
        max_tokens: 600,
        system: systemPrompt,
        messages: priorMessages,
      });

      const text = response.content.find(c => c.type === "text")?.text ?? "";
      return ok(res, { reply: text });
    }

    return serverError(res, new Error("AI providers failed to generate reply"));
  } catch (e: any) {
    if (e.status === 429) return res.status(429).json({ error: "Rate limited — try again shortly." });
    return serverError(res, e);
  }
});

export default router;
