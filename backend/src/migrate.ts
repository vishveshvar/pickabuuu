import db from "./db";

export async function autoMigrate() {
  const queries = [
    "ALTER TABLE cheers ADD COLUMN flagged TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE cheers ADD COLUMN flagged_reason VARCHAR(255)",
    "ALTER TABLE cheers ADD COLUMN flagged_at DATETIME",
    "ALTER TABLE wishlists ADD COLUMN flagged TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN flagged_reason VARCHAR(255)",
    "ALTER TABLE wishlists ADD COLUMN flagged_at DATETIME",
    "ALTER TABLE wishlists ADD COLUMN is_public TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN is_indexed TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN display_name VARCHAR(100)",
    "ALTER TABLE wishlists ADD COLUMN cover_image_url TEXT",
    "ALTER TABLE wishlists ADD COLUMN cover_variants JSON",
    "ALTER TABLE wishlists ADD COLUMN city_id CHAR(36)",
    "ALTER TABLE wishlists ADD COLUMN occasion_id CHAR(36)",
    "ALTER TABLE wishlists ADD COLUMN bio TEXT",
    "ALTER TABLE wishlists ADD COLUMN view_count INT NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN share_count INT NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN gifted_count INT NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN is_featured TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN unpublished_at DATETIME",
    "ALTER TABLE wishlists ADD COLUMN consent_version VARCHAR(50)",
    "ALTER TABLE wishlists ADD COLUMN passcode_hash VARCHAR(255)",
    "ALTER TABLE wishlists ADD COLUMN shipping_address TEXT",
    "ALTER TABLE wishlists ADD COLUMN address_visibility ENUM('hidden','on_request','auto_share') NOT NULL DEFAULT 'hidden'",
    "ALTER TABLE wishlists ADD COLUMN hero_image_url TEXT",
    "ALTER TABLE wishlists ADD COLUMN published_at DATETIME",
    "ALTER TABLE wishlists ADD COLUMN closed_at DATETIME",
    "ALTER TABLE wishlists ADD COLUMN testimonial_text TEXT",
    "ALTER TABLE wishlists ADD COLUMN testimonial_rating INT",
    "ALTER TABLE wishlists ADD COLUMN testimonial_published TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN credit_awarded TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN reminder_7d_sent TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN reminder_1d_sent TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN upi_id VARCHAR(255)",
    "ALTER TABLE wishlists ADD COLUMN upi_qr_url TEXT",
    "ALTER TABLE wishlists ADD COLUMN host_phone VARCHAR(30)",
    "ALTER TABLE wish_items ADD COLUMN link_preview_data JSON",
    "ALTER TABLE wish_items ADD COLUMN flagged TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wish_items ADD COLUMN flagged_reason TEXT",
    "ALTER TABLE wish_items ADD COLUMN flagged_at DATETIME",
    "ALTER TABLE commitments ADD COLUMN pledge_amount DECIMAL(12,2)",
    "ALTER TABLE commitments ADD COLUMN quantity_committed INT NOT NULL DEFAULT 1",
    "ALTER TABLE commitments ADD COLUMN reveal_name TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE commitments ADD COLUMN wants_suggestions TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE commitments ADD COLUMN suggestions_status VARCHAR(20) NOT NULL DEFAULT 'pending'",
    "ALTER TABLE commitments ADD COLUMN gift_message TEXT",
    "ALTER TABLE commitments ADD COLUMN thank_you_message TEXT",
    "ALTER TABLE commitments ADD COLUMN thank_you_sent_at DATETIME",
    "ALTER TABLE commitments ADD COLUMN received_at DATETIME",
    "ALTER TABLE commitments ADD COLUMN address_request_status VARCHAR(20) NOT NULL DEFAULT 'none'",
    "ALTER TABLE commitments ADD COLUMN address_revealed_at DATETIME",
    "ALTER TABLE commitments ADD COLUMN custom_reminder_date DATETIME",
    "ALTER TABLE commitments ADD COLUMN custom_reminder_sent TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN name VARCHAR(255)",
    "ALTER TABLE users ADD COLUMN status ENUM('active', 'suspended', 'banned') NOT NULL DEFAULT 'active'",
    "ALTER TABLE profiles ADD COLUMN dob DATE",
    "ALTER TABLE profiles ADD COLUMN alt_email VARCHAR(255)",
    "ALTER TABLE profiles ADD COLUMN address_line1 VARCHAR(255)",
    "ALTER TABLE profiles ADD COLUMN address_line2 VARCHAR(255)",
    "ALTER TABLE profiles ADD COLUMN state VARCHAR(100)",
    "ALTER TABLE profiles ADD COLUMN pincode VARCHAR(10)",
    "ALTER TABLE profiles ADD COLUMN wishlists_marked_complete INT NOT NULL DEFAULT 0",
    "ALTER TABLE profiles ADD COLUMN unlimited_expires_at DATETIME",
    "ALTER TABLE profiles ADD COLUMN notification_prefs JSON",
    "ALTER TABLE profiles ADD COLUMN email_verified TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE profiles ADD COLUMN phone_verified TINYINT(1) NOT NULL DEFAULT 0",
    "CREATE TABLE IF NOT EXISTS cities (id CHAR(36) NOT NULL PRIMARY KEY, slug VARCHAR(100) NOT NULL, name VARCHAR(100) NOT NULL, lat DECIMAL(10, 8), lng DECIMAL(11, 8), UNIQUE KEY uq_cities_slug (slug)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS occasions (id CHAR(36) NOT NULL PRIMARY KEY, slug VARCHAR(100) NOT NULL, name VARCHAR(100) NOT NULL, is_active TINYINT(1) NOT NULL DEFAULT 1, UNIQUE KEY uq_occasions_slug (slug)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS wishlist_reports (id CHAR(36) NOT NULL PRIMARY KEY, wishlist_id CHAR(36) NOT NULL, reporter_id CHAR(36), ip_hash VARCHAR(100), reason VARCHAR(100) NOT NULL, severity INT NOT NULL DEFAULT 1, status ENUM('pending', 'reviewed', 'resolved', 'dismissed') NOT NULL DEFAULT 'pending', mod_action VARCHAR(100), notes TEXT, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, KEY idx_reports_wishlist (wishlist_id), FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS trending_scores (id CHAR(36) NOT NULL PRIMARY KEY, wishlist_id CHAR(36) NOT NULL, score DECIMAL(10,4) NOT NULL DEFAULT 0.0000, city_rank INT, occasion_rank INT, global_rank INT, calculated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY uq_trending_wishlist (wishlist_id), FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS wishlist_view_analytics (id CHAR(36) NOT NULL PRIMARY KEY, wishlist_id CHAR(36) NOT NULL, session_hash VARCHAR(100), referrer VARCHAR(500), utm_source VARCHAR(100), utm_medium VARCHAR(100), utm_campaign VARCHAR(100), created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY idx_view_analytics_wishlist (wishlist_id), FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS gifter_blocklist (id CHAR(36) NOT NULL PRIMARY KEY, wishlist_id CHAR(36) NOT NULL, email VARCHAR(255), phone VARCHAR(30), reason VARCHAR(255), created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS address_permissions (id CHAR(36) NOT NULL PRIMARY KEY, wishlist_id CHAR(36) NOT NULL, guest_email VARCHAR(255) NOT NULL, guest_name VARCHAR(255), status ENUM('requested', 'granted', 'denied') NOT NULL DEFAULT 'requested', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY uq_addr_perm (wishlist_id, guest_email), FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    "CREATE TABLE IF NOT EXISTS wishlist_collaborators (id CHAR(36) NOT NULL PRIMARY KEY, wishlist_id CHAR(36) NOT NULL, invited_email VARCHAR(255) NOT NULL, collaborator_user_id CHAR(36), status ENUM('pending', 'accepted') NOT NULL DEFAULT 'pending', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY uq_collab_email (wishlist_id, invited_email), FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE, FOREIGN KEY (collaborator_user_id) REFERENCES profiles(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

    // Phase 3: Editorial content for occasion and city pages
    "ALTER TABLE occasions ADD COLUMN editorial_content TEXT",
    "ALTER TABLE occasions ADD COLUMN faq_items JSON",
    "ALTER TABLE occasions ADD COLUMN slug VARCHAR(60)",
    "ALTER TABLE occasions ADD COLUMN name VARCHAR(100)",
    "UPDATE occasions SET slug = value WHERE (slug IS NULL OR slug = '') AND value IS NOT NULL",
    "UPDATE occasions SET name = label WHERE (name IS NULL OR name = '') AND label IS NOT NULL",
    "ALTER TABLE cities ADD COLUMN editorial_content TEXT",
    "ALTER TABLE cities ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1",
    "ALTER TABLE cities ADD COLUMN state VARCHAR(100)",

    // Phase 4: Milestone tracking for notifications
    "ALTER TABLE wishlists ADD COLUMN milestone_views_sent JSON",
    "ALTER TABLE wishlists ADD COLUMN last_still_public_reminder DATETIME",
    "ALTER TABLE wishlists ADD COLUMN milestone_trending_sent TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE wishlists ADD COLUMN milestone_first_gift_sent TINYINT(1) NOT NULL DEFAULT 0",

    // Phase 4: Verified owner — add email_verified to profiles if missing
    "ALTER TABLE profiles ADD COLUMN email_verified TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE profiles ADD COLUMN phone_verified TINYINT(1) NOT NULL DEFAULT 0",

    // Phase 5: Featured slots
    `CREATE TABLE IF NOT EXISTS featured_slots (
      id CHAR(36) NOT NULL PRIMARY KEY,
      wishlist_id CHAR(36) NOT NULL,
      scope ENUM('homepage', 'occasion', 'city') NOT NULL DEFAULT 'homepage',
      scope_value VARCHAR(60),
      position INT NOT NULL DEFAULT 0,
      expires_at DATETIME,
      created_by CHAR(36),
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    // Phase 5: Feature flags
    `CREATE TABLE IF NOT EXISTS feature_flags (
      id CHAR(36) NOT NULL PRIMARY KEY,
      flag_key VARCHAR(100) NOT NULL,
      flag_value TINYINT(1) NOT NULL DEFAULT 1,
      scope VARCHAR(60),
      updated_by CHAR(36),
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_feature_flag (flag_key, scope)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    // Phase 4: Enhanced report reasons
    "ALTER TABLE wishlists ADD COLUMN report_count INT NOT NULL DEFAULT 0",

    // Seed default editorial content for occasions
    `UPDATE occasions SET editorial_content = CASE slug
      WHEN 'wedding' THEN 'Wedding wishlists on Pickabuuu bring together everything a couple dreams of for their big day. From traditional brass lamps to modern kitchen appliances, Indian weddings are as diverse as they are grand. Browse real wedding wishlists from cities across India and find the perfect inspiration for your registry. Whether it\\'s a destination wedding in Udaipur or a traditional ceremony in Chennai, Pickabuuu helps couples share their wishes with loved ones across the globe.'
      WHEN 'birthday' THEN 'Birthdays are personal, and so should the gifts be. Pickabuuu birthday wishlists let the birthday person share exactly what they\\'d love — no more awkward re-gifting or duplicate presents. From milestone 30th birthdays to a child\\'s first, discover real birthday wishlists from across India and get inspired for your next celebration.'
      WHEN 'baby_shower' THEN 'Welcoming a new life is one of India\\'s most beautiful celebrations. Baby shower wishlists on Pickabuuu help parents-to-be share exactly what they need — from cribs and car seats to tiny outfits and milestone diaries. Browse real baby shower wishlists and discover what expectant parents across India are wishing for.'
      WHEN 'house_warming' THEN 'Moving into a new home is a fresh start, and a housewarming wishlist makes sure it begins beautifully. From puja essentials to modern décor, Indian housewarming celebrations blend tradition with personal style. Discover real wishlists from families setting up home across the country.'
      WHEN 'anniversary' THEN 'Every anniversary marks another year of love. Pickabuuu anniversary wishlists help couples celebrate milestones — whether it\\'s a first anniversary or a golden jubilee. Browse real wishlists and find thoughtful gift inspiration for the couples in your life.'
      WHEN 'diwali' THEN 'Diwali is the festival of lights, love, and giving. Pickabuuu Diwali wishlists help families and friends share what they truly want this festive season — from sweets and diyas to gadgets and home décor. Discover real Diwali wishlists and make this celebration extra special.'
      ELSE editorial_content
    END WHERE editorial_content IS NULL`,

    // Seed default FAQ items for occasions
    `UPDATE occasions SET faq_items = CASE slug
      WHEN 'wedding' THEN '[{"q":"How does a wedding wishlist work on Pickabuuu?","a":"Create your list of desired gifts, share the link with guests, and they can see what you want and commit to gifting specific items — no duplicates."},{"q":"Is my personal information visible on a public wedding wishlist?","a":"No. Only your display name, occasion, city, and gift items are shown. Your phone, email, and address are always hidden."},{"q":"Can guests gift without creating an account?","a":"Yes! Guests can browse and commit to gifts with just their name, email, and phone — no signup required."},{"q":"Can I add items from any store?","a":"Absolutely. Add items from Amazon, Flipkart, local boutiques, or any online store. Just paste the product link."},{"q":"What happens after the wedding?","a":"You can flip your wishlist back to private anytime with one click. We\\'ll also remind you to archive it after your event date passes."}]'
      WHEN 'birthday' THEN '[{"q":"How do I create a birthday wishlist?","a":"Sign up on Pickabuuu, create a new wishlist, choose Birthday as the occasion, add your gift ideas, and share the link with friends and family."},{"q":"Can I make my birthday wishlist public?","a":"Yes! Making it public lets your wishlist appear on the Discover page and in Google search results so more people can find and gift you."},{"q":"Is there a limit to how many items I can add?","a":"No limit! Add as many items as you want from any online store."},{"q":"Can someone gift me money instead of a product?","a":"Yes, you can enable UPI-based cash gifts alongside product wishes."},{"q":"Will my friends know what others are gifting?","a":"Gift commitments are visible to prevent duplicates, but gifter identities can be hidden if they choose."}]'
      WHEN 'baby_shower' THEN '[{"q":"When should I create a baby shower wishlist?","a":"Ideally 6-8 weeks before your baby shower so guests have time to browse and choose gifts."},{"q":"Can I add items from multiple stores?","a":"Yes! Add products from Amazon, FirstCry, Flipkart, or any online store."},{"q":"Is it safe to make my baby shower wishlist public?","a":"Absolutely. Your personal information (phone, email, address) is never shown. Only your display name, city, and gift items are visible."},{"q":"Can family members contribute to expensive items together?","a":"Yes! Enable group gifting for big-ticket items like strollers or cribs, and multiple people can pool in."},{"q":"What happens to the wishlist after the baby arrives?","a":"You can keep it as a memory or flip it private. We\\'ll send you a reminder to archive it after the event."}]'
      ELSE faq_items
    END WHERE faq_items IS NULL`,

    // Backfill: sync is_public with visibility for any existing wishlists
    "UPDATE wishlists SET is_public = 1, published_at = COALESCE(published_at, NOW()) WHERE visibility = 'public' AND is_public = 0",
    
    // Phase 6: Pending Gifts feature
    "ALTER TABLE commitments ADD COLUMN status ENUM('pending', 'completed') NOT NULL DEFAULT 'completed'",
    "ALTER TABLE address_permissions MODIFY COLUMN status ENUM('requested', 'granted', 'denied') NOT NULL DEFAULT 'requested'",
  ];

  for (const q of queries) {
    try {
      await db.query(q);
    } catch (e: any) {
      // Ignore duplicate column/table errors
      if (e.code !== 'ER_DUP_FIELDNAME' && e.code !== 'ER_TABLE_EXISTS_ERROR' && !e.message?.includes('Duplicate column')) {
        // Only log truly unexpected errors, not "column already exists" etc.
        if (!e.message?.includes('Duplicate') && !e.message?.includes('already exists')) {
          console.error("Migration error on query:", q.substring(0, 80), e.message);
        }
      }
    }
  }
}
