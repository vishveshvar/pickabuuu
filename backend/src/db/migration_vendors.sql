-- Vendor Directory Phase 1 Migration

CREATE TABLE IF NOT EXISTS vendors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  business_name VARCHAR(200) NOT NULL,
  category VARCHAR(100) NOT NULL,
  subcategory VARCHAR(100),
  city VARCHAR(100) NOT NULL,
  areas_served TEXT,
  about TEXT,
  banner_url VARCHAR(500),
  website_url VARCHAR(500),
  whatsapp_number VARCHAR(20),
  instagram_url VARCHAR(300),
  contact_name VARCHAR(150),
  contact_email VARCHAR(200),
  is_active BOOLEAN DEFAULT FALSE,
  is_featured BOOLEAN DEFAULT FALSE,
  is_verified BOOLEAN DEFAULT FALSE,
  accepting_leads BOOLEAN DEFAULT TRUE,
  total_leads INT DEFAULT 0,
  profile_views INT DEFAULT 0,
  gallery_urls TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vendor_leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vendor_id INT NOT NULL,
  user_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  user_name VARCHAR(200),
  user_phone VARCHAR(20),
  user_email VARCHAR(200),
  whatsapp_sent BOOLEAN DEFAULT FALSE,
  email_sent BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vendor_registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  business_name VARCHAR(200) NOT NULL,
  category VARCHAR(100) NOT NULL,
  subcategory VARCHAR(100),
  city VARCHAR(100) NOT NULL,
  areas_served TEXT,
  about TEXT,
  website_url VARCHAR(500),
  whatsapp_number VARCHAR(20) NOT NULL,
  instagram_url VARCHAR(300),
  contact_name VARCHAR(150) NOT NULL,
  contact_email VARCHAR(200) NOT NULL,
  contact_phone VARCHAR(20) NOT NULL,
  banner_url VARCHAR(500),
  notes TEXT,
  status ENUM('pending','approved','rejected') DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
