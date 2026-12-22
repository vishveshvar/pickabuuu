# Pickabuuu

Pickabuuu is a full-stack wishlist and gift-registry platform with a web application, REST API backend, and cross-platform Flutter mobile app. Users can create and share occasion-based wishlists, add items with link previews and AI-powered gift suggestions, coordinate gift commitments in real time, earn/use credits via referrals, and manage vendors and events through dedicated portals.

---

## Architecture & Repository Layout

```text
pickabuuu/
├── backend/      # Node.js + Express + TypeScript REST API (MySQL, Redis, SSE)
├── frontend/     # React 18 + Vite + TypeScript + Tailwind CSS + shadcn/ui web app
├── mobile/       # Flutter cross-platform mobile app (Android, iOS, Web, Desktop)
├── deploy/       # Docker Compose, Apache reverse proxy config, production env template
├── .github/      # GitHub Actions CI/CD workflows (lint, typecheck, build, deploy)
├── CONTRIBUTING.md
├── DEPLOYMENT.md
└── TESTING.md
```

### Production Topology

```text
Internet :443 (Apache + Certbot SSL)
 ├── /api      → 127.0.0.1:4000  (backend container)
 ├── /uploads  → 127.0.0.1:4000  (uploads volume)
 └── /         → 127.0.0.1:8080  (frontend container — nginx static)
                    │
         Docker: backend ─ db (MySQL 8) ─ redis
```

- **Redis** powers the SSE real-time notification bus and short-TTL caching on hot public reads (degrades gracefully when absent).
- The frontend calls the API via the relative `/api` path so web and API share a single origin.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Node.js, Express 4, TypeScript, MySQL 8 (`mysql2`), Redis (`ioredis`), JWT, Zod, Multer, Sharp, Nodemailer, `node-cron`, Google Auth, Firebase Admin (FCM), Razorpay, Anthropic SDK, Cheerio, QRCode |
| **Frontend** | React 18, Vite 5, TypeScript, Tailwind CSS, shadcn/ui (Radix UI), TanStack Query, React Router 6, React Hook Form, Zod, Recharts, Vitest |
| **Mobile** | Flutter (Dart `^3.12.2`), Provider, Dio, Firebase Core & Messaging, Google Sign-In, App Links, SSE (`flutter_client_sse`), `qr_flutter`, `table_calendar` |
| **Infra & CI/CD** | Docker & Docker Compose, Nginx, Apache reverse proxy (SSL via Certbot), GitHub Actions, GHCR |

---

## Key Features

- **Occasion-Based Wishlists:** Create, edit, and share public or passcode-protected wishlists with dates, co-hosts, and QR/social share cards.
- **Wish Items & Link Previews:** Add products with pricing, priorities, and scraped link previews, plus AI-powered gift suggestions.
- **Gift Commitments & Real-Time Updates:** Guests can commit to gifts; wishlist owners receive live notifications via Server-Sent Events (SSE) and push notifications (FCM).
- **Credits & Referrals:** Built-in credit system and referral program awarding bonus credits on first wishlist creation.
- **Authentication:** Email/password auth with verification & reset flows, Google Sign-In, and dedicated platform admin authentication.
- **Vendor Portal & Plans:** Separate vendor auth and portal routes, plans, reviews, and analytics.
- **Discover, Blog & SEO:** Public discover feed with trending score worker, blog management, prerendered frontend pages, and SEO endpoints.
- **Admin Console:** Dedicated admin interface for managing users, wishlists, vendors, credits, and platform settings.

---

## Backend API Modules

Mounted under `backend/src/routes/`:

- `auth`, `users`, `profiles`, `address`, `blocklist`, `passcode`, `tokens`
- `wishlists`, `wishItems`, `occasions`, `cohosts`, `commitments`, `cheers`
- `products`, `giftSuggest`, `linkPreview`, `upload`
- `notifications`, `reviews`, `pageViews`, `analytics`, `discover`, `blog`, `seo`, `jobs`
- `credits`, `plans`, `vendors`, `vendorPortal`, `admin`

---

## Local Development Setup

### Prerequisites

- Node.js 20+ and npm
- MySQL 8+ (and optionally Redis)
- Flutter SDK (only for `mobile/`)

### 1. Backend (`backend/`)

```bash
cd backend
cp .env.example .env   # Fill in DB credentials, JWT_SECRET, SMTP, Google/Firebase keys, etc.
npm install
npm run dev            # Runs pending migrations and starts API on http://localhost:4000
```

Useful scripts:
- `npm run build` — Compile TypeScript to `dist/`
- `npm run typecheck` — Type-check without emitting
- `npm start` — Run migrations and start production build

### 2. Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev            # Starts Vite dev server on http://localhost:8080
```

Useful scripts:
- `npm run build` — Production build + prerender
- `npm run typecheck` — TypeScript check
- `npm run lint` — ESLint
- `npm test` — Run Vitest suite

### 3. Mobile (`mobile/`)

```bash
cd mobile
flutter pub get
flutter run
```

API base URL targets:
- Android emulator: `http://10.0.2.2:4000/api`
- iOS simulator: `http://localhost:4000/api`
- Production: `https://pickabuuu.com/api`

---

## Environment & Security

- Never commit `.env` files, Firebase service account keys (`*firebase-adminsdk*.json`), or keystores.
- Backend configuration template: [`backend/.env.example`](backend/.env.example)
- Production Compose configuration template: [`deploy/.env.production.example`](deploy/.env.production.example)

Key environment variables include: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `JWT_SECRET`, `FRONTEND_URL`, `GOOGLE_CLIENT_ID`, `SMTP_*`, `ANTHROPIC_API_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD_HASH` (or `ADMIN_PASSWORD`).

---

## Deployment

Production runs on Docker Compose behind Apache with SSL and is deployed automatically via GitHub Actions on pushes to `main`. See [`DEPLOYMENT.md`](DEPLOYMENT.md) for full VPS setup, GitHub Secrets, migrations, and rollback instructions.

```bash
cd /opt/pickabuuu
export REGISTRY=ghcr.io/<owner> TAG=latest
docker compose pull
docker compose up -d
docker compose logs -f backend
```

---

## Testing & Verification

See [`TESTING.md`](TESTING.md) for the full end-to-end manual verification checklist covering referrals, signup/verification, wishlists, real-time notifications, email preferences, mobile layout, admin console, and social share cards.

---

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for team branching strategy, PR workflow, code review rules, and CI checks.
