-- Add cost and due_date editability to plan_tasks
ALTER TABLE plan_tasks
  ADD COLUMN cost INT DEFAULT NULL AFTER is_done;
