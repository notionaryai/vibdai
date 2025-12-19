-- Fix build_jobs RLS policies to allow service role to insert jobs
-- This is needed for orchestrate-app-v2 which creates jobs on behalf of users

-- Add policy to allow service role to insert build jobs
CREATE POLICY "Service role can insert build jobs" ON public.build_jobs
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Add comment for documentation
COMMENT ON POLICY "Service role can insert build jobs" ON public.build_jobs IS
  'Allows Edge Functions using service role key to create jobs on behalf of users';
