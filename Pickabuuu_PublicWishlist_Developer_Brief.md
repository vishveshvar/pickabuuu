# Pickabuuu — Public Wishlist Discovery Engine · Developer Brief

**Version 1.0 · Prepared for Development Team**

Turn every opt-in Pickabuuu wishlist into a discoverable object on the open web, without ever sacrificing user privacy. This brief specifies the full build: privacy model, data schema, discovery pages, SEO surface, admin tooling, moderation, DPDP compliance, and a 15-week phased rollout.

**Product:** Pickabuuu · **Stack:** React · Node · PG · **Timeline:** 15 weeks / 5 phases · **Success Metric:** 30% organic signups

**Meta**

- **Version:** 1.0
- **Owner:** Product
- **Audience:** Engineering
- **Status:** Ready to build
- **Duration:** 15 weeks

---

## Table of Contents

1. [Feature Overview & Goals](#1-feature-overview--goals)
2. [User Stories](#2-user-stories)
3. [Functional Requirements](#3-functional-requirements)
4. [Non-Functional Requirements](#4-non-functional-requirements)
5. [UI/UX Specifications](#5-uiux-specifications)
6. [Data Model Changes](#6-data-model-changes)
7. [API Endpoints](#7-api-endpoints)
8. [SEO Requirements](#8-seo-requirements)
9. [Privacy & Legal (DPDP)](#9-privacy--legal-dpdp-act-2023)
10. [Content Moderation](#10-content-moderation)
11. [Notifications](#11-notifications)
12. [Analytics Instrumentation](#12-analytics-instrumentation)
13. [Terms of Service Updates](#13-terms-of-service-updates)
14. [Testing Plan](#14-testing-plan)
15. [Rollout Plan](#15-rollout-plan)
16. [Risks & Mitigations](#16-risks--mitigations)
17. [Admin Panel Requirements](#17-admin-panel-requirements)
18. [Future Enhancements (V2 backlog)](#18-future-enhancements-v2-backlog)
19. [Appendix & References](#appendix--references)

---

## 1. Feature Overview & Goals

> Pickabuuu is India's wishlist and gifting platform. Every celebration — birthday, wedding, baby shower, housewarming, Diwali, anniversary — deserves a wishlist that the celebrant actually gets to keep. The Public Wishlist Discovery Engine converts the private product into a two-sided marketplace of joy: wishmakers get more gifters, gifters get more inspiration, and Pickabuuu gets an organic acquisition engine that compounds.

### 1.1 · Problem Statement

Today Pickabuuu supports three privacy modes — password protected, link only, and public. The **public** mode already exists as a flag, but there is no discovery surface. Public wishlists are invisible to search engines, to browsers of the site, and to any user who doesn't already have the URL. This limits organic acquisition to zero and turns the platform into a link-sharing utility instead of a destination.

### 1.2 · Business Goals

| Goal | Why it matters | Owner |
|---|---|---|
| **Organic acquisition** | Convert every public wishlist into an SEO-indexed page. Long-tail queries like "Anaisha Sharma baby shower wishlist" and "wedding wishlist Chennai 2027" should land on Pickabuuu. | Growth / SEO |
| **Viral gifting** | Every gifter who lands on one public wishlist should be nudged toward creating their own — the platform's flywheel. | Product |
| **Marketplace signal** | Aggregate demand data (what India is wishing for) fuels a future partner/monetization surface. | Data / Partnerships |
| **Trust & safety** | Public discovery introduces DPDP, moderation, and abuse risks. This spec bakes in compliance from day one. | Legal / Trust |
| **Brand narrative** | An occasion-first, editorial gallery reinforces Pickabuuu's premium India-first positioning. | Brand |

### 1.3 · Success Metrics (90 days post-GA)

| Metric | Baseline | Target | Threshold to declare success |
|---|---|---|---|
| Opt-in public rate at wishlist creation | ~5% (existing) | 25% | >= 18% |
| Organic sessions on `/discover` + occasion + city pages | 0 | 40k / mo | >= 25k / mo |
| Signups attributed to discovery pages | 0 | 30% of new signups | >= 20% |
| Avg. gifters per public wishlist | 2.4 | 4.5 | >= 3.5 |
| Discovery page LCP (P75, mobile 4G) | — | < 2.0s | < 2.5s |
| Report-to-remove SLA | — | 24h | <= 48h |
| False-flag report rate | — | < 15% | < 25% |

### 1.4 · Guiding Principles

**Opt-in, always** — Public is never the default. Users must explicitly choose it every time, with a preview of what will be shown.

**Editorial, not algorithmic** — The tone is a curated India-first gallery — think a wedding magazine, not an infinite scroll of ads.

**SEO is a first-class citizen** — Every public page ships with SSR, structured data, canonical URLs, and a sitemap entry from day one.

**Take-down is one click** — The user can flip a wishlist back to private instantly, and we honor DPDP erasure requests within 30 days.

### 1.5 · Out of Scope (V1)

- User-to-user following, feed, or notifications about strangers' wishlists.
- Public comments on wishlists (V2 backlog).
- Direct paid gifting checkout on public pages (V2 backlog).
- Public user profiles listing all a person's wishlists (V2 backlog).
- Multi-language SEO surfaces beyond English (V2 backlog).

---

## 2. User Stories

> Four personas anchor the specification: the Wishmaker (who creates the list), the Gifter (who buys), the Browser (who lands from SEO or curiosity), and the Admin (who moderates). Every functional requirement below traces back to at least one story here.

### 2.1 · Wishmaker

**Wishmaker · W-01**
*As* a bride creating a wedding wishlist, *I want* to choose whether my list is private or public during creation, *so that* I can decide who sees my wedding gift preferences.

**Wishmaker · W-02**
*As* a first-time public wishlist maker, *I want* to see exactly what data will be shown before I publish, *so that* I never accidentally expose personal information.

**Wishmaker · W-03**
*As* a mom-to-be running a baby shower wishlist, *I want* to upload a cover image and a display name, *so that* my public page looks personal, not generic.

**Wishmaker · W-04**
*As* a user whose event just ended, *I want* to flip my wishlist back to private in one click, *so that* it stops appearing publicly.

**Wishmaker · W-05**
*As* a public wishmaker, *I want* notifications when my wishlist crosses view or trending thresholds, *so that* I get a small dopamine hit and re-engage.

**Wishmaker · W-06 · edge**
*As* a user who was harassed after making a list public, *I want* to fully erase the wishlist and request de-indexing from Google, *so that* I regain control over my identity online.

**Wishmaker · W-07 · edge**
*As* a wishmaker who forgot she made her list public, *I want* a quarterly "still public?" reminder, *so that* stale public wishlists don't stay indexed forever.

### 2.2 · Gifter

**Gifter · G-01**
*As* a gifter who received a WhatsApp link, *I want* to see the wishlist, gift items, and commit to one, *so that* I don't accidentally duplicate someone else's gift.

**Gifter · G-02**
*As* a gifter, *I want* a rich preview when I share the link on WhatsApp or Instagram, *so that* friends immediately know what it is and open it.

**Gifter · G-03**
*As* a gifter who doesn't want to sign up, *I want* to browse and commit as a guest with only an email, *so that* friction stays low.

**Gifter · G-04 · edge**
*As* a gifter, *I want* the wishmaker's phone number and full address hidden, *so that* my friend's privacy is protected even from me.

### 2.3 · Browser

**Browser · B-01**
*As* a person searching Google for "wedding wishlist ideas India", *I want* to land on a curated occasion page, *so that* I see real examples and understand the platform.

**Browser · B-02**
*As* a Chennai user browsing city wishlists, *I want* to filter by occasion and budget, *so that* I find lists that inspire me for my own event.

**Browser · B-03**
*As* a first-time browser, *I want* a prominent CTA on every discovery page to create my own, *so that* the platform converts my curiosity into a signup.

**Browser · B-04 · edge**
*As* a browser on a slow 3G phone in a Tier-2 city, *I want* the discovery page to still render below 2.5 seconds, *so that* I don't bounce.

### 2.4 · Admin / Moderator

**Admin · A-01**
*As* a moderator, *I want* a queue of reported wishlists sorted by severity, *so that* I resolve the worst cases first.

**Admin · A-02**
*As* a moderator, *I want* to unpublish, warn, or ban with one action and an audit log, *so that* every decision is defensible.

**Admin · A-03**
*As* an admin, *I want* feature flags to disable discovery per city or occasion, *so that* I contain incidents without a code push.

**Admin · A-04 · edge**
*As* a legal admin receiving a DPDP erasure request, *I want* a one-click erasure that also de-indexes Google, *so that* we meet the 30-day statutory obligation.

---

## 3. Functional Requirements

> Everything the system does, grouped by capability. Each FR gets an ID so testing and QA can reference it.

### FR-01 · Privacy tier selection during wishlist creation

- **FR-01.1** — In the wishlist creation flow, add Step 2 titled *"Who can see this?"*. Three cards side by side: Password protected · Link only · Public.
- **FR-01.2** — *Link only* is the pre-selected default (matches existing behavior).
- **FR-01.3** — Selecting *Public* reveals a secondary panel with three explicit disclosures and a mandatory checkbox.
- **FR-01.4** — The three disclosures: (a) what data is shown, (b) what data is hidden, (c) that the page is indexable by Google.
- **FR-01.5** — User cannot proceed until the disclosure checkbox is ticked.

### FR-02 · Public visibility toggle

- **FR-02.1** — Every wishlist has a "Make public" toggle in its Settings tab.
- **FR-02.2** — Toggling ON triggers the same disclosure modal as FR-01.3–1.5.
- **FR-02.3** — Toggling OFF is instant, one click, no confirmation. The system deletes the sitemap entry within 15 minutes and issues a Google Indexing API URL_UPDATED signal.
- **FR-02.4** — Default for all new and existing wishlists remains *Link only*. No auto-migration to public.

### FR-03 · Public setup mini-flow

After the user confirms public, an "Add finishing touches" mini-flow launches:

1. Upload cover image (see FR-04) — recommended, skippable.
2. Set display name (see FR-05) — required, prefilled with the first name.
3. Confirm city (dropdown, geo-suggested).
4. Confirm occasion (already set from creation; confirm here).
5. Optional short bio (max 140 chars).

### FR-04 · Cover image upload

- **FR-04.1** — Accepts JPG, PNG, WebP.
- **FR-04.2** — Max upload size: 8 MB. Auto-crop to 3:2 (1600×1067 baseline).
- **FR-04.3** — Backend pipeline resizes to 4 variants: `320w`, `640w`, `1024w`, `1600w`. All served as WebP + JPG fallback.
- **FR-04.4** — All uploads run through NSFW image classifier + PII detector (see FR-16).
- **FR-04.5** — Stored on Supabase Storage bucket `public-wishlist-covers` with signed CDN URLs.
- **FR-04.6** — Fallback: if no cover uploaded, render an SVG cover generated from occasion + display name using brand palette.

### FR-05 · Display name

- **FR-05.1** — Free text, 2 to 40 characters.
- **FR-05.2** — Auto-suggests: first name, first name + occasion ("Anaisha's Wedding"), first name + initial ("Anaisha S.").
- **FR-05.3** — Profanity filter blocks obvious slurs.
- **FR-05.4** — Duplicate display names allowed (slug carries entropy).

### FR-06 · Discovery filters

| Filter | Type | Options / Range | Notes |
|---|---|---|---|
| Occasion | Multi-select | Wedding · Birthday · Baby Shower · Housewarming · Anniversary · Diwali · Farewell · Custom | Backed by an editable occasions table |
| City | Single-select | Top 40 Indian cities + "All India" | Backed by geonames table |
| Event date | Range | Anytime · This week · This month · Custom | Uses `event_date` field |
| Budget | Range slider | ₹0 to ₹1,00,000+ | Sum of item MSRPs |
| Recipient | Toggle chips | For her · For him · For couple · For baby · For family | Derived from occasion + user tag |
| Has cover | Toggle | Boolean | Off by default |

### FR-07 · Trending algorithm

A trending score is computed hourly per public wishlist:

```javascript
// Trending Score — hybrid velocity + engagement + freshness
trending_score =
    1.0 * views_last_24h_normalized      // weighted by unique visitors
  + 3.5 * gift_commits_last_24h            // strongest intent signal
  + 2.0 * shares_last_24h                  // WhatsApp, IG story, direct link
  + 1.2 * saves_last_24h
  - 0.4 * age_penalty(hours_since_publish) // decays after 72h
  * occasion_multiplier                                  // festivals boost seasonally
  * verified_owner_bonus                                 // 1.15 if owner verified
```

- **FR-07.1** — Recomputed hourly via a cron worker; materialized into `trending_scores`.
- **FR-07.2** — Top 50 overall + top 20 per city + top 20 per occasion cached in Redis for 60 minutes.
- **FR-07.3** — A wishlist can only appear as trending once every 14 days.
- **FR-07.4** — Trending set is manually override-able by an admin (pin / hide).

### FR-08 · Search

- **FR-08.1** — Full-text search across `display_name`, `occasion`, `city`, `bio`, `gift item titles`.
- **FR-08.2** — Postgres `tsvector` + `GIN` index; upgrade path to Meilisearch or Typesense reserved for V2.
- **FR-08.3** — Typo-tolerant to Levenshtein distance 2 for names.
- **FR-08.4** — Search UI: debounced 300ms, shows 6 result groups (Wishlists · Occasions · Cities · Gift ideas · Users · Guides).

### FR-09 · Sort options

Available on `/discover`, occasion, city pages:

- Trending (default)
- Newest first
- Most gifted (highest committed items)
- Ending soon (event_date ascending, upcoming only)
- Budget: low to high / high to low

### FR-10 · Public wishlist card design

See [Section 5](#5-uiux-specifications) for the visual mock. Data displayed on each card:

- Cover image (with lazy-load, 3:2 ratio)
- Trending / New / Featured badge (top-left)
- City chip (bottom-right on cover)
- Display name (Georgia serif, maroon)
- Occasion + event date (subtle metadata line)
- Gift count, gifter count, view count (stat row)
- Progress bar (% of items committed)

### FR-11 · Report / moderation flow

- **FR-11.1** — Every public wishlist page carries a small "Report" link in the footer.
- **FR-11.2** — Report modal offers a taxonomy: Impersonation · Spam · Harassment · Sexual content · Copyright · Underage · Other.
- **FR-11.3** — Reporters can be anonymous but must pass a rate limit (max 3 reports per IP per day).
- **FR-11.4** — First report creates a queue entry with severity from taxonomy. Second report elevates severity. Fifth report auto-hides the wishlist pending review.
- **FR-11.5** — Moderators can Unpublish · Warn · Ban · Dismiss with mandatory reason code.
- **FR-11.6** — Wishmaker gets an in-app + email notification on any moderation action against them, including the reason.
- **FR-11.7** — 3 strikes = permanent ban of the account (see [Section 10](#10-content-moderation)).

### FR-12 · Homepage carousel integration

- Below the hero, add a "This week's inspiration" horizontally scrolling carousel of 12 trending public wishlists.
- Below that, an occasion tile grid (Wedding, Birthday, Baby Shower, Housewarming, Diwali, Anniversary, Farewell, Custom).
- Below that, "Popular in your city" personalized carousel using IP geolocation.

### FR-13 · Rich sharing surface

- Every public wishlist supports rich preview cards via Open Graph and Twitter Card.
- Instagram Story generator: user clicks "Share to Instagram Story" -> downloads a 1080×1920 PNG rendered server-side with cover, name, occasion, QR code, and Pickabuuu logo.
- WhatsApp share button opens `wa.me/?text=...` with a pre-filled message.

---

## 4. Non-Functional Requirements

> Quality bars the system must meet regardless of feature. If any of these regress in production, we treat it as a launch-blocker.

### 4.1 · Performance

| Metric | Target (P75, Mobile 4G) | Ceiling (P95) |
|---|---|---|
| Largest Contentful Paint | < 2.0s | < 2.8s |
| Interaction to Next Paint | < 200ms | < 500ms |
| Cumulative Layout Shift | < 0.05 | < 0.10 |
| Time to First Byte | < 600ms | < 1.0s |
| Public wishlist API latency | < 120ms | < 350ms |
| Discover feed API latency | < 200ms | < 500ms |
| Search latency | < 250ms | < 700ms |

#### 4.1.1 · Image optimization

- All cover images served through Supabase CDN with `?width=`, `?quality=`, `?format=webp` transforms.
- `srcset` generated automatically at 320w / 640w / 1024w / 1600w.
- Above-the-fold covers use `fetchpriority="high"`. Below-the-fold covers use `loading="lazy"`.
- Blurred base64 placeholder (LQIP) embedded inline for above-the-fold cards.

#### 4.1.2 · Frontend

- Route-level code splitting (Vite chunking) — `/discover` is a lazy chunk.
- Public pages use SSR via a lightweight Node renderer; the app hydrates client-side.
- Bundle budget: main entry < 180 KB gzip; per-route chunks < 90 KB gzip.
- Cache `/discover` feed API at edge for 60s with stale-while-revalidate.

#### 4.1.3 · Backend

- Read replicas for all discovery queries (already available via Supabase).
- Redis (or Upstash) in front of trending, occasion, city, and search endpoints. 60s TTL, key includes filters + page.
- Postgres connection pool: PgBouncer, transaction mode.
- Circuit breaker on any external service (Instagram Story renderer, image classifier).

### 4.2 · Scalability

- Design for 100,000 public wishlists and 1M monthly discovery visits at launch. All SQL query plans reviewed at that scale.
- Trending recomputation must finish in < 5 minutes at 500,000 public wishlists.
- Sitemap generation must chunk at 40,000 URLs per file (Google max is 50,000).

### 4.3 · SEO Requirements (bar)

- All public pages return `200 OK` on first byte with full HTML server-rendered.
- Every page has a unique `<title>`, `<meta description>`, canonical, and OG suite.
- Structured data present and valid per Google Rich Results test.
- Sitemap auto-refreshes within 60 minutes of any publish/unpublish.

### 4.4 · Accessibility (WCAG 2.1 AA)

- All interactive elements reachable by keyboard; visible focus state with 3:1 contrast against background.
- Text/background contrast minimum 4.5:1 for body, 3:1 for large text.
- Every cover image has meaningful `alt` text derived from display name + occasion.
- Icons paired with `aria-label`.
- Skip-to-content link on every page.
- Report modal traps focus; ESC closes.
- Screen reader tested with NVDA (Windows) + VoiceOver (iOS).

### 4.5 · Mobile-first responsive

- Breakpoints: 360px, 480px, 768px, 1024px, 1280px, 1440px.
- Grid on `/discover`: 1 col (< 480), 2 col (480–768), 3 col (768–1280), 4 col (> 1280).
- Touch targets minimum 44×44 CSS px.
- Fixed bottom "Create your own wishlist" CTA on mobile discovery pages.

### 4.6 · Security

- All uploaded images pass through Cloudflare Images (or ClamAV) virus scan.
- Content Security Policy: `default-src 'self'; img-src 'self' https://cdn.pickabuuu.com data:; script-src 'self'`.
- Rate limits on all public endpoints via edge middleware.
- Report endpoint requires hCaptcha (invisible) to defeat bots.
- RLS policies on Supabase: no client can query private wishlists via the public schema.

### 4.7 · Reliability

- Discovery pages have graceful degradation: if trending cache misses, fall back to *newest*.
- Uptime SLO for public read paths: 99.9% monthly.
- Automated backups: daily WAL + 7-day retention on Supabase.

### 4.8 · Internationalization (foundation only)

- All customer-facing strings live in `i18n/en.json`. Structure supports future `hi.json`, `ta.json`.
- Currency displays as `₹` with Indian grouping (1,00,000).
- Dates: `DD MMM YYYY`.

---

## 5. UI/UX Specifications

> Component-by-component. Brand tone: editorial, premium, India-first. Deep maroon for authority, warm gold for warmth and accent, cream for canvas. Georgia serif for headers, Inter or Helvetica Neue for UI.

### 5.1 · Wishlist creation — privacy step (Step 2 of 4)

```text
┌─────────────────────────────────────────────────────────────────────┐
│  Who can see this wishlist?                              Step 2 / 4 │
│  Choose how private you want your list to be. You can change later. │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐             │
│  │  🔒          │   │  🔗 SELECTED │   │  🌐          │             │
│  │  Password    │   │  Link only   │   │  Public      │             │
│  │  protected   │   │              │   │              │             │
│  │              │   │  Anyone      │   │  Discoverable│             │
│  │  Only who    │   │  with the    │   │  in the      │             │
│  │  have the    │   │  link can    │   │  Pickabuuu   │             │
│  │  password    │   │  see it      │   │  gallery.    │             │
│  │              │   │              │   │  Indexed by  │             │
│  │              │   │              │   │  Google.     │             │
│  └──────────────┘   └──────────────┘   └──────────────┘             │
│                                                                     │
│  ── If Public selected, reveal panel below ─────────────────────    │
│                                                                     │
│  Before you publish, here's what will be shown and hidden:          │
│                                                                     │
│  ✓ Shown:  your display name, occasion, city, cover image, items,   │
│           optional bio                                              │
│  ✗ Hidden: your phone, email, exact address, gifter identities      │
│                                                                     │
│  [ ] I understand my wishlist will be visible to anyone on Google.  │
│                                                                     │
│                                       [ Back ]        [ Continue ]  │
└─────────────────────────────────────────────────────────────────────┘
```

### 5.2 · Public setup mini-flow

- Modal, four small steps with a progress dots row at the top.
- Step titles: Cover · Name · City · Confirm.
- Bottom-right always shows a live preview card of what the public page will look like.
- "Skip for now" is always visible on Cover and Bio; hidden on Name, City, and Confirm.

### 5.3 · `/discover` page — desktop layout

```text
┌──────────────────────────────────────────────────────────────────────────┐
│  HEADER (nav)      pickabuuu · Discover · Occasions · Cities · Sign in   │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Discover wishlists.                                                     │
│  Every celebration India is planning right now.                          │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │  🔍  Search "wedding wishlist Chennai"                              │  │
│  └────────────────────────────────────────────────────────────────────┘  │
│                                                                          │
├──────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────────────────────────────────────────┐ │
│  │  FILTERS     │  │  Sort: Trending ▾   Showing 1,240 wishlists      │ │
│  │              │  │                                                  │ │
│  │  Occasion    │  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐    │ │
│  │  ▢ Wedding   │  │  │        │ │        │ │        │ │        │    │ │
│  │  ▢ Birthday  │  │  │ COVER  │ │ COVER  │ │ COVER  │ │ COVER  │    │ │
│  │  ▢ Baby      │  │  │        │ │        │ │        │ │        │    │ │
│  │  ▢ Home      │  │  ├────────┤ ├────────┤ ├────────┤ ├────────┤    │ │
│  │  ▢ Diwali    │  │  │Anaisha │ │Rohit&  │ │Baby    │ │Diwali  │    │ │
│  │              │  │  │Wedding │ │Priya   │ │Aarav   │ │Family  │    │ │
│  │  City        │  │  │Chennai │ │Wedding │ │Mumbai  │ │Bengal. │    │ │
│  │  ● All India │  │  └────────┘ └────────┘ └────────┘ └────────┘    │ │
│  │  ○ Chennai   │  │                                                  │ │
│  │  ○ Bangalore │  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐    │ │
│  │  ○ Mumbai    │  │  │ ...    │ │ ...    │ │ ...    │ │ ...    │    │ │
│  │              │  │  │        │ │        │ │        │ │        │    │ │
│  │  Event date  │  │  └────────┘ └────────┘ └────────┘ └────────┘    │ │
│  │  ▬▬●▬▬▬▬▬▬  │  │                                                  │ │
│  │              │  │                    [ Load more ]                 │ │
│  │  Budget      │  │                                                  │ │
│  │  ₹0 — ₹1L    │  │                                                  │ │
│  └──────────────┘  └──────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  Start your own wishlist. Free. 60 seconds.        [ Get started ] │ │
│  └────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

### 5.4 · `/discover` — mobile

- Search bar sticky at top.
- Filter drawer opens from bottom sheet on tap of "Filters" pill.
- Sort dropdown pinned right of the filter pill.
- Cards stack in a single column, 16px gutter.
- Fixed floating CTA at the bottom: "Create your own" — dismissible.

### 5.5 · Occasion landing pages

Templated: `/wishlists/wedding`, `/wishlists/birthday`, etc.

- **Editorial hero** — occasion illustration, tagline, 2-line description, one primary CTA ("Create a wedding wishlist").
- **Featured section** — 4 hand-picked wishlists for that occasion (editorially curated by admin).
- **City sub-nav** — chips: All India · Chennai · Bangalore · Mumbai · Delhi · Hyderabad · Pune · Kolkata · more.
- **Trending grid** — 12-24 wishlists.
- **SEO content block** — 600-word editorial about the occasion (kept below the fold, above footer). This is the SEO real estate.
- **Related guides** — 3 blog/guide cards.
- **FAQ accordion** — 5 to 8 FAQs, all with FAQPage structured data.

### 5.6 · City landing pages

Templated: `/chennai`, `/bangalore`, etc.

- Hero with city illustration and count of live public wishlists.
- Occasion sub-nav chips.
- Trending in city grid.
- Local content block: "Gifting in [City]" — 500-word editorial.
- Nearby cities strip at the bottom.

### 5.7 · Individual public wishlist page — updates

- Add cover image at top (full-bleed on mobile, 3:2 on desktop).
- Above the fold: display name (h1), occasion + city + event date, view count, gifters count.
- Introduce a subtle "Verified owner" checkmark if the user has verified via OTP + email.
- Report link in the page footer.
- "Copy link" and "Share to WhatsApp" and "Instagram Story" as three actions in a share bar.
- Below the wishlist: "Similar wishlists" carousel (4 cards).
- Below that: "Start your own" call-to-action banner.

### 5.8 · Header nav update

Add "Discover" as the second nav item (after "Home") on the marketing site. On mobile, it lives in the hamburger drawer near the top.

### 5.9 · Discover filter UI

- Left rail on desktop (280px, sticky).
- Filter counts update live as user selects (facet-style).
- "Clear all" link in the filter header.
- Selected filters render as removable chips above the grid.

### 5.10 · Trending badge design

Small pill top-left of cover, gold background, maroon text, all-caps 10pt, letter-spacing 1.5px. Content variations: `Trending`, `New`, `Featured`, `Almost gifted` (when > 80% items committed).

### 5.11 · Report button placement

- Footer of every public wishlist page.
- Discreet: 12pt gray, underlined on hover.
- Not on discovery cards — the report path always goes through the page itself.

### 5.12 · Public wishlist card — spec

Sample card mock:

```html
<div class="mock-card">
  <div class="mock-cover">
    <span class="mock-badge">Trending</span>
    <span class="mock-city">Chennai</span>
  </div>
  <div class="mock-body">
    <h5>Anaisha's Wedding</h5>
    <div class="mock-meta">Wedding · 12 Dec 2027</div>
    <div class="mock-stats">
      <span><strong>24</strong> items</span>
      <span><strong>8</strong> gifted</span>
      <span><strong>1.4k</strong> views</span>
    </div>
  </div>
</div>
```

**Card anatomy**

- Cover 320×192 (3:2), `border-radius: 8px 8px 0 0`.
- Badge: top-left, gold on maroon-tinted overlay strip.
- City chip: bottom-right, translucent black background.
- Title: Georgia serif, 16pt, maroon `#5C0A1F`.
- Meta line: 11pt, muted `#7A5A62`.
- Stat row: 11pt, count bolded in maroon.
- Hover: shadow rises 4px -> 12px, cover zooms to 1.04 over 240ms.
- Focus: 2px gold outline.

### 5.13 · Homepage carousel integration

- Section 1 (below hero): "This week's inspiration" carousel — 12 trending cards. Arrows on desktop, swipe on mobile.
- Section 2: Occasion tile grid — 8 tiles, each linking to occasion landing page.
- Section 3: "Popular near you" — geolocation-driven, falls back to Chennai if geo denied.
- All three sections optional per user via admin feature flag.

### 5.14 · Instagram Story generator

- Server-rendered 1080×1920 PNG using node-canvas or Puppeteer + a shared HTML template.
- Elements: cover image top 60%, gradient scrim, display name overlay, occasion + city, QR code linking to short URL, Pickabuuu logo footer.
- Delivered via signed short-lived S3 URL.

---

## 6. Data Model Changes

> All schema deltas below. Migration order matters: create tables and enums first, add columns to existing tables second, backfill last, then indexes.

### 6.1 · ER diagram

```text
                  ┌─────────────────────┐
                  │      users          │
                  │  id  PK             │
                  │  email              │
                  │  phone              │
                  │  is_verified        │
                  │  is_banned          │
                  └──────────┬──────────┘
                             │ 1:N
                             ▼
   ┌─────────────────────────┴────────────────────────┐
   │                  wishlists                        │
   │  id PK                                            │
   │  user_id FK ────────────────────────────────►     │
   │  title                                            │
   │  privacy_mode enum(password, link_only, public)   │
   │  is_public bool                                   │
   │  is_indexed bool                                  │
   │  slug (unique when is_public)                     │
   │  display_name                                     │
   │  cover_image_url                                  │
   │  cover_variants jsonb                             │
   │  city_id FK ────►┐                                │
   │  occasion_id FK ──────►┐                          │
   │  event_date       │    │                          │
   │  bio              │    │                          │
   │  view_count       │    │                          │
   │  share_count      │    │                          │
   │  gifted_count     │    │                          │
   │  is_featured bool │    │                          │
   │  published_at     │    │                          │
   │  unpublished_at   │    │                          │
   │  deleted_at       │    │                          │
   └────────┬──────────┘    │      │                   │
            │ 1:N           │      │                   │
            ▼               ▼      ▼                   │
   ┌────────────────┐  ┌─────────┐  ┌─────────┐        │
   │ wishlist_items │  │  cities │  │occasions│        │
   │ id PK          │  │id, slug │  │id, slug │        │
   │ wishlist_id FK │  │name     │  │name     │        │
   │ title, msrp,   │  │lat, lng │  │is_active│        │
   │ url, image     │  └─────────┘  └─────────┘        │
   │ is_committed   │                                  │
   └────────────────┘                                  │
            │                                          │
            ▼                                          │
   ┌───────────────────┐    ┌─────────────────────┐    │
   │ wishlist_reports  │    │trending_scores      │    │
   │ id PK             │    │wishlist_id FK       │◄───┘
   │ wishlist_id FK    │    │score, city_rank,    │
   │ reporter_id, ip   │    │occasion_rank,       │
   │ reason enum       │    │global_rank          │
   │ severity int      │    │calculated_at        │
   │ status enum       │    └─────────────────────┘
   │ mod_action, notes │
   └───────────────────┘

   ┌──────────────────────────────┐
   │ wishlist_view_analytics      │
   │ id PK                        │
   │ wishlist_id FK               │
   │ session_hash                 │
   │ referrer                     │
   │ utm_* fields                 │
   │ city (from ip)               │
   │ device                       │
   │ occurred_at                  │
   └──────────────────────────────┘
```

### 6.2 · New columns on `wishlists`

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `privacy_mode` | enum('password','link_only','public') | NO | 'link_only' | Replaces boolean flags. Backfill from existing fields. |
| `is_public` | boolean | NO | false | Convenience for indexes; derived from privacy_mode. |
| `is_indexed` | boolean | NO | false | True only when public + moderation passed + user consented. |
| `slug` | text | YES | NULL | Unique when is_public. Format: `{display-name}-{6-char-id}`. |
| `display_name` | text | YES | NULL | 2-40 chars. |
| `cover_image_url` | text | YES | NULL | Original upload location. |
| `cover_variants` | jsonb | YES | NULL | `{"320w":"...","640w":"...","1024w":"...","1600w":"..."}` |
| `city_id` | bigint FK | YES | NULL | References cities. |
| `occasion_id` | bigint FK | YES | NULL | References occasions. |
| `event_date` | date | YES | NULL | For "ending soon" sort. |
| `bio` | text | YES | NULL | Max 140 chars. |
| `view_count` | integer | NO | 0 | Denormalized counter. |
| `share_count` | integer | NO | 0 | Denormalized counter. |
| `gifted_count` | integer | NO | 0 | Denormalized counter. |
| `is_featured` | boolean | NO | false | Admin-controlled. |
| `published_at` | timestamptz | YES | NULL | Set on first public transition. |
| `unpublished_at` | timestamptz | YES | NULL | Set on flip back. |
| `search_vector` | tsvector | YES | NULL | Generated column. |
| `reindex_status` | enum('pending','indexed','removed') | NO | 'pending' | For SEO ping tracking. |

### 6.3 · New tables

#### cities

```sql
CREATE TABLE cities (
  id            bigserial PRIMARY KEY,
  slug          text UNIQUE NOT NULL,       -- 'chennai'
  name          text NOT NULL,              -- 'Chennai'
  state         text,                       -- 'Tamil Nadu'
  country       text NOT NULL DEFAULT 'India',
  lat           numeric(10,6),
  lng           numeric(10,6),
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);
```

#### occasions

```sql
CREATE TABLE occasions (
  id            bigserial PRIMARY KEY,
  slug          text UNIQUE NOT NULL,
  name          text NOT NULL,
  emoji         text,
  is_active     boolean NOT NULL DEFAULT true,
  sort_order    integer NOT NULL DEFAULT 0,
  seasonal_boost numeric NOT NULL DEFAULT 1.0,
  created_at    timestamptz NOT NULL DEFAULT now()
);
```

#### wishlist_reports

```sql
CREATE TABLE wishlist_reports (
  id            bigserial PRIMARY KEY,
  wishlist_id   bigint NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
  reporter_id   uuid REFERENCES users(id),          -- nullable for anon
  reporter_ip   inet,
  reason        text NOT NULL CHECK (reason IN (
    'impersonation','spam','harassment','sexual',
    'copyright','underage','other'
  )),
  severity      integer NOT NULL DEFAULT 1,       -- 1..5
  status        text NOT NULL DEFAULT 'open',      -- open, actioned, dismissed
  mod_action    text,                              -- unpublish, warn, ban, dismiss
  mod_notes     text,
  actioned_by   uuid REFERENCES users(id),
  actioned_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
```

#### wishlist_view_analytics

```sql
CREATE TABLE wishlist_view_analytics (
  id            bigserial PRIMARY KEY,
  wishlist_id   bigint NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
  session_hash  text NOT NULL,
  visitor_id    uuid,                             -- if signed in
  referrer      text,
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  city          text,
  device        text,                             -- mobile, desktop, tablet
  is_bot        boolean NOT NULL DEFAULT false,
  occurred_at   timestamptz NOT NULL DEFAULT now()
) PARTITION BY RANGE (occurred_at);   -- month partitions
```

#### trending_scores

```sql
CREATE TABLE trending_scores (
  wishlist_id     bigint PRIMARY KEY REFERENCES wishlists(id) ON DELETE CASCADE,
  score           numeric NOT NULL,
  global_rank     integer,
  city_rank       integer,
  occasion_rank   integer,
  view_component  numeric,
  commit_component numeric,
  share_component numeric,
  age_penalty     numeric,
  calculated_at   timestamptz NOT NULL DEFAULT now()
);
```

#### wishlist_moderation_events (audit)

```sql
CREATE TABLE wishlist_moderation_events (
  id            bigserial PRIMARY KEY,
  wishlist_id   bigint NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
  user_id       uuid REFERENCES users(id),
  actor_id      uuid REFERENCES users(id),        -- moderator
  action        text NOT NULL,
  reason        text,
  before_state  jsonb,
  after_state   jsonb,
  created_at    timestamptz NOT NULL DEFAULT now()
);
```

### 6.4 · Required indexes

| Table | Index | Purpose |
|---|---|---|
| wishlists | `(is_public, is_indexed, deleted_at)` partial WHERE is_public = true | All discovery reads. |
| wishlists | `(city_id, is_public, event_date DESC)` partial | City page listings. |
| wishlists | `(occasion_id, is_public, event_date DESC)` partial | Occasion page listings. |
| wishlists | `UNIQUE (slug)` partial WHERE is_public = true | SEO stability. |
| wishlists | GIN on `search_vector` | Full-text search. |
| wishlists | `(published_at DESC)` partial | Newest sort. |
| wishlist_view_analytics | `(wishlist_id, occurred_at DESC)` | Analytics dashboards. |
| wishlist_view_analytics | `(occurred_at)` BRIN | Time-range scans. |
| wishlist_reports | `(status, severity DESC, created_at DESC)` | Moderation queue. |
| trending_scores | `(global_rank)`, `(city_rank)`, `(occasion_rank)` | Fast Top-N reads. |
| cities / occasions | `UNIQUE (slug)` | URL routing. |

### 6.5 · RLS policies

- Anonymous role: SELECT on `wishlists` WHERE `is_public = true AND is_indexed = true AND deleted_at IS NULL`, columns projected only.
- Anonymous role: SELECT on `wishlist_items` restricted to items where the parent wishlist matches the above.
- Authenticated role: all standard row-level rules for own rows preserved.
- Service role: full access; used by cron workers, indexer, moderator.

### 6.6 · Backfill plan

1. Add columns as nullable, deploy code that reads and writes them.
2. Run backfill job to set `privacy_mode` from existing flags. Chunk in 10k row batches.
3. Add NOT NULL constraint + default.
4. Drop legacy columns after 2 weeks of dual-write.

---

## 7. API Endpoints

> All endpoints under `/api/v1`. Public endpoints require no auth but are rate-limited by IP. Authenticated endpoints require a Supabase JWT. Admin endpoints require a moderator or admin role claim.

### 7.1 · Public discovery endpoints

#### GET /api/v1/discover — main discovery feed

**Query params:** `occasion`, `city`, `sort` (trending|newest|committed|budget_asc|budget_desc), `budget_min`, `budget_max`, `event_from`, `event_to`, `has_cover`, `page`, `page_size` (max 40).

**Response:**

```json
{
  "results": [
    {
      "id": "abc123",
      "slug": "anaishas-wedding-6f2r9d",
      "display_name": "Anaisha's Wedding",
      "occasion": { "slug": "wedding", "name": "Wedding" },
      "city":     { "slug": "chennai", "name": "Chennai" },
      "event_date": "2027-12-12",
      "cover_variants": { "320w": "...", "640w": "...", "1024w": "..." },
      "cover_placeholder": "data:image/svg+xml;...",
      "item_count": 24,
      "gifted_count": 8,
      "view_count": 1420,
      "badges": ["trending"],
      "verified_owner": true,
      "published_at": "2027-11-04T10:00:00Z"
    }
  ],
  "page": 1,
  "page_size": 24,
  "total": 1240,
  "facets": {
    "occasions": [ {"slug":"wedding","count":314} ],
    "cities":    [ {"slug":"chennai","count":180} ]
  }
}
```

**Caching:** Edge cache 60s, key includes all query params.
**Rate limit:** 60 req / min / IP.

#### GET /api/v1/wishlists/public/:slug — one public wishlist

**Returns:** Full wishlist body with items, cover variants, owner display info (no PII), share cards data, similar wishlists.
**Side effect:** Emits an anonymized view event to `wishlist_view_analytics` unless the request is a bot (checked via UA + Cloudflare bot score).
**Caching:** Edge cache 300s.

#### GET /api/v1/occasions/:slug — occasion landing feed

Returns the featured 4 + trending 24 for that occasion, plus the editorial content block.

#### GET /api/v1/cities/:slug — city landing feed

Returns the trending 24 for that city, aggregate stats, and nearby cities.

#### GET /api/v1/search — cross-entity search

**Query:** `q` (min 2 chars), `type` (wishlists|occasions|cities|items|all).
Returns grouped results, max 8 per group.

#### GET /api/v1/trending — global trending set

**Query:** `scope` (global|city|occasion), `scope_value`, `limit` (max 50).
**Response:** ranked list.

#### POST /api/v1/track/view — view tracking beacon

Idempotent per `(wishlist_id, session_hash, hour)`. Called from the client after page load to record a real view; supplements server-side beacon for JS-enabled sessions.

#### POST /api/v1/track/share — share event

**Body:** `{ wishlist_id, channel: 'whatsapp'|'ig_story'|'copy_link'|'twitter'|'other' }`

#### POST /api/v1/reports — submit a report

**Body:** `{ wishlist_id, reason, details? }`
**Auth:** optional. Requires invisible hCaptcha token.
**Rate limit:** 3 / IP / day.

### 7.2 · Authenticated wishmaker endpoints

#### PATCH /api/v1/wishlists/:id/publish — go public

**Body:** `{ display_name, city_id, occasion_id, event_date?, bio?, cover_image_url?, consent_ack: true }`
Sets `is_public=true`, generates `slug`, queues moderation, queues sitemap update, queues Google Indexing API call.

#### PATCH /api/v1/wishlists/:id/unpublish — go private

Sets `is_public=false`, sets `unpublished_at`, removes slug from sitemap, sends URL_DELETED to Indexing API, purges edge cache.

#### POST /api/v1/wishlists/:id/cover — upload cover

Multipart upload. Runs virus scan + NSFW check + PII detection. On success returns variants JSONB.

#### GET /api/v1/wishlists/:id/insights — wishmaker analytics

Returns view series (last 30 days), referrer breakdown, top cities visited from, gift commit funnel.

#### POST /api/v1/wishlists/:id/instagram-story — generate IG PNG

Returns a signed 15-minute URL to the rendered 1080×1920 image.

### 7.3 · Admin / moderation endpoints

#### GET /api/v1/admin/reports — moderation queue

**Filters:** `status`, `severity_min`, `reason`, `city`, `occasion`, `date_from`, `date_to`.
**Sort:** severity DESC, created_at DESC.

#### POST /api/v1/admin/reports/:id/action — take action

**Body:** `{ action: 'unpublish'|'warn'|'ban'|'dismiss', reason, notes? }`
Writes to `wishlist_moderation_events`. Sends notifications to affected user.

#### POST /api/v1/admin/wishlists/:id/feature — pin as featured

**Body:** `{ scope: 'homepage'|'occasion'|'city', expires_at }`

#### POST /api/v1/admin/flags — feature flags

Toggle discovery on/off globally, per city, per occasion. Backed by `feature_flags` table.

#### POST /api/v1/admin/erasure — DPDP erasure request

**Body:** `{ user_id }`. Erases all PII, hard-deletes wishlists, sends URL_DELETED to Google. Writes audit trail.

### 7.4 · Internal / job endpoints

- `POST /internal/trending/recompute` — cron trigger every hour.
- `POST /internal/sitemap/regenerate` — cron trigger every 15 min.
- `POST /internal/moderation/scan` — nightly re-scan on newly public content.
- `POST /internal/reminders/still-public` — quarterly reminder job.

### 7.5 · Error contract

```json
{
  "error": {
    "code": "wishlist_not_found",
    "message": "The wishlist does not exist or is not public.",
    "trace_id": "01HX7QPGKS...",
    "hints": ["check_slug","try_search"]
  }
}
```

---

## 8. SEO Requirements

> The commercial case for the whole feature is organic acquisition. SEO isn't a layer we add at the end — it's a first-class deliverable and every public route is built server-rendered from day one.

### 8.1 · URL structure

| Route | Purpose | Canonical |
|---|---|---|
| `/discover` | Global discovery feed | Self |
| `/wishlists/:occasion` | Occasion landing | Self |
| `/wishlists/:occasion/:city` | Occasion + city landing | Self |
| `/:city` | City landing | Self |
| `/w/:slug` | Individual public wishlist | Self |
| `/guides/:slug` | SEO guides | Self |

### 8.2 · Meta tags per page

Templates (English V1):

```text
-- /w/:slug (individual wishlist)
title:       "{display_name} — {occasion} in {city} | Pickabuuu"
description: "{display_name} is planning a {occasion} in {city} on {event_date}. See the wishlist, pick a gift, make their day."
og:image:    "{cover_1024w}"
og:type:     "profile"
og:site:     "Pickabuuu"

-- /wishlists/:occasion
title:       "{Occasion} wishlists across India | Pickabuuu"
description: "Browse real {occasion} wishlists from every city in India. Get inspired for yours."
og:image:    "/og/occasion-{slug}.png"
og:type:     "website"

-- /:city
title:       "Wishlists from {City} | Pickabuuu"
description: "Discover celebrations happening across {City}. Weddings, birthdays, baby showers, and more."
```

### 8.3 · Structured data (schema.org)

#### Individual wishlist page

```json
{
  "@context": "https://schema.org",
  "@type": "ItemList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "item": {
        "@type": "Product",
        "name": "Le Creuset Dutch Oven",
        "image": "...",
        "url": "https://pickabuuu.com/w/anaishas-wedding-6f2r9d#item-1",
        "offers": {
          "@type": "Offer",
          "price": "18990",
          "priceCurrency": "INR"
        }
      }
    }
  ],
  "creator": {
    "@type": "Person",
    "name": "Anaisha"
  },
  "about": {
    "@type": "Event",
    "name": "Anaisha's Wedding",
    "startDate": "2027-12-12",
    "location": {
      "@type": "Place",
      "address": { "addressLocality": "Chennai", "addressCountry": "IN" }
    }
  }
}
```

#### Occasion / city landing pages

```json
{
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": "Wedding wishlists across India",
  "url": "https://pickabuuu.com/wishlists/wedding",
  "mainEntity": {
    "@type": "ItemList",
    "itemListElement": [ ]
  }
}
```

#### FAQ page (on occasion pages)

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    { "@type": "Question", "name": "How does a wedding wishlist work?", "acceptedAnswer": {} }
  ]
}
```

### 8.4 · Sitemap.xml

- Root sitemap index at `/sitemap.xml`.
- Child sitemaps: `/sitemap-wishlists-{n}.xml`, `/sitemap-occasions.xml`, `/sitemap-cities.xml`, `/sitemap-guides.xml`.
- Wishlist sitemaps chunked at 40,000 URLs.
- Regenerated within 15 minutes of publish/unpublish via cron + trigger.
- lastmod driven by `updated_at`.
- Priority: individual wishlists 0.6, occasion pages 0.9, city pages 0.8, homepage 1.0.

### 8.5 · robots.txt

```text
User-agent: *
Allow: /
Disallow: /account/
Disallow: /api/
Disallow: /w/*/edit
Disallow: /internal/

Sitemap: https://pickabuuu.com/sitemap.xml
```

### 8.6 · Canonical URLs

- Each public route emits `<link rel="canonical" href="...">`.
- Pagination canonicalizes to page 1.
- Filter combinations use `rel="canonical"` to the base occasion/city page unless the filter has substantial content (e.g. wedding + chennai).
- Non-public wishlists set `noindex, nofollow`.

### 8.7 · Server-side rendering

- All public routes rendered at edge or origin via a lightweight Node renderer (Vite SSR or a small Express + preact renderer).
- Cache-Control: `public, s-maxage=300, stale-while-revalidate=60`.
- Hydration bundle < 60 KB gzip per route.

### 8.8 · Internal linking

- Every individual wishlist links to its occasion page and its city page (breadcrumbs).
- Occasion pages link to city variants and back to `/discover`.
- City pages link to occasion variants.
- Guides link into occasion/city pages.
- Breadcrumb structured data on every deep page.

### 8.9 · Indexing API + Search Console

- On publish: call Google Indexing API `URL_UPDATED`.
- On unpublish or erasure: call `URL_DELETED`.
- Cron: verify Search Console coverage weekly, alert on drop > 5%.

### 8.10 · Content: SEO copy blocks

Editorial content on occasion + city pages is the moat. Content team owns:

- 8 occasion pages × 600 words = 4,800 words at launch.
- 40 city pages × 500 words = 20,000 words in Phase 3.
- Per-occasion + per-city intersection pages (top 20) — Phase 4.

---

## 9. Privacy & Legal (DPDP Act 2023)

> India's Digital Personal Data Protection Act 2023 governs how we handle personal data. Public discovery introduces new obligations. This section is a hard launch-blocker; ship nothing here without legal sign-off.

> **[BLOCKER]** Every requirement in this section must be verified by counsel before general availability. First mode of failure is regulatory, not technical.

### 9.1 · Explicit consent for public mode

- Consent must be free, specific, informed, unconditional, and unambiguous (DPDP §6).
- The disclosure panel (see FR-01) captures consent with a mandatory checkbox and logs it.
- Consent record stored in `user_consents`: user_id, wishlist_id, consent_version, ip, ua, timestamp.
- Wishmaker must be able to review their consent record from Settings.

### 9.2 · Data shown vs hidden

| Field | Public page | Rationale |
|---|---|---|
| Display name | Shown | User-supplied, purpose of publishing. |
| Occasion, city, event date | Shown | Consent-scoped. |
| Cover image | Shown | User-uploaded, moderated. |
| Wishlist items (title, image, price, URL) | Shown | Purpose-limited to discovery. |
| Real name / legal name | Hidden | Only display name. |
| Phone number | Hidden | PII. |
| Email | Hidden | PII. |
| Full address | Hidden | PII / safety. |
| Payment info | Hidden | Never exposed. |
| Gifter identities | Hidden | Third-party privacy. |
| Wishlist password (if set) | Hidden | Obvious. |

### 9.3 · Right to unpublish

- User can flip a public wishlist to private via one toggle. Effect within 60 seconds on origin, within 5 minutes at CDN edge.
- Sitemap entry removed within 15 minutes.
- Google Indexing API URL_DELETED called immediately.

### 9.4 · Right to erasure (Right to be Forgotten)

- User submits erasure via Account -> Privacy -> Erase my data.
- Confirmation email + phone OTP verification.
- Erasure completes within 30 days of validated request (DPDP §13).
- PII fields hard-nulled; wishlists soft-deleted (deleted_at) then hard-deleted after 30 days retention for anti-abuse.
- Analytics events anonymized: session_hash preserved for aggregate stats, personal linkage removed.
- Google Indexing API URL_DELETED for every public URL.
- Confirmation letter with erasure timestamp emailed.

### 9.5 · Data Fiduciary responsibilities

- Publish an updated Privacy Notice covering discovery.
- Designate a Data Protection Officer contact email: `privacy@pickabuuu.com`.
- Maintain a Records of Processing Activities document (internal).
- Breach notification procedure — Board of India within 72 hours; affected users promptly.

### 9.6 · Children under 18

- Verifiable parental consent required (DPDP §9).
- Public mode disabled for accounts declared as minor.
- Baby-shower wishlists ARE allowed public (about the child but created by an adult); no photo of a child under 5 permitted on cover — enforced by moderation.

### 9.7 · Third-party gift URLs

- External URLs added to a wishlist are the user's data submission; we surface them but do not endorse them.
- Automated safe-browsing check on every URL (Google Safe Browsing API) at add-time.

### 9.8 · Cross-border transfer

- Primary storage in India (Supabase India region). If any subprocessor (image classifier, CDN) is outside India, list in Privacy Notice with contractual safeguards.

### 9.9 · Cookie / consent banner

- Extend existing banner with a "Discovery analytics" toggle. If opted-out, we do not persist view analytics tied to visitor_id, only aggregate counters increment.

---

## 10. Content Moderation

> Public content changes Pickabuuu's risk surface completely. Auto-moderation catches the obvious; the report queue catches the ambiguous; the admin panel is the system of record. Every intervention leaves an audit trail.

### 10.1 · Automated moderation (pre-publish)

| Check | Tool | Action on fail |
|---|---|---|
| Profanity in display_name / bio | English + Hindi + Tamil word lists + context ML classifier | Block publish, ask for edit. |
| NSFW image on cover | Cloudflare Images / OpenAI moderation / equivalent | Block, notify user. |
| PII in image (visible phone, email) | OCR + regex pass | Block, notify user. |
| Suspicious URL in item | Google Safe Browsing | Warn user, don't publish that item. |
| Duplicate cover image across accounts | Perceptual hash match | Flag for review. |
| Ban keywords (self-harm, drugs, hate) | Word list + classifier | Block, escalate. |

### 10.2 · Report queue

- Report elevates to queue with severity 1..5 based on reason: harassment/underage = 5, sexual = 4, impersonation = 4, copyright = 3, spam = 2, other = 1.
- 5 or more reports on one wishlist auto-hides it pending review (soft-hide via `is_indexed=false`).
- Queue sorted severity DESC -> created_at DESC.
- SLA: severity 5 within 4 hours, severity 3-4 within 24 hours, severity 1-2 within 72 hours.

### 10.3 · Moderator actions

| Action | Effect | User notification |
|---|---|---|
| Dismiss | No change; report closed as invalid. | None. |
| Warn | Wishlist stays live; user receives in-app + email warning + strike count. | Yes, with reason. |
| Unpublish | Forced private; slug reserved; sitemap entry removed. | Yes, with reason and appeal link. |
| Ban | User account frozen; all wishlists made private; further creation blocked. | Yes, with reason and appeal link. |
| Delete + Erase | Full erasure; used only for grievous cases. | Yes, mandatory. |

### 10.4 · Rate limits (spam prevention)

- New account: max 1 public wishlist in first 7 days.
- Any account: max 3 public wishlists in any rolling 30 days.
- Cover image uploads: 20 / user / day.
- Report submissions: 3 / IP / day, 5 / user / day.
- Search API: 60 req / min / IP.

### 10.5 · Strikes / bans

- Strike 1: warning email.
- Strike 2: 30-day suspension from public mode.
- Strike 3: permanent ban of account. IP + email + phone hash added to blocklist.
- Appeals via `appeals@pickabuuu.com`. Response within 7 days.

### 10.6 · Post-publish monitoring

- Nightly re-scan of all published wishlists that were last checked more than 30 days ago (image classifier drift protection).
- Quarterly "still active?" reminder to owner if event_date has passed by 90 days.

---

## 11. Notifications

> Public discovery introduces new moments to nudge and celebrate the wishmaker. All notifications respect the user's channel preferences (email / SMS / in-app / push).

| Trigger | Channels | Frequency cap | Copy tone |
|---|---|---|---|
| Wishlist crosses 100 views | Email + In-app | Once per milestone | Celebratory |
| Wishlist crosses 500 / 1,000 / 5,000 views | Email + In-app + Push | Once per milestone | Celebratory |
| Wishlist enters Trending (top 50 global) | Email + Push | Once per 14 days | Celebratory |
| Wishlist enters Trending (top in city / occasion) | In-app | Once per week | Celebratory |
| First gift committed after publish | Email + Push | Once | Warm |
| Wishlist gets first report | Silent unless action taken | — | — |
| Wishlist gets moderator action (warn/unpublish) | Email + In-app | Immediate | Formal, with appeal link |
| Quarterly "still public?" reminder | Email | Every 90 days | Practical |
| Event date passed > 30 days | Email + In-app | Once | Practical, suggest archive |
| Featured selection by admin | Email + Push | Immediate | Celebratory |

### 11.1 · Templates

All templates live in `notifications/templates/`, MJML for email + JSON for push. Each template includes a plain-text alternative and honors the brand palette.

### 11.2 · Preference center

- User can opt out of any category from Settings -> Notifications.
- Formal safety notifications (moderation actions, erasure confirmations) are non-optional.

### 11.3 · Delivery

- Email via existing transactional ESP (Postmark or Resend).
- Push via web push (VAPID) + FCM for future mobile.
- In-app via realtime channel (Supabase Realtime).

---

## 12. Analytics Instrumentation

> Instrument at the boundary of every meaningful user intent. No dark launches without analytics attached; the launch dashboard must be green before we ship.

### 12.1 · Event schema

Convention: `domain.action.target`. Payload includes `event_id`, `anon_id`, `user_id`, `ts`, `session_id`, `utm_*`, plus event-specific props.

| Event | When | Key props |
|---|---|---|
| `discovery.viewed.page` | Discover / occasion / city page loads | route, filters, sort, results_count |
| `discovery.clicked.filter` | Filter applied | filter_name, value |
| `discovery.clicked.card` | Wishlist card click | wishlist_id, position, source_page |
| `wishlist.viewed.public` | Public wishlist page loaded | wishlist_id, referrer, is_owner |
| `wishlist.published` | Wishmaker flips public | wishlist_id, has_cover, has_bio |
| `wishlist.unpublished` | Wishmaker flips private | wishlist_id, reason (if provided) |
| `wishlist.consented` | Consent checkbox ticked | consent_version, wishlist_id |
| `wishlist.shared` | Any share action | wishlist_id, channel |
| `wishlist.reported` | Report submitted | wishlist_id, reason, is_anonymous |
| `gift.committed` | Gifter commits to an item | wishlist_id, item_id, is_guest |
| `signup.completed.from_discovery` | Signup attributed to a discovery page | source_route, referring_wishlist_id |
| `search.performed` | Search executed | query, results_count, filters |
| `ig_story.generated` | IG PNG requested | wishlist_id |
| `moderation.action.taken` | Moderator acts | wishlist_id, action, reason |

### 12.2 · Admin metrics dashboard

Built in the admin panel; refreshes hourly.

- Opt-in rate (% of new wishlists set public).
- DAU / WAU on /discover.
- Signup attribution to discovery routes.
- Avg. views per public wishlist (7-day rolling).
- Report volume + SLA compliance.
- Trending stability (churn per hour).
- Search zero-result rate.
- Cover upload success rate.
- Core Web Vitals per public page type (via CrUX).

### 12.3 · User-facing wishmaker insights

On `/dashboard/wishlists/:id/insights`:

- View series (30 days) with peak markers.
- Referrer breakdown (direct / Google / WhatsApp / IG / Pickabuuu discovery).
- Cities your visitors are from (top 5 heat map).
- Gift commit funnel (viewed -> item detail opened -> committed).
- Share summary by channel.

### 12.4 · Warehouse pipeline

- Events land in a raw table via a lightweight ingestion endpoint or PostHog / Rudderstack.
- Nightly transform into `fct_wishlist_engagement` + `dim_wishlist`.
- Dashboards in Metabase or Superset for analysts.

---

## 13. Terms of Service Updates

> Terms and Privacy Notice both need explicit updates to cover public content, user responsibilities, and Pickabuuu's take-down authority. Legal owns the final copy; this section captures the clauses developers must respect.

### 13.1 · New clauses (Terms of Service)

- **Public Content License** — user grants Pickabuuu a non-exclusive, worldwide, royalty-free license to display, index, cache, and preview public wishlist content on the platform and via search engines / social embeds. License ends on unpublish or erasure.
- **User Warranties** — user warrants they own or have rights to any content uploaded, that content complies with law, that no minors under 5 are visually depicted, and that display name and bio are not misleading impersonation.
- **Take-down Authority** — Pickabuuu may unpublish or delete any public content that violates these Terms or the Community Guidelines, at its discretion, without prior notice.
- **Data Public by Choice** — user acknowledges public wishlists are indexable by search engines and cacheable by third parties; while Pickabuuu will issue removal signals, complete removal from third-party caches cannot be guaranteed.
- **DMCA / Copyright** — repeat infringers subject to account termination. Counter-notice procedure documented.
- **Reporting** — user agrees not to submit false or malicious reports; abusive report submitters may be rate-limited or banned.
- **Analytics** — Pickabuuu processes anonymized visit data for platform improvement; opt-out available.

### 13.2 · Privacy Notice additions

- Section: "What we show on public wishlists" (mirrors §9.2).
- Section: "Your rights" (unpublish, erasure, portability, correction, grievance).
- Section: "Subprocessors" — list image classifier, CDN, moderation vendor, email vendor.
- Section: "Cross-border transfer" — India-primary, exceptions listed.
- Section: "Grievance Officer" — name, email, address, response SLA.

### 13.3 · Community Guidelines (new document)

- What's welcome (real celebrations, thoughtful gifts, warm photos).
- What's not (harassment, impersonation, sexual content, illegal items, hate).
- How reporting works.
- How strikes and bans work.
- How to appeal.

### 13.4 · Content ownership clarification

- User retains ownership of their wishlist content.
- Pickabuuu owns the platform, arrangement, badges, editorial curation, aggregate data.
- Third-party product images/URLs remain property of their respective owners; Pickabuuu displays them as user submissions.

### 13.5 · Right to remove

- Pickabuuu may remove content that violates law, community guidelines, or brand safety.
- User is notified in-app + email, with reason and appeal link.
- Removal is logged in `wishlist_moderation_events`.

### 13.6 · Delivery mechanics

- Version bump; existing users prompted to review + accept on next login.
- Users who don't accept within 14 days lose access to public mode (existing private access retained).
- Consent version stored on account.

---

## 14. Testing Plan

> Coverage by layer, mapped to the functional requirements in Section 3. Nothing ships to production without the corresponding suite passing in CI.

### 14.1 · Unit tests

- Trending score formula: verify weights, decay, boundary conditions (zero views, very old, brand-new).
- Slug generator: uniqueness, ASCII safety, length caps.
- Privacy mode transitions: password -> public -> private; state invariants preserved.
- Consent capture: version, timestamp, ip, ua recorded.
- Cover pipeline: variant generation, EXIF strip, magic byte validation.
- Search vector generation: proper token stems, stopword removal.
- Rate limiter: sliding window correctness.
- PII/profanity/moderation classifiers: golden-set positives and negatives.

### 14.2 · Integration tests

- Publish flow: creates slug, marks indexed, emits Google Indexing API mock, updates sitemap file.
- Unpublish flow: reverses all of the above; cache purge dispatched.
- Filter API: covers each occasion + city + date + budget combination.
- RLS: anonymous role cannot read private wishlists, cannot read PII fields.
- Trending recompute end-to-end at 10k wishlists dataset.
- Moderation queue: report -> severity elevation -> auto-hide -> moderator action -> notification.
- DPDP erasure end-to-end: cover deleted from storage, rows nulled, sitemap purged, indexing API URL_DELETED called, audit trail written.

### 14.3 · End-to-end (E2E) tests

Playwright, mobile viewport + desktop viewport for each:

- Signed-in user creates a wishlist and publishes public. Verifies public URL accessible from unauth session.
- Public -> Private toggle: verifies page 404s within 60s and sitemap removes entry.
- Anonymous browser lands on /discover, filters by wedding + Chennai, opens a wishlist, hits the CTA, signs up.
- Gifter commits a gift as guest, receives email confirmation.
- Reporter files a report; moderator resolves; wishmaker gets notification; audit event written.
- Wishmaker triggers erasure; verifies public URL returns 410 and all PII purged.
- Homepage carousel loads trending set, click navigates through.

### 14.4 · SEO validation tests

- Rich Results tester passes for each public page type.
- Meta tags snapshot test per page template (Playwright + custom matcher).
- Sitemap parses under 200ms; all URLs 200 OK.
- robots.txt regression suite.
- Lighthouse CI: performance >= 90, SEO >= 95, accessibility >= 95 per template.

### 14.5 · Accessibility tests

- axe-core scan on each public route in CI.
- Manual screen-reader pass (NVDA + VoiceOver) once per phase.
- Keyboard nav pass documented per template.

### 14.6 · Load / performance tests

- k6 / Artillery: /discover feed API at 200 rps sustained for 30 min; P95 latency < 500ms.
- Single wishlist page: 1000 rps sustained cache hit + 50 rps sustained cache miss; error rate < 0.1%.
- Search: 100 rps; P95 < 700ms.
- Trending recompute at 500k row simulation; must complete under 5 min.
- Sitemap regeneration at 200k URLs; under 60 seconds.

### 14.7 · Security tests

- OWASP ZAP baseline scan on public routes.
- Manual penetration on report and moderation endpoints.
- File upload fuzz on cover endpoint.
- Rate limit bypass attempts.

### 14.8 · Acceptance criteria (per FR)

Every FR in Section 3 gets a Gherkin acceptance scenario, tracked in the test plan spreadsheet `QA/PWD_Acceptance_Matrix.xlsx`.

---

## 15. Rollout Plan

> 15 weeks, five phases. Each phase closes with a demo, a metrics review, and a go/no-go gate. Phase 1 and 2 are the launch dependencies; Phases 3-5 layer growth and monetization on top.

### Phase 1 · Foundation — Weeks 1 · 2 · 3

**Goal:** The primitives exist. Data model migrated, consent captured, cover pipeline running, moderation baseline in place.

- Migrations: new columns on wishlists, cities/occasions seed data, wishlist_reports, view_analytics, trending_scores, moderation_events.
- Backfill privacy_mode from existing state.
- Public setup mini-flow UI.
- Cover upload with variants + moderation pipeline.
- Consent capture + version tracking.
- Basic RLS + rate limits.
- Feature flag: `public_discovery_v1` off in production.

**Exit criteria:** Internal team can create a public wishlist end to end in staging. Moderation queue receives events. Metrics wired.

### Phase 2 · Discovery layer — Weeks 4 · 5 · 6

**Goal:** Users can discover. Public routes shipped, filters + sort + trending live.

- `/discover` route with filter rail + card grid.
- Individual public wishlist page updates (cover, share bar, similar).
- Header nav update, homepage carousels.
- Trending recompute cron.
- Search v1 (Postgres FTS).
- Wishmaker insights dashboard MVP.
- Beta rollout to 5% of users via feature flag.

**Exit criteria:** Beta users publish and browse. Opt-in rate >= 12%. No P0 defects. Load test at 100 rps green.

### Phase 3 · SEO depth — Weeks 7 · 8 · 9 · 10

**Goal:** Public content becomes indexable and rankable at scale.

- SSR for all public routes.
- Structured data + meta tag templates per page type.
- Sitemap generator + Google Indexing API integration.
- Occasion landing pages (8) + city landing pages (top 15).
- Editorial content blocks — 8 occasions × 600 words + 15 cities × 500 words.
- FAQ accordions + FAQPage schema.
- Search Console verified, initial submissions.
- Full GA to 100% of users.

**Exit criteria:** Rich Results test passes. Sitemap indexed. Public pages appear in Google Search Console coverage report. LCP under 2.0s P75.

### Phase 4 · Growth levers — Weeks 11 · 12 · 13 · 14

**Goal:** Compound loops. Sharing, retention, coverage.

- Instagram Story generator + rich share cards.
- WhatsApp share instrumentation.
- Notifications: milestones, trending, first gift.
- Occasion × city intersection pages (top 20).
- Guides content initiative (10 SEO guides).
- Verified owner checkmark (OTP + email).
- Search v1.1 with typo tolerance.
- City expansion to 40 cities.

**Exit criteria:** Organic sessions >= 20k / mo. Signups attributable to discovery >= 15%. Share rate >= 8% of public views.

### Phase 5 · Monetization prep — Week 15+

**Goal:** Turn the discovery surface into revenue-ready inventory.

- Featured wishlist ad slot (native, editorial).
- Partner brand pages (Amazon, Nykaa, Nestasia — affiliate).
- Sponsored occasion collections (paid curation).
- Vendor storefronts (V2 backlog groundwork).
- Analytics tier for wishmakers (V2 hint).
- Public API for partners (V2 hint).

**Exit criteria:** First paid partnership live. Revenue tracked separately. Monetization does not degrade Core Web Vitals or opt-in rate.

### 15.6 · Beta gating rules

- 5% cohort selected by user_id hash mod 20 == 0.
- Cohort receives an in-product tour and opt-out button.
- Cohort feedback captured via NPS + 3 targeted questions.
- Weekly beta cohort review meeting; go/no-go for expansion at end of week 5 and week 6.

---

## 16. Risks & Mitigations

> The risks below are the ones we've identified now. The list is living; each phase review revisits and re-scores them.

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **DPDP non-compliance surfaces regulatory penalty** | Medium | High | Legal review pre-GA; Grievance Officer + published Privacy Notice; erasure end-to-end tested; consent records audited monthly. |
| **Harassment or doxxing of wishmakers** | Medium | High | PII hidden by default; report queue with SLA; auto-hide at 5 reports; one-click privatize; ban system with strikes. |
| **Spam / SEO farm abuse (bots publishing fake wishlists)** | High | Medium | Rate limits per new account; hCaptcha on report + signup; nightly perceptual hash scan; verified owner incentive. |
| **NSFW cover images bypass moderator** | Medium | High | Two-stage classifier (pre-publish + nightly re-scan); report escalation; brand-safety human review of Featured queue. |
| **Trending manipulation (fake views)** | Medium | Medium | Unique-visitor weighting; bot filtering (Cloudflare bot score); commit and share weighted heavier; 14-day cooldown per wishlist. |
| **SEO cannibalization (occasion vs city vs individual)** | Medium | Medium | Distinct content per template; canonical policy; internal linking discipline. |
| **Database load spike during festive season** | High | Medium | Read replicas; Redis cache; CDN SSR cache; capacity plan for Diwali +3x baseline. |
| **Google Indexing API rate limits during backfill** | Medium | Low | Batch requests; exponential backoff; monitor quota; fall back to sitemap-only signaling. |
| **False takedowns hurting real users** | Medium | Medium | Appeal process; false-flag reporter penalization; moderator training + calibration. |
| **Cover image storage costs balloon** | Medium | Low | Variant compression; delete originals after 30 days; monthly cost dashboard; enforce max 8MB. |
| **Brand voice drift on user-generated public pages** | Low | Medium | Editorial curation on Featured; content style guides; profanity + guidelines enforcement. |
| **Legal challenge over displayed product images / prices** | Low | Medium | Terms clarify user submission; DMCA process; publisher-only display, no re-hosting after 90 days. |
| **Existing users confused by new privacy defaults** | High | Low | No auto-migration to public; in-app announcement; help center article. |

### 16.1 · Kill switches

- `flag.public_discovery_v1` — kills whole feature.
- `flag.public_discovery_v1.city.{slug}` — kills per city.
- `flag.public_discovery_v1.occasion.{slug}` — kills per occasion.
- `flag.public_discovery_v1.cover_upload` — disables new uploads (existing covers unaffected).
- `flag.public_discovery_v1.trending` — falls back to newest sort.

---

## 17. Admin Panel Requirements

> Every operational lever the trust, support, and growth teams need. Built in the same React app under `/admin`, gated by role claims.

### 17.1 · Roles

- **Moderator** — access to report queue, take action, view audit log.
- **Editor** — Featured picks, homepage carousels, editorial content blocks.
- **Growth** — analytics dashboard, feature flags, city/occasion configuration.
- **Admin** — all of the above plus user erasure, ban management, config edits.

### 17.2 · Modules

#### Moderation queue

- Table view with severity, reason, wishlist preview, reporter meta.
- Bulk actions: dismiss group of low-severity spam.
- Quick preview panel (right-side drawer).
- Filters: severity, reason, city, occasion, date range.
- Keyboard shortcuts (j/k next/prev, u unpublish, w warn, d dismiss).

#### Analytics dashboard

- Opt-in rate over time.
- Public wishlist count and growth rate.
- Discovery sessions and signup attribution.
- Trending stability + churn.
- Report volume and SLA compliance.
- Core Web Vitals per route.
- Storage and cost trend.

#### Featured curation

- Homepage carousel management: drag-and-drop order, expiry dates.
- Occasion page featured selection.
- City page featured selection.
- Preview panel showing the exact card that will render.

#### Feature flags

- All flags from §16.1.
- Per-city and per-occasion toggle grids.
- Rollout percentage sliders (0-100%).
- Audit log of who toggled what and when.

#### Manual overrides

- Boost or hide a specific wishlist in trending.
- Pin a wishlist to top of an occasion or city page for N days.
- Force-refresh sitemap.
- Force re-run of Google Indexing API for a URL.
- Emergency purge of edge cache.

#### User management

- Search by email, phone, slug.
- View strike count, ban status, wishlists.
- Actions: warn, suspend, ban, unban, force-verify.
- Erasure request execution (with dual-approval for admins).

#### City / occasion configuration

- Add / edit / disable cities and occasions.
- Set seasonal boost for occasions (Diwali +40% in Oct-Nov, weddings +25% in Nov-Feb).
- Edit slug, meta content, editorial paragraph, hero image, FAQ items.

#### Editorial content editor

- Markdown WYSIWYG for occasion + city content blocks.
- Version history + revert.
- Publish scheduling.

### 17.3 · Audit and access control

- Every admin action writes to `admin_audit_events`.
- Role changes require dual-approval.
- Session timeout 30 minutes.
- All admin panel access requires 2FA.

---

## 18. Future Enhancements (V2 backlog)

> What we deliberately left out of V1 but expect to build once discovery has traction. Each item comes with rough scope and dependencies.

### 18.1 · Discovery / social

**Public comments on wishlists** — Threaded messages of support ("So happy for you!"). Requires new moderation surface. Post-V1 due to abuse risk.

**Following / followers** — One-way follows on public wishmakers. Introduces a feed and notification volume. Product+trust work.

**Public user profile page** — Aggregates all a person's public wishlists. Consent nuances different from single-wishlist consent.

**Collections** — "Best Diwali wishlists 2027" curated bundles. Editorial + SEO play.

### 18.2 · Monetization

- In-page checkout: gifter buys the exact SKU from partner (Amazon, Flipkart, Nykaa) without leaving Pickabuuu; affiliate commission booked.
- Sponsored gift ideas: brand-paid product cards inside the wishlist creator suggestion feed.
- Vendor storefronts: local Indian gift makers (jewelers, artisans) get a discoverable page and item catalog.
- Pro wishmaker subscription: advanced insights, custom URLs, ad-free page, priority moderation.

### 18.3 · SEO / content

- Multi-language SEO: Hindi + Tamil landing surfaces with translated copy and hreflang.
- UGC guides ("How Anaisha planned her wedding wishlist") — long-form landing pages.
- Gift catalog surface: `/gifts/:category` aggregating items across public wishlists.
- Voice + AEO optimization for Alexa / Google Assistant queries.

### 18.4 · Product / UX

- AI wishmaker copilot: suggests items based on occasion + budget + city trends.
- Registry sync from Amazon, Flipkart, MyRegistry.
- Group gifting: N gifters pool money for one big item.
- Thank-you post-flow: after event, wishmaker posts a public thank-you carousel.
- Hindi/Tamil display name transliteration.

### 18.5 · Platform

- Public API for partners: read-only discovery endpoints for select partners.
- Native mobile app parity for discovery.
- Push notifications for browsers who opt in (new trending in your city).
- Search upgrade to Meilisearch or Typesense.
- Real-time updates on trending page via Supabase Realtime.

### 18.6 · Trust & safety

- Wishmaker verification tiers (email -> phone -> ID) with increasing badges.
- ML-based automated moderator triage.
- Bulk moderation actions.
- Community moderator program.

### 18.7 · Data / partnerships

- Weekly public "State of gifting in India" report — aggregate anonymized trends.
- Brand dashboards showing category-level demand signals.
- Event-planner integrations (WedMeGood, ShaadiSaga, WeddingWire).

> **[Note]** Every V2 idea assumes we've cleared V1 exit criteria: opt-in rate above 20%, discovery attribution above 25% of signups, and moderation SLA holding. If those hold, V2 is a compound bet; if they don't, V2 waits.

---

## Appendix & References

### A.1 · Definitions

- **Wishmaker** — user who creates a wishlist.
- **Gifter** — user (or guest) who commits to gifting an item.
- **Browser** — anonymous visitor to a discovery page.
- **Public wishlist** — wishlist with `is_public = true AND is_indexed = true`.
- **Trending** — top N by `trending_scores.score`.
- **DPDP** — India's Digital Personal Data Protection Act, 2023.

### A.2 · Open questions for stakeholders

1. Do we allow anonymous gifters on public wishlists in V1, or require signup?
2. Should we display gifter-committed items publicly ("8 of 24 gifted") or only to the wishmaker?
3. What is the exact appeal SLA — 7 days working, 5 days calendar?
4. Do we host editorial content blocks in the database or in a headless CMS?
5. Do we require phone OTP verification before enabling public mode? (Trade-off: safety vs. friction.)

### A.3 · Dependencies on other teams

- **Legal:** Terms, Privacy Notice, Community Guidelines updates.
- **Content:** 8 occasion + 15 city editorial blocks in Phase 3.
- **Design:** Cover placeholder SVG system, IG Story template, badge system, occasion illustrations.
- **SEO:** Keyword mapping per template, sitemap ping validation, GSC monitoring.
- **Support:** New macros for appeals, moderation, erasure workflows.

### A.4 · Change log

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-07-13 | Product | Initial developer brief. |

> **[Ready to Build]** This brief is scoped to hand off directly to engineering. Every section maps to concrete implementation work. Kickoff dependencies: DB migration signoff (Backend lead), Legal signoff on Sections 9 & 13, Content commitment for Phase 3 editorial deliverables.

