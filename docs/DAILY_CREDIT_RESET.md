# Daily Credit Reset System

## Overview

Free tier users get **5 credits that reset daily at midnight UTC**. This document explains how the daily reset works.

## How It Works

### Credit Reset Logic

**Free Plan:**
- Starting credits: **5** (on signup)
- Daily reset: **Reset TO 5 credits** (not add, but set to 5)
- Reset time: **Midnight UTC**
- No accumulation (unused credits don't carry over)

**Example:**
```
Day 1: User signs up → 5 credits
       Uses 2 generations → 3 credits left

Day 2 (midnight UTC): Reset TO 5 credits (3 unused lost)
       Uses 0 generations → 5 credits remain

Day 3 (midnight UTC): Reset TO 5 credits (still 5, doesn't accumulate)
```

## Implementation

### Option 1: Supabase Edge Function Cron (Recommended)

**Deploy the Edge Function:**
```bash
npx supabase functions deploy reset-daily-credits
```

**Set up cron in Supabase Dashboard:**
1. Go to: Dashboard > Edge Functions > Cron Jobs
2. Create new cron job:
   - Function: `reset-daily-credits`
   - Schedule: `0 0 * * *` (midnight UTC daily)
   - Enabled: Yes

**Or set up via SQL:**
```sql
SELECT cron.schedule(
  'reset-daily-credits',
  '0 0 * * *',  -- Every day at midnight UTC
  $$
    SELECT net.http_post(
      url:='https://YOUR_PROJECT.supabase.co/functions/v1/reset-daily-credits',
      headers:='{"Authorization": "Bearer YOUR_ANON_KEY"}'::jsonb
    )
  $$
);
```

### Option 2: PostgreSQL Function with pg_cron

**Create the reset function:**
```sql
-- Add to new migration file
CREATE OR REPLACE FUNCTION public.reset_daily_credits()
RETURNS void AS $$
BEGIN
  -- Reset all free tier users to 5 credits
  UPDATE public.profiles
  SET credits = 5
  WHERE subscription_tier = 'free';

  -- Optional: Log to credit_transactions
  INSERT INTO public.credit_transactions (user_id, amount, transaction_type, balance_after)
  SELECT
    id,
    0,  -- Informational only
    'daily_reset',
    5
  FROM public.profiles
  WHERE subscription_tier = 'free';

  RAISE NOTICE 'Daily credit reset completed at %', NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Schedule with pg_cron:**
```sql
-- Enable pg_cron extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily reset at midnight UTC
SELECT cron.schedule(
  'reset-daily-credits',
  '0 0 * * *',
  $$ SELECT public.reset_daily_credits() $$
);
```

**Verify cron job:**
```sql
-- List all cron jobs
SELECT * FROM cron.job;

-- View cron job history
SELECT * FROM cron.job_run_details
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'reset-daily-credits')
ORDER BY start_time DESC
LIMIT 10;
```

## Testing

### Test Edge Function Manually

```bash
# Call the function directly
curl -X POST https://YOUR_PROJECT.supabase.co/functions/v1/reset-daily-credits \
  -H "Authorization: Bearer YOUR_ANON_KEY"

# Expected response:
{
  "success": true,
  "message": "Reset X users to 5 credits",
  "timestamp": "2025-01-16T00:00:00.000Z"
}
```

### Test PostgreSQL Function Manually

```sql
-- Run the reset function manually
SELECT public.reset_daily_credits();

-- Check results
SELECT id, email, credits, subscription_tier
FROM public.profiles
WHERE subscription_tier = 'free'
LIMIT 10;
```

### Test with Sample Data

```sql
-- Create test user with 0 credits
UPDATE public.profiles
SET credits = 0
WHERE subscription_tier = 'free'
LIMIT 1;

-- Run reset
SELECT public.reset_daily_credits();

-- Verify reset to 5
SELECT credits FROM public.profiles WHERE subscription_tier = 'free' LIMIT 1;
-- Should return: 5
```

## Monitoring

### Check Last Reset Time

```sql
-- View recent daily reset transactions
SELECT
  COUNT(*) as users_reset,
  DATE(created_at) as reset_date
FROM public.credit_transactions
WHERE transaction_type = 'daily_reset'
GROUP BY DATE(created_at)
ORDER BY reset_date DESC
LIMIT 7;
```

### View Cron Job Logs

```sql
-- PostgreSQL cron logs
SELECT
  jobname,
  start_time,
  end_time,
  status,
  return_message
FROM cron.job_run_details
WHERE jobname = 'reset-daily-credits'
ORDER BY start_time DESC
LIMIT 10;
```

### Edge Function Logs

```bash
# View Edge Function logs
npx supabase functions logs reset-daily-credits

# Or in Supabase Dashboard:
# Edge Functions > reset-daily-credits > Logs
```

## Troubleshooting

### Cron Job Not Running

**Check if pg_cron is enabled:**
```sql
SELECT * FROM pg_extension WHERE extname = 'pg_cron';
```

**Check cron job exists:**
```sql
SELECT * FROM cron.job WHERE jobname = 'reset-daily-credits';
```

**Check for errors:**
```sql
SELECT * FROM cron.job_run_details
WHERE jobname = 'reset-daily-credits'
  AND status = 'failed'
ORDER BY start_time DESC;
```

### Edge Function Not Executing

1. Check function is deployed:
   ```bash
   npx supabase functions list
   ```

2. Check cron schedule in Dashboard

3. Verify environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

4. Test function manually (see Testing section)

### Users Not Getting Reset

**Check user subscription tiers:**
```sql
SELECT subscription_tier, COUNT(*)
FROM public.profiles
GROUP BY subscription_tier;
```

**Manually reset specific user:**
```sql
UPDATE public.profiles
SET credits = 5
WHERE id = 'USER_UUID' AND subscription_tier = 'free';
```

## Important Notes

1. **Timezone:** All resets happen at midnight UTC, regardless of user timezone
2. **No Rollover:** Unused credits do NOT carry over to next day
3. **Free Tier Only:** Paid plans (Plus/Pro) use monthly credits, not daily reset
4. **Immediate Effect:** New signups get 5 credits immediately (no waiting for midnight)

## Future Enhancements

- [ ] Add email notification when credits reset
- [ ] Allow users to purchase one-time credit packs
- [ ] Add streak bonuses (extra credits for consecutive daily usage)
- [ ] Implement timezone-based resets (midnight in user's local time)
- [ ] Add weekend bonus credits (e.g., 10 credits on weekends)
