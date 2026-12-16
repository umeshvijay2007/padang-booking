CREATE DATABASE IF NOT EXISTS padangbooking
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE padangbooking;

CREATE TABLE IF NOT EXISTS venues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  owner_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  trial_ends DATETIME NOT NULL,
  sub_json JSON NULL,
  payments_json JSON NULL,
  alerts_json JSON NULL,
  venue_pay_json JSON NULL,
  config_json JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(32) NOT NULL,
  venue_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  team VARCHAR(150) NOT NULL DEFAULT '',
  phone VARCHAR(30) NOT NULL DEFAULT '',
  email VARCHAR(150) NOT NULL,
  role ENUM('admin','staff','owner','customer') NOT NULL DEFAULT 'customer',
  password_hash VARCHAR(255) NOT NULL,
  bank VARCHAR(100) NOT NULL DEFAULT '',
  acct VARCHAR(50) NOT NULL DEFAULT '',
  credit DECIMAL(10,2) NOT NULL DEFAULT 0,
  membership_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (venue_id, id),
  UNIQUE KEY uniq_venue_email (venue_id, email),
  CONSTRAINT fk_users_venue FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fields (
  id VARCHAR(20) NOT NULL,
  venue_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  type VARCHAR(60) NOT NULL,
  size VARCHAR(60) NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (venue_id, id),
  CONSTRAINT fk_fields_venue FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(20) NOT NULL,
  venue_id INT NOT NULL,
  field_id VARCHAR(20) NOT NULL,
  user_id VARCHAR(32) NOT NULL,
  day VARCHAR(10) NOT NULL,
  start_min INT NOT NULL,
  end_min INT NOT NULL,
  base_amount DECIMAL(10,2) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  dep DECIMAL(10,2) NOT NULL DEFAULT 0,
  dep_by VARCHAR(50) NOT NULL DEFAULT '',
  bal DECIMAL(10,2) NOT NULL DEFAULT 0,
  bal_by VARCHAR(50) NOT NULL DEFAULT '',
  status ENUM('pending','confirmed','completed','cancelled','no-show') NOT NULL DEFAULT 'pending',
  via VARCHAR(50) NOT NULL DEFAULT 'Online',
  series_id VARCHAR(20) NULL,
  label VARCHAR(120) NOT NULL DEFAULT '',
  no_deposit BOOLEAN NOT NULL DEFAULT FALSE,
  forfeited BOOLEAN NOT NULL DEFAULT FALSE,
  refund VARCHAR(30) NULL,
  disc_json JSON NULL,
  promo_json JSON NULL,
  extras_json JSON NULL,
  answers_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (venue_id, id),
  INDEX idx_bookings_day (venue_id, day),
  CONSTRAINT fk_bookings_venue FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS waitlist (
  id VARCHAR(20) NOT NULL,
  venue_id INT NOT NULL,
  user_id VARCHAR(32) NOT NULL,
  field_id VARCHAR(20) NOT NULL,
  day VARCHAR(10) NOT NULL,
  start_min INT NOT NULL,
  at_iso VARCHAR(40) NOT NULL,
  notified BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (venue_id, id),
  CONSTRAINT fk_waitlist_venue FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS outbox_emails (
  id VARCHAR(20) NOT NULL,
  venue_id INT NOT NULL,
  at_iso VARCHAR(40) NOT NULL,
  kind VARCHAR(30) NOT NULL,
  to_email VARCHAR(150) NOT NULL,
  user_id VARCHAR(32) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (venue_id, id),
  CONSTRAINT fk_outbox_venue FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  venue_id INT NOT NULL,
  at_iso VARCHAR(40) NOT NULL,
  user_id VARCHAR(32) NULL,
  text TEXT NOT NULL,
  INDEX idx_logs_venue (venue_id, id),
  CONSTRAINT fk_logs_venue FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS member_sales (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  venue_id INT NOT NULL,
  user_id VARCHAR(32) NOT NULL,
  tier VARCHAR(20) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  at_iso VARCHAR(40) NOT NULL,
  CONSTRAINT fk_sales_venue FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
