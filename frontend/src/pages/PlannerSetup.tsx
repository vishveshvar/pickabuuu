import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ChevronLeft, Loader2, Plus,
  PartyPopper, Heart, Baby, Home, GraduationCap, Star, Sparkles, CalendarCheck, Sun, Moon,
  Building2, Camera, UtensilsCrossed, Flower2, Music2, Scissors, ClipboardList, Gift,
  Mail, Shirt, Truck, Gem, Flower,
  Hotel, TreePine, Waves, Crown, Tent, HelpCircle, Layers,
  Flame, Volume2, Car, Cake, PenLine,
  ImagePlus, Music, Umbrella, Radio, Shield,
} from "lucide-react";

const EVENT_TYPES = [
  { label: "Birthday", value: "birthday", icon: PartyPopper },
  { label: "Wedding", value: "wedding", icon: Heart },
  { label: "Baby Shower", value: "baby_shower", icon: Baby },
  { label: "House Warming", value: "house_warming", icon: Home },
  { label: "Graduation", value: "graduation", icon: GraduationCap },
  { label: "Anniversary", value: "anniversary", icon: Star },
  { label: "Naamkaran", value: "naamkaran", icon: Sparkles },
  { label: "Seemantham", value: "seemantham", icon: Flower },
  { label: "Engagement", value: "engagement", icon: Gem },
  { label: "Diwali", value: "diwali", icon: Sun },
  { label: "Eid", value: "eid", icon: Moon },
  { label: "Other", value: "other", icon: CalendarCheck },
];

const VENUE_TYPES = [
  { label: "At Home",          value: "at_home",        icon: Home },
  { label: "Hotel",            value: "hotel",           icon: Hotel },
  { label: "Restaurant",       value: "restaurant",      icon: UtensilsCrossed },
  { label: "Banquet Hall",     value: "rented_hall",     icon: Building2 },
  { label: "Outdoor / Garden", value: "outdoor",         icon: TreePine },
  { label: "Farmhouse",        value: "farmhouse",       icon: Tent },
  { label: "Rooftop",          value: "rooftop",         icon: Layers },
  { label: "Resort",           value: "resort",          icon: Waves },
  { label: "Palace / Heritage",value: "palace",          icon: Crown },
  { label: "Community Hall",   value: "community_hall",  icon: Building2 },
  { label: "Not Decided Yet",  value: "not_decided",     icon: HelpCircle },
];

const VENUE_SUGGESTIONS: Record<string, string[]> = {
  hotel: [
    "Taj", "Oberoi", "ITC Grand", "JW Marriott", "Hyatt Regency",
    "The Leela Palace", "Radisson Blu", "Novotel", "Sheraton Grand",
    "Hilton", "Courtyard by Marriott", "Four Points by Sheraton",
    "Lemon Tree Premier", "Trident", "Park Hyatt",
  ],
  restaurant: [
    "Barbeque Nation", "Mainland China", "The Spice Route", "Oh! Calcutta",
    "Karavalli", "Peshawri", "Bukhara", "Indian Accent", "Trishna",
    "A2B - Adyar Ananda Bhavan", "Saravana Bhavan", "Copper Chimney",
    "Punjabi By Nature", "Smoke House Deli",
  ],
  rented_hall: [
    "Royal Banquets", "Grand Mahal", "Crystal Palace Banquets",
    "Orchid Banquets", "Celebration Hall", "Diamond Banquets",
    "Prestige Banquets", "Emerald Hall", "Golden Tulip Banquets",
    "Sovereign Banquet Hall", "Monarch Hall",
  ],
  outdoor: [
    "Nehru Park", "Cubbon Park", "Lalbagh Gardens", "Eco Park",
    "Botanical Gardens", "Garden Estate", "Turf Club Ground",
  ],
  farmhouse: [
    "Green Valley Farmhouse", "Nature's Nest", "Golden Acres",
    "Countryside Retreat", "Harvest Fields", "Mango Grove Farmhouse",
    "Sunrise Farmhouse", "Palmview Farms",
  ],
  rooftop: [
    "Skyline Terrace", "Cloud Nine Rooftop", "Above & Beyond",
    "Sky Lounge", "Rooftop Garden Venue", "The Altitude",
  ],
  resort: [
    "Club Mahindra", "Sterling Resorts", "Fern Resorts", "Aamby Valley",
    "The Tamara", "Orange County Resort", "Evolve Back",
    "SwaSwara", "Wildflower Hall",
  ],
  palace: [
    "Taj Lake Palace", "Samode Palace", "Neemrana Fort Palace",
    "Umaid Bhawan Palace", "Jai Mahal Palace", "Rambagh Palace",
    "Alila Fort Bishangarh", "Chomu Palace", "Tijara Fort Palace",
  ],
  community_hall: [
    "Rotary Club Hall", "Lions Club Hall", "Town Hall",
    "Cultural Centre", "Municipal Community Hall", "Welfare Centre",
  ],
};

const GUEST_RANGES = ["Under 25", "25–50", "50–100", "100–200", "200+"];

const FOOD_PREFS = [
  { label: "Veg only", value: "veg" },
  { label: "Non-veg", value: "non_veg" },
  { label: "Both", value: "both" },
];

const CATERING_SPREADS = [
  { label: "Full sit-down meal",      value: "sit_down" },
  { label: "Buffet",                  value: "buffet" },
  { label: "Live food counters",      value: "live_counters" },
  { label: "Traditional feast",       value: "traditional_feast" },
  { label: "Evening snacks & drinks", value: "snacks" },
  { label: "Light refreshments",      value: "light_refreshments" },
  { label: "Cocktail or high tea",    value: "cocktail" },
  { label: "Not sure yet",            value: "unsure" },
  { label: "Other",                   value: "other" },
];

const SERVICES = [
  { label: "Venues",                   value: "Venues",                   icon: Building2 },
  { label: "Photography & Video",      value: "Photography & Video",      icon: Camera },
  { label: "Food & Beverage",          value: "Food & Beverage",          icon: UtensilsCrossed },
  { label: "Decoration",               value: "Decoration",               icon: Flower2 },
  { label: "Entertainment",            value: "Entertainment",            icon: Music2 },
  { label: "Sound & Lighting",         value: "Sound & Lighting",         icon: Volume2 },
  { label: "Beauty & Wellness",        value: "Beauty & Wellness",        icon: Sparkles },
  { label: "Mehendi / Henna",          value: "Mehendi / Henna",          icon: PenLine },
  { label: "Fashion & Styling",        value: "Fashion & Styling",        icon: Shirt },
  { label: "Planning & Coordination",  value: "Planning & Coordination",  icon: ClipboardList },
  { label: "Ceremony & Rituals",       value: "Ceremony & Rituals",       icon: Flame },
  { label: "Cake & Confectionery",     value: "Cake & Confectionery",     icon: Cake },
  { label: "Gifts & Return Gifts",     value: "Gifts & Return Gifts",     icon: Gift },
  { label: "Stationery & Invitations", value: "Stationery & Invitations", icon: Mail },
  { label: "Transportation",           value: "Transportation",           icon: Car },
  { label: "Rentals",                  value: "Rentals",                  icon: Truck },
  { label: "Photo Booth",              value: "Photo Booth",              icon: ImagePlus },
  { label: "Dhol & Live Music",        value: "Dhol & Live Music",        icon: Music },
  { label: "Tent & Shamiyana",         value: "Tent & Shamiyana",         icon: Umbrella },
  { label: "Live Streaming",           value: "Live Streaming",           icon: Radio },
  { label: "Event Security",           value: "Event Security",           icon: Shield },
];

const DEFAULT_SERVICES: Record<string, string[]> = {
  birthday: ["Photography & Video", "Food & Beverage", "Decoration", "Entertainment", "Gifts & Return Gifts", "Stationery & Invitations"],
  wedding: SERVICES.map(s => s.value),
  baby_shower: ["Photography & Video", "Food & Beverage", "Decoration", "Gifts & Return Gifts", "Ceremony & Rituals", "Stationery & Invitations"],
  house_warming: ["Food & Beverage", "Decoration", "Ceremony & Rituals", "Gifts & Return Gifts", "Stationery & Invitations"],
  graduation: ["Photography & Video", "Food & Beverage", "Decoration", "Stationery & Invitations"],
  anniversary: ["Photography & Video", "Food & Beverage", "Decoration", "Entertainment"],
  naamkaran: ["Food & Beverage", "Decoration", "Ceremony & Rituals", "Gifts & Return Gifts", "Stationery & Invitations"],
  seemantham: ["Food & Beverage", "Decoration", "Ceremony & Rituals", "Gifts & Return Gifts", "Stationery & Invitations"],
};

const CULTURAL_STYLES = [
  // Hindu — Regional
  "Tamil Hindu",
  "Telugu Hindu",
  "Kannada Hindu",
  "Malayalam Hindu (Nair / Menon)",
  "Marathi Hindu",
  "Gujarati Hindu",
  "Rajasthani Hindu",
  "Punjabi Hindu",
  "Bengali Hindu",
  "Odia Hindu",
  "Assamese Hindu",
  "Bihari Hindu",
  "UP / Lucknowi Hindu",
  "Kashmiri Pandit",
  "Konkani Hindu",
  "Tulu Hindu",
  "Coorgi / Kodava",
  "Sindhi Hindu",
  "Kutchi Hindu",
  "North East Hindu",
  // Muslim
  "Tamil Muslim (Rowther / Lebbai)",
  "Dakhni / Hyderabadi Muslim",
  "Kerala Muslim (Mappila)",
  "Bohra Muslim",
  "Memon Muslim",
  "Punjabi Muslim",
  "Bengali Muslim",
  "UP / Lucknowi Muslim",
  "Rajasthani Muslim",
  "Kashmiri Muslim",
  "Gujarati Muslim",
  "Konkani Muslim (Navayat)",
  // Sikh
  "Punjabi Sikh",
  // Jain
  "Gujarati Jain",
  "Rajasthani Jain",
  "Digambara Jain",
  // Christian
  "Goan Catholic",
  "Kerala Christian (Syrian / Nasrani)",
  "Tamil Christian",
  "Anglo-Indian",
  "North East Christian",
  "Mangalorean Catholic",
  // Parsi / Zoroastrian
  "Parsi / Zoroastrian",
  // Others
  "Buddhist",
  "Mixed / Intercommunity",
];

const INDIAN_CITIES = [
  "Agra", "Ahmedabad", "Ajmer", "Aligarh", "Allahabad", "Amritsar", "Aurangabad",
  "Bangalore", "Bareilly", "Bhopal", "Bhubaneswar", "Chandigarh", "Chennai",
  "Coimbatore", "Dehradun", "Delhi", "Dhanbad", "Durgapur", "Erode",
  "Faridabad", "Ghaziabad", "Goa", "Gorakhpur", "Gurgaon", "Guwahati",
  "Gwalior", "Hubli", "Hyderabad", "Indore", "Jabalpur", "Jaipur",
  "Jalandhar", "Jammu", "Jamshedpur", "Jodhpur", "Kanpur", "Kochi",
  "Kolkata", "Kozhikode", "Lucknow", "Ludhiana", "Madurai", "Mangalore",
  "Meerut", "Mumbai", "Mysore", "Nagpur", "Nashik", "Navi Mumbai",
  "Noida", "Patna", "Pimpri-Chinchwad", "Pune", "Raipur", "Rajkot",
  "Ranchi", "Salem", "Shimla", "Siliguri", "Srinagar", "Surat",
  "Thiruvananthapuram", "Tiruchirappalli", "Tiruppur", "Udaipur", "Vadodara",
  "Varanasi", "Vijayawada", "Visakhapatnam", "Warangal",
];

function StepChip({ n, active, done }: { n: number; active: boolean; done: boolean }) {
  return (
    <div className={cn("h-1.5 flex-1 rounded-full transition-all duration-300",
      done || active ? "bg-primary" : "bg-border")} />
  );
}

export default function PlannerSetup() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth?mode=signin");
  }, [user, authLoading]);

  // Step 1
  const [eventType, setEventType] = useState("");
  const [eventName, setEventName] = useState("");
  const [cultureStyle, setCultureStyle] = useState("");
  const [showCultureSuggestions, setShowCultureSuggestions] = useState(false);

  // Step 2
  const [eventDate, setEventDate] = useState("");
  const [city, setCity] = useState("");
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [guestRange, setGuestRange] = useState("");

  // Step 3
  const [venueType, setVenueType] = useState("");
  const [venueName, setVenueName] = useState("");
  const [hasSpecificVenue, setHasSpecificVenue] = useState<boolean | null>(null);
  const [showVenueSuggestions, setShowVenueSuggestions] = useState(false);

  // Step 4
  const [hasCatering, setHasCatering] = useState<boolean | null>(null);
  const [foodPref, setFoodPref] = useState("");
  const [cateringSpread, setCateringSpread] = useState("");
  const [cateringBudget, setCateringBudget] = useState("");
  const [services, setServices] = useState<string[]>([]);
  const [customServiceInput, setCustomServiceInput] = useState("");

  // Step 5
  const [budget, setBudget] = useState("");

  const today = new Date().toISOString().slice(0, 10);

  const selectEventType = (val: string) => {
    setEventType(val);
  };

  const toggleService = (val: string) => {
    setServices(prev => prev.includes(val) ? prev.filter(s => s !== val) : [...prev, val]);
  };

  const addCustomService = () => {
    const val = customServiceInput.trim();
    if (!val) return;
    if (!services.includes(val)) setServices(prev => [...prev, val]);
    setCustomServiceInput("");
  };

  const validate = (): string | null => {
    if (step === 1 && !eventType) return "Select an event type";
    if (step === 2) {
      if (!eventDate) return "Enter the event date";
      if (!city) return "Select a city";
      if (!guestRange) return "Select a guest count";
    }
    if (step === 3 && !venueType) return "Select a venue type";
    return null;
  };

  const next = () => {
    const err = validate();
    if (err) { toast.error(err); return; }
    window.scrollTo({ top: 0, behavior: "smooth" });
    setStep(s => s + 1);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const data = await api.post<any>("/plans", {
        event_type: eventType,
        event_name: eventName || undefined,
        culture_style: cultureStyle || undefined,
        event_date: eventDate,
        city,
        guest_count_range: guestRange,
        venue_type: venueType,
        venue_name: hasSpecificVenue ? (venueName || undefined) : undefined,
        has_catering: hasCatering ?? false,
        food_preference: hasCatering ? foodPref || undefined : undefined,
        catering_spread: hasCatering ? cateringSpread || undefined : undefined,
        catering_budget: hasCatering && cateringBudget ? Number(cateringBudget) : undefined,
        total_budget: budget ? Number(budget) : undefined,
        selected_services: services,
      });
      navigate(`/planner/${data.slug}`);
    } catch (err: any) {
      toast.error(err.message ?? "Failed to create plan");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Plan Your Event" noindex />
      <SiteHeader />
      <main className="container max-w-2xl py-14">

        {/* Progress */}
        <div className="flex items-center gap-2 mb-10">
          {step > 1 && (
            <button onClick={() => setStep(s => s - 1)} className="text-muted-foreground hover:text-foreground transition mr-2">
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          {[1, 2, 3, 4, 5].map(n => <StepChip key={n} n={n} active={n === step} done={n < step} />)}
          <span className="text-xs text-muted-foreground ml-2 shrink-0">{step} of 5</span>
        </div>

        {/* Step 1 — Event Type */}
        {step === 1 && (
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-3">Step 1</div>
            <h1 className="font-display text-3xl text-primary mb-2">What kind of event?</h1>
            <p className="text-muted-foreground font-light mb-8">We'll build a personalised checklist for you.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-8">
              {EVENT_TYPES.map(({ label, value, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => selectEventType(value)}
                  className={cn(
                    "group flex flex-col items-center gap-2.5 p-4 rounded-2xl border-2 transition-all text-center",
                    eventType === value
                      ? "border-primary bg-primary/5 shadow-soft"
                      : "border-border hover:border-primary/60 hover:bg-primary/5 bg-card"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-6 w-6 transition-colors",
                      eventType === value
                        ? "text-primary"
                        : "text-muted-foreground group-hover:text-primary"
                    )}
                    strokeWidth={1.5}
                  />
                  <span
                    className={cn(
                      "text-xs font-medium leading-tight transition-colors",
                      eventType === value
                        ? "text-primary"
                        : "text-foreground/80 group-hover:text-primary"
                    )}
                  >{label}</span>
                </button>
              ))}
            </div>
            {eventType && (
              <div className="mb-8 space-y-5">
                <div>
                  <Label className="mb-2 block">Give it a name <span className="text-muted-foreground font-normal text-xs">(optional)</span></Label>
                  <Input value={eventName} onChange={e => setEventName(e.target.value)} placeholder="e.g. Priya's 30th Birthday" className="h-12 rounded-xl" />
                </div>
                <div>
                  <Label className="mb-1 block">Cultural style / tradition <span className="text-muted-foreground font-normal text-xs">(optional)</span></Label>
                  <p className="text-xs text-muted-foreground mb-2">We'll tailor rituals and vendor suggestions to your community.</p>
                  <div className="relative">
                    <Input
                      value={cultureStyle}
                      onChange={e => { setCultureStyle(e.target.value); setShowCultureSuggestions(true); }}
                      onFocus={() => setShowCultureSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowCultureSuggestions(false), 150)}
                      placeholder="e.g. Tamil Hindu, Dakhni Muslim, Punjabi Sikh…"
                      className="h-12 rounded-xl"
                      autoComplete="off"
                    />
                    {showCultureSuggestions && cultureStyle.trim().length > 0 && (() => {
                      const q = cultureStyle.trim().toLowerCase();
                      const matches = CULTURAL_STYLES.filter(c => c.toLowerCase().includes(q));
                      return matches.length > 0 ? (
                        <div className="absolute z-20 top-full mt-1 w-full bg-card border border-border rounded-xl shadow-card overflow-hidden max-h-52 overflow-y-auto">
                          {matches.slice(0, 8).map(c => (
                            <button
                              key={c}
                              onMouseDown={() => { setCultureStyle(c); setShowCultureSuggestions(false); }}
                              className="w-full text-left px-4 py-2.5 text-sm text-foreground/80 hover:bg-primary/5 hover:text-primary transition-colors"
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                      ) : null;
                    })()}
                  </div>
                </div>
              </div>
            )}
            <Button onClick={next} disabled={!eventType} className="w-full h-12 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 shadow-none font-semibold tracking-[0.12em] uppercase text-[11px]">Continue</Button>
          </div>
        )}

        {/* Step 2 — Date & Location */}
        {step === 2 && (
          <form onSubmit={e => { e.preventDefault(); next(); }}>
            <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-3">Step 2</div>
            <h1 className="font-display text-3xl text-primary mb-2">Date and location</h1>
            <p className="text-muted-foreground font-light mb-8">We'll use this to set your task deadlines.</p>
            <div className="space-y-5 mb-8">

              <div>
                <Label className="mb-2 block">Event date <span className="text-destructive">*</span></Label>
                <Input type="date" min={today} value={eventDate} onChange={e => setEventDate(e.target.value)} className="h-12 rounded-xl" required />
              </div>

              <div>
                <Label className="mb-2 block">City <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Input
                    value={city}
                    onChange={e => { setCity(e.target.value); setShowCitySuggestions(true); }}
                    onFocus={() => setShowCitySuggestions(true)}
                    onBlur={() => setTimeout(() => setShowCitySuggestions(false), 150)}
                    placeholder="Type your city…"
                    className="h-12 rounded-xl"
                    autoComplete="off"
                    required
                  />
                  {showCitySuggestions && city.trim().length > 0 && (() => {
                    const q = city.trim().toLowerCase();
                    const matches = INDIAN_CITIES.filter(c => c.toLowerCase().startsWith(q) && c.toLowerCase() !== q);
                    return matches.length > 0 ? (
                      <div className="absolute z-20 top-full mt-1 w-full bg-card border border-border rounded-xl shadow-card overflow-hidden">
                        {matches.slice(0, 6).map(c => (
                          <button
                            key={c}
                            onMouseDown={() => { setCity(c); setShowCitySuggestions(false); }}
                            className="w-full text-left px-4 py-2.5 text-sm text-foreground/80 hover:bg-primary/5 hover:text-primary transition-colors"
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    ) : null;
                  })()}
                </div>
              </div>

              <div>
                <Label className="mb-2 block">How many guests? <span className="text-destructive">*</span></Label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {GUEST_RANGES.map(r => (
                    <button
                      key={r}
                      onClick={() => setGuestRange(r)}
                      className={cn(
                        "group h-11 rounded-xl border-2 text-sm font-medium transition",
                        guestRange === r
                          ? "border-primary bg-primary/5 text-primary shadow-soft"
                          : "border-border bg-card text-foreground/80 hover:border-primary/60 hover:bg-primary/5 hover:text-primary"
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

            </div>
            <Button type="submit"
              className={cn(
                "w-full h-12 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 shadow-none font-semibold tracking-[0.12em] uppercase text-[11px] transition duration-300",
                !(eventDate && city.trim() && guestRange) ? "opacity-50 grayscale cursor-not-allowed hover:bg-accent" : ""
              )}>
              Continue
            </Button>
          </form>
        )}

        {/* Step 3 — Venue */}
        {step === 3 && (
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-3">Step 3</div>
            <h1 className="font-display text-3xl text-primary mb-2">Venue</h1>
            <p className="text-muted-foreground font-light mb-8">Where is the event happening?</p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
              {VENUE_TYPES.map(({ label, value, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => { setVenueType(value); setVenueName(""); }}
                  className={cn(
                    "group flex flex-col items-center gap-2.5 p-4 rounded-2xl border-2 transition-all text-center",
                    venueType === value
                      ? "border-primary bg-primary/5 shadow-soft"
                      : "border-border bg-card hover:border-primary/60 hover:bg-primary/5"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5 transition-colors",
                      venueType === value ? "text-primary" : "text-muted-foreground group-hover:text-primary"
                    )}
                    strokeWidth={1.5}
                  />
                  <span className={cn(
                    "text-xs font-medium leading-tight transition-colors",
                    venueType === value ? "text-primary" : "text-foreground/80 group-hover:text-primary"
                  )}>
                    {label}
                  </span>
                </button>
              ))}
            </div>

            <div className="mb-6">
              <p className="text-sm font-medium text-foreground mb-3">Do you have a specific venue in mind?</p>
              <div className="flex gap-3">
                {["Yes", "No"].map(opt => (
                  <button
                    key={opt}
                    onClick={() => setHasSpecificVenue(opt === "Yes")}
                    className={cn(
                      "h-10 px-6 rounded-xl border-2 text-sm font-medium transition",
                      (opt === "Yes") === hasSpecificVenue
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border bg-card text-foreground/80 hover:border-primary/60 hover:bg-primary/5 hover:text-primary"
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {hasSpecificVenue && (
              <div className="mb-6">
                <Label className="mb-2 block">
                  Venue name <span className="text-muted-foreground font-normal text-xs">(optional)</span>
                </Label>
                <div className="relative">
                  <Input
                    value={venueName}
                    onChange={e => { setVenueName(e.target.value); setShowVenueSuggestions(true); }}
                    onFocus={() => setShowVenueSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowVenueSuggestions(false), 150)}
                    placeholder={
                      venueType === "hotel" ? "e.g. Taj, Marriott, Leela…" :
                      venueType === "restaurant" ? "e.g. Barbeque Nation, Mainland China…" :
                      venueType === "palace" ? "e.g. Taj Lake Palace, Neemrana…" :
                      "e.g. The Grand Mahal…"
                    }
                    className="h-12 rounded-xl"
                    autoComplete="off"
                  />
                  {showVenueSuggestions && venueName.trim().length > 0 && (() => {
                    const q = venueName.trim().toLowerCase();
                    const pool = VENUE_SUGGESTIONS[venueType] ?? [];
                    const matches = pool.filter(v => v.toLowerCase().includes(q));
                    return matches.length > 0 ? (
                      <div className="absolute z-20 top-full mt-1 w-full bg-card border border-border rounded-xl shadow-card overflow-hidden">
                        {matches.slice(0, 6).map(v => (
                          <button
                            key={v}
                            onMouseDown={() => { setVenueName(v); setShowVenueSuggestions(false); }}
                            className="w-full text-left px-4 py-2.5 text-sm text-foreground/80 hover:bg-primary/5 hover:text-primary transition-colors"
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    ) : null;
                  })()}
                </div>
              </div>
            )}

            <Button onClick={next} disabled={!venueType} className="w-full h-12 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 shadow-none font-semibold tracking-[0.12em] uppercase text-[11px]">Continue</Button>
          </div>
        )}

        {/* Step 4 — Food & Services */}
        {step === 4 && (
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-3">Step 4</div>
            <h1 className="font-display text-3xl text-primary mb-2">Food and services</h1>
            <p className="text-muted-foreground font-light mb-8">We'll suggest the right vendors for each.</p>

            {/* Catering Y/N */}
            <div className="mb-6">
              <p className="text-sm font-medium mb-3">Will there be food and catering?</p>
              <div className="flex gap-3">
                {["Yes", "No"].map(opt => (
                  <button key={opt} onClick={() => setHasCatering(opt === "Yes")}
                    className={cn(
                      "h-10 px-6 rounded-xl border-2 text-sm font-medium transition",
                      (opt === "Yes") === hasCatering
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border bg-card text-foreground/80 hover:border-primary/60 hover:bg-primary/5 hover:text-primary"
                    )}>
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {hasCatering && (
              <div className="bg-secondary/40 rounded-2xl p-5 mb-6 space-y-5">
                {/* Food preference */}
                <div>
                  <p className="text-sm font-medium mb-2">Food preference</p>
                  <div className="flex gap-2 flex-wrap">
                    {FOOD_PREFS.map(f => (
                      <button key={f.value} onClick={() => setFoodPref(f.value)}
                        className={cn(
                          "h-9 px-4 rounded-xl border-2 text-xs font-medium transition",
                          foodPref === f.value
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-border bg-card text-foreground/80 hover:border-primary/60 hover:bg-primary/5 hover:text-primary"
                        )}>
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Type of spread */}
                <div>
                  <p className="text-sm font-medium mb-2">Type of spread</p>
                  <div className="grid grid-cols-2 gap-2">
                    {CATERING_SPREADS.map(s => (
                      <button key={s.value} onClick={() => setCateringSpread(s.value)}
                        className={cn(
                          "h-10 px-3 rounded-xl border-2 text-xs font-medium transition text-left",
                          cateringSpread === s.value
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-border bg-card text-foreground/80 hover:border-primary/60 hover:bg-primary/5 hover:text-primary"
                        )}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Catering budget */}
                <div>
                  <Label className="mb-2 block text-sm">Catering budget <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                    <Input type="number" value={cateringBudget} onChange={e => setCateringBudget(e.target.value)} placeholder="Leave blank to let us suggest" className="h-12 rounded-xl pl-8" />
                  </div>
                </div>
              </div>
            )}

            {/* Services */}
            <div className="mb-8">
              <p className="text-sm font-medium mb-1">Which services do you need?</p>
              <p className="text-xs text-muted-foreground mb-4">Select everything relevant — we'll match you with the right vendors.</p>
              <div className="grid grid-cols-2 gap-2">
                {SERVICES.map(({ label, value, icon: Icon }) => (
                  <button
                    key={value}
                    onClick={() => toggleService(value)}
                    className={cn(
                      "group flex items-center gap-2.5 h-11 px-3 rounded-xl border-2 text-xs font-medium transition text-left",
                      services.includes(value)
                        ? "border-primary bg-primary/5 text-primary shadow-soft"
                        : "border-border bg-card text-foreground/80 hover:border-primary/60 hover:bg-primary/5 hover:text-primary"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        services.includes(value) ? "text-primary" : "text-muted-foreground group-hover:text-primary"
                      )}
                      strokeWidth={1.5}
                    />
                    <span className="leading-tight">{label}</span>
                  </button>
                ))}

                {/* Custom services added by user */}
                {services.filter(s => !SERVICES.some(sv => sv.value === s)).map(s => (
                  <div
                    key={s}
                    className="flex items-center gap-2.5 h-11 px-3 rounded-xl border-2 border-primary bg-primary/5 text-primary text-xs font-medium"
                  >
                    <Plus className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="leading-tight flex-1">{s}</span>
                    <button
                      onClick={() => toggleService(s)}
                      className="text-primary/40 hover:text-primary transition text-base leading-none ml-auto"
                      aria-label={`Remove ${s}`}
                    >×</button>
                  </div>
                ))}
              </div>

              {/* Add custom service */}
              <div className="flex gap-2 mt-3">
                <Input
                  value={customServiceInput}
                  onChange={e => setCustomServiceInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addCustomService()}
                  placeholder="Add a custom service…"
                  className="h-10 rounded-xl text-sm"
                />
                <button
                  onClick={addCustomService}
                  disabled={!customServiceInput.trim()}
                  className="h-10 px-4 rounded-xl border-2 border-border bg-card text-xs font-semibold text-foreground/80 hover:border-primary/60 hover:bg-primary/5 hover:text-primary transition disabled:opacity-40 shrink-0"
                >
                  Add
                </button>
              </div>
            </div>

            <Button onClick={next} className="w-full h-12 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 shadow-none font-semibold tracking-[0.12em] uppercase text-[11px]">Continue</Button>
          </div>
        )}

        {/* Step 5 — Budget */}
        {step === 5 && (
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-3">Step 5</div>
            <h1 className="font-display text-3xl text-primary mb-2">Budget</h1>
            <p className="text-muted-foreground font-light mb-8">Optional. Leave blank and we'll show you three options to choose from.</p>

            <div className="mb-8">
              <Label className="mb-2 block">Total event budget</Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                <Input type="number" value={budget} onChange={e => setBudget(e.target.value)} placeholder="e.g. 150000" className="h-12 rounded-xl pl-8" />
              </div>
            </div>

            <Button onClick={handleSubmit} disabled={submitting} className="w-full h-12 rounded-full gap-2 bg-accent text-accent-foreground hover:bg-accent/90 shadow-none font-semibold tracking-[0.12em] uppercase text-[11px]">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Building your plan..." : "Build My Plan"}
            </Button>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
