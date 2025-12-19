-- =====================================================
-- Daily Credit Reset Cron Job Setup
-- =====================================================
-- Run this SQL in Supabase SQL Editor after deploying the Edge Function
--
-- Prerequisites:
-- 1. Edge Function 'reset-daily-credits' must be deployed
-- 2. pg_cron extension must be enabled (already enabled in Supabase)
--
-- How to run:
-- 1. Go to: Supabase Dashboard → SQL Editor
-- 2. Copy and paste this entire file
-- 3. Click "Run"
--
-- =====================================================

-- Step 1: Enable pg_cron extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Step 2: Schedule the daily credit reset job
-- Runs every day at midnight UTC (00:00)
SELECT cron.schedule(
  'reset-daily-credits-job',           -- Job name
  '0 0 * * *',                          -- Cron schedule: midnight UTC daily
  $$
    SELECT net.http_post(
      url:='https://gzieyoqkicsmqgbcrcot.supabase.co/functions/v1/reset-daily-credits',
      headers:='{"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd6aWV5b3FraWNzbXFnYmNyY290Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgzNjA5MjMsImV4cCI6MjA3MzkzNjkyM30.-h-2TSSYpc2OAHigDax_CQTvwlbKvaZpZA4EpL8Yk6s", "Content-Type": "application/json"}'::jsonb,
      body:='{}'::jsonb
    )
  $$
);

-- Step 3: Verify the cron job was created
SELECT * FROM cron.job WHERE jobname = 'reset-daily-credits-job';

-- Expected output:
-- jobid | schedule  | command                              | nodename  | nodeport | database | username | active | jobname
-- ------+-----------+-------------------------------------+-----------+----------+----------+----------+--------+------------------------
-- 1     | 0 0 * * * | SELECT net.http_post(...)            | localhost | 5432     | postgres | postgres | t      | reset-daily-credits-job

-- =====================================================
-- OPTIONAL: Manual Testing (Don't wait 24 hours!)
-- =====================================================
-- Test the Edge Function manually to verify it works:

-- Run this to test immediately:
SELECT net.http_post(
  url:='https://gzieyoqkicsmqgbcrcot.supabase.co/functions/v1/reset-daily-credits',
  headers:='{"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd6aWV5b3FraWNzbXFnYmNyY290Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgzNjA5MjMsImV4cCI6MjA3MzkzNjkyM30.-h-2TSSYpc2OAHigDax_CQTvwlbKvaZpZA4EpL8Yk6s", "Content-Type": "application/json"}'::jsonb,
  body:='{}'::jsonb
);

-- Expected response:
-- {
--   "success": true,
--   "message": "Reset N users to 5 credits",
--   "timestamp": "2025-01-18T..."
-- }

-- =====================================================
-- Troubleshooting
-- =====================================================

-- View all cron jobs:
SELECT * FROM cron.job;

-- View cron job run history:
SELECT * FROM cron.job_run_details
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'reset-daily-credits-job')
ORDER BY start_time DESC
LIMIT 10;

-- Delete the cron job (if you need to recreate it):
SELECT cron.unschedule('reset-daily-credits-job');

-- =====================================================
-- Notes
-- =====================================================
--
-- Cron Schedule Explanation:
-- '0 0 * * *' means:
--   Minute: 0 (at the top of the hour)
--   Hour: 0 (midnight)
--   Day of month: * (every day)
--   Month: * (every month)
--   Day of week: * (every day of the week)
--
-- So it runs at 00:00 UTC every single day.
--
-- Free tier users will get their credits reset to 5 daily.
-- Plus/Pro users are not affected (they have monthly credits).
-- =====================================================
