-- Event Planner Migration

CREATE TABLE IF NOT EXISTS event_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  user_id CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  event_name VARCHAR(200),
  event_date DATE NOT NULL,
  city VARCHAR(100) NOT NULL,
  guest_count_range VARCHAR(30) NOT NULL,
  venue_type VARCHAR(60) NOT NULL,
  venue_name VARCHAR(200),
  has_catering BOOLEAN DEFAULT FALSE,
  food_preference VARCHAR(30),
  catering_spread VARCHAR(60),
  catering_budget INT,
  total_budget INT,
  budget_tier ENUM('budget','standard','premium') DEFAULT NULL,
  selected_services JSON,
  is_published BOOLEAN DEFAULT FALSE,
  wishlist_id INT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS plan_tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  plan_id INT NOT NULL,
  title VARCHAR(300) NOT NULL,
  category VARCHAR(100),
  due_bucket ENUM('90_days','60_days','30_days','2_weeks','1_week','day_before','day_of') NOT NULL,
  due_date DATE,
  is_done BOOLEAN DEFAULT FALSE,
  is_custom BOOLEAN DEFAULT FALSE,
  sort_order INT DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (plan_id) REFERENCES event_plans(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS plan_guests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  plan_id INT NOT NULL,
  name VARCHAR(200) NOT NULL,
  phone VARCHAR(20),
  rsvp_status ENUM('invited','confirmed','declined') DEFAULT 'invited',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (plan_id) REFERENCES event_plans(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS plan_inspiration (
  id INT AUTO_INCREMENT PRIMARY KEY,
  plan_id INT NOT NULL,
  image_url VARCHAR(500),
  source_url VARCHAR(500),
  caption VARCHAR(300),
  sort_order INT DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (plan_id) REFERENCES event_plans(id) ON DELETE CASCADE
);
