-- Add culture_style column to event_plans
ALTER TABLE event_plans
  ADD COLUMN culture_style VARCHAR(200) DEFAULT NULL AFTER event_name;
