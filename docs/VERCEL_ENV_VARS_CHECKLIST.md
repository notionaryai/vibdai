# Vercel Environment Variables Checklist

## Critical Environment Variables for Payment Integration

You need to add these environment variables to Vercel Dashboard before deploying:

### **How to Add in Vercel Dashboard:**

1. Go to: **Vercel Dashboard** → https://vercel.com/dashboard
2. Select your project: **vibdai**
3. Go to: **Settings** → **Environment Variables**
4. For each variable below, click **"Add New"**
5. **Important**: Select all environments (Production, Preview, Development)

---

## **🔴 CRITICAL - Required for Payments**

### 1. STRIPE_WEBHOOK_SECRET
```
Name: STRIPE_WEBHOOK_SECRET
Value: whsec_YOUR_WEBHOOK_SECRET_HERE
Environments: ✅ Production ✅ Preview ✅ Development
```
**Why**: Verifies webhook signatures from Stripe. Without this, all webhook events will fail.
**Where to get**: Stripe Dashboard → Developers → Webhooks → Select your endpoint → Signing secret

### 2. SUPABASE_SERVICE_ROLE_KEY
```
Name: SUPABASE_SERVICE_ROLE_KEY
Value: YOUR_SUPABASE_SERVICE_ROLE_KEY_HERE
Environments: ✅ Production ✅ Preview ✅ Development
```
**Why**: Allows webhook to update user profiles (bypasses RLS). Without this, credit grants fail.
**Where to get**: Supabase Dashboard → Settings → API → Service Role Key (secret)

---

## **✅ Already Set (Verify These)**

These should already be in Vercel, but double-check:

### 3. STRIPE_SECRET_KEY
```
Name: STRIPE_SECRET_KEY
Value: sk_test_YOUR_STRIPE_SECRET_KEY_HERE
Environments: ✅ Production ✅ Preview ✅ Development
```
**Where to get**: Stripe Dashboard → Developers → API keys → Secret key

### 4. NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
```
Name: NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
Value: pk_test_YOUR_STRIPE_PUBLISHABLE_KEY_HERE
Environments: ✅ Production ✅ Preview ✅ Development
```
**Where to get**: Stripe Dashboard → Developers → API keys → Publishable key

### 5. STRIPE_PLUS_PRICE_ID
```
Name: STRIPE_PLUS_PRICE_ID
Value: price_YOUR_PLUS_PRICE_ID_HERE
Environments: ✅ Production ✅ Preview ✅ Development
```
**Where to get**: Stripe Dashboard → Products → Select Plus product → Pricing → Copy Price ID

### 6. STRIPE_PRO_PRICE_ID
```
Name: STRIPE_PRO_PRICE_ID
Value: price_YOUR_PRO_PRICE_ID_HERE
Environments: ✅ Production ✅ Preview ✅ Development
```
**Where to get**: Stripe Dashboard → Products → Select Pro product → Pricing → Copy Price ID

### 7. NEXT_PUBLIC_SUPABASE_URL
```
Name: NEXT_PUBLIC_SUPABASE_URL
Value: https://YOUR_PROJECT_ID.supabase.co
Environments: ✅ Production ✅ Preview ✅ Development
```
**Where to get**: Supabase Dashboard → Settings → API → Project URL

### 8. NEXT_PUBLIC_SUPABASE_ANON_KEY
```
Name: NEXT_PUBLIC_SUPABASE_ANON_KEY
Value: YOUR_SUPABASE_ANON_KEY_HERE
Environments: ✅ Production ✅ Preview ✅ Development
```
**Where to get**: Supabase Dashboard → Settings → API → Anon public key

---

## **After Adding Environment Variables**

1. **Redeploy your app** for changes to take effect:
   ```bash
   git add .
   git commit -m "Add Stripe webhook handler and credit system"
   git push origin payment-integration
   ```

2. **Trigger a Vercel deployment**:
   - Vercel will auto-deploy when you push to GitHub
   - Or manually deploy via Vercel Dashboard

3. **Update Stripe webhook URL** to production:
   - Go to: Stripe Dashboard → Developers → Webhooks
   - Update URL to: `https://vibd.ai/api/stripe/webhook`
   - (Or if using Vercel preview: `https://your-preview.vercel.app/api/stripe/webhook`)

---

## **Verification Checklist**

After deploying:

- [ ] All 8 environment variables are in Vercel
- [ ] Environment variables are set for all 3 environments
- [ ] App has been redeployed
- [ ] Stripe webhook URL points to production domain
- [ ] No environment variables contain spaces or extra quotes

---

## **Testing in Production**

### Test Webhook:
1. Go to Stripe Dashboard → Developers → Webhooks → Your endpoint
2. Click "Send test webhook"
3. Select event: `checkout.session.completed`
4. Check Response tab for 200 status
5. Check Vercel logs for `✅ Granted 50 credits...`

### Test Full Payment Flow:
1. Go to: `https://vibd.ai/pricing`
2. Click "Upgrade to Plus"
3. Use test card: `4242 4242 4242 4242`
4. Complete checkout
5. Verify in Supabase:
   ```sql
   SELECT subscription_tier, credits, credits_monthly, stripe_subscription_id
   FROM profiles
   WHERE email = 'your-test-email@example.com';
   ```
6. Should show:
   - `subscription_tier`: 'plus'
   - `credits`: 55 (50 monthly + 5 daily)
   - `credits_monthly`: 50
   - `stripe_subscription_id`: sub_xxxxx

---

## **Common Issues**

### ❌ Webhook returns 500 error
**Cause**: Missing `SUPABASE_SERVICE_ROLE_KEY`
**Fix**: Add the env var and redeploy

### ❌ Webhook signature verification failed
**Cause**: Wrong `STRIPE_WEBHOOK_SECRET` or not set
**Fix**: Copy the correct secret from Stripe Dashboard

### ❌ Credits not granted
**Check Vercel logs**:
```bash
vercel logs --follow
```
Look for errors in webhook handler

---

## **Security Notes**

⚠️ **NEVER commit these to Git!**
- Service role keys
- Stripe secret keys
- Webhook secrets

✅ **Keep in Vercel only**, not in your codebase.

---

## **Ready to Deploy?**

Once all environment variables are added:
```bash
git add .
git commit -m "feat: complete Stripe payment integration with credits system"
git push origin payment-integration
```

Then merge to main:
```bash
git checkout main
git merge payment-integration
git push origin main
```

Vercel will auto-deploy to production! 🚀
