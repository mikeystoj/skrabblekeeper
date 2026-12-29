-- Close games and user_settings to the public (anon) key, which is visible in the website's code.
-- Both held license keys that anyone could read. The site now goes through /api/pro/*, which
-- checks the license and uses the service role key.
-- Run this AFTER that code is live, otherwise Pro settings and history stop working.
-- It removes access rules only: no games or settings are deleted.
DO $$
DECLARE rule record;
BEGIN
  FOR rule IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public' AND tablename IN ('games', 'user_settings')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', rule.policyname, rule.tablename);
  END LOOP;
END $$;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
