# Webhook Testing Guide - Credit System

## ✅ What We Just Fixed

### Critical Issues Resolved:
1. **Webhook Idempotency** - Prevents duplicate credit grants if Stripe retries webhooks
2. **Webhook Logging** - Full audit trail of all webhook events for debugging
3. **Subscription Upgrade/Downgrade** - Proper pro-rated credit handling
4. **Better Error Handling** - Comprehensive logging and error tracking

---

## 🗄️ Database Changes Applied

### New Table: `webhook_logs`
```sql
- event_id (UNIQUE) - Stripe event ID for idempotency
- event_type - checkout.session.completed, subscription.updated, etc.
- status - success, failed, duplicate
- user_id - Who was affected
- credits_affected - How many credits changed
- error_message - If it failed, why
- metadata - Additional tracking data
- processed_at - When we processed it
```

### Updated Table: `credit_transactions`
```sql
- metadata (JSONB) - Now stores:
  - stripe_session_id
  - stripe_subscription_id
  - stripe_event_id
  - tier
```

---

## 🧪 How to Test Locally (Without ngrok)

Since ngrok has session limits, here's how to test using Stripe CLI directly:

### Step 1: Start Your Dev Server
```bash
npm run dev
# Server runs on http://localhost:3000
```

### Step 2: Forward Stripe Webhooks to Localhost
```bash
# In a new terminal
stripe listen --forward-to localhost:3000/api/stripe/webhook

# You'll see output like:
# Ready! Your webhook signing secret is whsec_xxx... (copy this!)
```

### Step 3: Update Environment Variable
```bash
# Add to .env.local (temporarily for testing)
STRIPE_WEBHOOK_SECRET=whsec_xxx...  # ← Use the secret from Step 2
```

### Step 4: Trigger Test Webhooks

#### Test 1: Duplicate Webhook Protection
```bash
# Trigger a checkout completion
stripe trigger checkout.session.completed

# Manually trigger the SAME event again (simulate retry)
# Get the event ID from logs, then:
stripe events resend evt_xxx...

# Expected result:
# First webhook: ✅ Credits granted
# Second webhook: ⚠️ Duplicate detected - skipped
```

#### Test 2: Subscription Upgrade
```bash
# Trigger subscription update (Plus → Pro)
stripe trigger customer.subscription.updated

# Check webhook_logs table to see:
# - Old tier vs new tier
# - Credit adjustment calculation
# - Pro-rated credits granted
```

#### Test 3: Subscription Cancellation
```bash
# Trigger subscription deletion
stripe trigger customer.subscription.deleted

# Expected result:
# - User downgraded to 'free'
# - Existing credits KEPT (generous policy)
# - credits_monthly set to 0
```

---

## 🔍 How to Verify It Worked

### Check Webhook Logs (Supabase Dashboard)
```sql
SELECT
  event_type,
  status,
  user_id,
  credits_affected,
  error_message,
  processed_at
FROM webhook_logs
ORDER BY processed_at DESC
LIMIT 10;
```

### Check Credit Transactions
```sql
SELECT
  transaction_type,
  amount,
  balance_after,
  metadata->>'stripe_event_id' as event_id,
  metadata->>'tier' as tier,
  created_at
FROM credit_transactions
WHERE transaction_type IN ('subscription', 'subscription_upgrade', 'subscription_downgrade')
ORDER BY created_at DESC;
```

### Check User Profile
```sql
SELECT
  id,
  email,
  credits,
  credits_monthly,
  subscription_tier,
  stripe_subscription_id
FROM profiles
WHERE email = 'your-test-email@example.com';
```

---

## 🎯 What to Look For

### ✅ Success Indicators:
- [ ] First webhook → Creates webhook_logs entry with status='success'
- [ ] Second webhook (same event_id) → Creates entry with status='duplicate'
- [ ] No duplicate credits granted
- [ ] credit_transactions has metadata with stripe_session_id
- [ ] User profile updated correctly (tier, credits, subscription_id)

### ❌ Failure Indicators:
- [ ] Duplicate webhooks grant credits twice (idempotency broken)
- [ ] webhook_logs has status='failed' with error_message
- [ ] credit_transactions missing metadata
- [ ] User profile not updated

---

## 🚀 Production Deployment Checklist

Before deploying to production:

### 1. Add Environment Variables to Vercel
```bash
# In Vercel Dashboard → Settings → Environment Variables
STRIPE_WEBHOOK_SECRET=whsec_prod_xxx  # ← PRODUCTION secret, not test!
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...  # ← For admin operations
```

### 2. Update Stripe Webhook URL
- Go to: https://dashboard.stripe.com/webhooks
- Click "Add endpoint"
- URL: `https://vibd.ai/api/stripe/webhook`
- Events to send:
  - `checkout.session.completed`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
- Copy the **Signing secret** → Use in Vercel env vars

### 3. Test in Production (Stripe Test Mode)
- Create a test payment using Stripe test cards
- Monitor webhook_logs table in Supabase
- Verify credits granted correctly
- Check for any errors in Vercel logs

### 4. Switch to Live Mode
- Only after successful test mode verification!
- Update webhook endpoint to use live API keys
- Monitor closely for first 24 hours

---

## 🛡️ What's Now Protected

### Idempotency (NEW ✅)
- Duplicate webhooks won't grant credits twice
- Each event_id tracked in webhook_logs
- Even if Stripe retries 100 times, credits granted only once

### Subscription Changes (IMPROVED ✅)
- Upgrade: Pro-rated credit adjustment
- Downgrade: Graceful credit handling
- Cancel: Keep existing credits (user-friendly)

### Monitoring (NEW ✅)
- Every webhook logged to database
- Easy debugging: See all events in one table
- Filter by status: success, failed, duplicate
- Track credits_affected per event

### Error Handling (IMPROVED ✅)
- Failures logged with full error messages
- Metadata stored for debugging
- No silent failures

---

## 📊 What's Still TODO (Future Improvements)

### High Priority (This Week):
1. **Generation Session Tracking** - Prevent credit loss on browser crash
2. **Auto-refund Cron Job** - Refund credits if generation times out
3. **Better Check-Then-Deduct UX** - Show "insufficient credits" instead of generic error

### Medium Priority (Next Week):
1. **Webhook Sync Button** - Manual "Sync with Stripe" for missed webhooks
2. **Admin Dashboard** - View webhook logs, credit transactions, fix issues
3. **Daily Reset for Paid Users** - Currently only resets free tier

### Low Priority (Nice to Have):
1. **Credit Rollover** - Let unused monthly credits carry over
2. **Usage Analytics** - Track generation patterns, optimize pricing
3. **Webhook Retry Logic** - Client-side webhook verification

---

## 🎉 Summary

**What Changed:**
- ✅ Webhook idempotency prevents double credit grants
- ✅ Full webhook audit trail for debugging
- ✅ Subscription upgrade/downgrade properly handled
- ✅ Better error logging and tracking

**How to Test:**
1. Use Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe/webhook`
2. Trigger events: `stripe trigger checkout.session.completed`
3. Check `webhook_logs` table for results
4. Verify no duplicate credits granted

**Ready for Production:**
- ⏳ After local testing passes
- ⏳ After adding env vars to Vercel
- ⏳ After updating Stripe webhook URL
- ⏳ After test payment in production (test mode)

**Confidence Level:** 🟢 High - Critical edge cases now handled!
