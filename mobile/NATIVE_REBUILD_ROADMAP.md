# Pickabuuu Mobile — Native Rebuild Roadmap

Decision: **full native Flutter app** (replacing the WebView wrapper). Native UI,
native Google + Apple sign-in, push, offline — App Store / Play Store grade.

This is a **phased** project. Each phase is independently shippable/testable. The app
talks to the **same backend API** (`/api`) the web app uses — no backend rewrite.

---

## Architecture
```
Flutter UI (native screens)
   │  Dio (HTTP) + Provider (state) + secure token storage
   ▼
Backend API (https://pickabuuu.com/api)  ──►  MySQL
```
- Reuse the existing foundation: `config/`, `theme/`, `services/api_client.dart`,
  `models/`, `providers/auth_provider.dart`, `screens/login_screen.dart`,
  `screens/home_screen.dart` (built earlier, currently dormant behind the WebView).
- The WebView is removed from the main flow (kept only if we want to embed a rare
  web-only page like long legal text).

---

## What you (the owner) must provide along the way
| Phase | Needed from you |
|---|---|
| 2 (Google) | A **Google Android OAuth client** + your app's **SHA-1** fingerprint registered in Google Cloud. (Web Client ID alone isn't enough for native.) |
| 2 (Apple) | **Apple Developer account** ($99/yr) + enable **Sign in with Apple** capability. Apple *requires* Apple sign-in if Google is offered. |
| 8 (stores) | Play Console ($25) + Apple Developer; app icon, screenshots, listings. |
| 8 (push) | Firebase project (free) for FCM. |

---

## Phases

### Phase 1 — Foundation + email/password auth ✅ *start here*
- Switch the app entry from the WebView back to the native `AuthGate`.
- Finish native **Login** + **Sign up** screens wired to `/api/auth/login` & `/register`.
- Token in secure storage, auto-login on launch, logout.
- **Outcome:** a real native app you can log into. (Email/password works immediately.)

### Phase 2 — Native social sign-in
- `google_sign_in` plugin → native Google → backend `/api/auth/google` (already built).
- `sign_in_with_apple` plugin → backend `/api/auth/apple` (new endpoint, mirrors Google).
- **Outcome:** Google + Apple buttons that actually work in the app.

### Phase 3 — Dashboard + wishlists (core)
- Dashboard: greeting, credits, "my wishlists" list (`/api/wishlists`).
- Wishlist detail (items, progress), Create / Edit wishlist, add/edit items.
- **Outcome:** the core owner experience, native.

### Phase 4 — Public wishlist + gifting flow
- Public wishlist view (`/w/:slug` data via API), commit-to-gift flow.
- Share sheet (native). **Outcome:** the gifter side works natively.

### Phase 5 — Profile, Credits, Referral
- Profile view/edit + photo upload (native image picker → `/api/upload`).
- Credits page, referral link + native share.

### Phase 6 — Discover, Vendors, Notifications
- Discover feed, vendor directory + contact, in-app notifications (+ realtime later).

### Phase 7 — Content (Blog / Careers / Reviews)
- Native lists from the APIs we built. (Or embed a lightweight WebView for these
  low-traffic pages — decide per page.)

### Phase 8 — Productionize
- Push notifications (FCM), offline handling, app icon + splash, deep links,
  release signing, **Play Store + App Store submission**.

---

## Rough effort (one developer)
| Phase | Effort |
|---|---|
| 1 — Foundation + auth | ~1–2 days |
| 2 — Google + Apple | ~2–3 days (+ your OAuth setup) |
| 3 — Dashboard + wishlists | ~3–5 days |
| 4 — Public + gifting | ~2–3 days |
| 5 — Profile/Credits/Referral | ~2–3 days |
| 6 — Discover/Vendors/Notifications | ~3–4 days |
| 7 — Content | ~2 days |
| 8 — Productionize + stores | ~3–5 days |
| **Total** | **~3–5 weeks** |

---

## How we'll work
- One phase at a time; you review + test each before the next.
- The backend stays shared, so the **web app keeps working** unchanged throughout.
- We can ship to **internal testing** after Phase 3 (a usable core app) and iterate.
