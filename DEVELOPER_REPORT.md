# Pickabuuu — Developer Report

**Project:** Pickabuuu — India-first gifting wishlist platform  
**Tagline:** "Wish it. Share it. Receive it."  
**Report Date:** 2026-06-11  
**Built by:** Eyelevel Growth Studio (Akmal Rahman)  
**Contact:** support@pickabuuu.com  


---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Complete Tech Stack](#2-complete-tech-stack)
3. [System Design](#3-system-design)
4. [Frontend Architecture](#4-frontend-architecture)
5. [Backend Architecture](#5-backend-architecture)
6. [API Reference](#6-api-reference)
7. [Database Schema](#7-database-schema)
8. [Business Logic](#8-business-logic)
9. [Authentication & Security](#9-authentication--security)
10. [Design System](#10-design-system)
11. [Infrastructure & Deployment](#11-infrastructure--deployment)
12. [Known Bugs & Technical Debt](#12-known-bugs--technical-debt)
13. [Future Roadmap](#13-future-roadmap)

---

## 1. Project Overview

Pickabuuu is a web application that lets users in India create wishlists for gifting occasions (weddings, birthdays, Diwali, baby showers, etc.) and share them with friends and family. Gifters browse the wishlist, commit to specific items, and the wishmaker receives what they actually want — eliminating duplicate gifts and awkward surprises.

**Core User Journey:**
1. Wishmaker signs up → creates a wishlist (costs 1 credit) → shares a public link
2. Gifter visits `/w/:slug` → sees items → commits to one (soft-reserved 24 hrs)
3. Owner is notified → item is marked committed/received → thank-you can be sent
4. Owner earns 1 credit back when wishlist is closed with ≥1 gift received

**Three frontends share one backend:**
- Web app (`/Pikabuu/frontend/` — React + Vite)
- iOS app (`/mobile-app/iOS/` — SwiftUI)
- Android app (`/mobile-app/Android/` — Kotlin/Compose)

All three hit the same Express API at `localhost:4000/api`.

---

## 2. Complete Tech Stack

### Frontend (Web)

| Layer | Technology | Version |
|---|---|---|
| Framework | React | 18 |
| Language | TypeScript | 5 |
| Build Tool | Vite + `@vitejs/plugin-react-swc` | 5 |
| Routing | react-router-dom | v6 |
| Styling | Tailwind CSS + tailwindcss-animate | v3 |
| UI Primitives | shadcn/ui (Radix UI) | latest |
| Icons | lucide-react | latest |
| Forms | react-hook-form + Zod | latest |
| Toasts | sonner | latest |
| Charts | recharts | latest |
| Carousel | embla-carousel-react | latest |
| QR Codes | qrcode.react (QRCodeSVG) | latest |
| Social card export | html2canvas | latest |
| Confetti | canvas-confetti | latest |
| SEO | react-helmet-async | latest |
| Fonts | Marcellus, Cormorant Garamond, Inter (Google Fonts) | — |

### Backend

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 |
| Framework | Express.js |
| Language | TypeScript |
| Database Driver | mysql2 (promise pool) |
| Auth | jsonwebtoken + bcryptjs |
| Validation | Zod |
| File Uploads | multer → VPS filesystem |
| AI / LLM | Anthropic SDK (`@anthropic-ai/sdk`) — Claude Haiku |
| Email | Nodemailer (SMTP) |
| Cron Jobs | node-cron |
| Rate Limiting | express-rate-limit |
| Environment | dotenv |

### Mobile (iOS)

| Layer | Technology |
|---|---|
| Language | Swift 5.9+ |
| UI Framework | SwiftUI |
| Minimum OS | iOS 17+ |
| Networking | URLSession (custom actor-based APIService) |
| State | ObservableObject + @MainActor |
| Navigation | NavigationStack + TabView |
| Token Storage | UserDefaults (`pickabuuu_token`) |
| Project Generation | xcodegen (YAML spec → `.xcodeproj`) |

### Mobile (Android)

| Layer | Technology |
|---|---|
| Language | Kotlin |
| UI Framework | Jetpack Compose + Material3 |
| Minimum SDK | 26 (Android 8) |
| Compile SDK | 35 |
| Networking | Retrofit2 + OkHttp |
| Image Loading | Coil |
| State | ViewModel + StateFlow |
| Token Storage | DataStore Preferences |
| Build System | Gradle 8.11.1 + version catalog |

### Infrastructure

| Layer | Technology |
|---|---|
| VPS | Hostinger KVM 2 — Ubuntu 22.04 |
| Process Manager | PM2 |
| Reverse Proxy | Nginx |
| SSL/TLS | Certbot (Let's Encrypt) |
| API Port | 4000 (proxied by Nginx to HTTPS) |
| File Storage | VPS filesystem (local, `/var/www/pickabuuu/uploads`) |

---

## 3. System Design

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         CLIENTS                             │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  Web (React) │  │  iOS (Swift) │  │ Android (Kotlin) │  │
│  │  Vite SPA    │  │  SwiftUI     │  │ Jetpack Compose  │  │
│  └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘  │
└─────────┼─────────────────┼──────────────────┼─────────────┘
          │                 │                  │
          │     HTTP/REST (JSON)               │
          ▼                 ▼                  ▼
┌─────────────────────────────────────────────────────────────┐
│                   EXPRESS API (Port 4000)                    │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Middleware Stack                        │   │
│  │  CORS → JSON body parser → Rate limiter → JWT auth  │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              Route Modules (28 files)                 │  │
│  │  auth · wishlists · wish-items · commitments ·        │  │
│  │  profiles · analytics · admin · vendors · plans ···   │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Utilities                               │   │
│  │  email.ts · slug.ts · hash.ts · uuid.ts              │   │
│  │  response.ts · whatsapp.ts                           │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
          │                                  │
          ▼                                  ▼
┌─────────────────────┐          ┌──────────────────────────┐
│   MySQL 8 Database  │          │   External Services       │
│   (mysql2 pool)     │          │                          │
│                     │          │  Anthropic API (Claude)   │
│  wishlists          │          │  — Gift suggestions       │
│  wish_items         │          │                          │
│  commitments        │          │  SMTP (Nodemailer)        │
│  profiles           │          │  — Email verification     │
│  occasions          │          │  — Password reset         │
│  cheers             │          │  — Closing reminders      │
│  page_views         │          │                          │
│  vendors            │          │  VPS Filesystem           │
│  billing_plans      │          │  — Uploaded images        │
│  + 12 more tables   │          │  — Static served via      │
│                     │          │    /uploads endpoint      │
└─────────────────────┘          └──────────────────────────┘
```

### Request Flow — Authenticated Request

```
Client
  │
  ├─ sets Authorization: Bearer <JWT> header
  │
  ▼
Express
  │
  ├─ CORS check → pass
  ├─ JSON body parse
  ├─ Rate limiter (auth routes only)
  ├─ requireAuth middleware
  │    └─ verifies JWT signature
  │    └─ decodes { user_id, email, is_admin, admin_role }
  │    └─ attaches req.user
  │
  ├─ Route handler
  │    └─ Zod validation of req.body
  │    └─ MySQL query via db pool
  │    └─ Business logic
  │    └─ response helper (ok / created / notFound / ...)
  │
  └─ JSON response to client
```

### Request Flow — Public Wishlist

```
Gifter visits /w/:slug
  │
  ▼
React Router → PublicWishlist.tsx
  │
  ├─ GET /api/wishlists/slug/:slug (public, no auth)
  │    └─ if private → requires passcode
  │
  ├─ POST /api/page-views (records device_id from localStorage)
  │
  ├─ renders items, countdown, cheer board
  │
  └─ POST /api/wish-items/:id/reserve (soft 24h hold)
       └─ POST /api/commitments (final commit)
            └─ owner receives notification
```

### Cron Jobs

One scheduled cron job runs daily at 9 AM IST (3:30 AM UTC):

- Queries all active wishlists whose `closing_date` is exactly 3 days away
- Sends a "closing soon" reminder email to each owner via `sendClosingReminderEmail()`

---

## 4. Frontend Architecture

### Directory Structure

```
frontend/
├── src/
│   ├── main.tsx                  — React root, HelmetProvider, BrowserRouter
│   ├── App.tsx                   — All routes (React Router v6)
│   ├── index.css                 — CSS variables, Tailwind base + custom classes
│   │
│   ├── pages/                    — One file per route (34 pages)
│   ├── components/               — Shared components + all shadcn/ui primitives
│   ├── hooks/                    — useAuth, useNotificationCount, use-mobile
│   ├── lib/                      — api.ts, occasions.ts, constants.ts, utils.ts, ...
│   ├── data/                     — blogPosts.ts (static content)
│   └── assets/                   — logo.svg
│
├── index.html                    — Vite entry
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

### Routing (`App.tsx`)

All 34 routes are defined in a single `App.tsx` using React Router v6 `<Routes>`. Protected routes check auth state via `useAuth()` and redirect to `/auth` if unauthenticated.

```
/                   Landing.tsx            (public)
/auth               Auth.tsx               (public, redirects logged-in)
/forgot-password    ForgotPassword.tsx     (public)
/reset-password     ResetPassword.tsx      (public)
/verify-email       VerifyEmail.tsx        (public)
/dashboard          Dashboard.tsx          (protected)
/dashboard/list/:id ManageWishlist.tsx     (protected)
/create             CreateWishlist.tsx     (protected)
/profile            Profile.tsx            (protected)
/credits            Credits.tsx            (protected)
/pricing            Pricing.tsx            (public)
/discover           Discover.tsx           (public)
/w/:slug            PublicWishlist.tsx     (public)
/blog               Blog.tsx               (public)
/blog/:slug         BlogPost.tsx           (public)
/about              About.tsx              (public)
/reviews            Reviews.tsx            (public)
/careers            Careers.tsx            (public)
/privacy            Privacy.tsx            (public)
/terms              Terms.tsx              (public)
/grievance          Grievance.tsx          (public)
/admin/login        AdminLogin.tsx         (standalone)
/admin              Admin.tsx              (admin-only)
/adminpanel         AdminPanel.tsx         (admin-only)
/vendors            VendorHome.tsx         (public)
/vendors/all        VendorDirectory.tsx    (public)
/vendors/register   VendorRegister.tsx     (public)
/vendors/:slug      VendorProfile.tsx      (public)
/planner            PlannerHome.tsx        (public)
/planner/new        PlannerSetup.tsx       (protected)
/planner/:slug      PlannerDetail.tsx      (protected)
/plan/:slug         PlanPublic.tsx         (public)
*                   NotFound.tsx           (404)
```

### State Management

No Redux or Zustand. State is managed at three levels:

| Level | Mechanism | What it holds |
|---|---|---|
| Global auth | `useAuth()` hook (React Context + localStorage) | JWT token, decoded user, login/logout |
| Page-level | `useState` / `useEffect` inside each page | Page data, loading, error states |
| URL | Query params (`?tab=`, `?mode=`) | Active tab, modal state |

### API Client (`src/lib/api.ts`)

A thin wrapper around `fetch`. Reads `VITE_API_URL` from environment (defaults to `http://localhost:4000/api`). Automatically attaches the JWT from `localStorage` as `Authorization: Bearer <token>` on every request.

```typescript
// Pattern used everywhere
const api = {
  get:    (path) => fetch(`${BASE}/api${path}`, { headers: authHeaders() }),
  post:   (path, body) => fetch(`${BASE}/api${path}`, { method: 'POST', body: JSON.stringify(body), headers: authHeaders() }),
  put:    (path, body) => ...,
  delete: (path) => ...,
}
```

### Authentication Flow (Frontend)

1. `useAuth()` hook reads token from `localStorage` key `pickabuuu_token` on mount
2. Decodes JWT payload to get `{ user_id, email, is_admin, admin_role }`
3. `login(token)` — saves to localStorage, updates state
4. `logout()` — removes from localStorage, redirects to `/`
5. All protected pages call `useAuth()` and redirect if no user

### Key Pages — How They Work

#### Dashboard (`/dashboard`)
- Loads own wishlists via `GET /api/wishlists`
- 3 tabs: My Wishlists / Commitments I've Made / Notifications
- Mobile: uses `BottomNav` instead of top header tabs

#### Manage Wishlist (`/dashboard/list/:id`)
- Most complex page — 10 panels rendered as tabs
- Each panel is a separate component in `src/components/`
- `GiftAssistant` panel calls `POST /api/gift-suggest` → Anthropic Claude Haiku
- `AnalyticsPanel` calls `GET /api/analytics/:id` for view/commit stats
- `SharePanel` generates QR code via `qrcode.react` and handles share token creation

#### Public Wishlist (`/w/:slug`)
- No auth required
- Generates a stable `device_id` stored in `localStorage` key `pickabuuu:device`
- Records a page view on mount
- Passcode gate shown if `wishlist.visibility === 'private'`
- Countdown timer component counts down to event date
- Commit flow: reserve item (24h soft hold) → fill gifter form → submit commitment

#### Create Wishlist (`/create`)
- 3-step wizard with progress indicator
- Step 1: Pick from 54 occasions across 10 groups (hardcoded in `src/lib/occasions.ts`)
- Step 2: Select event date + closing date (closing auto-defaults to event_date + 7 days)
- Step 3: Review + submit → calls `POST /api/wishlists` → navigates to `/dashboard/list/:id`

### Components Architecture

#### Layout Components
| Component | File | Purpose |
|---|---|---|
| SiteHeader | `components/SiteHeader.tsx` | Sticky top nav — logo, auth-aware CTAs, notifications bell, user menu |
| SiteFooter | `components/SiteFooter.tsx` | 5-column footer — brand, product, company, legal links, social icons |
| BottomNav | `components/BottomNav.tsx` | Mobile-only fixed bottom nav — Home, Lists, Gifts, Profile |
| Seo | `components/Seo.tsx` | react-helmet-async wrapper — sets title, description, canonical, OG tags |

#### Wishlist Owner Panels
| Component | Purpose |
|---|---|
| AnalyticsPanel | Views over time, commitment rate, item stats (recharts) |
| CommitmentsPanel | List all gift commitments, mark as received, send thank-you |
| NotificationsPanel | Pending cheers awaiting approval, flagged items |
| SharePanel | Copy shareable link, QR code, manage share tokens |
| PrivacyPanel | Set visibility (public / unlisted / private), passcode, address vault, gifter blocklist |
| CoHostsPanel | Invite co-hosts by email (they get edit access) |
| GiftAssistant | AI-powered gift suggestions via Anthropic — one-click add to wishlist |
| ProductRecommendations | Affiliate product links by occasion category |
| ThankYouCollage | Post-event collage view from thank-you photos |
| ImageUpload | Upload wishlist hero image or item image to VPS |

#### Public Wishlist Components
| Component | Purpose |
|---|---|
| Countdown | Animated countdown to event_date |
| CheerBoard | Gifter cheers/reactions — owner approves before display |
| SocialCard | Branded shareable card — html2canvas PNG export |
| SocialShareButtons | WhatsApp / copy link / native share API |

---

## 5. Backend Architecture

### Directory Structure

```
backend/
├── src/
│   ├── index.ts                  — Express app, all middleware, route mounting, cron
│   ├── db.ts                     — mysql2 promise pool singleton
│   │
│   ├── middleware/
│   │   ├── auth.ts               — requireAuth / optionalAuth (JWT verification)
│   │   ├── adminOnly.ts          — Admin role check
│   │   └── upload.ts             — multer config (disk storage, file type filter)
│   │
│   ├── routes/                   — 28 route modules
│   │   ├── auth.ts               — register, login, verify, forgot/reset password
│   │   ├── wishlists.ts          — CRUD + discover + notification count
│   │   ├── wishItems.ts          — CRUD + reserve (24h soft hold)
│   │   ├── commitments.ts        — commit to gift, list mine, update status
│   │   ├── profiles.ts           — get/update own profile
│   │   ├── analytics.ts          — wishlist analytics RPC
│   │   ├── admin.ts              — all admin operations (users, credits, moderation, team)
│   │   ├── giftSuggest.ts        — Anthropic AI gift suggestions
│   │   ├── vendors.ts            — vendor CRUD + directory
│   │   ├── plans.ts              — event planner CRUD
│   │   ├── credits.ts            — credit purchase stubs
│   │   └── ... (17 more)
│   │
│   └── utils/
│       ├── email.ts              — Nodemailer helpers (verify, reset, closing reminder)
│       ├── slug.ts               — nanoid-based unique slug generator
│       ├── hash.ts               — bcrypt wrappers
│       ├── uuid.ts               — uuidv4 wrapper
│       ├── response.ts           — standardised JSON response helpers
│       └── whatsapp.ts           — WhatsApp notification stub
│
├── .env                          — secrets (not committed)
├── .env.example                  — env template
└── package.json
```

### Middleware Stack (in order)

```
1. CORS
   - Dev: allows any localhost:* origin
   - Prod: only allows FRONTEND_URL env var

2. express.json({ limit: '10mb' })
   - Parses JSON body for all routes
   - 10MB limit to allow base64 image data

3. express.urlencoded({ extended: true })

4. express-rate-limit (auth routes only)
   - /api/auth/login       → 10 req / 15 min
   - /api/auth/register    → 10 req / hour
   - /api/auth/forgot-password → 5 req / hour

5. Static file serving
   - GET /uploads/* → serves from UPLOAD_DIR env var

6. requireAuth (per-route)
   - Reads Authorization: Bearer header
   - Verifies JWT_SECRET
   - Attaches decoded payload to req.user
```

### Database Connection (`db.ts`)

Single `mysql2` promise pool exported as a singleton. Pool config reads from env:
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`
- Connection limit: 10
- All queries use prepared statement parameterisation (no string interpolation)

### Response Helpers (`utils/response.ts`)

All route handlers use standardised response helpers to maintain consistent JSON structure:

```typescript
ok(res, data)               // 200 { data }
created(res, data)          // 201 { data }
badRequest(res, message)    // 400 { error }
unauthorized(res)           // 401 { error: "Unauthorized" }
forbidden(res)              // 403 { error: "Forbidden" }
notFound(res)               // 404 { error: "Not found" }
paymentRequired(res, msg)   // 402 { error }
serverError(res, err)       // 500 { error: "Internal server error" }
noContent(res)              // 204
```

### Email Service (`utils/email.ts`)

Uses Nodemailer with SMTP credentials from env. Three transactional email types:
1. **Email verification** — sent on registration, contains tokenised link to `/verify-email?token=`
2. **Password reset** — sent on forgot-password request, expires after 1 hour
3. **Closing reminder** — sent by cron job 3 days before wishlist closing date

### AI Gift Suggestions (`routes/giftSuggest.ts`)

- Calls Anthropic SDK with `claude-haiku-*` model
- Prompt includes: occasion type, wishmaker's existing items, budget range
- Response: JSON array of gift suggestion objects `{ name, description, estimated_price, category }`
- Requires `ANTHROPIC_API_KEY` in `.env` (currently a placeholder in production setup)

---

## 6. API Reference

All endpoints are prefixed with `/api`. JWT required on authenticated routes — pass as `Authorization: Bearer <token>`.

### Auth (`/api/auth/`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | No | Register new user. Creates `users` + `profiles` row. Sends verification email. |
| POST | `/login` | No | Login with email + password. Returns JWT. |
| GET | `/me` | Yes | Returns decoded user profile from JWT. |
| POST | `/verify-email` | No | Verify email token from link. Sets `profiles.is_verified = true`. |
| POST | `/forgot-password` | No | Sends password reset email with token. |
| POST | `/reset-password` | No | Accepts token + new password. Updates hash. |

### Wishlists (`/api/wishlists/`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Yes | List all own wishlists with aggregated stats (items, committed, received, views). |
| POST | `/` | Yes | Create wishlist. Deducts 1 credit (free_uses first, then paid balance). Returns new wishlist. |
| GET | `/:id` | Yes | Get own wishlist by ID. |
| PUT | `/:id` | Yes | Update wishlist fields (name, dates, visibility, hero image, etc.). |
| DELETE | `/:id` | Yes | Soft-delete (sets `deleted_at`). |
| GET | `/slug/:slug` | Optional | Public lookup by slug. Returns wishlist + items for public/unlisted. |
| GET | `/discover` | No | Returns public active wishlists. Query: `?event_type=&limit=&offset=`. |
| GET | `/notification-count` | Yes | Count of pending cheers + flagged items across all own wishlists. |

### Wish Items (`/api/wish-items/`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | Yes | Add item to wishlist. Body: `{ wishlist_id, name, description, price, url, image_url, category, priority, is_group_gift, group_gift_target, quantity }` |
| PUT | `/:id` | Yes | Update item. |
| DELETE | `/:id` | Yes | Delete item. |
| POST | `/:id/reserve` | No | Soft-reserve item for 24h. Prevents parallel double-commits. |

**Priority enum:** `most_wanted` | `would_love` | `nice_to_have`

### Commitments (`/api/commitments/`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/wishlist/:id` | Optional | All commitments for a wishlist (public). |
| GET | `/mine` | Yes | All commitments made by logged-in user. |
| POST | `/` | No | Commit to gift an item. Body: `{ wishlist_id, wish_item_id, gifter_name, gifter_email, gifter_message, pledge_amount }` |
| PUT | `/:id` | Yes | Update status (committed → received). |

### Profiles (`/api/profiles/`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/me` | Yes | Get own profile. |
| PUT | `/me` | Yes | Update profile fields (name, phone, gender, dob, city, state, address, alt_email). |

### Analytics (`/api/analytics/`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/:wishlistId` | Yes | Aggregated analytics: total views, unique visitors, commitments, items breakdown, daily views chart data. |

### Admin (`/api/admin/`) — requires `is_admin = true`

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/users` | any admin | Searchable user list with credit balances. |
| POST | `/users/:id/credits` | any admin | Grant credits to a user. |
| GET | `/wishlists` | any admin | All wishlists, searchable. |
| DELETE | `/wishlists/:id` | super_admin | Hard delete a wishlist. |
| GET | `/occasions` | any admin | Occasions template list. |
| POST | `/occasions` | super_admin | Add occasion template. |
| GET | `/moderation` | moderator+ | Flagged wish items queue. |
| PUT | `/moderation/:id` | moderator+ | Approve / reject flagged item. |
| GET | `/payments` | super_admin | Payment/credit transaction log. |
| GET | `/team` | super_admin | List admin team members. |
| POST | `/team` | super_admin | Add admin by email + role. |
| DELETE | `/team/:id` | super_admin | Revoke admin access. |

### Other Endpoints

| Group | Endpoint | Description |
|---|---|---|
| Page views | `POST /api/page-views` | Record a wishlist visit (device_id). |
| Cheers | `POST /api/cheers` | Submit a cheer reaction. `GET /api/cheers/:wishlistId` for approved cheers. |
| Passcode | `POST /api/passcode/verify` | Verify passcode for private wishlist. |
| Share tokens | `POST /api/tokens` | Generate/manage shareable access tokens. |
| Address | `GET /api/address/:wishlistId` | Retrieve shipping address (based on address_visibility setting). |
| Blocklist | `POST /api/blocklist` | Block a gifter by email from a wishlist. |
| Co-hosts | `POST /api/cohosts` | Invite co-host to wishlist. |
| Products | `GET /api/products` | Affiliate product recommendations by category. |
| Gift suggest | `POST /api/gift-suggest` | AI gift suggestions via Claude Haiku. |
| Link preview | `POST /api/link-preview` | Fetch OG metadata for a URL (for wish item URL preview). |
| Upload | `POST /api/upload` | Upload image (multipart/form-data). Returns file URL. |
| Credits | `POST /api/credits/purchase` | Credit pack purchase stub (payment gateway not wired). |
| Vendors | `GET /api/vendors` | Vendor directory. `GET /api/vendors/:slug` for profile. |
| Plans | `GET /api/plans/:slug` | Event planner detail. |
| Health | `GET /api/health` | Server health check — `{ status: "ok", ts: ... }`. |

---

## 7. Database Schema

### Core Tables

#### `profiles`
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | FK → auth users |
| name | TEXT | Display name |
| email | TEXT | Login email |
| phone | TEXT | |
| city, state, pincode | TEXT | |
| address_line1, address_line2 | TEXT | |
| gender | TEXT | male / female / other |
| dob | DATE | |
| alt_email | TEXT | |
| profile_photo_url | TEXT | URL to uploaded file |
| free_uses_remaining | INT | DEFAULT 3 — decremented on wishlist create |
| credits_balance | INT | DEFAULT 0 — paid credits |
| unlimited_expires_at | DATETIME | NULL unless on Unlimited plan |
| is_verified | BOOLEAN | Email verified flag |
| is_admin | BOOLEAN | DEFAULT false |
| admin_role | TEXT | super_admin / moderator / support / NULL |
| created_at, updated_at | TIMESTAMP | |

#### `wishlists`
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| user_id | UUID | FK → profiles |
| slug | VARCHAR(16) | Unique, URL-safe, nanoid-generated |
| event_type | VARCHAR(60) | Occasion category |
| event_type_custom | VARCHAR(100) | Optional custom occasion label |
| event_name | VARCHAR(100) | Optional display title |
| event_date | DATE | The occasion date |
| closing_date | DATE | Last day to commit gifts |
| wishmaker_message | TEXT | Message shown to gifters |
| hero_image_url | TEXT | Banner image URL |
| status | ENUM | draft / active / closing / closed / unpublished |
| visibility | ENUM | public / unlisted / private |
| passcode | VARCHAR(8) | For private wishlists |
| shipping_address | TEXT | Encrypted delivery address |
| address_visibility | ENUM | hidden / on_request / auto_share |
| credit_awarded | BOOLEAN | True once credit earned back on completion |
| testimonial_text | TEXT | Owner's post-event testimonial |
| testimonial_rating | TINYINT | 1–5 |
| deleted_at | TIMESTAMP | Soft delete |
| created_at, updated_at | TIMESTAMP | |

#### `wish_items`
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| wishlist_id | UUID | FK → wishlists |
| name | VARCHAR(200) | Item name |
| description | TEXT | Optional |
| price | DECIMAL(12,2) | |
| url | TEXT | Product link |
| image_url | TEXT | Item image |
| category | VARCHAR(60) | e.g. "Electronics", "Home" |
| priority | ENUM | most_wanted / would_love / nice_to_have |
| quantity | INT | DEFAULT 1 |
| is_group_gift | BOOLEAN | Enable group pooling |
| group_gift_target | DECIMAL(12,2) | Target amount for group gifts |
| status | ENUM | open / reserved / committed / received |
| reserved_until | DATETIME | 24h soft-hold expiry |
| flagged | BOOLEAN | Admin moderation flag |
| sort_order | INT | For manual reordering |
| created_at, updated_at | TIMESTAMP | |

#### `commitments`
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| wishlist_id | UUID | FK → wishlists |
| wish_item_id | UUID | FK → wish_items |
| gifter_user_id | UUID | NULL for non-registered gifters |
| gifter_name | VARCHAR(100) | |
| gifter_email | VARCHAR(200) | |
| gifter_message | TEXT | |
| pledge_amount | DECIMAL(12,2) | For group gifts |
| status | ENUM | committed / received / cancelled |
| thank_you_sent | BOOLEAN | |
| created_at, updated_at | TIMESTAMP | |

### Supporting Tables

| Table | Purpose |
|---|---|
| `page_views` | Track wishlist visits by device_id + timestamp |
| `cheers` | Gifter reactions — pending owner approval before display |
| `gifter_blocklist` | Email blocklist per wishlist |
| `passcode_attempts` | Brute-force protection for private wishlist passcodes |
| `affiliate_products` | Product recommendations with affiliate links |
| `affiliate_clicks` | Click tracking for affiliate links |
| `occasions` | Admin-managed occasion templates (secondary source — frontend uses hardcoded constants) |
| `billing_plans` | Plan definitions (Free / Popular / Unlimited) |
| `wishlist_share_tokens` | Time-limited access tokens for sharing |
| `wishlist_collaborators` | Co-host relationships per wishlist |
| `user_subscriptions` | Active subscription records |
| `vendors` | Vendor profiles for the vendor directory |
| `plans` | Event planner entries |

---

## 8. Business Logic

### Credits System

Credits are the core monetisation mechanism. Two types stored on `profiles`:

| Field | Description |
|---|---|
| `free_uses_remaining` | Starts at 3, decrements first when creating wishlists |
| `credits_balance` | Paid or earned credits, used after free uses are exhausted |

**Spend order:** `free_uses_remaining` → `credits_balance`

**Create wishlist flow (`POST /api/wishlists`):**
```
1. Read profile (free_uses_remaining, credits_balance, unlimited_expires_at)
2. If unlimited plan active → skip credit check
3. Else if free_uses_remaining > 0 → decrement free_uses_remaining
4. Else if credits_balance > 0 → decrement credits_balance
5. Else → return 402 paymentRequired
6. Insert wishlist row
7. Return created wishlist
```

**Earn credit back:**
When a wishlist is closed/completed with ≥1 gift received AND `credit_awarded = false`:
- Increment `credits_balance` by 1
- Set `credit_awarded = true`
- Ensures one-time reward per wishlist

**Known bug:** The `earned` credit branch in CreateWishlist currently deducts from the wrong column (tracked in §12).

### Gift Reservation (24-hour Soft Hold)

`POST /api/wish-items/:id/reserve`:
1. Checks if item `status = 'open'` AND (`reserved_until IS NULL` OR `reserved_until < NOW()`)
2. If available → sets `status = 'reserved'` and `reserved_until = NOW() + INTERVAL 24 HOUR`
3. If already reserved by someone else → returns 409 Conflict
4. A separate cleanup can reset stale reservations (no cron currently — reservation expires naturally when checked on next visit)

### Visibility & Privacy Controls

| Setting | Who can view the wishlist |
|---|---|
| `public` | Anyone with URL, appears in `/discover` |
| `unlisted` | Anyone with URL, hidden from `/discover` |
| `private` | Only people who enter the correct passcode |

Address visibility has three sub-modes:
- `hidden` — address never shown to gifters
- `on_request` — gifter must request; owner approves
- `auto_share` — address automatically included after commitment

### Occasion Catalogue

54 occasions organised in 10 groups:
- Weddings, Anniversaries, Engagements
- Birthdays (including milestone + first birthday)
- Baby & Family (baby shower, godh bharai, naamkaran, seemantham)
- Religious & Festivals (Diwali, Eid, Holi, Raksha Bandhan, Christmas)
- Life Milestones (graduation, housewarming, retirement, new job)
- And more

Two sources of truth (known inconsistency):
- `src/lib/occasions.ts` — hardcoded frontend constants (what the app actually uses)
- `occasions` database table — admin-editable (currently only affects admin panel view)

### AI Gift Suggestions

`GiftAssistant` component on ManageWishlist page:
1. Calls `POST /api/gift-suggest` with `{ event_type, existing_items[], budget_range }`
2. Backend constructs a structured prompt sent to Anthropic Claude Haiku
3. Claude returns JSON array of suggestions `[{ name, description, estimated_price, category }]`
4. Frontend renders as cards — one click adds directly to the wishlist

### Discover Feed

`GET /api/wishlists/discover` returns wishlists where:
- `visibility = 'public'`
- `status IN ('active', 'closing')`
- `created_at >= NOW() - INTERVAL 30 DAY`
- Optionally filtered by `event_type` query param
- Paginated with `limit` and `offset`

---

## 9. Authentication & Security

### JWT Authentication

- **Secret:** `JWT_SECRET` env var (long random string)
- **Expiry:** `JWT_EXPIRES_IN` (default `7d`)
- **Storage:** Client stores token in `localStorage` under key `pickabuuu_token`
- **Payload:** `{ user_id, email, is_admin, admin_role }`
- **Transport:** `Authorization: Bearer <token>` header on every authenticated request

### Middleware

```typescript
// requireAuth — hard requirement
export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return unauthorized(res);
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch { return unauthorized(res); }
}

// optionalAuth — attaches user if token present, continues if not
export function optionalAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (token) {
    try { req.user = jwt.verify(token, process.env.JWT_SECRET); } catch {}
  }
  next();
}
```

### Admin Access Control

Two-level admin system:

| Role | Access |
|---|---|
| `super_admin` | All 6 admin tabs including Team management and Payments |
| `moderator` | Users, Wishlists, Moderation tabs |
| `support` | Users tab only |

Super admin email is also hardcoded in `src/lib/adminConfig.ts` as a fallback (`SUPER_ADMIN_EMAIL = "admin@pickabuuu.com"`).

### Password Security

- Passwords hashed with `bcrypt` (salt rounds: 12)
- Password reset tokens are random UUIDs with 1-hour expiry
- Email verification tokens are random UUIDs (no expiry currently)

### Rate Limiting

| Route | Limit |
|---|---|
| `POST /api/auth/login` | 10 requests per 15 minutes per IP |
| `POST /api/auth/register` | 10 requests per hour per IP |
| `POST /api/auth/forgot-password` | 5 requests per hour per IP |

### Input Validation

Every route handler validates request body using Zod schemas before hitting the database. No raw user input is ever interpolated into SQL strings — all queries use mysql2 parameterised queries (`?` placeholders).

### CORS Policy

- Development: any `http://localhost:*` origin allowed
- Production: only `FRONTEND_URL` env var is whitelisted
- Credentials mode enabled

---

## 10. Design System

### Brand Identity

| Property | Value |
|---|---|
| Brand Name | Pickabuuu |
| Tagline | "Wish it. Share it. Receive it." |
| Aesthetic | Premium Indian editorial — dark ink backgrounds, gold accents, restrained serif typography |
| Target Market | India-first, cultural celebration occasions |

### Color Palette (CSS Variables)

| Token | HSL | Hex | Usage |
|---|---|---|---|
| `--primary` | `351 84% 21%` | `#5B0F1A` | Maroon — icons, hover states, headings |
| `--accent` | `39 54% 50%` | `#C4933A` | Gold — italic accents, labels, fine lines |
| `--background` | `38 44% 94%` | `#F6F1E8` | Cream — default page background |
| `--foreground` | `240 25% 12%` | near-black | Body text |
| Warm taupe | `hsl(38 28% 89%)` | — | "How It Works" section background |
| `bg-gradient-ink` | — | dark maroon gradient | Hero + CTA dark sections |

### Typography

| Token | Font | Use |
|---|---|---|
| `font-display` | Marcellus (serif) | Section headings, card titles, large display |
| `font-accent` | Cormorant Garamond italic | Italic highlight words in headlines |
| default | Inter | All body copy, UI labels |

### Component Library

Built on **shadcn/ui** (Radix UI primitives) with custom Tailwind styling. All 40+ shadcn components are present under `src/components/ui/`. Custom components extend these with brand-specific styling.

---

## 11. Infrastructure & Deployment

### Production Setup

```
Internet
   │
   ▼
Nginx (HTTPS :443)
   │
   ├─ /            → React static build (dist/)
   ├─ /api/*       → proxy_pass http://localhost:4000
   └─ /uploads/*   → static files from UPLOAD_DIR
   │
   ▼
PM2 (process manager)
   │
   └─ Express app (dist/index.js, port 4000)
   │
   ▼
MySQL 8 (local, port 3306)
```

### Environment Variables

```bash
# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=pickabuuu
DB_USER=pickabuuu_user
DB_PASS=<strong password>

# Auth
JWT_SECRET=<long random string>
JWT_EXPIRES_IN=7d

# Server
PORT=4000
NODE_ENV=production
FRONTEND_URL=https://pickabuuu.com

# AI
ANTHROPIC_API_KEY=sk-ant-...

# File uploads
UPLOAD_DIR=/var/www/pickabuuu/uploads
UPLOAD_BASE_URL=https://pickabuuu.com/uploads

# Admin
SUPER_ADMIN_EMAIL=admin@pickabuuu.com
```

### Local Development

```bash
# Backend
cd backend && npm install && npm run dev   # ts-node-dev, port 4000

# Frontend
cd frontend && npm install && npm run dev  # Vite, port 8081
```

### Build for Production

```bash
# Frontend
cd frontend && npm run build   # outputs to frontend/dist/

# Backend
cd backend && npm run build    # compiles TypeScript to dist/
pm2 start dist/index.js --name pickabuuu-api
```

---

## 12. Known Bugs & Technical Debt

| Priority | Issue | Details |
|---|---|---|
| HIGH | **No payment gateway** | Razorpay not wired. Credit packs and subscription upgrades show a toast message instead of processing payment. |
| HIGH | **ANTHROPIC_API_KEY missing in prod** | AI gift suggestions will fail until key is set in production `.env`. |
| HIGH | **VPS not configured** | MySQL schema, PM2, Nginx, and Certbot setup still pending for live deployment. |
| MEDIUM | **Credit ledger bug** | The `earned` branch in CreateWishlist.tsx deducts from the wrong column — earns nothing or deducts instead of crediting. |
| MEDIUM | **Dual occasions source** | `src/lib/occasions.ts` (hardcoded) and the `occasions` DB table are out of sync. Admin edits to occasions don't reflect in the app. |
| LOW | **`demoData.ts` orphan** | `src/lib/demoData.ts` exists but nothing imports it — safe to delete. |
| LOW | **No image CDN** | All uploads go to VPS filesystem. No WebP conversion, no resize, no CDN. Large images will be slow. |
| LOW | **Dual lockfiles** | Both `bun.lockb` and `package-lock.json` exist — pick one package manager and delete the other. |
| LOW | **Email verification no expiry** | Email verification tokens never expire. Should add `expires_at` column and expiry check. |
| LOW | **Stale reservations** | No cron job to clean up expired 24h item reservations. Relies on read-time check. Fine for now but accumulates stale state. |

---

## 13. Future Roadmap

### Phase 1 — Production Launch (Critical)

| Feature | Effort | Notes |
|---|---|---|
| VPS deployment | Medium | Nginx config, MySQL schema migration, PM2, Certbot |
| Razorpay payment gateway | Medium | Credit pack purchases, webhook for payment confirmation |
| Set Anthropic API key in prod | Trivial | Enables AI gift suggestions |
| Fix credit ledger bug | Small | One-line fix in CreateWishlist.tsx |

### Phase 2 — Growth Features (High Impact)

| Feature | Effort | Notes |
|---|---|---|
| Google Sign-in OAuth | Medium | Needs Google Cloud credentials + backend callback route |
| Email notifications (transactional) | Medium | Commitment alerts, thank-you received, closing reminder (SMTP infra exists) |
| OG image generation | Medium | Per-wishlist branded share image (Puppeteer or edge function) |
| WhatsApp share integration | Small | `whatsapp.ts` stub already exists in utils — complete implementation |
| Enhanced analytics | Medium | Views over time chart, referrer tracking, device breakdown |

### Phase 3 — Platform Expansion

| Feature | Effort | Notes |
|---|---|---|
| PWA push notifications | Large | VAPID keys, service worker, backend push dispatcher |
| Drag-to-reorder wish items | Small | Update `sort_order` column via PUT after drag |
| Bulk URL import | Medium | Paste multiple product URLs, scrape OG data, bulk-create items |
| Image CDN | Large | Move uploads to Cloudflare R2 or AWS S3 + CloudFront, WebP conversion |
| Affiliate program | Large | Real affiliate link tracking with commission calculation |
| Vendor marketplace | Medium | Vendors can list products directly as wishlist recommendations |
| Mobile app release | Large | iOS App Store + Google Play submissions (apps built, need provisioning) |
| Admin email broadcast | Medium | Send mass email to all users from admin panel |
| Real payment logs | Small | Wire actual Razorpay webhook events to billing_plans / user_subscriptions tables |

### Architecture Improvements

| Improvement | Effort | Notes |
|---|---|---|
| Unify occasions source | Small | Frontend should fetch from `/api/occasions` rather than using hardcoded `occasions.ts` |
| Add Redis caching | Medium | Cache public wishlist responses and discover feed for performance |
| Database connection pooling tuning | Small | Increase pool size for production traffic |
| API versioning | Small | Prefix routes with `/api/v1/` before mobile app release to allow breaking changes |
| Move to monorepo | Medium | Turborepo or Nx to share types between frontend, backend, and mobile |

---

*This document was auto-generated from codebase analysis on 2026-06-11.*  
*Maintained by Eyelevel Growth Studio — hello@eyelevelgrowth.com*
