import { SiteFooter } from "./SiteFooter";

/**
 * Re-exporting SiteFooter as LandingFooter to maintain single source of truth.
 * All public pages (Homepage, Discover, Occasions, etc.) now share the exact same global SiteFooter.
 */
export const LandingFooter = SiteFooter;
export default SiteFooter;
