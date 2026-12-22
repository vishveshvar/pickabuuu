import { Helmet } from "react-helmet-async";

const SITE_URL = "https://pickabuuu.com";
const DEFAULT_OG_IMAGE = "https://pickabuuu.com/og-image.jpg";
const SITE_NAME = "Pickabuuu";

interface SeoProps {
  title: string;
  description?: string;
  canonical?: string;
  image?: string;
  noindex?: boolean;
  type?: "website" | "article" | "profile";
  article?: {
    publishedTime?: string;
    author?: string;
  };
  structuredData?: object | object[];
  breadcrumbs?: { name: string; url: string }[];
}

export function Seo({
  title,
  description = "India's all-occasion wishlist registry. Create a list for any celebration, share one link, and let your loved ones gift you perfectly — no duplicates, no guessing.",
  canonical,
  image = DEFAULT_OG_IMAGE,
  noindex = false,
  type = "website",
  article,
  structuredData,
  breadcrumbs,
}: SeoProps) {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`;
  const canonicalUrl = canonical ?? (typeof window !== "undefined" ? (SITE_URL + window.location.pathname) : SITE_URL);
  const fullImageUrl = image
    ? image.startsWith("http://") || image.startsWith("https://")
      ? image
      : `${SITE_URL}${image.startsWith("/") ? "" : "/"}${image}`
    : DEFAULT_OG_IMAGE;

  // Generate breadcrumb structured data if provided
  const breadcrumbSD = breadcrumbs && breadcrumbs.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((crumb, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": crumb.name,
      "item": crumb.url.startsWith("http") ? crumb.url : `${SITE_URL}${crumb.url}`,
    })),
  } : null;

  // Combine all structured data into an array
  const allStructuredData: object[] = [];
  if (structuredData) {
    if (Array.isArray(structuredData)) {
      allStructuredData.push(...structuredData);
    } else {
      allStructuredData.push(structuredData);
    }
  }
  if (breadcrumbSD) {
    allStructuredData.push(breadcrumbSD);
  }

  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      <link rel="canonical" href={canonicalUrl} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      {/* Open Graph */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={fullImageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@pickabuuugifts" />
      <meta name="twitter:creator" content="@pickabuuugifts" />
      <meta name="twitter:title" content={fullTitle} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={fullImageUrl} />

      {/* Article-specific */}
      {type === "article" && article?.publishedTime && (
        <meta property="article:published_time" content={article.publishedTime} />
      )}
      {type === "article" && article?.author && (
        <meta property="article:author" content={article.author} />
      )}

      {/* JSON-LD Structured Data */}
      {allStructuredData.map((sd, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(sd)}
        </script>
      ))}
    </Helmet>
  );
}
