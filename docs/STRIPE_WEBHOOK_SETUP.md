# Stripe Webhook Setup - Step-by-Step Guide

## 🎯 Goal
Create a webhook endpoint in Stripe Dashboard that sends events to your production app.

---

## 📋 Pre-Flight Checklist

Before creating the webhook, verify:

### 1. Your Production URL is Live
```bash
# Test that your API route is accessible
curl https://vibd.ai/api/stripe/webhook
# Expected: 400 (signature verification failed) - This is GOOD!
# It means the endpoint exists but rejects unsigned requests
```

### 2. Environment Variables are Set in Vercel
Go to: https://vercel.com/your-project/settings/environment-variables

**Required Variables:**
- `STRIPE_SECRET_KEY` = `sk_live_...` or `sk_test_...`
- `SUPABASE_SERVICE_ROLE_KEY` = `eyJhbGci...`
- `NEXT_PUBLIC_SUPABASE_URL` = `https://gzieyoqkicsmqgbcrcot.supabase.co`

**NOT YET SET (we'll get this after creating webhook):**
- `STRIPE_WEBHOOK_SECRET` = `whsec_...`

---

## 🔧 Step-by-Step: Create Webhook in Stripe

### Step 1: Open Stripe Dashboard
**URL for TEST mode:** https://dashboard.stripe.com/test/webhooks
**URL for LIVE mode:** https://dashboard.stripe.com/webhooks

> ⚠️ **IMPORTANT**: Use TEST mode first to verify everything works!

---

### Step 2: Click "Add endpoint" Button
Location: Top right corner of the page

---

### Step 3: Configure Endpoint Settings

#### **Endpoint URL** (CRITICAL - Must be exact!)
```
https://vibd.ai/api/stripe/webhook
```

**Double-check:**
- ✅ Starts with `https://` (not http://)
- ✅ Your actual domain (not `localhost`)
- ✅ Path is `/api/stripe/webhook` (exactly)
- ✅ No trailing slash
- ❌ NOT `https://vibd.ai/stripe/webhook` (missing `/api`)
- ❌ NOT `https://vibd.ai/api/stripe/webhook/` (trailing slash)

---

### Step 4: Select Events to Listen For

**Click "Select events"**, then choose:

#### **Required Events** (Must select all 3):
- [ ] `checkout.session.completed` - When payment succeeds
- [ ] `customer.subscription.updated` - When user upgrades/downgrades
- [ ] `customer.subscription.deleted` - When user cancels

**How to find them:**
1. Use search box: Type "checkout"
2. Check `checkout.session.completed`
3. Search "subscription"
4. Check `customer.subscription.updated`
5. Check `customer.subscription.deleted`

---

### Step 5: API Version (Optional)
**Recommended:** Leave as "Your account default"
- This uses your Stripe account's API version
- Prevents version mismatch issues

**If you want to specify:**
- Use: `2025-10-29` (matches your code)

---

### Step 6: Description (Optional but Recommended)
```
VIBD Production - Credit System Webhooks
```

---

### Step 7: Click "Add endpoint"
Stripe will create the webhook and show you the details.

---

## 🔑 Step 8: Copy the Signing Secret (CRITICAL!)

After creating the webhook, you'll see:

```
Signing secret
whsec_xxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**What to do:**
1. Click the "Reveal" button (if hidden)
2. Click "Copy" button (or select all and Ctrl+C)
3. **Save it somewhere safe** - You'll need it next!

> ⚠️ **NEVER commit this to git!**
> ⚠️ **This is like a password - keep it secret!**

---

## 🚀 Step 9: Add Signing Secret to Vercel

### Option A: Via Vercel Dashboard (Recommended)
1. Go to: https://vercel.com/your-project/settings/environment-variables
2. Click "Add New" (top right)
3. Fill in:
   - **Name**: `STRIPE_WEBHOOK_SECRET`
   - **Value**: `whsec_xxxxxxxxxxxxxxxxxxxxxxxxxxxxx` (paste the secret)
   - **Environment**: Select `Production` (and `Preview` if you want)
4. Click "Save"

### Option B: Via Vercel CLI
```bash
vercel env add STRIPE_WEBHOOK_SECRET production
# Paste the secret when prompted
```

---

## 🔄 Step 10: Redeploy Your App

**Why?** New environment variables only take effect after redeployment.

### Option A: Via Vercel Dashboard
1. Go to: https://vercel.com/your-project/deployments
2. Click on the latest deployment
3. Click "..." menu (top right)
4. Select "Redeploy"
5. Check "Use existing Build Cache" (faster)
6. Click "Redeploy"

### Option B: Push to Git
```bash
git commit --allow-empty -m "chore: redeploy for webhook secret"
git push origin main
```

Wait 2-3 minutes for deployment to complete.

---

## ✅ Step 11: Test the Webhook

### Test 1: Send a Test Event from Stripe Dashboard

1. In Stripe Dashboard, go to your webhook
2. Click the "Send test webhook" button
3. Select event: `checkout.session.completed`
4. Click "Send test webhook"

**Expected Result:**
- Status: `200 OK` or `400` (both are fine for testing)
- If `400`: Means signature verified but metadata missing (expected for test events)
- Check Vercel logs to see: `[Webhook] Received: checkout.session.completed`

### Test 2: Make a Real Test Payment

**Use Stripe Test Cards:**
- Card: `4242 4242 4242 4242`
- Expiry: Any future date (e.g., `12/34`)
- CVC: Any 3 digits (e.g., `123`)
- ZIP: Any 5 digits (e.g., `12345`)

**Steps:**
1. Go to your pricing page: `https://vibd.ai/pricing`
2. Click "Upgrade to Plus" ($20/month)
3. Use test card above
4. Complete payment
5. Check if credits appear in your account

---

## 🔍 Step 12: Verify Everything Worked

### Check 1: Webhook Logs in Stripe
1. Go to: https://dashboard.stripe.com/test/webhooks
2. Click your webhook endpoint
3. Click "Events" tab
4. You should see recent events with status `200 OK`

### Check 2: Webhook Logs in Supabase
```sql
-- Run in Supabase SQL Editor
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

**Expected Result:**
- 1 row with `status = 'success'`
- `credits_affected = 50` (for Plus) or `100` (for Pro)
- No `error_message`

### Check 3: User Credits
```sql
-- Check your test user's credits
SELECT
  email,
  credits,
  credits_monthly,
  subscription_tier,
  stripe_subscription_id
FROM profiles
WHERE email = 'your-test-email@example.com';
```

**Expected Result:**
- `credits = 50` (Plus) or `100` (Pro)
- `subscription_tier = 'plus'` or `'pro'`
- `stripe_subscription_id` is not null

---

## 🚨 Troubleshooting

### Problem: "Webhook signature verification failed"
**Cause:** Wrong `STRIPE_WEBHOOK_SECRET` in Vercel

**Fix:**
1. Go to Stripe webhook settings
2. Click "Reveal" on signing secret
3. Copy it exactly (including `whsec_` prefix)
4. Update in Vercel environment variables
5. Redeploy

---

### Problem: "Missing metadata in session"
**Cause:** Test event from Stripe Dashboard doesn't have required metadata

**Fix:** This is EXPECTED for test events. Use a real test payment instead.

**Why?** The Stripe Dashboard test event doesn't include:
- `metadata.supabase_user_id`
- `metadata.tier`

These are only added when you create the checkout session via your app.

---

### Problem: Credits not appearing
**Causes:**
1. Webhook not received (check Stripe webhook logs)
2. Webhook failed (check `webhook_logs` table for errors)
3. Wrong user ID in metadata

**Debug:**
```sql
-- Check webhook_logs for errors
SELECT * FROM webhook_logs
WHERE status = 'failed'
ORDER BY processed_at DESC
LIMIT 5;

-- Check if webhook even arrived
SELECT * FROM webhook_logs
WHERE event_type = 'checkout.session.completed'
ORDER BY processed_at DESC
LIMIT 5;
```

---

### Problem: Duplicate credits granted
**Should NOT happen** (we have idempotency protection!)

**If it does:**
1. Check `webhook_logs` - should see `status = 'duplicate'` for second event
2. If not, idempotency is broken - contact me immediately!

---

## 📝 Configuration Summary

**After setup, you should have:**

### Stripe Dashboard:
- ✅ Webhook endpoint: `https://vibd.ai/api/stripe/webhook`
- ✅ Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
- ✅ Status: Enabled

### Vercel Environment Variables:
- ✅ `STRIPE_SECRET_KEY` (sk_test_... or sk_live_...)
- ✅ `STRIPE_WEBHOOK_SECRET` (whsec_...)
- ✅ `SUPABASE_SERVICE_ROLE_KEY` (eyJhbGci...)

### Database Tables:
- ✅ `webhook_logs` - Tracking all webhook events
- ✅ `credit_transactions.metadata` - Storing Stripe references

---

## 🔄 Moving from TEST to LIVE Mode

**When you're ready for production:**

1. **Create new webhook in LIVE mode:**
   - Go to: https://dashboard.stripe.com/webhooks (no `/test/`)
   - Repeat all steps above
   - Use same URL: `https://vibd.ai/api/stripe/webhook`

2. **Get the NEW signing secret**
   - LIVE mode has a different secret!
   - Copy it from the LIVE webhook settings

3. **Update Vercel environment variables:**
   - Change `STRIPE_SECRET_KEY` from `sk_test_...` to `sk_live_...`
   - Change `STRIPE_WEBHOOK_SECRET` from test to live secret
   - Redeploy

4. **Test with a REAL payment:**
   - Use a real card (or a new test card in live mode)
   - Verify credits granted correctly
   - Monitor closely for first 24 hours

---

## ✅ Final Checklist

Before considering this DONE:

- [ ] Webhook endpoint created in Stripe (TEST mode)
- [ ] All 3 events selected
- [ ] Signing secret copied and saved
- [ ] `STRIPE_WEBHOOK_SECRET` added to Vercel
- [ ] App redeployed
- [ ] Test payment completed successfully
- [ ] Credits appeared in user account
- [ ] `webhook_logs` shows successful event
- [ ] No errors in Vercel logs
- [ ] Duplicate webhook test (manual retry) shows `status='duplicate'`

---

## 🎉 Success Criteria

**You know it's working when:**

1. ✅ User pays $20 → Gets 50 credits
2. ✅ User pays $40 → Gets 100 credits
3. ✅ Stripe retries webhook → No duplicate credits
4. ✅ User upgrades → Pro-rated credits adjustment
5. ✅ User cancels → Credits retained, no new monthly allocation
6. ✅ All events logged in `webhook_logs` table
7. ✅ Zero errors in Vercel logs

---

**Need help?** Ping me at any step and I'll help debug! 🚀
