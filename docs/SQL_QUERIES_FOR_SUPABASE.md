# SQL Queries to Run in Supabase Dashboard

## STEP 1: Check Current System State

**Copy and paste this into Supabase SQL Editor to see everything:**

```sql
-- ============================================
-- CURRENT SYSTEM STATE - COMPLETE OVERVIEW
-- ============================================

-- 1. Users Overview
SELECT
  '--- USERS OVERVIEW ---' as section,
  COUNT(*) as total_users,
  COUNT(CASE WHEN subscription_tier = 'free' THEN 1 END) as free_users,
  COUNT(CASE WHEN subscription_tier = 'plus' THEN 1 END) as plus_users,
  COUNT(CASE WHEN subscription_tier = 'pro' THEN 1 END) as pro_users
FROM public.profiles;

-- 2. Credit Distribution (Free Users)
SELECT
  '--- FREE USER CREDITS DISTRIBUTION ---' as section,
  credits,
  COUNT(*) as user_count
FROM public.profiles
WHERE subscription_tier = 'free'
GROUP BY credits
ORDER BY credits DESC;

-- 3. Credit Statistics
SELECT
  '--- CREDIT STATISTICS ---' as section,
  subscription_tier,
  COUNT(*) as users,
  MIN(credits) as min_credits,
  MAX(credits) as max_credits,
  ROUND(AVG(credits), 2) as avg_credits,
  SUM(credits) as total_credits
FROM public.profiles
GROUP BY subscription_tier
ORDER BY subscription_tier;

-- 4. Recent Credit Transactions (Last 20)
SELECT
  '--- RECENT CREDIT TRANSACTIONS ---' as section,
  ct.created_at,
  p.email,
  ct.transaction_type,
  ct.amount,
  ct.balance_after
FROM public.credit_transactions ct
JOIN public.profiles p ON p.id = ct.user_id
ORDER BY ct.created_at DESC
LIMIT 20;

-- 5. Daily Transaction Summary (Last 7 Days)
SELECT
  '--- DAILY TRANSACTION SUMMARY ---' as section,
  DATE(created_at) as date,
  transaction_type,
  COUNT(*) as count,
  SUM(amount) as total_amount
FROM public.credit_transactions
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at), transaction_type
ORDER BY date DESC, transaction_type;

-- 6. Check if pg_cron extension exists
SELECT
  '--- CRON EXTENSION STATUS ---' as section,
  CASE
    WHEN EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
    THEN 'pg_cron is INSTALLED ✓'
    ELSE 'pg_cron is NOT INSTALLED ✗'
  END as status;

-- 7. Check existing cron jobs (if pg_cron is installed)
SELECT
  '--- EXISTING CRON JOBS ---' as section,
  jobid,
  jobname,
  schedule,
  command,
  active
FROM cron.job
WHERE EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron');

-- 8. Sample User Data (First 10 Free Users)
SELECT
  '--- SAMPLE FREE USERS ---' as section,
  id,
  email,
  credits,
  credits_monthly,
  credits_daily,
  subscription_tier,
  created_at
FROM public.profiles
WHERE subscription_tier = 'free'
ORDER BY created_at DESC
LIMIT 10;

-- 9. Check if reset function exists
SELECT
  '--- RESET FUNCTION STATUS ---' as section,
  CASE
    WHEN EXISTS (
      SELECT 1 FROM pg_proc
      WHERE proname = 'reset_daily_credits'
    )
    THEN 'reset_daily_credits() function EXISTS ✓'
    ELSE 'reset_daily_credits() function DOES NOT EXIST ✗'
  END as status;

-- 10. Projects and Generations Summary
SELECT
  '--- PROJECT & GENERATION STATS ---' as section,
  (SELECT COUNT(*) FROM public.projects) as total_projects,
  (SELECT COUNT(*) FROM public.generations) as total_generations,
  (SELECT COUNT(*) FROM public.projects WHERE status = 'generated') as completed_projects,
  (SELECT ROUND(AVG(tokens_used), 0) FROM public.generations WHERE tokens_used > 0) as avg_tokens_per_generation;
```

---

## STEP 2: Set Up Daily Credit Reset

**After reviewing the current state, run this SQL to set up the daily reset:**

```sql
-- ============================================
-- DAILY CREDIT RESET SETUP
-- ============================================

-- Step 1: Enable pg_cron extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Step 2: Create the reset function
CREATE OR REPLACE FUNCTION public.reset_daily_credits()
RETURNS void AS $$
DECLARE
  v_reset_count INTEGER;
BEGIN
  -- Reset all free tier users to 5 credits
  UPDATE public.profiles
  SET credits = 5
  WHERE subscription_tier = 'free';

  GET DIAGNOSTICS v_reset_count = ROW_COUNT;

  -- Log to credit_transactions for audit trail
  INSERT INTO public.credit_transactions (user_id, amount, transaction_type, balance_after)
  SELECT
    id,
    0,  -- Amount 0 because it's a reset, not addition/deduction
    'daily_reset',
    5   -- Balance after reset
  FROM public.profiles
  WHERE subscription_tier = 'free';

  -- Log the reset event
  RAISE NOTICE 'Daily credit reset completed at %. Reset % free users to 5 credits.',
    NOW(),
    v_reset_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Schedule the cron job to run daily at midnight UTC
SELECT cron.schedule(
  'reset-daily-credits',           -- Job name
  '0 0 * * *',                     -- Schedule: Every day at midnight UTC (cron format)
  $$ SELECT public.reset_daily_credits() $$
);

-- Step 4: Verify the cron job was created
SELECT
  jobid,
  jobname,
  schedule,
  active,
  database
FROM cron.job
WHERE jobname = 'reset-daily-credits';
```

---

## STEP 3: Test the Reset (Optional but Recommended)

**Test that everything works before waiting for midnight:**

```sql
-- ============================================
-- TEST THE DAILY RESET
-- ============================================

-- Test 1: Manually set some users to 0 credits
UPDATE public.profiles
SET credits = 0
WHERE subscription_tier = 'free'
  AND id IN (
    SELECT id FROM public.profiles
    WHERE subscription_tier = 'free'
    LIMIT 3
  );

-- Test 2: Check they have 0 credits
SELECT email, credits, subscription_tier
FROM public.profiles
WHERE subscription_tier = 'free' AND credits = 0;

-- Test 3: Run the reset function manually
SELECT public.reset_daily_credits();

-- Test 4: Verify they now have 5 credits
SELECT email, credits, subscription_tier
FROM public.profiles
WHERE subscription_tier = 'free'
ORDER BY credits;

-- Test 5: Check the transaction log
SELECT
  created_at,
  transaction_type,
  amount,
  balance_after
FROM public.credit_transactions
WHERE transaction_type = 'daily_reset'
ORDER BY created_at DESC
LIMIT 10;
```

---

## STEP 4: Monitor the Cron Job

**Check if the cron job is running daily:**

```sql
-- ============================================
-- MONITOR DAILY RESET
-- ============================================

-- Check cron job execution history (last 10 runs)
SELECT
  jobid,
  runid,
  job_pid,
  database,
  username,
  command,
  status,
  return_message,
  start_time,
  end_time
FROM cron.job_run_details
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'reset-daily-credits')
ORDER BY start_time DESC
LIMIT 10;

-- Check recent daily_reset transactions (should see them after midnight UTC)
SELECT
  DATE(created_at) as reset_date,
  COUNT(*) as users_reset,
  MIN(created_at) as first_reset_time
FROM public.credit_transactions
WHERE transaction_type = 'daily_reset'
GROUP BY DATE(created_at)
ORDER BY reset_date DESC
LIMIT 7;

-- Check current free user credits distribution
SELECT
  credits,
  COUNT(*) as user_count
FROM public.profiles
WHERE subscription_tier = 'free'
GROUP BY credits
ORDER BY credits DESC;
```

---

## TROUBLESHOOTING

### If pg_cron is not available:

```sql
-- Check if pg_cron extension is available
SELECT * FROM pg_available_extensions WHERE name = 'pg_cron';

-- If not available, you'll need to use Supabase Edge Functions instead
-- See the Edge Function file: supabase/functions/reset-daily-credits/index.ts
```

### Delete cron job (if you need to recreate it):

```sql
-- Remove the cron job
SELECT cron.unschedule('reset-daily-credits');

-- Then re-run STEP 2 above
```

### Manually trigger reset right now (for testing):

```sql
-- Run the reset immediately (don't wait for midnight)
SELECT public.reset_daily_credits();
```

---

## IMPORTANT NOTES

1. **Timezone**: Cron runs at midnight UTC, not your local time
2. **First Run**: The cron will first run at the next midnight UTC after you set it up
3. **Testing**: Always test with the manual trigger first (STEP 3)
4. **Monitoring**: Check the job_run_details table daily for the first week to ensure it's working
5. **Supabase Limits**: Some Supabase plans may have pg_cron limitations - check your plan

---

## Quick Reference

**Midnight UTC in other timezones:**
- PST/PDT (US West): 4-5 PM previous day
- EST/EDT (US East): 7-8 PM previous day
- GMT/UTC: 12 AM (midnight)
- IST (India): 5:30 AM next day
- AEST (Australia): 10-11 AM next day
