# Browser Crash Recovery - Testing Guide

## ✅ What Was Implemented

### 1. Database Changes (Migration 20251119000001)
- Added `generation_id` to `credit_transactions` table
- Added `generation_started_at`, `generation_completed_at`, `generation_status` to `chat_messages` table
- Created `refund_stuck_generations()` function

### 2. Frontend Changes (app/(dashboard)/project/[id]/page.tsx)
- Marks generation as `'in_progress'` when starting
- Links credit transaction to generation via `generation_id`
- Marks as `'completed'` on success
- Marks as `'failed'` on error

### 3. Auto-Refund Cron Job (Edge Function)
- Runs every 5 minutes
- Finds generations stuck for >5 minutes
- Auto-refunds credits
- Marks generation as `'failed'`

---

## 🧪 How to Test

### Test 1: Normal Generation (Should NOT Refund)

```sql
-- 1. Start a generation normally
-- 2. Let it complete successfully
-- 3. Check the chat_messages table:

SELECT
  id,
  generation_status,
  generation_started_at,
  generation_completed_at,
  EXTRACT(EPOCH FROM (generation_completed_at - generation_started_at)) as duration_seconds
FROM chat_messages
WHERE generation_status = 'completed'
ORDER BY created_at DESC
LIMIT 5;

-- Expected: generation_status = 'completed', duration < 60 seconds
```

### Test 2: Browser Crash Simulation (Should Auto-Refund)

```sql
-- 1. Start a generation
-- 2. After deduction, close browser tab immediately (simulate crash)
-- 3. Wait 6 minutes
-- 4. Manually trigger auto-refund:

SELECT * FROM refund_stuck_generations();

-- Expected output:
-- refunded_count: 1
-- total_credits_refunded: 1

-- 5. Verify credit was refunded:

SELECT
  transaction_type,
  amount,
  balance_after,
  metadata,
  created_at
FROM credit_transactions
WHERE user_id = 'YOUR_USER_ID'
ORDER BY created_at DESC
LIMIT 5;

-- Expected:
-- Row 1: transaction_type='auto_refund_crash', amount=1
-- Row 2: transaction_type='generation', amount=-1
-- metadata should contain: {"auto_refunded": true, "reason": "browser_crash_timeout"}
```

### Test 3: Find All Stuck Generations

```sql
-- Check if any generations are currently stuck:

SELECT
  cm.id,
  cm.user_id,
  cm.generation_status,
  cm.generation_started_at,
  EXTRACT(EPOCH FROM (NOW() - cm.generation_started_at)) / 60 as minutes_stuck,
  ct.amount as credits_deducted
FROM chat_messages cm
INNER JOIN credit_transactions ct ON ct.generation_id = cm.id
WHERE cm.generation_status = 'in_progress'
AND cm.generation_started_at < NOW() - INTERVAL '5 minutes'
ORDER BY cm.generation_started_at ASC;

-- Expected: Empty (no stuck generations after auto-refund runs)
```

---

## 🔍 Manual Testing Steps

### Scenario 1: Normal Flow
1. Go to project page
2. Submit prompt: "Create a simple todo app"
3. Credit deducted: 55 → 54
4. Generation completes successfully
5. Check database:
   - `generation_status` = 'completed' ✅
   - Credit balance: 54 ✅
   - No auto-refund ✅

### Scenario 2: Browser Crash
1. Go to project page
2. Submit prompt: "Create a calculator"
3. Credit deducted: 54 → 53
4. **IMMEDIATELY close browser tab** (before generation finishes)
5. Wait 6 minutes
6. Run SQL: `SELECT * FROM refund_stuck_generations();`
7. Check database:
   - `generation_status` = 'failed' ✅
   - Credit refunded: 53 → 54 ✅
   - Transaction metadata: `{"auto_refunded": true}` ✅

### Scenario 3: Network Timeout
1. Go to project page
2. Submit prompt: "Create a dashboard"
3. Credit deducted: 54 → 53
4. Kill network connection (turn off WiFi)
5. Generation fails with network error
6. Check database:
   - `generation_status` = 'failed' ✅
   - Credit refunded immediately (via catch block): 53 → 54 ✅
   - No auto-refund needed ✅

---

## 📊 Monitoring Queries

### Check Auto-Refund History
```sql
SELECT
  user_id,
  transaction_type,
  amount,
  balance_after,
  metadata,
  created_at
FROM credit_transactions
WHERE transaction_type = 'auto_refund_crash'
ORDER BY created_at DESC
LIMIT 20;
```

### Count Crashes by User
```sql
SELECT
  user_id,
  COUNT(*) as crash_count,
  SUM(amount) as total_refunded
FROM credit_transactions
WHERE transaction_type = 'auto_refund_crash'
GROUP BY user_id
ORDER BY crash_count DESC;
```

---

## ⚙️ Cron Setup (Production)

To enable automatic refunds every 5 minutes:

### Option 1: Supabase Dashboard
1. Go to Edge Functions → Cron
2. Create cron job:
   - Function: `auto-refund-crashed-generations`
   - Schedule: `*/5 * * * *` (every 5 minutes)

### Option 2: pg_cron (SQL)
```sql
SELECT cron.schedule(
  'auto-refund-crashed-generations',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url:='https://gzieyoqkicsmqgbcrcot.supabase.co/functions/v1/auto-refund-crashed-generations',
    headers:='{"Authorization": "Bearer YOUR_ANON_KEY"}'::jsonb
  )
  $$
);
```

---

## ✅ Success Criteria

**System is working correctly if:**

1. ✅ Normal generations complete with status='completed'
2. ✅ Browser crashes result in status='failed' + auto-refund after 5 min
3. ✅ Network errors trigger immediate refund (via catch block)
4. ✅ Credits never lost permanently
5. ✅ No duplicate refunds (idempotency protection)
6. ✅ Cron job runs every 5 minutes without errors

---

## 🚨 Edge Cases to Watch

- **Multiple crashes by same user**: Should refund each one separately ✅
- **User closes browser at exact moment of completion**: Race condition - might get both success + refund. Add check in refund function to prevent this.
- **Cron job misses a run**: Next run will catch all stuck generations ✅
- **Database lock timeout**: Unlikely with `FOR UPDATE`, but log if happens ✅
