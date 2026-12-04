BEGIN;
SET LOCAL lock_timeout='4s';
ALTER TABLE tracked_items
  ADD COLUMN IF NOT EXISTS repair_estimated numeric(12,2),
  ADD COLUMN IF NOT EXISTS fee_estimated numeric(12,2);
COMMIT;
