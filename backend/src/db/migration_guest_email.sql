-- Add email to plan_guests
ALTER TABLE plan_guests
  ADD COLUMN email VARCHAR(200) DEFAULT NULL AFTER phone;
