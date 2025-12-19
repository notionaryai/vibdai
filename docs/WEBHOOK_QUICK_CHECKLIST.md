# Stripe Webhook Setup - Quick Checklist ⚡

## 🎯 Use This for Zero Mistakes

---

## STEP 1️⃣: Open Stripe Dashboard

**TEST Mode URL:** https://dashboard.stripe.com/test/webhooks

---

## STEP 2️⃣: Click "Add endpoint"

---

## STEP 3️⃣: Copy-Paste This EXACT URL

```
https://vibd.ai/api/stripe/webhook
```

**Double-check:**
- ✅ Starts with `https://`
- ✅ No trailing slash
- ✅ Path is `/api/stripe/webhook`

---

## STEP 4️⃣: Select These 3 Events

Search and check:
- [ ] `checkout.session.completed`
- [ ] `customer.subscription.updated`
- [ ] `customer.subscription.deleted`

---

## STEP 5️⃣: Add Description (Optional)

```
VIBD Production - Credit System
```

---

## STEP 6️⃣: Click "Add endpoint"

---

## STEP 7️⃣: Copy the Signing Secret

1. Click "Reveal"
2. Copy the `whsec_...` value
3. **Save it!** (You'll need it in 30 seconds)

---

## STEP 8️⃣: Add to Vercel

**Go to:** https://vercel.com

**Add Environment Variable:**
- Name: `STRIPE_WEBHOOK_SECRET`
- Value: `whsec_...` (paste what you copied)
- Environment: ✅ Production

Click "Save"

---

## STEP 9️⃣: Redeploy

**In Vercel:**
- Go to "Deployments" tab
- Click "..." on latest deployment
- Click "Redeploy"
- Wait 2-3 minutes

---

## STEP 🔟: Test It!

### Quick Test via Stripe Dashboard:
1. Go to your webhook in Stripe
2. Click "Send test webhook"
3. Choose `checkout.session.completed`
4. Click "Send"
5. Should see `200 OK` or `400` (both OK)

### Real Test via Test Payment:
1. Go to `https://vibd.ai/pricing`
2. Click "Upgrade to Plus"
3. Use card: `4242 4242 4242 4242`
4. Complete payment
5. Check credits in your account

---

## ✅ Verify Success

**Run this SQL in Supabase:**
```sql
SELECT * FROM webhook_logs ORDER BY processed_at DESC LIMIT 3;
```

**Should see:**
- `status = 'success'`
- `credits_affected = 50` (Plus) or `100` (Pro)

---

## 🚨 Common Mistakes to Avoid

| ❌ DON'T | ✅ DO |
|---------|-------|
| `http://vibd.ai/...` | `https://vibd.ai/...` |
| `/stripe/webhook` | `/api/stripe/webhook` |
| Trailing slash `/api/stripe/webhook/` | No slash `/api/stripe/webhook` |
| Skip redeploying | Always redeploy after env vars |
| Test with live key | Use test mode first |
| Commit `whsec_` to git | Keep it in Vercel only |

---

## 🎉 Done!

**If all checks passed:**
- ✅ Webhook receives events
- ✅ Credits granted correctly
- ✅ No duplicates
- ✅ Logged in database

**You're ready for production!** 🚀
