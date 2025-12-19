# 🔧 Webhook Debugging Checklist

## Current Issue: Webhook Not Granting Credits

**Symptom**: Users can subscribe via Stripe, but credits are not automatically granted.

**Evidence**:
- ✅ Stripe customer ID is created
- ❌ `subscription_tier` stays "free"
- ❌ `credits_monthly` stays 0
- ❌ `stripe_subscription_id` is null

---

## 🔍 Step-by-Step Debugging

### **Step 1: Verify Environment Variables in Vercel**

**Go to**: [Vercel Dashboard → vibdai → Settings → Environment Variables](https://vercel.com/dashboard)

**Check these exist**:

```
✅ STRIPE_WEBHOOK_SECRET
   Value should start with: whsec_

✅ SUPABASE_SERVICE_ROLE_KEY
   Value should start with: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9

✅ Both should be set for ALL environments:
   - Production ✅
   - Preview ✅
   - Development ✅
```

**If missing**: Add them NOW, then continue to Step 2.

---

### **Step 2: Redeploy After Adding Env Vars**

Environment variables **only load on deployment**.

**Option A: Force Redeploy**
1. Go to: Vercel Dashboard → Deployments
2. Click "..." on latest deployment
3. Click "Redeploy"
4. Wait 2-3 minutes

**Option B: Trigger Deploy via Git**
```bash
git commit --allow-empty -m "chore: trigger redeploy for env vars"
git push origin payment-integration
```

**Verify**: Check deployment logs in Vercel Dashboard

---

### **Step 3: Check Stripe Webhook Configuration**

**Go to**: [Stripe Dashboard → Developers → Webhooks](https://dashboard.stripe.com/webhooks)

**Verify**:

1. **Endpoint URL is CORRECT**:
   ```
   ✅ https://vibd.ai/api/stripe/webhook

   NOT:
   ❌ http://localhost:3000/api/stripe/webhook
   ❌ https://vibdai.vercel.app/api/stripe/webhook
   ```

2. **Events are selected**:
   - ✅ `checkout.session.completed`
   - ✅ `customer.subscription.updated`
   - ✅ `customer.subscription.deleted`

3. **Signing secret matches Vercel**:
   - Click on your endpoint
   - Click "Reveal" on Signing secret
   - Should start with `whsec_8E5Oa...`
   - Must match what's in Vercel env vars

---

### **Step 4: Check Stripe Webhook Event Logs**

**Go to**: Stripe Dashboard → Developers → Webhooks → Your endpoint

**Look for recent events** (last 10 minutes):

**If you see Green Checkmark ✅**:
- Webhook is working!
- Problem might be in the code logic
- Check Vercel logs (Step 5)

**If you see Red X ❌**:
- Click on the event
- Look at "Response" tab
- Check status code:
  - **400**: Signature verification failed
  - **401**: Unauthorized (missing auth)
  - **500**: Server error (check Vercel logs)

**If you see NO events**:
- Stripe isn't sending webhooks to your endpoint
- Check endpoint URL is correct
- Make sure endpoint is not disabled

---

### **Step 5: Check Vercel Function Logs**

**Go to**: [Vercel Dashboard → vibdai → Logs](https://vercel.com/dashboard)

**Filter**: Type "webhook" in search

**Look for**:
- ✅ `✅ Granted 50 credits to user...` = SUCCESS
- ❌ `Webhook signature verification failed` = Wrong secret
- ❌ `Failed to update profile` = Database error
- ❌ `Missing metadata in session` = Checkout misconfigured

**Common Errors**:

```bash
# Error: Signature verification failed
→ Fix: Update STRIPE_WEBHOOK_SECRET in Vercel

# Error: Cannot read property 'from' of undefined
→ Fix: Add SUPABASE_SERVICE_ROLE_KEY in Vercel

# Error: Missing metadata in session
→ Fix: Check checkout route passes user_id and tier
```

---

### **Step 6: Test Webhook Manually**

**Go to**: Stripe Dashboard → Webhooks → Your endpoint

**Send test webhook**:
1. Click "Send test webhook"
2. Select event: `checkout.session.completed`
3. Click "Send test webhook"
4. Check Response tab:
   - ✅ **200 OK** = Working!
   - ❌ **400/500** = Check error message

**Note**: Test webhooks won't have metadata, so they'll fail with "Missing metadata". That's OK - we just want to see if the endpoint responds.

---

### **Step 7: Test with Real Subscription**

Create a new test subscription:

1. **Sign out** and create brand new account (new email)
2. Go to `/pricing` → Click "Upgrade to Plus"
3. Use test card: `4242 4242 4242 4242`
4. Complete checkout
5. **Immediately check**:
   - Stripe Dashboard → Webhooks → Should see new event
   - Vercel Dashboard → Logs → Should see webhook call
   - Supabase → Check if credits granted

---

## ✅ Success Criteria

Your webhook is working when:

1. ✅ Stripe shows green checkmark on webhook event
2. ✅ Vercel logs show: `✅ Granted 50 credits to user...`
3. ✅ Database shows:
   - `subscription_tier = 'plus'`
   - `credits = 55`
   - `credits_monthly = 50`
   - `stripe_subscription_id = 'sub_xxx'`
4. ✅ User can see 55 credits in dashboard immediately

---

## 🚨 Quick Fixes for Common Issues

### Issue: "Webhook signature verification failed"

**Cause**: Wrong or missing `STRIPE_WEBHOOK_SECRET`

**Fix**:
1. Get correct secret from Stripe Dashboard
2. Update in Vercel environment variables
3. Redeploy

---

### Issue: "Cannot connect to Supabase"

**Cause**: Wrong or missing `SUPABASE_SERVICE_ROLE_KEY`

**Fix**:
1. Get service role key from Supabase Dashboard → Settings → API
2. Add to Vercel environment variables
3. Redeploy

---

### Issue: "Missing metadata in session"

**Cause**: Checkout session not passing `user_id` and `tier`

**Fix**: Check `app/api/stripe/checkout/route.ts` line 81-84:
```typescript
metadata: {
  supabase_user_id: user.id,  // ← Must be present
  tier: tier,                   // ← Must be present
}
```

---

### Issue: Webhook works but credits not granted

**Cause**: Database function `add_credits` not being called

**Fix**: Check webhook handler calls RPC:
```typescript
await supabase.rpc('add_credits', {
  p_user_id: userId,
  p_amount: credits,
  p_transaction_type: 'subscription',
})
```

---

## 📊 Diagnostic SQL Queries

Run these in Supabase SQL Editor to debug:

### Check if webhook was called (check transactions):
```sql
SELECT * FROM credit_transactions
WHERE transaction_type = 'subscription'
ORDER BY created_at DESC
LIMIT 5;
```

### Check user status:
```sql
SELECT
  email,
  subscription_tier,
  credits,
  credits_monthly,
  stripe_customer_id,
  stripe_subscription_id
FROM profiles
WHERE email = 'test@example.com';
```

### Check webhook metadata in Stripe:
```sql
-- Can't query Stripe from SQL, but check in Stripe Dashboard:
-- Event → Request → metadata
-- Should show: supabase_user_id and tier
```

---

## 🎯 Root Cause Checklist

Go through this list in order:

- [ ] Environment variables added to Vercel
- [ ] App redeployed after adding env vars
- [ ] Stripe webhook URL is production domain (not localhost)
- [ ] Webhook signing secret matches Vercel env var
- [ ] Webhook events are selected in Stripe
- [ ] Checkout passes metadata (user_id and tier)
- [ ] Service role key has correct permissions
- [ ] RLS policies don't block webhook handler

---

## 🔄 If Still Not Working

1. **Check Vercel deployment logs** for build errors
2. **Try test mode webhook** in Stripe Dashboard
3. **Check browser console** for any client-side errors
4. **Verify Supabase project is active** (not paused)
5. **Check Stripe account status** (test mode enabled?)

---

## 📞 Need Help?

If webhook still fails after all checks:

1. Export Vercel logs: `vercel logs > webhook-logs.txt`
2. Check Stripe event JSON (copy raw webhook body)
3. Check Supabase API logs
4. Share error messages for debugging

---

**Last Updated**: November 18, 2025
**Status**: Webhook debugging in progress
