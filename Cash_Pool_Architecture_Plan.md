# Cash Pool (Group Gift) Architecture Plan

**Feature:** Cash Pool (Group Gifting) System
**Payment Strategy:** Option B - Split Payments (Razorpay Route / Stripe Connect)

Provide a legally compliant, automated system for users to collect money from friends for a specific gift target, without making Pickabuuu liable as a payment intermediary (RBI compliance).

---

## User Review Required

> [!CAUTION]
> **Transaction Fee Strategy**
> Payment Gateways charge ~2% per transaction. We need to decide who bears this fee:
> 1. **Contributor Pays:** Friend pays ₹1020 (₹1000 + ₹20 fee). User gets ₹1000.
> 2. **User Pays:** Friend pays ₹1000. User receives ₹980 (₹20 fee deducted).

> [!IMPORTANT]
> **KYC & Onboarding Friction**
> To receive money, the user must link their bank account (PG Onboarding). This adds an extra step when creating a Cash Pool wishlist. We must design a smooth UI to explain *why* we need their bank details.

## Open Questions

1. **Which Payment Gateway?** Are we currently using Razorpay, Stripe, or Cashfree in Pickabuuu? (Razorpay Route is recommended for India).
2. **Platform Commission:** Does Pickabuuu want to charge an extra 1% platform fee on top of the PG fee, or offer this feature for free to drive user growth?
3. **Minimum/Maximum Limits:** Should we enforce a minimum contribution (e.g., ₹100) and a maximum target amount (e.g., ₹1,00,000) to prevent abuse?

---

## System Workflow

1. **Creation:** User adds a "Cash Pool" item to their wishlist with a Target Amount (e.g., ₹20,000).
2. **Onboarding (Sub-Merchant):** Pickabuuu backend calls PG API to create a "Linked Account" for the user. User enters Bank Details.
3. **Contribution:** Friends visit the public wishlist and click "Contribute". They pay via UPI/Card.
4. **Money Routing:** The money goes to the PG. The PG automatically deducts the 2% fee and transfers the rest to the User's Linked Bank Account.
5. **Progress Update:** Webhook from PG hits Pickabuuu backend to update the "Collected Amount" progress bar on the wishlist.

---

## Proposed Changes

### Database Updates
#### [MODIFY] `schema.sql`
- Add `cash_pool_target` (int) and `cash_pool_collected` (int) to the `wishlist_items` table.
- Add `pg_linked_account_id` (string) to the `users` table to store the payment gateway sub-merchant ID.
- Create a new `contributions` table to track who paid what:
  - `id`, `wishlist_item_id`, `contributor_name`, `amount`, `status`, `pg_transaction_id`, `created_at`

### Backend API Updates
#### [NEW] `backend/src/routes/payments.ts`
- `POST /api/payments/onboard`: Creates a linked account for the user on the PG.
- `POST /api/payments/create-order`: Generates a payment order for a friend's contribution, specifying the transfer routing to the user's linked account.
- `POST /api/payments/webhook`: Listens for successful payment events from the PG to update `cash_pool_collected` in the database.

### Frontend Component Updates
#### [MODIFY] `frontend/src/pages/Dashboard.tsx`
- Add a "Link Bank Account" setup flow when a user enables the "Cash Pool" toggle.
#### [MODIFY] `frontend/src/pages/PublicWishlist.tsx`
- Build a progress bar UI for Cash Pool items (e.g., "₹5,000 / ₹20,000 Collected").
- Build a contribution modal with predefined amounts (₹500, ₹1000, Custom) and a checkout button.

---

## Verification Plan

### Automated Tests
- Mock Payment Gateway webhooks to ensure the database correctly updates the `cash_pool_collected` amount.
- Ensure the API rejects contributions that exceed the remaining target amount.

### Manual Verification
- Deploy to staging and create a test Linked Account.
- Make a ₹10 test contribution using PG test credentials.
- Verify that the test money is correctly split and routed in the PG dashboard.
- Verify the progress bar updates on the public wishlist.
