-- The Daily Challenge saves every answer as it is given (17 Dec 2026), so an
-- attempt that is quit carries on where it stopped instead of starting over.
-- A row is made at Start with total = 0 and gets its total when finished.
-- Applied at build time by scripts/migrate.ts. Safe to re-run.
DO $$
BEGIN
  IF to_regclass('public.daily_challenge') IS NULL THEN RETURN; END IF;
  ALTER TABLE daily_challenge ADD COLUMN IF NOT EXISTS answered integer NOT NULL DEFAULT 0;
END
$$;
