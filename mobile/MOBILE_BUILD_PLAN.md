# Pickabuuu Mobile — End-to-End Native Build Plan

Goal: a **native Flutter app** that looks like the web app (same colours, fonts,
layout, feel), built **one screen at a time** against the existing API. Each numbered
item is a discrete, testable task. Check them off as they ship.

> Reality note: native Flutter widgets won't be *pixel-identical* to Tailwind/CSS, but
> with the same design tokens below it will read as the **same product**.

---

## 0. Design system — build this FIRST (everything reuses it)

This is what makes screens look "the same." Get it exact, once.

### Colours (from the web `index.css`)
| Token | Value | Use |
|---|---|---|
| Background (cream) | `#F6F1E8` | app background |
| Primary (maroon) | `#5E0E1B` (hsl 351 84% 21%) | buttons, headers, ink |
| Accent (gold) | `#C4933A` (hsl 39 54% 50%) | highlights, chips |
| Primary-foreground | cream | text on maroon |
| Gradient "ink" | maroon→darker maroon | hero panels |
| Gradient "candy" | maroon→gold | accents |

### Typography (Google Fonts — use the `google_fonts` package)
| Role | Font |
|---|---|
| Display / headings | **Marcellus** (serif) |
| Accent / italic flourishes | **Cormorant Garamond** (serif) |
| Body / UI | system sans (Inter-like) |

### Shared widgets to build (the "component kit")
- ✅ `BrandTheme` (ThemeData: maroon/gold/cream + Marcellus/Cormorant/Inter)
- ✅ `PrimaryActionButton` (pill CTA) + themed ElevatedButton/OutlinedButton/TextButton
- ✅ `AuthField` (rounded, labelled, validation)
- ✅ `AppCard` (white, rounded, subtle border)
- ✅ `SectionHeader` (uppercase tracked label + display title)
- ✅ `BrandAppBar` (logo in the nav)
- ✅ `BottomNav` (the app's tab bar — see AppShell)
- ✅ `EmptyState` / `_EmptyBlock`, ✅ `SkeletonBox/Card/Hero/List` (LoadingSkeleton); 🟡 ErrorState (inline per screen)
- ✅ `Avatar` (inline), ✅ `StatusChip`, ✅ price display; ⬜ `StarRating`
- ✅ `showAppToast` (styled toasts), ✅ native share (share_plus)

**Navigation shell:** bottom tab bar (AppShell) →
✅ `Home (Dashboard)` · ✅ `Discover` · ✅ `Alerts (Notifications)` · ✅ `Profile`,
with stack navigation on top. *(Vendors is not a tab yet — see Phase E.)*

---

## 1. Build order (screen by screen)

Status: ✅ done · 🟡 partial · ⬜ todo

### Phase A — Foundation & Auth
1. ✅ API client (Dio) + token storage + Provider (+ put/delete + image upload)
2. ✅ **BrandTheme + Google Fonts + component kit** (section 0)
3. ✅ Login `/auth` (+ styled error toasts, post-auth nav fix)
4. ✅ Sign up (streamlined name/email/password)
5. ✅ Forgot password `/forgot-password` (request-reset screen)
6. 🟡 Reset password — reset happens on the web link for now (needs deep links, item 40)
7. ⬜ Verify-email landing `/verify-email`
8. ⬜ Native **Google + Apple** sign-in *(needs OAuth setup — see §3)*

### Phase B — Owner core (the heart of the app)  ✅ COMPLETE
9. ✅ **Dashboard** — greeting, hero stats, credits, Active/Past/Gifts tabs, nudges, empty hero
10. ✅ **My Lists** — Active/Past tabs on the dashboard (no separate route needed)
11. ✅ **Create wishlist** `/create` — 3-step wizard, live occasions, accordion picker
12. ✅ **Wishlist detail / Manage** — items, share, mark complete, mark-received + thank-you, claim credit
13. ✅ **Add item** + **Edit/Delete item**
14. ✅ **Share** (native share sheet: link + WhatsApp); ⬜ QR optional

### Phase C — Gifting (the public/guest side)
15. ✅ **Public wishlist** — header, message, items, giftable states, closed banner
16. ✅ **Commit-to-gift** flow (guest-capable: name/email/phone + message + group pledge + reveal toggle)
17. ✅ Cheers / messages on a wishlist (public: view approved + leave a cheer; owner: approve/reject)

### Phase D — Profile, Credits, Referral  ✅ COMPLETE (buy-packs deferred)
18. ✅ **Profile** — view/edit + **photo upload** (image_picker → `/upload/image`)
19. 🟡 **Credits** — balance, earn info, transaction history ✅; **buy packs** ⬜ (Razorpay, later)
20. ✅ **Referral** — code + native share + joined count (in Credits & Profile)

### Phase E — Discover & Vendors
21. ✅ **Discover** `/discover` — public wishlist feed (bottom-nav tab)
22. ✅ **Vendors** tab — directory + category filter (home & directory merged)
23. ✅ **Vendor directory** — filter by category (city filter available in API)
24. ✅ **Vendor profile** — banner, about, verified badge, **request contact** → reveals WhatsApp/website/Instagram (url_launcher) + lead recorded
25. ✅ **Vendor register** `/vendors/register` (multipart form)

### Phase F — Planner
26. ✅ **Planner home** `/planner`
27. ✅ **Planner setup** `/planner/new`
28. ✅ **Planner detail** `/planner/:slug` — tasks, guests, budget, inspiration
29. ✅ **Public plan** `/plan/:slug`

### Phase G — Content / marketing
30. ✅ **Landing** — the native Welcome screen serves as the app's entry
31. ✅ **Pricing** — in-app WebView (Profile → More)
32. ✅ **Blog** — in-app WebView (Profile → More)
33. ✅ **Reviews** — in-app WebView (Profile → More)
34. ✅ **Careers** — in-app WebView (Profile → More)
35. ✅ **About / Privacy / Terms / Grievance** — in-app WebView (Profile → More)
> Content pages open in a lightweight in-app WebView (webview_flutter) — the roadmap-approved
> approach for low-traffic pages. Can be rebuilt natively later if needed.

### Phase H — Notifications & realtime
36. ✅ In-app **notifications** list (`/api/notifications`) — Alerts tab, unread badge, mark read
37. ⬜ **Push notifications** (Firebase FCM) *(needs Firebase — see §3)*
38. ⬜ Realtime updates (SSE) where useful

### Phase I — Productionize
39. ✅ App **icon + splash** (brand mark)
40. ⬜ **Deep links** (`/w/:slug` opens in app) — needs server files (`.well-known/assetlinks.json`, Apple AASA) + release SHA-256
41. ✅ Offline / error states polish — shared `ErrorState` (Retry) on all data screens; friendlier offline message
42. ⬜ Release signing → **Play Store** + **App Store** submission — needs your keystore (Android) + Apple Developer account

> **Admin screens** (`/admin/*`) are intentionally **out of scope** for the mobile app —
> admins use the web. (Add later only if needed.)

---

## 2. Milestones (shippable points)
- **M1 — Internal alpha:** Phases A + B (auth + create/manage wishlists). Usable owner app.
- **M2 — Beta:** + Phase C + D (gifting + profile/credits). Full core loop.
- **M3 — Public 1.0:** + Phase E + G + I. Store-ready.
- Phases F (planner) & H (push) can follow 1.0.

---

## 3. What the owner must provide
| For | Needed |
|---|---|
| Google sign-in (item 8) | Google **Android OAuth client** + app **SHA-1** in Google Cloud |
| Apple sign-in (item 8) | **Apple Developer** account ($99/yr) + Sign in with Apple |
| Push (item 37) | **Firebase** project (free) |
| Stores (item 42) | Google Play ($25) + Apple Developer; icon, screenshots, listings |

---

## 4. Rough effort (one developer)
| Phase | Screens | Effort |
|---|---|---|
| 0 — Design system | kit | ~2 days |
| A — Auth | 8 | ~2–3 days |
| B — Owner core | 6 | ~4–6 days |
| C — Gifting | 3 | ~2–3 days |
| D — Profile/Credits | 3 | ~2–3 days |
| E — Discover/Vendors | 5 | ~3–4 days |
| F — Planner | 4 | ~3–4 days |
| G — Content | 6 | ~3 days |
| H — Notifications | 3 | ~2–3 days |
| I — Productionize | — | ~3–5 days |
| **Total** | **35** | **~5–7 weeks** |

---

## 5. How we work each item
1. Build the screen using the **component kit** (so it matches the web).
2. Wire it to the real API endpoint.
3. `flutter analyze` clean → commit → you test on the emulator → tick the box.
4. One screen per PR (so it's reviewable), per the team workflow.

---

## 6. Progress (updated)

**M1 (alpha) ✅ and M2 (beta) ✅ are effectively done** — the full owner + gifter core loop works:
auth (+ forgot password, guest "Make a Wishlist" draft flow, Welcome landing), dashboard,
create wizard, manage/edit/share, mark-received + thank-you, claim-credit, public wishlist +
commit-to-gift, profile edit + photo, credits + referral, notifications, Discover.
Polish: styled toasts, loading skeletons, logo nav. All `flutter analyze` clean.

**Bonus (not in the original plan):** mark-received/thank-you loop, claim-credit wrap-up,
guest-create draft → auto-create after signup, Welcome screen, styled toast system, skeletons.

### Next up (toward M3 — Public 1.0)
Unblocked, in rough priority:
1. **Verify-email landing** (item 7) — small.
2. **Cheers / messages** on a wishlist (item 17).
3. **Vendors** (items 22–25) — a feature area.
4. **Content/marketing** screens (Phase G) — Landing, Pricing, Blog, etc.
5. **Productionize** (Phase I) — app icon + splash, **deep links** (also finishes items 6 reset & gifter guest entry), offline polish.

**Blocked on owner setup (§3):** Google/Apple sign-in (OAuth), Push (Firebase), store submission.
