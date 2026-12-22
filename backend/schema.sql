-- Pickabuuu — MySQL Schema
-- Run once: mysql -u USER -p DATABASE < schema.sql

SET FOREIGN_KEY_CHECKS = 0;

-- ── profiles ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id            CHAR(36)     NOT NULL PRIMARY KEY,
  name          VARCHAR(255),
  email         VARCHAR(255) NOT NULL,
  phone         VARCHAR(30),
  city          VARCHAR(100),
  profile_photo_url TEXT,
  free_uses_remaining INT NOT NULL DEFAULT 3,
  credits_balance     INT NOT NULL DEFAULT 0,
  is_admin       TINYINT(1)  NOT NULL DEFAULT 0,
  admin_role     VARCHAR(30)          DEFAULT NULL,
  created_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_profiles_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── users (auth) ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            CHAR(36)     NOT NULL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name          VARCHAR(255),
  status        ENUM('active', 'suspended', 'banned') NOT NULL DEFAULT 'active',
  created_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── wishlists ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wishlists (
  id                 CHAR(36)     NOT NULL PRIMARY KEY,
  user_id            CHAR(36)     NOT NULL,
  slug               VARCHAR(20)  NOT NULL,
  event_type         VARCHAR(60)  NOT NULL,
  event_type_custom  VARCHAR(100),
  event_name         VARCHAR(100),
  event_date         DATE         NOT NULL,
  closing_date       DATE         NOT NULL,
  wishmaker_message  TEXT,
  status             ENUM('draft','active','closing','closed','unpublished') NOT NULL DEFAULT 'active',
  visibility         ENUM('public','unlisted','private') NOT NULL DEFAULT 'public',
  passcode_hash      VARCHAR(255),
  shipping_address   TEXT,
  address_visibility ENUM('hidden','on_request','auto_share') NOT NULL DEFAULT 'on_request',
  hero_image_url     TEXT,
  published_at       DATETIME,
  closed_at          DATETIME,
  testimonial_text   TEXT,
  testimonial_rating INT,
  testimonial_published TINYINT(1) NOT NULL DEFAULT 0,
  testimonial_private TINYINT(1) NOT NULL DEFAULT 0,
  credit_awarded     TINYINT(1)  NOT NULL DEFAULT 0,
  reminder_7d_sent   TINYINT(1)  NOT NULL DEFAULT 0,
  reminder_1d_sent   TINYINT(1)  NOT NULL DEFAULT 0,
  upi_id             VARCHAR(255),
  upi_qr_url         TEXT,
  host_phone         VARCHAR(30),
  is_public          TINYINT(1) NOT NULL DEFAULT 0,
  is_indexed         TINYINT(1) NOT NULL DEFAULT 0,
  display_name       VARCHAR(100),
  cover_image_url    TEXT,
  cover_variants     JSON,
  city_id            CHAR(36),
  occasion_id        CHAR(36),
  bio                TEXT,
  view_count         INT NOT NULL DEFAULT 0,
  share_count        INT NOT NULL DEFAULT 0,
  gifted_count       INT NOT NULL DEFAULT 0,
  is_featured        TINYINT(1) NOT NULL DEFAULT 0,
  unpublished_at     DATETIME,
  consent_version    VARCHAR(50),
  created_at         DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wishlists_slug (slug),
  KEY idx_wishlists_user (user_id),
  KEY idx_wishlists_slug (slug),
  KEY idx_wishlists_discover (is_public, status, city_id, event_type),
  KEY idx_wishlists_trending (is_public, status, view_count),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── wish_items ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wish_items (
  id                       CHAR(36)      NOT NULL PRIMARY KEY,
  wishlist_id              CHAR(36)      NOT NULL,
  name                     VARCHAR(120)  NOT NULL,
  category                 VARCHAR(60),
  description              TEXT,
  item_story               TEXT,
  image_url                TEXT,
  external_link            TEXT,
  external_platform        VARCHAR(60),
  cost                     DECIMAL(12,2),
  priority                 ENUM('most_wanted','would_love','nice_to_have') NOT NULL DEFAULT 'would_love',
  quantity                 INT          NOT NULL DEFAULT 1,
  quantity_committed       INT          NOT NULL DEFAULT 0,
  is_group_gift            TINYINT(1)  NOT NULL DEFAULT 0,
  group_gift_target_amount DECIMAL(12,2),
  group_gift_pledged_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  status                   ENUM('open','partial','committed','received','not_received') NOT NULL DEFAULT 'open',
  position                 INT          NOT NULL DEFAULT 0,
  already_owned            TINYINT(1)  NOT NULL DEFAULT 0,
  reserved_until           DATETIME,
  reserved_by              CHAR(36),
  link_preview_data        JSON,
  flagged                  TINYINT(1)  NOT NULL DEFAULT 0,
  flagged_reason           TEXT,
  flagged_at               DATETIME,
  created_at               DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at               DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_wish_items_wishlist (wishlist_id),
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── commitments ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS commitments (
  id                     CHAR(36)      NOT NULL PRIMARY KEY,
  wish_item_id           CHAR(36)      NOT NULL,
  wishlist_id            CHAR(36)      NOT NULL,
  gifter_user_id         CHAR(36),
  gifter_name            VARCHAR(100)  NOT NULL,
  gifter_email           VARCHAR(255)  NOT NULL,
  gifter_phone           VARCHAR(30)   NOT NULL,
  gifter_city            VARCHAR(100),
  pledge_amount          DECIMAL(12,2),
  quantity_committed     INT           NOT NULL DEFAULT 1,
  reveal_name            TINYINT(1)   NOT NULL DEFAULT 0,
  wants_suggestions      TINYINT(1)   NOT NULL DEFAULT 0,
  suggestions_status     VARCHAR(20)  NOT NULL DEFAULT 'pending',
  gift_message           TEXT,
  thank_you_message      TEXT,
  thank_you_sent_at      DATETIME,
  received_at            DATETIME,
  address_request_status VARCHAR(20)  NOT NULL DEFAULT 'none',
  address_revealed_at    DATETIME,
  custom_reminder_date   DATETIME,
  custom_reminder_sent   TINYINT(1)  NOT NULL DEFAULT 0,
  committed_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_commitments_item (wish_item_id),
  KEY idx_commitments_wishlist (wishlist_id),
  FOREIGN KEY (wish_item_id) REFERENCES wish_items(id) ON DELETE CASCADE,
  FOREIGN KEY (wishlist_id)  REFERENCES wishlists(id)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── page_views ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS page_views (
  id                CHAR(36)     NOT NULL PRIMARY KEY,
  wishlist_id       CHAR(36)     NOT NULL,
  viewer_session_id VARCHAR(100),
  ip_hash           VARCHAR(100),
  user_agent        TEXT,
  referrer          VARCHAR(500),
  created_at        DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_page_views_wishlist (wishlist_id),
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── cheers ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cheers (
  id               CHAR(36)    NOT NULL PRIMARY KEY,
  wishlist_id      CHAR(36)    NOT NULL,
  gifter_user_id   CHAR(36),
  guest_name       VARCHAR(60) NOT NULL,
  message          VARCHAR(280) NOT NULL,
  approval_status  VARCHAR(20) NOT NULL DEFAULT 'approved',
  flagged          TINYINT(1)  NOT NULL DEFAULT 0,
  flagged_reason   VARCHAR(255),
  flagged_at       DATETIME,
  reviewed_at      DATETIME,
  created_at       DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_cheers_wishlist (wishlist_id),
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── gifter_blocklist ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gifter_blocklist (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  wishlist_id  CHAR(36)     NOT NULL,
  email        VARCHAR(255),
  phone        VARCHAR(30),
  reason       TEXT,
  created_at   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_blocklist_wishlist (wishlist_id),
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── passcode_attempts ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS passcode_attempts (
  id           CHAR(36)    NOT NULL PRIMARY KEY,
  wishlist_id  CHAR(36)    NOT NULL,
  ip_hash      VARCHAR(100) NOT NULL,
  attempts     INT         NOT NULL DEFAULT 1,
  last_attempt DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_passcode_wishlist (wishlist_id),
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── wishlist_share_tokens ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wishlist_share_tokens (
  id           CHAR(36)    NOT NULL PRIMARY KEY,
  wishlist_id  CHAR(36)    NOT NULL,
  token        VARCHAR(100) NOT NULL,
  label        VARCHAR(100),
  revoked      TINYINT(1) NOT NULL DEFAULT 0,
  expires_at   DATETIME,
  created_at   DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_share_token (token),
  KEY idx_share_tokens_wishlist (wishlist_id),
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── wishlist_collaborators ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wishlist_collaborators (
  id                   CHAR(36)     NOT NULL PRIMARY KEY,
  wishlist_id          CHAR(36)     NOT NULL,
  invited_email        VARCHAR(255) NOT NULL,
  status               VARCHAR(20)  NOT NULL DEFAULT 'pending',
  collaborator_user_id CHAR(36),
  created_at           DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_collaborators_wishlist (wishlist_id),
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── address_permissions ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS address_permissions (
  id            CHAR(36)     NOT NULL PRIMARY KEY,
  wishlist_id   CHAR(36)     NOT NULL,
  guest_email   VARCHAR(255) NOT NULL,
  guest_name    VARCHAR(255) NOT NULL,
  status        ENUM('requested', 'granted') NOT NULL DEFAULT 'requested',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_addr_perm (wishlist_id, guest_email),
  FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── affiliate_products ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS affiliate_products (
  id            CHAR(36)      NOT NULL PRIMARY KEY,
  title         VARCHAR(255)  NOT NULL,
  description   TEXT,
  image_url     TEXT,
  affiliate_url TEXT,
  price         DECIMAL(12,2),
  currency      VARCHAR(10)  NOT NULL DEFAULT 'INR',
  category      VARCHAR(60),
  platform      VARCHAR(60),
  tags          JSON,
  is_active     TINYINT(1)  NOT NULL DEFAULT 1,
  position      INT          NOT NULL DEFAULT 0,
  created_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── affiliate_clicks ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id              CHAR(36)   NOT NULL PRIMARY KEY,
  product_id      CHAR(36)   NOT NULL,
  wishlist_id     CHAR(36),
  gifter_user_id  CHAR(36),
  source          VARCHAR(60) NOT NULL DEFAULT 'wishlist',
  clicked_at      DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_clicks_product (product_id),
  FOREIGN KEY (product_id) REFERENCES affiliate_products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── occasions ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS occasions (
  id            CHAR(36)    NOT NULL PRIMARY KEY,
  value         VARCHAR(60) NOT NULL,
  label         VARCHAR(100) NOT NULL,
  group_name    VARCHAR(60),
  theme_primary VARCHAR(60),
  theme_bg      VARCHAR(60),
  position      INT         NOT NULL DEFAULT 0,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_occasions_value (value)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── billing_plans ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS billing_plans (
  id            VARCHAR(20)  NOT NULL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  description   TEXT,
  price_inr     INT          NOT NULL,
  list_quota    INT          NOT NULL,
  duration_days INT          NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO billing_plans VALUES
  ('starter',   'Starter Pack',   '3 wishlists for 30 days',      149,  3,   30),
  ('popular',   'Popular Pack',   '10 wishlists for 90 days',     399,  10,  90),
  ('unlimited', 'Unlimited Pack', 'Unlimited wishlists for 1 yr', 999, 999, 365);

-- ── user_subscriptions ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id             CHAR(36)    NOT NULL PRIMARY KEY,
  user_id        CHAR(36)    NOT NULL,
  plan_id        VARCHAR(20) NOT NULL,
  status         VARCHAR(20) NOT NULL DEFAULT 'pending',
  lists_remaining INT,
  expires_at     DATETIME,
  amount_paid    DECIMAL(12,2),
  created_at     DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_subscriptions_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;

-- -- vendor_bookings -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vendor_bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vendor_id INT NOT NULL,
  user_id CHAR(36) NOT NULL,
  event_date DATE NOT NULL,
  event_time TIME,
  event_type VARCHAR(100),
  message TEXT,
  status ENUM('pending', 'accepted', 'rejected', 'cancelled', 'completed') DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_vendor_bookings_vendor (vendor_id),
  KEY idx_vendor_bookings_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -- admin_invites -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_invites (
  id CHAR(36) NOT NULL PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL,
  token VARCHAR(100) NOT NULL UNIQUE,
  invited_by CHAR(36) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_admin_invites_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

