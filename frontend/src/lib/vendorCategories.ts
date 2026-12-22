export const VENDOR_CATEGORIES = [
  { label: "Venues", subcategories: ["Banquet Halls", "Hotel Ballrooms", "Farmhouses & Resorts", "Outdoor & Garden Venues", "Rooftop Venues", "Community Halls"] },
  { label: "Photography & Video", subcategories: ["Event Photographers", "Videographers", "Drone Photography", "Photo Booths", "Live Streaming"] },
  { label: "Food & Beverage", subcategories: ["Caterers", "Home Chefs & Cloud Kitchens", "Cake & Dessert Artists", "Dessert Bar Setup", "Food Trucks", "Bar & Mocktail Services"] },
  { label: "Decoration", subcategories: ["Full-Service Decorators", "Florists", "Balloon Decorators", "Lighting Specialists", "Theme Decorators", "Stage & Backdrop Setup"] },
  { label: "Entertainment", subcategories: ["DJs", "Live Bands", "Acoustic & Solo Artists", "Emcees & Anchors", "Kids Entertainers", "Dance Performers"] },
  { label: "Beauty & Wellness", subcategories: ["Makeup Artists", "Mehendi Artists", "Bridal Beauty Packages", "Hair Stylists", "Nail Artists"] },
  { label: "Planning & Coordination", subcategories: ["Full-Service Event Planners", "Wedding Planners", "Day-Of Coordinators"] },
  { label: "Gifts & Return Gifts", subcategories: ["Return Gift Suppliers", "Customised Gifting & Hampers", "Personalised Favour Makers"] },
  { label: "Ceremony & Rituals", subcategories: ["Priests & Pandits", "Officiants & Celebrants", "Astrologers & Muhurtam Consultants"] },
  { label: "Rentals", subcategories: ["Furniture & Seating", "AV & Sound Equipment", "Crockery & Linen", "Tent & Shamiyana"] },
  { label: "Stationery & Invitations", subcategories: ["Digital Invite Designers", "Printed Invitation Designers", "Menu Cards & Signage"] },
  { label: "Fashion & Styling", subcategories: ["Bridal Wear & Lehenga Rental", "Men's Sherwani & Suit Rental", "Jewellery Rental"] },
] as const;

export type VendorCategoryLabel = typeof VENDOR_CATEGORIES[number]["label"];

export { VENDOR_CITIES } from "./vendorCities";

export function getVendorBanner(category: string): string {
  const map: Record<string, string> = {
    "Venues": "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&q=80&w=1200",
    "Photography & Video": "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&q=80&w=1200",
    "Food & Beverage": "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&q=80&w=1200",
    "Decoration": "https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&q=80&w=1200",
    "Entertainment": "https://images.unsplash.com/photo-1470229722913-7c090be5c5a4?auto=format&fit=crop&q=80&w=1200",
    "Beauty & Wellness": "https://images.unsplash.com/photo-1522337660859-02fbefca4702?auto=format&fit=crop&q=80&w=1200",
    "Planning & Coordination": "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&q=80&w=1200",
    "Gifts & Return Gifts": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=1200",
    "Ceremony & Rituals": "https://images.unsplash.com/photo-1582560469797-40098df24d36?auto=format&fit=crop&q=80&w=1200",
    "Rentals": "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&q=80&w=1200",
    "Stationery & Invitations": "https://images.unsplash.com/photo-1531602492987-a2267f331ba1?auto=format&fit=crop&q=80&w=1200",
    "Fashion & Styling": "https://images.unsplash.com/photo-1532453288672-3a27e9be9efd?auto=format&fit=crop&q=80&w=1200",
  };
  return map[category] || "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=1200";
}

