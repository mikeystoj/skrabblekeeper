-- Close the stats tables to the public (anon) key, which let anyone read and change them.
-- The site now goes through /api/stats and the weekly cron, which use the service role key.
-- Run this AFTER that code is live, otherwise game counts stop updating.
-- It removes access rules only: no stats are deleted.
DO $$
DECLARE rule record;
BEGIN
  FOR rule IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public' AND tablename IN ('global_stats', 'daily_stats', 'weekly_stats')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', rule.policyname, rule.tablename);
  END LOOP;
END $$;
ALTER TABLE global_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_stats ENABLE ROW LEVEL SECURITY;
