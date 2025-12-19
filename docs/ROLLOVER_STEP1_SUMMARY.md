# Phase 1, Step 1: Credit Rollover Implementation

**Date:** November 20, 2025
**Status:** ✅ Code Updated - Ready for Testing

---

## 📝 What Changed

### **File Modified:**
`app/api/stripe/webhook/route.ts` (lines 345-419)

### **Lines of Code:**
- **Before:** 39 lines (simple reset)
- **After:** 75 lines (reset + rollover)
- **Net Added:** 36 lines

---

## 🔄 Functionality Changes

### **BEFORE (Old Behavior):**
```
Monthly billing arrives → invoice.paid fires
→ Resets credits to base amount (50 or 100)
→ Any unused credits are LOST
```

**Example:**
- Plus user has 30 remaining credits
- Billing date arrives
- Credits reset to: **50** (30 credits lost ❌)

### **AFTER (New Behavior with Rollover):**
```
Monthly billing arrives → invoice.paid fires
→ Reads current monthly credits
→ Calculates rollover (capped at 100 for Plus, 200 for Pro)
→ Resets to: base + rollover
→ Logs rollover transaction
```

**Example:**
- Plus user has 30 remaining credits
- Billing date arrives
- Rollover: 30 (under cap of 100)
- Credits reset to: **80** (50 base + 30 rollover ✅)

---

## 🎯 Rollover Rules

| Tier | Base Credits | Rollover Cap | Max Possible After Reset |
|------|--------------|--------------|--------------------------|
| Free | 0 | 0 | 5 (daily only) |
| Plus | 50 | 100 | 150 (50 + 100 rollover) |
| Pro | 100 | 200 | 300 (100 + 200 rollover) |

---

## 💡 How It Works (Step-by-Step)

1. **Invoice.paid webhook fires** (monthly billing)
2. **Fetch user's current monthly credits** (e.g., 30 remaining)
3. **Calculate rollover:**
   - If Plus: `Math.min(30, 100)` = 30
   - If Pro: `Math.min(30, 200)` = 30
4. **Calculate new monthly credits:**
   - Plus: `50 (base) + 30 (rollover)` = 80
   - Pro: `100 (base) + 30 (rollover)` = 130
5. **Update profile** with new monthly credits
6. **Log rollover transaction** (if rollover > 0)
7. **Log webhook success** with rollover details

---

## 📊 Edge Cases Handled

### **1. User Has Zero Credits (Used Everything)**
- Current: 0
- Rollover: 0
- New: 50 (Plus) or 100 (Pro)
- Transaction: No rollover logged (nothing to roll over)

### **2. User Has Credits Over Cap (Plus: 120)**
- Current: 120
- Rollover: 100 (capped)
- New: 150 (50 + 100)
- Lost: 20 credits (capped)

### **3. User Has Credits Under Cap (Plus: 30)**
- Current: 30
- Rollover: 30
- New: 80 (50 + 30)
- Lost: 0 credits

### **4. Free Tier User (Shouldn't Happen)**
- baseCredits = 0
- Webhook breaks early (skips processing)
- No changes

### **5. Pro User with 150 Credits**
- Current: 150
- Rollover: 150 (under 200 cap)
- New: 250 (100 + 150)
- Lost: 0 credits

### **6. Pro User with 250 Credits**
- Current: 250
- Rollover: 200 (capped)
- New: 300 (100 + 200)
- Lost: 50 credits (capped)

---

## 🗄️ Database Impact

### **Tables Modified:**
1. **profiles.credits_monthly** - Updated with rollover amount
2. **credit_transactions** - New row with type 'rollover' (if rollover > 0)
3. **webhook_logs** - Logged with rollover metadata

### **New Transaction Type:**
```sql
transaction_type = 'rollover'
```

### **Transaction Metadata:**
```json
{
  "tier": "plus",
  "base_credits": 50,
  "rollover_cap": 100,
  "previous_monthly": 30
}
```

---

## 🧪 Testing Instructions

### **Option 1: Using Stripe CLI (Recommended)**

```bash
# 1. Manually set a user to have 30 monthly credits
# In Supabase SQL Editor:
UPDATE profiles
SET credits_monthly = 30
WHERE email = 'test@example.com';

# 2. Trigger invoice.paid webhook
stripe trigger invoice.paid

# 3. Check the result
SELECT credits_monthly FROM profiles WHERE email = 'test@example.com';
# Expected: 80 (Plus) or 130 (Pro)

# 4. Check rollover transaction
SELECT * FROM credit_transactions
WHERE transaction_type = 'rollover'
ORDER BY created_at DESC
LIMIT 1;
# Expected: amount = 30, metadata shows rollover details
```

### **Option 2: Using Supabase Dashboard**

1. **Go to:** Supabase → SQL Editor
2. **Set test credits:**
   ```sql
   UPDATE profiles
   SET credits_monthly = 30
   WHERE email = 'your-test-email@example.com';
   ```
3. **Trigger webhook** via Stripe CLI or Dashboard
4. **Verify:**
   ```sql
   SELECT
     email,
     subscription_tier,
     credits_monthly,
     credits
   FROM profiles
   WHERE email = 'your-test-email@example.com';
   ```

### **Expected Results:**

| Scenario | Before | After (Plus) | After (Pro) |
|----------|--------|--------------|-------------|
| 30 remaining | 30 | 80 (50+30) | 130 (100+30) |
| 0 remaining | 0 | 50 (50+0) | 100 (100+0) |
| 120 remaining | 120 | 150 (50+100) | 220 (100+120) |
| 250 remaining | 250 | 150 (50+100) | 300 (100+200) |

---

## ✅ What to Check

### **1. Verify Credits Updated:**
```sql
SELECT email, subscription_tier, credits_monthly
FROM profiles
WHERE subscription_tier IN ('plus', 'pro')
ORDER BY updated_at DESC
LIMIT 5;
```

### **2. Verify Rollover Transaction Logged:**
```sql
SELECT
  user_id,
  transaction_type,
  amount,
  balance_after,
  metadata,
  created_at
FROM credit_transactions
WHERE transaction_type = 'rollover'
ORDER BY created_at DESC
LIMIT 5;
```

### **3. Verify Webhook Log:**
```sql
SELECT
  event_type,
  status,
  user_id,
  credits_affected,
  metadata,
  created_at
FROM webhook_logs
WHERE event_type = 'invoice.paid'
ORDER BY created_at DESC
LIMIT 5;
```

### **4. Check Console Logs (Vercel):**
Look for:
```
✅ [Webhook] Reset monthly credits for user xxx: 50 (base) + 30 (rollover) = 80
```

---

## 🚨 Potential Issues to Watch

### **Issue 1: User has no profile**
- **Symptom:** `profile?.credits_monthly` returns undefined
- **Result:** `currentMonthly = 0` (defaults to 0)
- **Impact:** Works fine, just no rollover (treats as new user)

### **Issue 2: Negative credits (shouldn't happen)**
- **Protection:** `Math.min()` ensures rollover ≥ 0
- **Result:** If somehow negative, rollover = 0

### **Issue 3: Webhook fires multiple times (duplicate)**
- **Protection:** Existing idempotency check (event_id)
- **Result:** Only first webhook processes, others skipped

### **Issue 4: User downgraded during billing**
- **Behavior:** Uses current tier from subscription metadata
- **Result:** Applies correct cap for current tier

---

## 🔒 Existing Functionality Preserved

✅ **All other webhooks unchanged:**
- `checkout.session.completed` - Still grants initial credits
- `customer.subscription.updated` - Still handles upgrades/downgrades
- `customer.subscription.deleted` - Still downgrades to free
- `invoice.payment_failed` - Still handles payment failures
- `charge.refunded` - Still handles refunds

✅ **Daily credits unchanged:**
- Still resets at midnight UTC
- Still separate pool
- Rollover only affects monthly credits

✅ **Deduction order unchanged:**
- Daily → Monthly → Free (same as before)

✅ **Credit transactions logged:**
- All existing types still work
- New 'rollover' type added

---

## 📈 Next Steps After Testing

If testing passes:
1. ✅ Rollover is working correctly
2. Move to **Phase 2: One-Time Credit Add-Ons**

If testing fails:
1. Check Vercel logs for errors
2. Verify Stripe webhook metadata
3. Check Supabase RLS policies
4. Review database queries

---

## 🎯 Success Criteria

Rollover is working when:

- [ ] Plus user with 30 remaining → Gets 80 next month (50 + 30)
- [ ] Plus user with 120 remaining → Gets 150 next month (50 + 100, capped)
- [ ] Pro user with 150 remaining → Gets 250 next month (100 + 150)
- [ ] Pro user with 250 remaining → Gets 300 next month (100 + 200, capped)
- [ ] User with 0 remaining → Gets base only (50 or 100)
- [ ] Rollover transaction logged in credit_transactions
- [ ] Webhook logged in webhook_logs with correct metadata
- [ ] No errors in Vercel logs
- [ ] Existing webhooks still work (no regression)

---

**Ready for Testing!** 🚀

Please test using the instructions above and let me know the results.
