import { Router, Request, Response } from "express";
import * as cheerio from "cheerio";
import { setGlobalDispatcher, Agent } from "undici";
import { ok, badRequest, forbidden } from "../utils/response";
import { optionalAuth } from "../middleware/auth";
import { cleanProductUrl } from "../utils/cleanUrl";

try {
  setGlobalDispatcher(new Agent({
    maxHeaderSize: 256 * 1024,
    headersTimeout: 15000,
  }));
} catch { /* ignore */ }

const router = Router();

const BLOCKED_PATTERNS = [
  /^https?:\/\/localhost/i,
  /^https?:\/\/127\./,
  /^https?:\/\/0\./,
  /^https?:\/\/10\./,
  /^https?:\/\/172\.(1[6-9]|2\d|3[01])\./,
  /^https?:\/\/192\.168\./,
  /^https?:\/\/169\.254\./,
  /^https?:\/\/\[::1\]/,
  /^https?:\/\/metadata\.google\.internal/i,
];

function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return false;
    const full = `${parsed.protocol}//${parsed.hostname}`;
    return !BLOCKED_PATTERNS.some(p => p.test(full));
  } catch {
    return false;
  }
}

const BOT_OR_GENERIC_PATTERNS = [
  /^amazon(\.in|\.com)?$/i,
  /^flipkart(\.com)?$/i,
  /^myntra(\.com)?$/i,
  /^ajio(\.com)?$/i,
  /^nykaa(\.com)?$/i,
  /^tata\s*cliq$/i,
  /^titan$/i,
  /online shopping/i,
  /best offers/i,
  /buy online/i,
  /page not found/i,
  /sorry, we couldn/i,
  /attention required/i,
  /cloudflare/i,
  /robot check/i,
  /access denied/i,
  /security check/i,
  /verify you are human/i,
  /403 forbidden/i,
  /404 not found/i,
  /503 service unavailable/i,
  /shield square/i,
  /ddos-guard/i,
  /just a moment/i,
  /reference\s*#[a-z0-9.]+/i,
  /click here to go back to the amazon/i,
  /go back to the amazon home page/i,
  /blocked by security/i,
  /request blocked/i,
  /incident id/i,
  /ray id/i,
  /challenge validation/i,
  /something went wrong/i,
  /temporarily unavailable/i,
];

function isInvalidTitle(text: string | null): boolean {
  if (!text || typeof text !== "string") return true;
  const t = text.trim();
  if (t.length < 4) return true;
  return BOT_OR_GENERIC_PATTERNS.some(r => r.test(t));
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(dec));
}

function cleanProductTitle(title: string | null): string | null {
  if (!title) return null;
  let clean = decodeHtmlEntities(title)
    .replace(/^Amazon\.in\s*:\s*/i, "")
    .replace(/^Buy Online\s+/i, "")
    .replace(/\s*:\s*Buy\s+.*Flipkart\.com/i, "")
    .replace(/\s*:\s*Amazon\.in:.*/i, "")
    .replace(/\s*\|\s*Flipkart\.com.*/i, "")
    .replace(/\s*\|\s*Amazon\.in.*/i, "")
    .replace(/\s*\|\s*Myntra.*/i, "")
    .replace(/\s*\|\s*Ajio.*/i, "")
    .replace(/\s*\|\s*Nykaa.*/i, "")
    .replace(/\s*\|\s*Titan.*/i, "")
    .trim();

  if (isInvalidTitle(clean)) return null;

  if (clean.length > 115) {
    clean = `${clean.substring(0, 112)}...`;
  }
  return clean.length > 2 ? clean : null;
}

function isValidProductImage(url: string | null | undefined, isAmazon: boolean): boolean {
  if (!url || typeof url !== "string") return false;
  const u = url.toLowerCase();
  if (
    u.includes("logo") ||
    u.includes("sprite") ||
    u.includes("banner") ||
    u.includes("favicon") ||
    u.includes("spacer") ||
    u.includes("1x1") ||
    u.includes("pixel") ||
    u.includes("prime") ||
    u.includes("marketing")
  ) {
    return false;
  }
  if (isAmazon) {
    if (u.includes("/images/g/") || u.includes("/marketing/") || u.includes("/prime/")) {
      return false; // Reject Amazon marketing banners!
    }
    return u.includes("/images/i/") || u.includes("ssl-images-amazon");
  }
  return true;
}

function extractTitleFromUrl(urlStr: string): string | null {
  try {
    const u = new URL(urlStr);
    if (/github\.com|gitlab\.com|google\.com|linkedin\.com|twitter\.com|x\.com|facebook\.com|instagram\.com|youtube\.com|youtu\.be/i.test(u.hostname)) {
      return null;
    }
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length === 0) return null;
    const validParts = parts.filter(p => 
      !['p', 'dp', 'product', 'products', 'item', 'items', 'gp', 'd', 'actions', 'runs', 'issues', 'pull', 'blob', 'tree', 'commit', 'watch', 'shorts'].includes(p.toLowerCase()) &&
      !/^itm[a-zA-Z0-9]+$/i.test(p) &&
      !/^[a-zA-Z0-9]{10}$/.test(p)
    );
    if (validParts.length === 0) return null;
    const target = validParts[0];
    const clean = decodeURIComponent(target).replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim();
    if (clean.length < 3) return null;
    if (/^[\d\s\-_.]+$/.test(clean)) return null;
    if (/^[a-f0-9]{12,}$/i.test(clean)) return null;
    return clean.replace(/\b\w/g, c => c.toUpperCase());
  } catch {
    return null;
  }
}

function cleanMarketingDescription(desc: string | null): string | null {
  if (!desc) return null;
  const d = decodeHtmlEntities(desc).trim();
  // Filter out pure promotional marketing blurbs
  if (
    /^Amazon\.in:\s*Buy/i.test(d) ||
    /^Buy\s+.*online at (low|best) prices?/i.test(d) ||
    /online shopping from a great selection/i.test(d) ||
    /features and specifications include/i.test(d) ||
    /free shipping and cash on delivery/i.test(d) ||
    /click here to go back to the amazon/i.test(d) ||
    /page not found/i.test(d) ||
    d.length < 10
  ) {
    return null;
  }
  return d.length > 200 ? `${d.substring(0, 197)}...` : d;
}

const ALLOWED_SPEC_KEYS = /^(colour|color|size|capacity|volume|storage|hard disk|ram|material|model|edition|format|pattern|style|dial|strap|fit|compatibility|type|form factor)$/i;
const BLOCKED_SPEC_KEYS = /^(asin|weight|country|manufacturer|importer|packer|battery|batteries|item model number|item part number|origin|package dimensions|net quantity|generic name|included components|customer reviews|best sellers rank|date first available|department|standing screen|brand)$/i;
const BRACKET_BLACKLIST = /warranty|guarantee|made in|shark tank|best seller|bestseller|offer|discount|free|delivery|shipping|replacement|refurbished|inclusive|pack of 1\b|cash on delivery|imported|online at|ratings/i;

function cleanSpecValue(val: string): string {
  return val.replace(/\s+/g, " ").replace(/^[:\-\s]+/, "").replace(/[:\-\s]+$/, "").trim();
}

function extractProductSpecs($: cheerio.CheerioAPI, rawTitle: string | null): { specs: Record<string, string>; notes_suggestion: string | null } {
  const specs: Record<string, string> = {};

  const addSpec = (key: string, val: any) => {
    if (!key || val == null) return;
    const cleanKey = key.trim();
    if (BLOCKED_SPEC_KEYS.test(cleanKey)) return;
    if (!ALLOWED_SPEC_KEYS.test(cleanKey)) return;
    const cleanVal = cleanSpecValue(String(val));
    if (cleanVal.length === 0 || cleanVal.length > 50) return;
    if (BRACKET_BLACKLIST.test(cleanVal)) return;

    let normKey = cleanKey.charAt(0).toUpperCase() + cleanKey.slice(1).toLowerCase();
    if (/^color$/i.test(normKey)) normKey = "Colour";
    if (/^hard disk/i.test(normKey)) normKey = "Storage";

    if (!specs[normKey]) {
      specs[normKey] = cleanVal;
    }
  };

  // 1. Check JSON-LD
  $('script[type="application/ld+json"]').each((_, elem) => {
    try {
      const text = $(elem).html();
      if (!text) return;
      const data = JSON.parse(text);
      const items = Array.isArray(data) ? data : (data["@graph"] || [data]);
      for (const item of items) {
        if (!item) continue;
        if (item.color) addSpec("Colour", item.color);
        if (item.material) addSpec("Material", item.material);
        if (item.model) addSpec("Model", item.model);
        if (item.bookFormat) addSpec("Format", String(item.bookFormat).replace(/https?:\/\/schema\.org\//i, ""));
        if (item.pattern) addSpec("Pattern", item.pattern);

        if (Array.isArray(item.additionalProperty)) {
          for (const prop of item.additionalProperty) {
            if (prop?.name && prop?.value) addSpec(prop.name, prop.value);
          }
        }
      }
    } catch {}
  });

  // 2. Check Amazon Product Overview table (#productOverview_feature_div tr)
  $("#productOverview_feature_div tr").each((_, row) => {
    const tds = $(row).find("td");
    if (tds.length >= 2) {
      const key = $(tds[0]).text().trim();
      const val = $(tds[tds.length - 1]).text().trim();
      if (key && val) addSpec(key, val);
    }
  });

  // 3. Check Flipkart Specifications table
  $("._1s_Smc, ._21AqiI, .x4BRda, .row").each((_, row) => {
    const tds = $(row).find("td");
    if (tds.length >= 2) {
      const key = $(tds[0]).text().trim();
      const val = $(tds[tds.length - 1]).text().trim();
      if (key && val) addSpec(key, val);
    } else {
      const key = $(row).find("._1hKmbr, .col-3-12").text().trim();
      const val = $(row).find("._21lJbe, .col-9-12").text().trim();
      if (key && val) addSpec(key, val);
    }
  });

  // 4. Check Title Parentheses `(...)` for specs (e.g. "Apple iPhone 15 (Blue, 128 GB)")
  if (rawTitle) {
    const bracketMatches = rawTitle.match(/\(([^()]{2,60})\)/g);
    if (bracketMatches) {
      for (const bm of bracketMatches) {
        const inner = bm.slice(1, -1).trim();
        if (BRACKET_BLACKLIST.test(inner)) continue;
        
        const parts = inner.split(/[,/|]/).map(p => p.trim()).filter(Boolean);
        for (const part of parts) {
          if (BRACKET_BLACKLIST.test(part)) continue;
          if (/\b\d+\s*(gb|tb)\b/i.test(part)) {
            addSpec("Storage", part);
          } else if (/\b\d+(?:\.\d+)?\s*(l|litre|litres|liter|liters|ml)\b/i.test(part)) {
            addSpec("Capacity", part);
          } else if (/\b(xs|s|m|l|xl|xxl|xxxl|king|queen|single|double)\b/i.test(part) || /^uk\s*\d+/i.test(part)) {
            addSpec("Size", part.toUpperCase());
          } else if (/\b(black|blue|navy|white|silver|grey|gray|gold|rose gold|green|red|yellow|purple|pink|brown|beige|maroon|teal|orange)\b/i.test(part)) {
            addSpec("Colour", part);
          } else if (/\b(stainless steel|leather|cotton|denim|wood|ceramic|metal|plastic|mesh)\b/i.test(part)) {
            addSpec("Material", part);
          }
        }
      }
    }
  }

  // 5. Build clean notes_suggestion
  const priorityKeys = ["Colour", "Size", "Storage", "Capacity", "Material", "Format", "Model", "Dial", "Style"];
  const foundKeys = Object.keys(specs).sort((a, b) => {
    const ai = priorityKeys.indexOf(a);
    const bi = priorityKeys.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  let notes_suggestion: string | null = null;
  if (foundKeys.length > 0) {
    const parts = foundKeys.slice(0, 3).map(k => `${k}: ${specs[k]}`);
    notes_suggestion = parts.join(" | ");
    if (notes_suggestion.length > 100) {
      notes_suggestion = notes_suggestion.slice(0, 97) + "...";
    }
  }

  return { specs, notes_suggestion };
}

async function fetchMicrolinkPreview(url: string, isAmazon: boolean): Promise<{ title: string | null; image: string | null; description: string | null; price: number | null } | null> {
  try {
    const res = await fetch(`https://api.microlink.io?url=${encodeURIComponent(url)}`, {
      headers: { "Accept": "application/json" },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return null;
    const json = (await res.json()) as any;
    const d = json?.data;
    if (!d) return null;

    let price: number | null = null;
    if (d.price != null) {
      const p = typeof d.price === "number" ? d.price : parseFloat(String(d.price).replace(/[^0-9.]/g, ""));
      if (!isNaN(p) && p > 0) price = p;
    }

    let title = cleanProductTitle(d.title);
    if (!title && d.description) {
      title = cleanProductTitle(d.description);
    }
    const candidateImg = d.image?.url || null;
    const image = isValidProductImage(candidateImg, isAmazon) ? candidateImg : null;

    return {
      title,
      image,
      description: cleanMarketingDescription(d.description),
      price
    };
  } catch {
    return null;
  }
}

function extractAmazonAsin(urlStr: string): string | null {
  if (!urlStr) return null;
  const m1 = urlStr.match(/(?:\/(?:dp|gp\/product|gp\/aw\/d|d)\/|[\/?&]asin=)([a-zA-Z0-9]{10})/i);
  if (m1) return m1[1].toUpperCase();
  const m2 = urlStr.match(/\/(B0[A-Z0-9]{8,9})(?:[/?#]|$)/i);
  if (m2) return m2[1].toUpperCase();
  return null;
}

async function fetchJinaReaderPreview(url: string): Promise<{ title: string | null; image: string | null; price: number | null; description: string | null } | null> {
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers: {
        "Accept": "text/plain",
        "X-No-Cache": "true",
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (text.length < 300 || /Target URL returned error 404|continue shopping|robot check|captcha|access denied/i.test(text)) return null;

    let title: string | null = null;
    const titleMatch = text.match(/^Title:\s*(.+)$/m);
    if (titleMatch) {
      title = cleanProductTitle(titleMatch[1]);
    }

    let image: string | null = null;
    const imgMatches = [...text.matchAll(/https:\/\/[^"'\s)]+\/images\/I\/[a-zA-Z0-9+%\-_.]+\.jpg/gi)].map(m => m[0]);
    const validImgs = imgMatches.filter(i =>
      !i.includes("_SS40_") &&
      !i.includes("_AC_SR38") &&
      !i.includes("_SX38_") &&
      !i.includes("_SY38_") &&
      !i.includes("pixel") &&
      !i.includes("spacer")
    );
    if (validImgs.length > 0) {
      image = validImgs[0];
    }

    let price: number | null = null;
    const priceMatches = [...text.matchAll(/₹\s*([0-9,]+(?:\.[0-9]+)?)/g)].map(m => m[1]);
    if (priceMatches.length > 0) {
      const cleanNum = parseFloat(priceMatches[0].replace(/,/g, ""));
      if (!isNaN(cleanNum) && cleanNum > 0) {
        price = cleanNum;
      }
    }

    return { title, image, price, description: null };
  } catch {
    return null;
  }
}

// POST /api/link-preview
router.post("/", optionalAuth, async (req: Request, res: Response) => {
  let { url } = req.body;
  if (!url || typeof url !== "string") return badRequest(res, "url required");

  // Step 1: Follow redirects if short link to get resolved target URL
  let resolvedUrl = url.trim();
  const rawAsin = extractAmazonAsin(url);
  try {
    const isShort = /amzn\.in|amzn\.to|fkrt\.it|dl\.flipkart\.com|bit\.ly|t\.co|tinyurl\.com|myntr\.it/i.test(resolvedUrl);
    if (isShort) {
      const headRes = await fetch(resolvedUrl, {
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(6000)
      });
      if (headRes.url && headRes.url !== resolvedUrl) {
        resolvedUrl = headRes.url;
      }
    }
  } catch { /* proceed with resolvedUrl */ }

  const isAmazon = resolvedUrl.includes("amazon.") || resolvedUrl.includes("amzn.");
  const asin = extractAmazonAsin(resolvedUrl) || rawAsin;

  // Capture title from the raw/resolved URL slug before cleaning strips it
  const urlTitleFallback = extractTitleFromUrl(resolvedUrl) || extractTitleFromUrl(url);

  // Clean and sanitize the canonical URL
  let canonicalUrl = cleanProductUrl(resolvedUrl);
  if (asin && isAmazon) {
    canonicalUrl = `https://www.amazon.in/dp/${asin}`;
  }
  if (!isSafeUrl(canonicalUrl)) return forbidden(res, "URL not allowed");

  // Support optional ScraperAPI key for 100% cloud bypass if configured
  const scraperKey = process.env.SCRAPER_API_KEY;
  const targetFetchUrl = scraperKey
    ? `https://api.scraperapi.com?api_key=${scraperKey}&url=${encodeURIComponent(canonicalUrl)}&country_code=in`
    : canonicalUrl;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const reqHeaders: Record<string, string> = isAmazon
      ? {
          "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-IN,en;q=0.9",
          "Cache-Control": "no-cache",
        }
      : {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
          "Accept-Language": "en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7",
          "Cache-Control": "max-age=0",
          "sec-ch-ua": '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
          "sec-ch-ua-mobile": "?0",
          "sec-ch-ua-platform": '"Windows"',
          "Sec-Fetch-Dest": "document",
          "Sec-Fetch-Mode": "navigate",
          "Sec-Fetch-Site": "none",
          "Sec-Fetch-User": "?1",
          "Upgrade-Insecure-Requests": "1",
        };

    const response = await fetch(targetFetchUrl, {
      headers: reqHeaders,
      signal: controller.signal,
      redirect: "follow",
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Direct fetch failed: ${response.status}`);
    }
    const html = await response.text();
    if (html.length < 400 || /robot check|verify you are human|shield square|access denied|click here to go back to the amazon|reference\s*#[a-z0-9.]+|challenge validation/i.test(html.slice(0, 3000))) {
      throw new Error("Bot challenge page detected");
    }

    const $ = cheerio.load(html);

    let ldTitle: string | null = null;
    let ldImage: string | null = null;
    let ldPrice: number | null = null;
    let ldDesc: string | null = null;

    // Helper to parse price string/number
    const parseNumericPrice = (raw: any): number | null => {
      if (raw == null) return null;
      if (typeof raw === 'number') {
        if (raw > 100000 && Number.isInteger(raw)) return Math.round(raw / 100);
        return raw;
      }
      const str = String(raw).replace(/,/g, '').match(/\d+(?:\.\d+)?/);
      if (!str) return null;
      let val = parseFloat(str[0]);
      if (val > 100000 && Number.isInteger(val)) val = Math.round(val / 100);
      return isNaN(val) ? null : val;
    };

    // 1. Check JSON-LD Product schema
    $('script[type="application/ld+json"]').each((_, elem) => {
      try {
        const text = $(elem).html();
        if (!text) return;
        const data = JSON.parse(text);
        const items = Array.isArray(data) ? data : (data['@graph'] || [data]);
        for (const item of items) {
          if (item && (item['@type'] === 'Product' || item['@type'] === 'ItemPage' || item['name'] || item['offers'])) {
            if (!ldTitle && item.name) ldTitle = String(item.name).trim();
            if (!ldDesc && item.description) ldDesc = String(item.description).trim();
            if (!ldImage && item.image) {
              if (Array.isArray(item.image) && item.image.length > 0) {
                const cand = typeof item.image[0] === 'string' ? item.image[0] : item.image[0]?.url || null;
                if (isValidProductImage(cand, isAmazon)) ldImage = cand;
              } else if (typeof item.image === 'string') {
                if (isValidProductImage(item.image, isAmazon)) ldImage = item.image;
              } else if (item.image && typeof item.image === 'object' && item.image.url) {
                if (isValidProductImage(String(item.image.url), isAmazon)) ldImage = String(item.image.url);
              }
            }
            if (ldPrice == null && item.offers) {
              const offers = Array.isArray(item.offers) ? item.offers : [item.offers];
              for (const off of offers) {
                const p = parseNumericPrice(off?.price || off?.lowPrice || off?.priceSpecification?.price);
                if (p != null) {
                  ldPrice = p;
                  break;
                }
              }
            }
          }
        }
      } catch { /* ignore JSON-LD parse errors */ }
    });

    // 2. Check Next.js / Shopify / Embedded JSON State scripts
    if (!ldTitle || !ldImage || ldPrice == null) {
      $('script').each((_, elem) => {
        try {
          const content = $(elem).html() || '';
          if (content.includes('__NEXT_DATA__') || content.includes('"product":') || content.includes('"offers":') || content.includes('pdpData')) {
            const match = content.match(/\{.*"product":\s*(\{.*?\})/s) || content.match(/window\.__INITIAL_STATE__\s*=\s*(\{.*?\});/s);
            if (match) {
              const parsedState = JSON.parse(match[1]);
              if (!ldTitle && parsedState.title) ldTitle = parsedState.title;
              if (!ldImage && (parsedState.featured_image || parsedState.image || parsedState.images?.[0])) {
                const img = parsedState.featured_image || parsedState.image || parsedState.images[0];
                const cand = typeof img === 'string' ? img : img.src || img.url || null;
                if (isValidProductImage(cand, isAmazon)) ldImage = cand;
              }
              if (ldPrice == null && (parsedState.price || parsedState.variants?.[0]?.price)) {
                ldPrice = parseNumericPrice(parsedState.price || parsedState.variants[0].price);
              }
            }
          }
        } catch { /* ignore */ }
      });
    }

    // Title extraction hierarchy
    let rawTitle = $("#productTitle").text().trim() ||
                   ldTitle ||
                   $('meta[property="og:title"]').attr("content") ||
                   $('meta[name="twitter:title"]').attr("content") ||
                   $('[itemprop="name"]').first().text().trim() ||
                   $("title").text().trim() ||
                   null;

    let title = cleanProductTitle(rawTitle) || urlTitleFallback;

    // Image extraction hierarchy
    let image: string | null = ldImage || null;

    if (isAmazon && !image) {
      // Check dynamic image JSON in Amazon HTML
      const dynMatch = html.match(/data-a-dynamic-image="(\{.*?\})"/);
      if (dynMatch) {
        try {
          const dynJson = JSON.parse(dynMatch[1].replace(/&quot;/g, '"'));
          const keys = Object.keys(dynJson);
          if (keys.length > 0 && isValidProductImage(keys[0], true)) {
            image = keys[0];
          }
        } catch {}
      }
    }

    if (!image) {
      const candidates = [
        $("#landingImage").attr("data-old-hires"),
        $("#landingImage").attr("src"),
        $('meta[property="og:image:secure_url"]').attr("content"),
        $('meta[property="og:image"]').attr("content"),
        $('meta[name="twitter:image:src"]').attr("content"),
        $('meta[name="twitter:image"]').attr("content"),
        $("._396cs4").attr("src"),
        $("._2r_T1I").attr("src"),
        $('[itemprop="image"]').attr("src"),
      ];
      for (const cand of candidates) {
        if (isValidProductImage(cand, isAmazon)) {
          image = cand!;
          break;
        }
      }
    }

    // Direct scan of all /images/I/ in HTML for Amazon products
    if (!image && isAmazon) {
      const allImgs = [...html.matchAll(/https:\/\/[^"'\s]+\/images\/I\/[a-zA-Z0-9+%\-_.]+\.jpg/gi)].map(m => m[0]);
      const valid = allImgs.filter(i => !i.includes('_SS40_') && !i.includes('_AC_SR38') && !i.includes('_SX38_') && !i.includes('_SY38_'));
      if (valid.length > 0) {
        image = valid[0];
      }
    }



    if (image) {
      try {
        if (image.startsWith("//")) image = `https:${image}`;
        else if (image.startsWith("/")) image = new URL(image, canonicalUrl).href;
        else if (!/^https?:\/\//i.test(image)) image = new URL(image, canonicalUrl).href;
      } catch { /* ignore */ }
    }

    let description = ldDesc ||
                      $('meta[property="og:description"]').attr("content") ||
                      $('meta[name="description"]').attr("content") ||
                      null;

    // Price extraction hierarchy with latest e-commerce selectors
    let price: number | null = ldPrice;
    if (price == null) {
      const metaPrice = $('meta[property="product:price:amount"]').attr("content") ||
                        $('meta[property="og:price:amount"]').attr("content") ||
                        $('[itemprop="price"]').attr("content") ||
                        $('[itemprop="price"]').text() ||
                        $('meta[name="twitter:data1"]').attr("content") ||
                        $('[data-price]').attr("data-price") ||
                        $('[data-product-price]').attr("data-product-price");
      price = parseNumericPrice(metaPrice);
    }
    if (price == null) {
      const domPriceText =
        $("#corePriceDisplay_desktop_feature_div .a-price-whole").first().text() ||
        $("#corePrice_desktop .a-price-whole").first().text() ||
        $(".reinventPricePriceToPayMargin .a-price-whole").first().text() ||
        $(".reinventPricePriceToPayMargin .a-offscreen").first().text() ||
        $(".a-price-whole").first().text() ||
        $(".apexPriceToPay .a-offscreen").first().text() ||
        $(".a-price .a-offscreen").first().text() ||
        $("#priceblock_ourprice").text() ||
        $("#priceblock_dealprice").text() ||
        $("#price_inside_buybox").text() ||
        $(".Nx9bqj.CxhGGd").first().text() ||
        $("._30jeq3._16Jk6d").first().text() ||
        $(".Nx9bqj").first().text() ||
        $("._30jeq3").first().text() ||
        $(".pdp-price").first().text() ||
        $(".pdp-discounted-price").first().text() ||
        $(".prod-sp").first().text() ||
        $(".product__price").first().text() ||
        $(".price-item--sale").first().text() ||
        $(".price-item--regular").first().text() ||
        $('[data-testid="selling-price"]').text() ||
        $(".selling-price").text() ||
        $(".price").first().text();

      price = parseNumericPrice(domPriceText);
    }

    if (price == null) {
      // Look for embedded JSON price properties in script tags
      const priceJsonMatch = html.match(/"(?:priceAmount|buyingPrice|price_amount|discountedPrice|specialPrice)"\s*:\s*([0-9.]+)/i) ||
                             html.match(/"(?:price|displayPrice)"\s*:\s*"?[₹Rs.\s]*([0-9,]+(?:\.[0-9]+)?)"?/i);
      if (priceJsonMatch) {
        price = parseNumericPrice(priceJsonMatch[1]);
      }
    }

    // If any of the 3 main fields (title, image, price) are missing, trigger Jina fallback first
    if (!title || !image || price == null) {
      const jinaRes = await fetchJinaReaderPreview(canonicalUrl);
      if (jinaRes) {
        if (!title && jinaRes.title) title = jinaRes.title;
        if (!image && jinaRes.image) image = jinaRes.image;
        if (price == null && jinaRes.price != null) price = jinaRes.price;
      }
    }

    // Secondary fallback: Microlink
    if (!title || !image || price == null) {
      const microRes = await fetchMicrolinkPreview(canonicalUrl, isAmazon);
      if (microRes) {
        if (!title && microRes.title) title = microRes.title;
        if (!image && microRes.image) image = microRes.image;
        if (price == null && microRes.price != null) price = microRes.price;
        if (!description && microRes.description) description = microRes.description;
      }
    }

    if (!title || isInvalidTitle(title)) {
      title = urlTitleFallback || extractTitleFromUrl(canonicalUrl);
    }
    if (isInvalidTitle(title)) {
      title = null;
    }

    const { specs, notes_suggestion } = extractProductSpecs($, rawTitle || title);

    return ok(res, {
      title,
      image,
      description: cleanMarketingDescription(description),
      price,
      clean_url: canonicalUrl,
      specs,
      notes_suggestion,
    });
  } catch (e: any) {
    // Primary fallback: Jina Reader
    const jinaRes = await fetchJinaReaderPreview(canonicalUrl);
    let title = jinaRes?.title || null;
    let image = jinaRes?.image || null;
    let price = jinaRes?.price ?? null;

    // Secondary fallback: Microlink
    if (!title || !image || price == null) {
      const microRes = await fetchMicrolinkPreview(canonicalUrl, isAmazon);
      if (!title && microRes?.title) title = microRes.title;
      if (!image && microRes?.image) image = microRes.image;
      if (price == null && microRes?.price != null) price = microRes.price;
    }

    if (!title || isInvalidTitle(title)) {
      title = urlTitleFallback || extractTitleFromUrl(canonicalUrl);
    }
    if (isInvalidTitle(title)) {
      title = null;
    }

    let fallbackSpecs: Record<string, string> = {};
    let fallbackNotes: string | null = null;
    if (title) {
      const fallbackExt = extractProductSpecs(cheerio.load(""), title);
      fallbackSpecs = fallbackExt.specs;
      fallbackNotes = fallbackExt.notes_suggestion;
    }

    return ok(res, {
      title,
      image,
      description: null,
      price,
      clean_url: canonicalUrl,
      specs: fallbackSpecs,
      notes_suggestion: fallbackNotes,
    });
  }
});

export default router;
