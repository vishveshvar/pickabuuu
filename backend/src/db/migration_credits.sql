-- ─────────────────────────────────────────────────────────────────
-- Credits System Migration
-- Run once against the Pickabuuu MySQL database
-- ─────────────────────────────────────────────────────────────────

-- 1. Add three new columns to profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS referral_code VARCHAR(12) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS wishlists_marked_complete INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unlimited_expires_at DATETIME NULL DEFAULT NULL;

-- Unique index on referral_code (after backfill)
-- Add it only if it doesn't already exist
ALTER TABLE profiles ADD UNIQUE KEY uk_referral_code (referral_code);

-- Backfill referral codes for every existing user that doesn't have one
UPDATE profiles
SET referral_code = LOWER(SUBSTRING(REPLACE(UUID(), '-', ''), 1, 10))
WHERE referral_code = '';

-- 2. referrals table
CREATE TABLE IF NOT EXISTS referrals (
  id            VARCHAR(36)  NOT NULL PRIMARY KEY,
  referrer_id   VARCHAR(36)  NOT NULL,
  referred_email VARCHAR(255) NOT NULL,
  referred_id   VARCHAR(36)  NULL DEFAULT NULL,
  status        ENUM('pending','completed') NOT NULL DEFAULT 'pending',
  created_at    DATETIME     NOT NULL DEFAULT NOW(),
  completed_at  DATETIME     NULL DEFAULT NULL,
  CONSTRAINT fk_referrals_referrer FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_referrals_referrer (referrer_id),
  INDEX idx_referrals_referred_email (referred_email),
  INDEX idx_referrals_referred_id (referred_id)
);

-- 3. credit_transactions ledger
CREATE TABLE IF NOT EXISTS credit_transactions (
  id                  VARCHAR(36)  NOT NULL DEFAULT (UUID()) PRIMARY KEY,
  user_id             VARCHAR(36)  NOT NULL,
  type                ENUM(
    'free_deduction',
    'paid_deduction',
    'completion_reward',
    'completion_bonus',
    'referral_reward',
    'admin_grant',
    'admin_free_grant',
    'purchase'
  ) NOT NULL,
  amount              INT          NOT NULL COMMENT 'positive = credit in, negative = debit',
  free_balance_after  INT          NOT NULL DEFAULT 0,
  paid_balance_after  INT          NOT NULL DEFAULT 0,
  reason              VARCHAR(255) NOT NULL,
  related_wishlist_id VARCHAR(36)  NULL DEFAULT NULL,
  related_referral_id VARCHAR(36)  NULL DEFAULT NULL,
  created_at          DATETIME     NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_ct_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_ct_user (user_id),
  INDEX idx_ct_created (created_at)
);
