# Step 1: Database Setup - COMPLETE ✅

## What Was Done

### 1. Created Migration File
**File**: `supabase/migrations/008_credit_system.sql`

**Changes Made**:
- Extended `profiles` table with 6 new columns:
  - `credits_monthly` - Base monthly credit allocation
  - `credits_daily` - Daily bonus credits (5 for free tier)
  - `credits_rollover` - Rolled over credits from previous period
  - `subscription_tier` - User's plan (free/pro/team)
  - `stripe_customer_id` - Stripe customer reference
  - `stripe_subscription_id` - Stripe subscription reference

- Created `credit_transactions` table for audit trail:
  - Tracks every credit addition/deduction
  - Includes user_id, amount, type, balance_after, timestamp
  - RLS enabled (users can only see their own transactions)

- Created 2 PostgreSQL functions:
  - `deduct_credits(user_id, amount, type)` - Safely deduct credits with row locking
  - `add_credits(user_id, amount, type)` - Add credits (purchases, renewals)

- Set default values for existing users:
  - 30 total credits (5 daily credits for free tier)
  - subscription_tier = 'free'

### 2. Updated TypeScript Types
**File**: `app/lib/supabase.ts`

**Changes Made**:
- Added 6 new fields to `profiles` Row/Insert/Update types
- Added complete `credit_transactions` table types
- All changes are backwards compatible (fields are nullable)

## Lines of Code
- Migration SQL: **~135 lines**
- TypeScript types: **~75 lines** (additions)
- **Total: ~210 lines**

## Impact on Existing Functionality
- ✅ **ZERO breaking changes**
- ✅ All existing code continues to work
- ✅ New columns are nullable and have defaults
- ✅ No changes to existing queries needed
- ✅ Dev server compiles successfully

## What You Need to Do

### 1. Apply Migration to Supabase
Go to your Supabase dashboard and run the migration:

1. Open https://supabase.com/dashboard
2. Select your project (gzieyoqkicsmqgbcrcot)
3. Go to "SQL Editor"
4. Click "New Query"
5. Copy the contents of `supabase/migrations/008_credit_system.sql`
6. Paste and click "Run"

### 2. Verify Migration Success
Check that:
- ✅ `profiles` table now has 6 new columns
- ✅ `credit_transactions` table exists
- ✅ Functions `deduct_credits` and `add_credits` exist
- ✅ Your existing user profile now shows `credits: 30` and `subscription_tier: 'free'`

### 3. Test Credit Functions (Optional)
You can test the credit functions in Supabase SQL Editor:

```sql
-- Test deduct credits
SELECT * FROM deduct_credits(
  'your-user-id-here'::uuid,
  5,
  'test_generation'
);

-- Test add credits
SELECT * FROM add_credits(
  'your-user-id-here'::uuid,
  10,
  'test_purchase'
);

-- View your credit transactions
SELECT * FROM credit_transactions
WHERE user_id = 'your-user-id-here'::uuid
ORDER BY created_at DESC;
```

## Next Steps (After Confirmation)
Once you confirm Step 1 is working:
- **Step 2**: Add simple credit balance display in dashboard header
- **Step 3**: Integrate credit deduction into V3 generation
- **Step 4**: Add basic Stripe subscription setup
- **Step 5**: Create simple pricing page

---

**Status**: ✅ Complete and ready for testing
**Breaking Changes**: None
**Compilation**: ✅ Success
