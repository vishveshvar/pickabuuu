# Pickabuuu — Vendor Pay-Per-Lead Monetization Plan

_How we turn the vendor side into revenue: vendors recharge a wallet, leads arrive
**locked**, and each unlock deducts a per-lead price from the wallet._

---

## 1. How the market does this (research)

| Platform | Model | Notes for us |
|---|---|---|
| **Bark** (UK/US) | Buy **credits**; each lead costs 3–20+ credits; pay to **reveal** name/phone/email; further chat free; credits **expire 3 months** | The exact "pay to unlock contact" pattern we want. Price shown **before** unlock. |
| **Thumbtack** (US) | **Pay-per-lead**, **dynamic pricing** weekly by supply/demand; pros set **max price + weekly budget** | Budget caps + dynamic pricing are a later-phase upgrade. |
| **Justdial / Sulekha** (India) | **Lead packs**; credits deducted per lead served; leads **shared with 4–7 competitors**; ~30% junk | Indian SMBs already understand "lead pack / credits deducted per lead". |
| **Real-estate PPL** (LeadCrowd, iSpeedToLead) | **Credit-back refunds** for bad leads (wrong number/spam/dup); refund window **7–21 days** | We need a bad-lead refund path or vendors churn. |

**Our advantage:** on Pickabuuu the buyer picks **one specific vendor** and sends a real
event brief (occasion, date, city, message). That's an **exclusive, high-intent lead** —
worth more than Justdial's shared leads. We should price and market it as premium.

Sources: [Bark pricing](https://www.bark.com/en/us/sellers/pricing/) ·
[Bark credit help](https://help.bark.com/hc/en-us/articles/13346288068892-What-is-a-credit-and-how-much-does-it-cost) ·
[Thumbtack pay-for-leads](https://help.thumbtack.com/article/pay-for-leads) ·
[Sulekha model](https://www.markhub24.com/post/sulekha-s-service-lead-generation-model) ·
[LeadCrowd refund policy](https://www.leadcrowd.com/lead-refund-policy/)

---

## 2. The model we're building

**INR wallet + per-lead price (not abstract credits).**
Indian vendors understand "₹500 balance, ₹40 per lead" more readily than "212 credits."
All money stored in **paise (integers)** to match Razorpay and avoid float errors.

**Lead lifecycle:**
```
Buyer contacts vendor  ─▶  Lead saved as LOCKED (masked preview + price shown)
                              │
        Vendor notified: "New lead — unlock for ₹40" (NO contact revealed)
                              │
        Vendor taps Unlock ──▶ balance ≥ price?
                              │            │
                          yes │            │ no ──▶ "Top up to unlock" (recharge)
                              ▼
     Deduct price, write ledger, status=UNLOCKED, reveal phone/email/message
                              │
     (optional) Vendor reports bad lead within N days ─▶ admin review ─▶ refund to wallet
```

**New-vendor seeding:** each approved vendor gets **N free lead unlocks** (default 3) so they
experience value before paying. (Mirrors the existing `platform_settings.free_tier_credits` idea.)

**Low-balance behavior (the key flip):** leads are still **captured and held**, never dropped.
The vendor just can't see contact until they top up. This protects buyer experience and creates
recharge pressure.

---

## 3. Data model changes

**Money everywhere in `_paise` (INT).**

### New: `vendor_wallets`
| col | type | note |
|---|---|---|
| vendor_id | INT PK | FK vendors.id |
| balance_paise | INT NOT NULL DEFAULT 0 | current balance |
| free_leads_remaining | INT NOT NULL DEFAULT 3 | seeded on approval |
| lifetime_recharged_paise | INT DEFAULT 0 | analytics |
| lifetime_spent_paise | INT DEFAULT 0 | analytics |
| updated_at | DATETIME | |

### New: `vendor_wallet_ledger` (immutable audit trail — never UPDATE, only INSERT)
| col | type | note |
|---|---|---|
| id | INT PK | |
| vendor_id | INT | |
| type | ENUM('recharge','bonus','lead_charge','refund','adjustment') | |
| amount_paise | INT | signed: +recharge/bonus/refund, −lead_charge |
| balance_after_paise | INT | snapshot for reconciliation |
| lead_id | INT NULL | when type=lead_charge/refund |
| payment_id | INT NULL | when type=recharge |
| note | VARCHAR(255) | |
| created_at | DATETIME | |

### Extend: `vendor_leads`
| new col | type | note |
|---|---|---|
| price_paise | INT | price computed at capture time |
| status | ENUM('locked','unlocked','refunded','expired') DEFAULT 'locked' | |
| unlocked_at | DATETIME NULL | |
| charge_ledger_id | INT NULL | link to the debit row |
| report_status | ENUM('none','pending','approved','rejected') DEFAULT 'none' | bad-lead flag |
| report_reason | VARCHAR(255) NULL | |

### New: `vendor_payments` (Razorpay recharge orders)
| col | type |
|---|---|
| id | INT PK |
| vendor_id | INT |
| amount_paise | INT |
| bonus_paise | INT |
| razorpay_order_id | VARCHAR(64) |
| razorpay_payment_id | VARCHAR(64) NULL |
| status | ENUM('created','paid','failed') |
| created_at / paid_at | DATETIME |

### New: `vendor_lead_prices` (per-category pricing; fallback to default in `platform_settings`)
| col | type | note |
|---|---|---|
| id | INT PK | |
| category | VARCHAR(100) | |
| subcategory | VARCHAR(100) NULL | more specific overrides category |
| price_paise | INT | |
`platform_settings.default_lead_price_paise` = global fallback (e.g. 4000 = ₹40).

All added idempotently via `scripts/apply-pending-migrations.js` (TABLES + COLUMNS lists) so
prod migrates on deploy.

---

## 4. Backend endpoints

**Vendor portal (`requireVendor`):**
- `GET  /api/vendor/wallet` → `{ balance_paise, free_leads_remaining, lifetime_*, recent_ledger[] }`
- `GET  /api/vendor/leads` → each lead **masked unless unlocked**:
  - locked → `{ id, name_masked:"R•••", city, event_type, event_date, budget_hint, price_paise, status:'locked', created_at }`
  - unlocked → full `user_name, user_phone, user_email, message`
- `POST /api/vendor/leads/:id/unlock` → **transactional**: `SELECT ... FOR UPDATE` wallet row;
  if `free_leads_remaining>0` use a free unlock (no debit), else require `balance ≥ price`;
  deduct, insert ledger, set lead `unlocked`, return full contact. Idempotent if already unlocked.
- `POST /api/vendor/leads/:id/report` → set `report_status='pending'` + reason.
- `GET  /api/vendor/wallet/packs` → recharge packs (amount + bonus).
- `POST /api/vendor/wallet/recharge` → create Razorpay order for a pack → `{ order_id, amount, key_id }`.
- `POST /api/vendor/wallet/recharge/verify` **or** Razorpay **webhook** → verify signature →
  credit wallet + bonus, ledger rows, mark payment paid. **Webhook is the source of truth** (never
  credit on client callback alone).

**Contact flow change (`POST /api/vendors/:id/contact`):**
- Keep capturing the lead + intent + daily rate-limit.
- Compute `price_paise` from `vendor_lead_prices` (subcategory → category → default).
- Insert lead as `status='locked'`, store `price_paise`.
- **Stop sending the buyer's contact to the vendor.** Instead notify:
  _"New lead for {event_type} in {city} on {date} — unlock for ₹X in your dashboard."_
- Still return the buyer-facing confirmation (unchanged).

**Admin:**
- `GET/PUT /api/admin/vendor-pricing` — per-category lead prices + default.
- `GET /api/admin/vendor-wallets` — balances, spend, recharge history.
- `POST /api/admin/vendor-wallets/:id/adjust` — manual credit/debit (audited).
- `GET /api/admin/lead-reports` + approve/reject → refund to wallet on approve.
- `GET /api/admin/vendor-revenue` — recharge revenue, unlock counts, ARPU.

---

## 5. Frontend

**Vendor dashboard (`VendorDashboard.tsx`) — add:**
- **Wallet card**: balance ₹, "Recharge" button, "3 free unlocks left" chip, lifetime spend.
- **Leads list**: locked cards show masked preview + **"Unlock for ₹40"**; unlocked cards show
  full contact + "Reply on WhatsApp". Low-balance banner when `balance < cheapest price`.
- **Recharge modal**: pick a pack (see below) → Razorpay checkout → on webhook-confirmed success,
  refresh wallet.
- **Transactions tab**: ledger (recharges, unlocks, refunds) with running balance.
- **Report bad lead**: small link on an unlocked lead → reason → toast "Sent for review."

**Recharge packs (with bonus to push bigger top-ups):**
| Pay | Get | Bonus |
|---|---|---|
| ₹500 | ₹500 | — |
| ₹1,000 | ₹1,150 | +15% |
| ₹2,500 | ₹3,000 | +20% |
| ₹5,000 | ₹6,250 | +25% |

**Public vendor pages:** add a "Vendor login" link (pending item) so vendors can reach the portal.

**Razorpay:** reuse the existing credit-pack Razorpay scaffolding; vendor recharge is a second
order type. Same webhook handler, different `notes.kind = 'vendor_recharge'`.

---

## 6. Trust & quality (or vendors churn)

- **Bad-lead refund**: report within **7 days**; admin approves obvious junk (invalid phone,
  spam, duplicate) → auto credit-back to wallet as `refund` ledger row.
- **Auto-guard at capture**: basic phone/email validation + duplicate detection (same buyer+vendor
  within 24h already blocked by the daily limit) so we don't sell junk in the first place.
- **Lead expiry**: locked leads older than e.g. 30 days → `expired` (keeps the list clean; optional).
- **Price transparency**: always show price before unlock (Bark's rule) — no surprise charges.

---

## 7. Rollout phases (one deploy each)

- **Phase 0 — Foundation.** Migrations: wallets, ledger, lead columns, payments, pricing table +
  default setting. Seed `free_leads_remaining=3` on vendor approval. No UI yet. Money in paise.
- **Phase 1 — Lead locking + unlock.** Flip contact flow to locked leads + masked preview.
  Dashboard shows locked/unlock, unlock deducts (free-leads first, then balance). Admin can
  manually top up a wallet to test end-to-end. **This is the core mechanic.**
- **Phase 2 — Recharge (Razorpay).** Packs + bonus, order + webhook, wallet card + recharge modal +
  transactions tab. Now vendors self-serve money in.
- **Phase 3 — Pricing control + notifications.** Admin per-category pricing; "new locked lead" and
  "low balance" emails/WhatsApp; optional weekly budget cap.
- **Phase 4 — Trust & analytics.** Bad-lead reporting + refund queue; lead expiry; vendor analytics
  (leads received / unlocked / spend); admin revenue dashboard.
- **Phase 5 — Growth levers.** Exclusive-vs-featured upsell, auto-recharge on low balance,
  GST invoices/receipts, dynamic pricing by demand.

---

## 8. Decisions — LOCKED (2026-07-02)

1. **Wallet unit:** **INR rupee wallet**, stored in paise. ✅
2. **Lead pricing:** **Admin-configurable, per-category** (with a global default fallback).
   Admin sets/edits prices per category & subcategory in the admin panel — no hardcoded price.
   → the `vendor_lead_prices` table + its admin CRUD move into **Phase 1** (can't unlock without a price).
3. **Free unlocks:** **Admin-configurable** count, not hardcoded. Stored in
   `platform_settings.free_leads_default`, editable in admin; each vendor's
   `free_leads_remaining` seeds from it on approval.
4. **Refund window:** 7 days, admin-approved (Phase 4).
5. **Locked-lead alerts:** **Email + WhatsApp** with masked preview + "unlock for ₹X."

### Revised phase ordering from these decisions
- **Phase 0** — schema (all tables/columns) + `platform_settings` entries
  (`default_lead_price_paise`, `free_leads_default`) + seed `free_leads_remaining` on approval.
- **Phase 1** — core unlock mechanic **+ admin pricing UI** (per-category prices) **+ admin
  free-leads-default control**, since both are prerequisites for unlocking.
- Phases 2–5 unchanged.
