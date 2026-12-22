import { BASE_URL } from "@/lib/api";

const BANNERS: Record<string, string> = {
  birthday:      "/banners/birthday.jpg",
  anniversary:   "/banners/anniversary.jpg",
  just_because:  "/banners/just_because.jpg",
  baby_shower:   "/banners/baby_shower.jpg",
  naming:        "/banners/naming.jpg",
  seemantham:    "/banners/seemantham.jpg",
  annaprashan:   "/banners/annaprashan.jpg",
  wedding:       "/banners/wedding.jpg",
  pre_wedding:   "/banners/pre_wedding.jpg",
  reception:     "/banners/reception.jpg",
  house_warming: "/banners/house_warming.jpg",
  new_job:       "/banners/new_job.jpg",
  graduation:    "/banners/graduation.jpg",
  festive:       "/banners/festive.jpg",
  diwali:        "/banners/diwali.jpg",
  eid:           "/banners/eid.jpg",
  valentines:    "/banners/valentines.jpg",
  trip:          "/banners/trip.jpg",
  retirement:    "/banners/retirement.jpg",
  other:         "/banners/other.jpg",
};

export function getEventBanner(eventType: string): string {
  return BANNERS[eventType] ?? BANNERS.other;
}

export function resolveCoverUrl(customUrl: string | null | undefined, eventType: string): string {
  if (customUrl && typeof customUrl === "string" && customUrl.trim().length > 0) {
    const trimmed = customUrl.trim();
    if (trimmed.includes("/uploads/")) {
      const filename = trimmed.split("/uploads/")[1];
      const serverOrigin = BASE_URL.replace(/\/api\/?$/, "");
      return `${serverOrigin}/uploads/${filename}`;
    }
    return trimmed;
  }
  return getEventBanner(eventType);
}

export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string" || url.trim().length === 0) return null;
  const trimmed = url.trim();
  if (trimmed.includes("/uploads/")) {
    const filename = trimmed.split("/uploads/")[1];
    const serverOrigin = BASE_URL.replace(/\/api\/?$/, "");
    return `${serverOrigin}/uploads/${filename}`;
  }
  return trimmed;
}
