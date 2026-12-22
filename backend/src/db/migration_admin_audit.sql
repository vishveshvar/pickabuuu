-- Admin audit log — records every destructive admin action
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  admin_id    VARCHAR(36) NOT NULL,
  action      VARCHAR(100) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id   VARCHAR(100) NOT NULL,
  target_data JSON,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin (admin_id),
  INDEX idx_target (target_type, target_id),
  INDEX idx_created (created_at)
);

-- Soft-delete column for wishlists
ALTER TABLE wishlists
  ADD COLUMN IF NOT EXISTS deleted_at DATETIME DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by VARCHAR(36) DEFAULT NULL;

-- Soft-delete column for vendors
ALTER TABLE vendors
  ADD COLUMN IF NOT EXISTS deleted_at DATETIME DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by VARCHAR(36) DEFAULT NULL;
