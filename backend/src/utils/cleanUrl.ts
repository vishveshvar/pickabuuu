/**
 * Cleans and canonicalizes URLs by stripping tracking, UTM parameters, session tokens,
 * and normalizing major e-commerce store URLs (Amazon, Flipkart, Myntra, etc.).
 */
export function cleanProductUrl(rawUrl: string): string {
  if (!rawUrl || typeof rawUrl !== "string") return "";

  // 1. Extract URL if surrounded by text (e.g. mobile share strings)
  const match = rawUrl.match(/https?:\/\/[^\s"'<>]+/i);
  let urlStr = match ? match[0] : rawUrl.trim();
  if (!/^https?:\/\//i.test(urlStr)) {
    urlStr = `https://${urlStr}`;
  }

  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const pathname = parsed.pathname;

    // Amazon canonicalization
    // e.g. /Product-Name/dp/B0CX23VFPZ/ref=... -> /dp/B0CX23VFPZ
    if (host.includes("amazon.")) {
      const asinMatch = pathname.match(/\/(?:dp|gp\/product|product|d)\/([a-zA-Z0-9]{10})/i) ||
                        pathname.match(/\/([a-zA-Z0-9]{10})(?:[/?]|$)/i);
      if (asinMatch) {
        return `https://${parsed.hostname}/dp/${asinMatch[1].toUpperCase()}`;
      }
    }

    // Flipkart canonicalization
    // e.g. /product-title/p/itm123?pid=ABC&lid=... -> /product-title/p/itm123?pid=ABC
    if (host.includes("flipkart.com")) {
      const pid = parsed.searchParams.get("pid");
      const pMatch = pathname.match(/(\/[^/]+\/p\/[a-zA-Z0-9]+)/i);
      if (pMatch && pid) {
        return `https://www.flipkart.com${pMatch[1]}?pid=${pid}`;
      }
    }

    // Myntra canonicalization
    if (host.includes("myntra.com")) {
      return `https://${parsed.hostname}${parsed.pathname}`;
    }

    // Ajio canonicalization
    if (host.includes("ajio.com")) {
      const prodMatch = pathname.match(/(\/p\/[a-zA-Z0-9_]+)/i);
      if (prodMatch) {
        return `https://www.ajio.com${prodMatch[1]}`;
      }
    }

    // General Tracking Params to Strip
    const trackingParams = [
      "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
      "fbclid", "gclid", "gbraid", "wbraid", "msclkid", "dclid",
      "ref", "ref_", "tag", "ascsubtag", "linkCode", "linkId", "geniuslink",
      "spm", "scm", "crid", "sprefix", "keywords", "srno", "otracker", "otracker1",
      "marketplace", "param", "source", "campaign", "adgroup", "affiliate_id",
      "igshid", "si", "feature", "app", "share_id", "yclid", "_hsenc", "_hsmi",
      "mc_cid", "mc_eid", "zanpid"
    ];

    trackingParams.forEach(p => {
      parsed.searchParams.delete(p);
    });

    // Also delete any parameter that starts with utm_ or ref_
    const allKeys = Array.from(parsed.searchParams.keys());
    allKeys.forEach(k => {
      if (k.toLowerCase().startsWith("utm_") || k.toLowerCase().startsWith("ref_")) {
        parsed.searchParams.delete(k);
      }
    });

    // Remove trailing ? if no search params remain
    const cleanSearch = parsed.searchParams.toString();
    const finalUrl = `${parsed.protocol}//${parsed.host}${parsed.pathname}${cleanSearch ? `?${cleanSearch}` : ""}`;
    return finalUrl;
  } catch {
    return urlStr;
  }
}
