-- Prevent the same logged-in user from committing to the same wish item twice
-- Note: allows multiple anonymous (NULL gifter_user_id) commits per item since gifters may be different people
ALTER TABLE commitments
  ADD COLUMN IF NOT EXISTS id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY FIRST;

-- Only add the unique constraint if it doesn't already exist
SET @exist := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE table_schema = DATABASE()
    AND table_name = 'commitments'
    AND index_name = 'uq_gifter_item'
);
SET @sql := IF(@exist = 0,
  'ALTER TABLE commitments ADD UNIQUE KEY uq_gifter_item (gifter_user_id, wish_item_id)',
  'SELECT "uq_gifter_item already exists"'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- FK: credit_transactions → users (cascade on delete)
SET @fk_ct := (
  SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE
  WHERE table_schema = DATABASE()
    AND table_name = 'credit_transactions'
    AND constraint_name = 'fk_ct_user'
);
SET @sql2 := IF(@fk_ct = 0,
  'ALTER TABLE credit_transactions ADD CONSTRAINT fk_ct_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE',
  'SELECT "fk_ct_user already exists"'
);
PREPARE stmt2 FROM @sql2;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;
