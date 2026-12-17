-- My tree, one per account, so it follows the player to a new phone. The
-- state is the small object in src/lib/game/tree.ts.
-- Applied at build time by scripts/migrate.ts. Safe to re-run.
DO $$
BEGIN
  IF to_regclass('public.users') IS NULL THEN RETURN; END IF;
  CREATE TABLE IF NOT EXISTS trees (
    user_id    uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    state      jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  );
END
$$;
