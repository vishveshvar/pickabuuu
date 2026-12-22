# Pickabuuu — Verification Checklist

Run through this after a deploy to confirm the key flows work. Tick each box.
Most need a fresh/incognito browser; some need a **second account**.

> Tip: to test referrals/commitments you need **two accounts**. Use your normal
> browser for Account A and an incognito window (or another device) for Account B.

---

## ⭐ 1. Refer a Friend (both get +1 credit) — the priority test

**Setup:** Account A = your main account. Account B = a fresh email you can receive mail at.

1. [ ] As **Account A**, go to **Credits** → "Refer a Friend" card shows your link `https://pickabuuu.com/auth?ref=<code>` and a **Share invite** + **WhatsApp** button.
2. [ ] Note Account A's credit balance: `______`
3. [ ] Copy the referral link (or use Share/WhatsApp). Open it in an **incognito window**.
4. [ ] It lands on the signup page. (Behind the scenes `?ref=` is saved.)
5. [ ] **Sign up as Account B** with a real email → "Check your email" screen appears.
6. [ ] Open the verification email → click the link → "Email verified".
7. [ ] **Log in as Account B.** Note its balance — should be the normal **3 free** (reward comes on first wishlist, not signup).
8. [ ] As **Account B, create a wishlist** (any occasion, dates, launch it).
9. [ ] ✅ **Account B** balance went **+1** (now shows a "Welcome bonus" credit) and a "Welcome bonus: 1 credit added 🎉" notification appears.
10. [ ] ✅ **Account A** balance went **+1**, Credits → "Rewarded" stat is now **1**, and a "You earned 1 credit 🎉" notification appears.

**If it fails:** check the backend logs (`docker compose logs backend`) for errors on the wishlist-create, and confirm Account B signed up via the `?ref=` link (not a plain signup). Reward only fires on Account B's **first** wishlist.

---

## 2. Signup / verification / recovery

- [ ] Sign up with a new email → verification email arrives (check spam).
- [ ] Click link → verified → can log in.
- [ ] **Expired/lost link:** sign up again with the **same unverified email** → instead of "already registered", you get a **fresh verification link** + "Check your email".
- [ ] "Resend verification email" button on the check-email screen sends a new link.
- [ ] Login before verifying → blocked with "Please verify your email".

## 3. Credits show immediately (no stale 0)

- [ ] Log in with a fresh account → go straight to **Create wishlist** → it shows **3 credits** immediately (no refresh needed), button enabled.

## 4. Create / edit wishlist + items

- [ ] Create a wishlist (occasion accordion, dates pick correctly).
- [ ] Add an item with a price + priority → saves (no 400).
- [ ] Add an item with a link **without https://** (e.g. `amazon.in/...`) → saves.
- [ ] **Edit** an item → opens with existing values, saves (no "Expected boolean…").
- [ ] **Edit details** → event name + **dates are pre-filled** (not blank); clearing the name saves fine.
- [ ] Mark complete / confirm gifts received (no thank-you note) → succeeds + earns a credit.

## 5. Notifications

- [ ] No notifications → **no red dot** on the Notifications tab / bell.
- [ ] Commit to a gift (as a guest on Account A's list) → Account A gets a real-time bell update + a feed entry.
- [ ] Open the Notifications tab → shows the feed; the red dot clears after viewing.

## 6. Email reliability & preferences

- [ ] Profile → "Email notifications" toggles save.
- [ ] An email's **Unsubscribe** link → confirmation page → POST opts out (you stop getting that mail).
- [ ] (Optional) check the `email_log` table has rows with status `sent`.

## 7. Mobile (use phone or DevTools device mode)

- [ ] No horizontal scrolling on Dashboard, **Manage wishlist** ("Gifts on the way" cards fit), Credits.
- [ ] **Create page** scrolls as one page (no nested double-scroll); occasions are a collapsible accordion.
- [ ] Bottom nav: only **one** tab highlighted at a time; **Gifts** opens commitments; **Lists** opens /my-lists.

## 8. Links & nav

- [ ] Bottom-nav **Lists** → `/my-lists` (not 404); shows all wishlists.
- [ ] Public wishlist footer "How it works" / "Privacy" links work (no 404).
- [ ] Desktop: avatar menu has **My lists**.
- [ ] Footer social icons → real `@pickabuuugifts` accounts (Instagram/Facebook/YouTube/X), no LinkedIn.

## 9. Admin

- [ ] `/admin/login` with the static admin (created via `scripts/create-admin.js`) → lands in the admin panel with all tabs.

## 10. Social share card

- [ ] Manage wishlist → Share → Social card → download matches the preview; QR shows `pickabuuu.com/w/...` (not localhost) and scans to the wishlist.

---

### Quick redeploy (to test latest)
```bash
cd /opt/pickabuuu
export REGISTRY=ghcr.io/eyeleveltech TAG=latest
docker compose pull && docker compose up -d
docker compose logs --tail=20 backend   # watch for errors
```
