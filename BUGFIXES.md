# Bug Fixes Log

Running record of reported bugs, their verdict, and what was changed.
Date format: YYYY-MM-DD.

---

## 2026-06-29

### 1. Dashboard stats — numeral `0` rendered as letter `O` (font legibility)
**Severity:** P3 (cosmetic) · **Status:** ✅ Fixed

**Reported:** "GIFTED: O, ₹O shown in stat cards" — switch font for numeric blocks.

**Verdict:** Real, but the ticket named the wrong font. The stat numbers used
`font-display` (**Marcellus**, a serif with a round slash-less `0`), not Cormorant
Garamond. Cormorant is only the italic greeting. So `0` could read as `O`.

**Fix:**
- Web — `frontend/src/pages/Dashboard.tsx` (`StatTile`): numeric value switched from
  `font-display` to `font-body` (**Inter**, unambiguous `0`) + `tabular-nums`.
  Weight later lightened `semibold → font-normal` per design preference.
- Mobile — `mobile/lib/screens/home_screen.dart` (`_stat`): `AppTheme.display` (Marcellus)
  → `GoogleFonts.inter`, weight `w500`.

Headings/greetings keep the serif branding — only numerals changed.

---

### 2. SSE notifications — session JWT exposed in stream URL query string
**Severity:** P2 (security) · **Status:** ✅ Fixed

**Reported:** `/api/notifications/stream?token=eyJ…` puts the full JWT in the URL.

**Verdict:** Real and the most serious of the batch. The token in the URL was the
**main 7-day session JWT**, and the route is proxied by Apache
(`deploy/apache/pickabuuu.conf`) whose access logs capture query strings — so the
token sat in plaintext logs. A leaked stream URL = full account takeover for up to 7 days.
Note: `EventSource` genuinely *cannot* set an Authorization header, so the "use header"
suggestion alone isn't possible — a short-lived ticket is the correct fix.

**Fix (short-lived, scoped stream ticket):**
- `backend/src/middleware/auth.ts`:
  - Added `signStreamTicket(userId)` → mints `{ user_id, scope: "sse" }`, **expires in 60s**.
  - Hardened `requireAuth` **and** `optionalAuth` to **reject any token carrying a `scope`
    claim** — a stream ticket can never authenticate a normal API request.
- `backend/src/routes/notifications.ts`:
  - New `POST /notifications/stream-ticket` (`requireAuth`, Authorization header) → `{ ticket }`.
  - `GET /notifications/stream` now reads `?ticket=` and requires `scope === "sse"`.
    The old `?token=session-JWT` path no longer works.
- `frontend/src/hooks/useNotificationCount.tsx`:
  - Fetches a ticket via the Authorization header first, then opens
    `EventSource(...?ticket=...)`. Token never goes in a URL. Existing 3-error →
    polling fallback retained; added an unmount `cancelled` guard.

**Impact:** account-takeover-via-leaked-URL window drops 7 days → 60 seconds, and the
leaked credential can't touch any other endpoint.

**Deploy note:** ship backend + frontend together. Either mismatch degrades gracefully
to polling (no real-time), never breaks.

---

### 3. Dashboard stats — GIFTED vs COMMITTED distinction unexplained
**Severity:** P3 (UX clarity) · **Status:** ✅ Fixed

**Reported:** Both stats shown with no definition; add tooltip
(Committed = pledged, Gifted = received).

**Verdict:** Real UX gap. The numbers are separate status buckets, not overlapping:
- **Committed** = item `status = 'committed'` — a gifter has pledged/reserved it
  (group gifts: fully funded), not yet received.
- **Gifted** = item `status = 'received'` — owner confirmed the gift arrived.
(Source: `backend/src/routes/wishlists.ts` — `committed_count` / `fulfilled_count`.)
Labels alone can't convey the difference.

**Fix:**
- Web — `frontend/src/pages/Dashboard.tsx` (`StatTile`): added optional `hint`. When set,
  shows an ⓘ icon opening a **Popover** (works on hover-less touch + desktop click).
  Hints added to Gifted, Committed, Value gifted.
- Mobile — `mobile/lib/screens/home_screen.dart` (`_stat`): added optional `hint` → info
  icon + `Tooltip(triggerMode: tap)`. Applied to the Gifted stat.

Tooltip copy refined past the ticket's wording, e.g. Committed =
"A gifter has pledged this gift (group gifts: fully funded) — not confirmed received yet."

---

### 4. Public wishlist — no indicator for a past / closed event
**Severity:** P2 (UX) · **Status:** ✅ Fixed

**Reported:** A past-dated wishlist shows no "Event has passed" banner.

**Verdict:** Real — and worse than reported. On `frontend/src/pages/PublicWishlist.tsx`
the event date prints with no past-awareness, the countdown is simply *hidden* once the
date passes (`days > 0` guard) with nothing in its place, and `list.status` (active/
closing/**closed**) + `closing_date` are **fetched but never used** in the render. So a
**closed** list also shows no banner and still displays live gift buttons.

**Fix (two distinct states — kept separate):**
- `frontend/src/pages/PublicWishlist.tsx`:
  - Computed `isClosed = status === "closed"` and `eventPassed = days <= 0`.
  - Banner at the top of `<main>`: **closed** → "This wishlist is closed — no longer
    accepting gifts"; else **event passed** → "This event has already taken place"
    (soft, still allows gifting).
  - When closed, `ItemCard` gets `locked` → the gift button is **disabled** and labelled
    "List closed".
- `backend/src/routes/commitments.ts`: added a server-side guard — `POST /commitments`
  now rejects with "This wishlist is closed and no longer accepting gifts" if the
  wishlist `status === "closed"`, so the UI lock can't be bypassed via direct API calls.

---

### 5. Wishlist items — "no price field" / gifter sees no price
**Severity:** P3 (UX) · **Status:** ✅ Fixed (the real gap; ticket's premise was wrong)

**Reported:** No price field on gift items; gifter sees no price anywhere. Add an
optional "Approximate price" field.

**Verdict:** **Not a real bug as stated.** A price field already exists on item creation
(`ManageWishlist.tsx` — "Cost (₹)", optional, even auto-fills from the product link), and
the gifter already sees it (`PublicWishlist.tsx` item card + gift dialog). The ticket's
proposed field is already implemented. The real, smaller gap: price renders conditionally
(`{item.cost && …}`), so an item created **without** the optional cost showed **nothing** —
which reads as "no price feature." Field stays **optional** (handmade / "your choice"
items legitimately have no price, and group gifts already require a target).

**Fix:**
- `frontend/src/pages/PublicWishlist.tsx`: when `cost` is null and the item is **not** a
  group gift, show a muted **"Price not specified"** placeholder (item card + commit
  dialog) instead of rendering nothing. Group gifts skip it — they already display a target.
- `frontend/src/pages/ManageWishlist.tsx`: item-creation field relabelled
  "Cost (₹)" → **"Approximate price (₹)"** (label only; id/state/schema/payload unchanged).

---

### 6. Commitment privacy flag — fail-OPEN default exposed gifter names
**Severity:** P2 (privacy) · **Status:** ✅ Fixed

**Context:** Surfaced while investigating a "notification says 'Someone' even when
anonymous is OFF" ticket. That reported symptom was **not a real bug** — the name shows
correctly when the gifter opts in (the `?? true ? … : …` precedence actually resolves
correctly, and the toggle just defaults to anonymous). But the audit found a genuine
defect beside it.

**Verdict:** `reveal_name` was `z.boolean().optional()` with **no default**, and two
consumers fell back to `?? true` (reveal). So if a client **omitted** the flag, the
backend **revealed the gifter's name** — the opposite of the UI default (anonymous). The
web form always sends it, but the **native mobile app** (in progress) or any future API
consumer omitting it would expose a gifter who expected anonymity. Privacy flags must
fail **closed**.

**Fix (`backend/src/routes/commitments.ts`):**
- Schema: `reveal_name: z.boolean().optional().default(false)` — always a concrete
  boolean, anonymous when absent.
- Notification: `d.reveal_name ?? true ? …` → `d.reveal_name ? d.gifter_name : "Someone"`.
- Email payload: `revealName: d.reveal_name ?? true` → `revealName: d.reveal_name`.

The DB INSERT (`d.reveal_name ? 1 : 0`) and email template
(`opts.revealName ? … : "Someone special"`) were already fail-closed and now receive a
guaranteed boolean. No other `?? true` / `|| true` reveal defaults exist.

---

### 7. Wishlist item form — "Notes for gifter" field mislabeled as private
**Severity:** P2 (privacy mislabel) · **Status:** ✅ Fixed

**Reported:** No "Notes for gifter" field to specify colour/size/variant; add an
optional notes field to item creation.

**Verdict:** The field **already exists** — `description` (backend max 500, in the
item form, rendered to gifters at `PublicWishlist.tsx`). The real defect: the form
labeled it **"Internal notes" / "Only you can see this,"** while it's actually shown
publicly on the gifter's item card. So owners never used it for specs, and could leak
a genuinely private note believing it was hidden. Adding a *new* field would duplicate
`description`, so the fix is a relabel.

**Fix (`frontend/src/pages/ManageWishlist.tsx`):**
- Label "Internal notes" → **"Notes for gifter (size, colour, variant…)"**.
- Placeholder "Only you can see this." → "Shown to gifters — e.g. Size M, navy blue,
  the 256GB version." (also added the missing `maxLength={500}`).
No backend/schema change — `description` was already gifter-visible.

---

### 8. Gifts — no cancel/unclaim flow for gifters
**Severity:** P2 (functional gap) · **Status:** ✅ Fixed

**Reported:** No way for a gifter to cancel a gift commitment; add a Cancel that
calls DELETE /api/commitments/:id.

**Verdict:** Real. `commitments` had only GET/POST/PUT — **no DELETE** — and `PUT /:id`
is owner-only (mark received / thank-you). The Gifts-tab card had no cancel control.
So once a gifter claimed an item it showed "Taken" to everyone forever, with no recourse.
The fix is more than "call DELETE": committing mutates the item (bumps
`quantity_committed` / `group_gift_pledged_amount`, flips status), so cancel must reverse
it transactionally.

**Fix:**
- `backend/src/routes/commitments.ts`: new `DELETE /:id` (`requireAuth`):
  - Authorized by **gifter** (`gifter_user_id === req.user`); guests/anonymous can't cancel.
  - Rejects if already **received**.
  - In a transaction: delete the row, then **recompute the item from the remaining
    commitments** (`SUM(...)`) and reset status to committed/partial/open (robust for
    shared quantity>1 / group-gift pools).
  - Best-effort `commitment_cancelled` notification to the owner ("item available again").
- `backend/src/utils/notify.ts`: added `commitment_cancelled` to `NotificationType`
  (`notifications.type` is VARCHAR(50), so no DB change).
- `frontend/src/pages/Dashboard.tsx`: extracted `loadData` (useCallback); Gifts-tab card
  gets a **Cancel gift** button → AlertDialog confirm → `DELETE /commitments/:id` → reloads.
  Hidden once `received_at` is set.

---

### 9. Auth routes — /login (and friends) returned 404
**Severity:** P3 (UX / SEO) · **Status:** ✅ Fixed

**Reported:** Direct navigation to /login shows 404; redirect it to /auth?mode=signin.

**Verdict:** Real. The app only defines `/auth` (with `?mode=…`); `/login`, `/signin`,
`/signup`, `/register` all fell through to the `*` → NotFound catch-all.

**Fix (`frontend/src/App.tsx`):** added redirect routes (using the already-imported
`Navigate`, same pattern as the existing `/adminpanel` → `/admin`):
- `/login`, `/signin` → `/auth?mode=signin`
- `/signup`, `/register` → `/auth?mode=signup`

Went beyond the ticket's single `/login` rule to cover the obvious variants.

---

### 10. Admin — wishlists without a custom name shown as "Unnamed Event"
**Severity:** P3 (admin display) · **Status:** ✅ Fixed

**Reported:** Users create wishlists without naming them; admin shows multiple
"Unnamed Event" entries. Ticket asked to make event name required.

**Verdict:** Misdiagnosed. `event_name` is **intentionally optional** — every
user-facing page falls back to the occasion label (`event_name || ev?.label`:
Dashboard, ManageWishlist, Discover, MyLists). Each wishlist always has a required
`event_type`. Only the **admin** pages hardcoded "Unnamed Event" / "Unnamed" instead
of using that same fallback. So it's an admin-display inconsistency, not a creation
bug — and making the name required would add friction, complicate the new guest-create
flow, and not fix rows already in the DB.

**Fix (chosen: fix admin fallback, name stays optional):**
- `frontend/src/pages/Admin.tsx` and `AdminPanel.tsx`: 
  `event_name ?? "Unnamed…"` → `event_name || getEventLabel(event_type)?.label || "Unnamed…"`.
  Now admin shows e.g. "Birthday" / "Diwali" — consistent with the rest of the app and
  retroactively fixes existing unnamed rows. (`||` also catches empty-string names.)

---

### 11. Vendor hero register CTA + gifter-name default (two tickets)
**Severity:** N/A (neither was a code defect) · **Status:** ✅ Addressed per owner decision

**Tickets:** (a) /vendors hero "Register Your Business" CTA unclickable;
(b) /w/:slug shows "Gifted by Anonymous" even when the anonymous toggle is OFF.

**Verdict:** Neither was a defect.
- (a) The register CTA was correctly wired (onClick → navigate, route exists, overlays
  are `pointer-events-none`) — but it lived only in the bottom CTA section, **not the
  hero**. So "hero CTA" simply didn't exist.
- (b) Display is correct: `IF(reveal_name=1, gifter_name, 'Anonymous')`. There's no
  `is_anonymous` flag — it's `reveal_name`. The form's toggle is a **"Show my name"**
  switch that **defaulted to OFF** (= "Stay anonymous"), so unrevealed gifters correctly
  showed "Anonymous." The reporter inverted the toggle's meaning.

**Changes (owner chose to act on both):**
- `frontend/src/pages/VendorHome.tsx`: added a **"Register your business"** CTA in the
  hero (under the search bar) → `navigate("/vendors/register")`, in addition to the
  existing bottom one.
- `frontend/src/pages/PublicWishlist.tsx`: flipped the commit toggle **default to
  "Show my name"** (`reveal` initial + reset → `true`). Gifters now appear by name unless
  they opt into anonymity.
  NOTE: this is the **web form default only** — the backend fail-closed default for an
  *omitted* `reveal_name` (fix #6) is unchanged, so non-web clients still default anonymous.

---

### 12. Gifter form — raw Zod validation messages shown to users
**Severity:** P3 (UX polish) · **Status:** ✅ Fixed

**Reported:** Empty phone shows "String must contain at least 6 character(s)" — raw Zod
default leaking to the UI.

**Verdict:** Real. The **client-side** commit schema in `PublicWishlist.tsx` had no custom
messages, and the form surfaces them raw via `toast.error(parsed.error.errors[0].message)`.
The **backend** commit schema already had friendly messages, but client validation runs
first and short-circuits with the raw text before the request reaches the server.

**Fix (`frontend/src/pages/PublicWishlist.tsx` — `commitSchema`):** added a human message
to every field (name/email/phone/city/pledge/message), mirroring the backend wording.
Zod's per-field `message` is itself the human-readable mapping — no extra error layer needed.
e.g. phone → "Please enter a valid phone number".

Note: other frontend forms (CreateWishlist, Auth) already use custom messages / manual
validation; the gifter form was the offender.

---

### 13. Cheers — guests blocked from cheering (inconsistent with gifting)
**Severity:** P2 (flow inconsistency + possible moderation bypass) · **Status:** ✅ Fixed

**Reported:** Guests see a lock + "Sign in" on the cheer board, yet gifting needs no
login. Allow guest cheers with name + message.

**Verdict:** Real. `POST /cheers` was `requireAuth` (and used `req.user!.user_id`) while
`POST /commitments` is `optionalAuth` — so the *less* sensitive action (a public message)
required login while the *more* sensitive one (gifting) didn't. The cheers schema already
had a `guest_name` field, so guests were anticipated. Safe to open because cheers are
**moderated** (public board shows only `approval_status = 'approved'`; host approves via
bell). **Bonus finding:** `approval_status` default was ambiguous — `schema.sql` says
`'approved'` while the whole flow implies `'pending'`, so cheers may have been
auto-approving.

**Fix:**
- `backend/src/routes/cheers.ts`: `POST /` → `optionalAuth`; `gifter_user_id =
  req.user?.user_id ?? null`; **explicitly insert `approval_status = 'pending'`** so every
  cheer (guest or logged-in) is moderated regardless of the column default. Friendlier
  validation messages.
- `frontend/src/components/CheerBoard.tsx`: removed the lock/sign-in gate and the `!user`
  submit guard — the name+message form shows to everyone. Prefills the name for signed-in
  users; note now reads "No account needed — the host will review and approve…". Removed
  now-unused `Lock`/`Link` imports.

---

### 14. Cheers — no lasting feedback / pending indicator after submit
**Severity:** P3 (UX polish) · **Status:** ✅ Fixed (toast already existed; added pending state)

**Reported:** Form clears but no toast, no "pending approval" indicator.

**Verdict:** Half outdated — a success `toast` already existed in `CheerBoard.tsx`. The
real gap: after submit the cheer goes to `pending` and the public board only shows
`approved`, so the user's cheer appears nowhere and the 3s toast is easy to miss — feels
like it vanished.

**Fix (`frontend/src/components/CheerBoard.tsx`):** added a `submitted` state that, on
success, swaps the form for a persistent confirmation card — "Cheer sent!" + a **"Pending
host approval"** badge + "Send another cheer" to reset. Kept the toast. (No pending badge
on the public board itself — it only receives approved cheers, and surfacing others'
pending cheers would undercut moderation.)

---

### 15. Public wishlist — no "Buy" fallback for items without a product link
**Severity:** P3 (UX) · **Status:** ✅ Fixed

**Reported:** Items with no source URL (e.g. "Book collection") show no Buy button —
gifter can't find where to buy. Suggest a "Search online" fallback.

**Verdict:** Real. Both the item card and the gift modal rendered the buy link only
`{item.external_link && …}` — nothing when the link was absent, so the gifter had no
sourcing hint.

**Fix (`frontend/src/pages/PublicWishlist.tsx`):** added a `productSearchUrl(name)` helper
(Google search for "<name> buy online") and turned both buy links into `external_link ?
<Buy> : <Search online>`:
- Item card → outline "Search online" button when no link.
- Gift modal → "Find online" link when no link.
Both open in a new tab with `rel="noreferrer"`. Added the `Search` lucide icon.

---

### 16. Gift modal — horizontal overflow / scrollbar + emoji on button
**Severity:** P2 (broken layout) · **Status:** ✅ Fixed

**Reported:** The gift modal overflowed horizontally (title cut off, form fields ran past
the edge, a horizontal scrollbar appeared) and the submit button used a 🎁 emoji.

**Verdict:** Real. shadcn's base `DialogContent` is `display: grid`, and grid items default
to `min-width: auto` — so the long item title and the inputs wouldn't shrink, blowing the
content past the dialog width and forcing a horizontal scrollbar (despite `truncate` on the
title). The button also used a raw emoji instead of an icon.

**Fix (`frontend/src/pages/PublicWishlist.tsx`):**
- `DialogContent` className → `block` (overrides the base `grid` via twMerge) +
  `w-[calc(100vw-2rem)]` (insets on small screens) + `overflow-x-hidden`. Block flow lets
  the header's `min-w-0`/`truncate` and `w-full` inputs size correctly — no more overflow.
- Header gets `pr-12` so the title/Buy link clears the absolute X close button.
- Submit button: `🎁` → `<Gift className="h-4 w-4" />` icon (with `gap-1.5`).

---

### 17. Guest gift tracking — orphaned commitments + wrong "My gifts" destination
**Severity:** P2 (broken promise + misrouting) · **Status:** ✅ Fixed

**Context:** On the gift success modal, guests are nudged to "create a free account to
track all your gifts," and logged-in users get a "My gifts" button.

**Two real problems:**
1. Guest commitments are stored with `gifter_user_id = NULL` and were **never linked** to
   an account created later (no email backfill), and `/commitments/mine` filters by
   `gifter_user_id`. So the "track your gifts" promise was hollow — a guest's gift never
   appeared in their dashboard even after signing up with the same email.
2. The logged-in "My gifts" button navigated to `/dashboard`, which defaults to the
   "Active" (wishlists) tab — not the gifter's commitments.

**Fix:**
- `backend/src/routes/auth.ts`: added `linkGuestCommitments(userId, email)` —
  `UPDATE commitments SET gifter_user_id = ? WHERE LOWER(gifter_email) = ? AND
  gifter_user_id IS NULL` — called (awaited, best-effort) on **login** and **Google
  sign-in**. Matching a *verified* email is safe (they proved ownership). Now a guest's
  earlier gift shows up once they have an account.
- `frontend/src/pages/PublicWishlist.tsx`: "My gifts" button → `/dashboard?tab=commitments`
  so it lands on the Gifts tab. (Button stays hidden for guests, who instead get the
  now-functional create-account nudge.)

---

### 18. Gifter flow — no confirmation email to the gifter after committing
**Severity:** P2 (trust/UX gap) · **Status:** ✅ Fixed

**Reported:** Guest/logged-in gifter receives no email confirming their gift; only the
owner is emailed.

**Verdict:** Real. The commit handler sent `sendCommitmentAlert` + a notification to the
**owner** only; there was no gifter-facing email function at all. So a gifter (especially
a guest) left with no record of what they committed to.

**Fix:**
- `backend/src/utils/email.ts`: new `sendGifterConfirmationEmail` (matches the existing
  template style) — item + price, who/what event + date, pledge amount for group gifts,
  an anonymity line (reveal vs "Someone special"), and a "View the Wishlist" button.
- `backend/src/routes/commitments.ts`: send it fire-and-forget to `d.gifter_email` right
  after the owner alert (works for guests and logged-in alike); added `w.event_date` to the
  lookup query for the date line. Non-blocking (`.catch(() => {})`) so mail issues never
  fail the commit.

---

### 19. Dashboard — "0% gifted" despite items being committed
**Severity:** P3 (clarity) · **Status:** ✅ Fixed

**Reported:** "0% overall gifted" shown even when 2 of 2 items are committed.

**Verdict:** Real clarity issue. `overallPct = totalGifted / totalItems` counts only
`received` items; `committed` (pledged, not yet received) is a separate bucket
contributing 0 — so a fully-committed wishlist reads "0% gifted." Accurate but misleading.

**Fix (`frontend/src/pages/Dashboard.tsx`):** added `committedPct` and show it alongside in
the hero summary — "{overallPct}% gifted" plus "{committedPct}% committed" (the latter only
when there are commitments). The 2/2 case now reads "0% gifted · 100% committed". Kept as
two distinct figures per the ticket (not merged into one bar).

---

### 20. Gifter cancel — no path for GUESTS (email cancel link)
**Severity:** P2 (functional gap) · **Status:** ✅ Fixed

**Reported:** No way to cancel a commitment; suggest a signed cancel URL in the
confirmation email (or dashboard button).

**Verdict:** The dashboard button was already done in #8 — but only works for **logged-in**
gifters. **Guests** have no account/dashboard, so they had no cancel path at all. This
ticket's email-link suggestion is exactly the guest fix, and the #18 confirmation email is
the place for it.

**Fix:**
- `backend/src/utils/emailPrefs.ts`: added `makeCancelToken(id)` / `verifyCancelToken(token)`
  (HMAC over the commitment id, mirroring the unsubscribe-token pattern — the signature is
  the auth, no DB lookup or login needed).
- `backend/src/routes/commitments.ts`: extracted the #8 reversal into a shared
  `reverseCommitment()` (so the authed DELETE and the email cancel can't drift). Added
  `GET /cancel?token=` (confirm page) + `POST /cancel` (performs it) — self-contained HTML
  pages mirroring the unsubscribe flow; rejects already-received gifts. Slimmed the
  `DELETE /:id` to use the shared helper.
- `backend/src/utils/email.ts`: the gifter confirmation email (#18) now includes a
  "Cancel this gift" link → `/api/commitments/cancel?token=…`.

Result: guests cancel from their email in two clicks; logged-in users keep the dashboard
button. Both go through the same transactional reversal.

---

### 21. Share — silent failure when navigator.share exists but throws
**Severity:** P3 (UX) · **Status:** ✅ Fixed

**Reported:** Share button silent on some desktop browsers — `navigator.share` fails with
no fallback.

**Verdict:** Real in 4 of 5 share spots. The pattern
`if (navigator.share) { try { share } catch { /* cancelled */ } } else { copy }` swallows
*all* share errors as "cancelled" — so when `navigator.share` exists but throws
(some desktop Chrome, no share target, secure-context issues) nothing happens. The `else`
fallback only runs when share is entirely absent. (The public `WishlistShareButton` already
fell through to clipboard, so it was fine.)

**Fix:**
- New `frontend/src/lib/share.ts` → `shareOrCopy({ url, title, text, copyText, copiedToast })`:
  native share when available → genuine `AbortError` cancel does nothing → **any other
  failure (or no native share) copies the link + toasts**. Also distinguishes a real cancel
  (so cancelling no longer shows "Link copied!").
- Refactored `Dashboard.tsx`, `MyLists.tsx`, `Credits.tsx`, `components/ReferralCard.tsx`
  to use it (referral spots pass a custom "Invite copied" toast). `WishlistShareButton`
  left as-is (already non-silent, has its own copied-checkmark state).

---

### 22. Confirmation emails — missing "wishlist created" email (+ cheer-moderation audit)
**Severity:** P1 (trust) · **Status:** ✅ Fixed (emails); cheer moderation already complete

**Reported (audit #19 + #25):** "No confirmation emails across any flow" and "cheer
moderation doesn't exist".

**Audit findings:**
- **Cheer moderation is already complete (owner side):** cheers are created `pending` (#13),
  the owner approves/rejects via the notifications bell (`NotificationsPanel` → `PUT
  /cheers/:id`, which is owner-authorized at `cheers.ts`), and the public board shows only
  `approved`. The only missing piece is an *admin-global* queue — admin-side, out of our
  scope. No change needed.
- **Emails mostly exist** (verification, welcome, reset, owner commitment alert, gifter
  confirmation #18, thank-you, closing reminder). The one genuine gap: **creating a wishlist
  sent no email.**

**Fix (wishlist-created email — owner's chosen scope):**
- `backend/src/utils/email.ts`: new `sendWishlistCreatedEmail` — event title/date, the public
  **share link** (`/w/:slug`), and an "Add Items" CTA to the manage page.
- `backend/src/routes/wishlists.ts`: fire-and-forget send to the owner (profile email/name)
  right after the create commits. Non-blocking.

(Gift-cancelled and cheer-submitted emails were considered optional and skipped per owner.)

---
