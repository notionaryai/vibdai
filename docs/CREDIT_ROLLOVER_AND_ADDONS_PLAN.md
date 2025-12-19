# Credit Rollover & One-Time Add-Ons - Implementation Plan

**Date:** November 20, 2025
**Status:** 📋 Planning Phase
**Implementation Time:** ~4-5 hours total

---

## 🎯 Overview

Two new features to enhance the credit system:

1. **Credit Rollover**: Unused monthly credits roll over to next billing cycle (with caps)
2. **One-Time Credit Add-Ons**: Users can purchase credit packs anytime

---

## 📊 Feature 1: Credit Rollover

### **Business Rules:**

| Tier | Monthly Credits | Rollover Cap | Max Possible |
|------|-----------------|--------------|--------------|
| Free | 0 | 0 | 5 daily |
| Plus | 50 | 100 (2 months) | 105 (50 + 50 rollover + 5 daily) |
| Pro | 100 | 200 (2 months) | 305 (100 + 200 rollover + 5 daily) |

### **How It Works:**

**Example: Plus User (50 credits/month)**

```
Month 1:
- Starts with: 50 monthly + 5 daily = 55
- Uses: 20 credits
- Remaining: 30 monthly
- Billing date arrives → invoice.paid fires
- Rollover: 30 credits (under 100 cap)
- New balance: 50 (new) + 30 (rollover) + 5 (daily) = 85

Month 2:
- Starts with: 80 monthly (50 new + 30 rollover) + 5 daily = 85
- Uses: 10 credits
- Remaining: 70 monthly
- Billing date arrives → invoice.paid fires
- Rollover: 70 credits (under 100 cap)
- New balance: 50 (new) + 70 (rollover) + 5 (daily) = 125

Month 3:
- Starts with: 120 monthly (50 new + 70 rollover) + 5 daily = 125
- Uses: 0 credits (doesn't use any)
- Remaining: 120 monthly
- Billing date arrives → invoice.paid fires
- Rollover: 100 credits (capped at 100, loses 20)
- New balance: 50 (new) + 100 (rollover) + 5 (daily) = 155
```

### **Edge Cases:**

1. **User downgrades Plus → Free**: Keep existing credits, stop rollover
2. **User downgrades Pro → Plus**: Apply Plus cap (100) to existing rollover
3. **User upgrades Free → Plus**: Start rollover from first billing cycle
4. **User upgrades Plus → Pro**: Apply Pro cap (200) to existing rollover
5. **User cancels subscription**: Keep existing credits, no future rollover
6. **Payment failure**: No rollover if subscription fails

---

## 💳 Feature 2: One-Time Credit Add-Ons

### **Credit Packs:**

| Pack | Credits | Price | Best For |
|------|---------|-------|----------|
| Small | 10 | $5 | Quick boost |
| Medium | 50 | $20 | Heavy users |
| Large | 100 | $35 | Power users |

**Key Points:**
- Available to ALL users (free + paid)
- Credits added to monthly pool (credits_monthly)
- Credits DO participate in rollover
- No expiry (persist until used)

### **How It Works:**

**Example 1: Free User Buys 10 Credits**
```
Before: credits_monthly = 0, credits_daily = 5, credits = 5
User buys: 10 credits ($5)
After: credits_monthly = 10, credits_daily = 5, credits = 15
```

**Example 2: Plus User Buys 50 Credits**
```
Before: credits_monthly = 30, credits_daily = 5, credits = 35
User buys: 50 credits ($20)
After: credits_monthly = 80, credits_daily = 5, credits = 85
Next billing: Can roll over up to 100 (Plus cap)
```

**Example 3: Pro User Buys 100 Credits**
```
Before: credits_monthly = 150, credits_daily = 5, credits = 155
User buys: 100 credits ($35)
After: credits_monthly = 250, credits_daily = 5, credits = 255
Next billing: Will roll over 200 (Pro cap), lose 50
```

### **Purchase Flow:**

1. User clicks "Buy Credits" button in sidebar
2. Opens modal with 3 credit pack options
3. User selects pack → Redirects to Stripe Checkout
4. User completes payment
5. Webhook fires → Credits added instantly
6. User sees updated balance

---

## 🛠️ Implementation Plan

### **Phase 1: Credit Rollover** ⏱️ 2-3 hours

#### **Step 1.1: Database Schema (No changes needed!)**

Good news: Existing schema already supports rollover!
- `credits_monthly` - Can hold base + rollover
- `credits_daily` - Separate pool (unchanged)
- `credit_transactions` - Will log rollover events

**No migration needed!** ✅

#### **Step 1.2: Update `invoice.paid` Webhook Handler**

**File:** `app/api/stripe/webhook/route.ts` (lines 345-383)

**Current Logic:**
```typescript
// Resets to base amount (50 or 100)
const monthlyCredits = tier === 'plus' ? 50 : tier === 'pro' ? 100 : 0
await supabase
  .from('profiles')
  .update({ credits_monthly: monthlyCredits })
  .eq('id', userId)
```

**New Logic (with rollover):**
```typescript
// 1. Get current monthly credits
const { data: profile } = await supabase
  .from('profiles')
  .select('credits_monthly')
  .eq('id', userId)
  .single()

// 2. Calculate rollover
const baseCredits = tier === 'plus' ? 50 : tier === 'pro' ? 100 : 0
const rolloverCap = tier === 'plus' ? 100 : tier === 'pro' ? 200 : 0
const currentMonthly = profile?.credits_monthly || 0

// 3. Apply rollover cap
const rolloverAmount = Math.min(currentMonthly, rolloverCap)
const newMonthly = baseCredits + rolloverAmount

// 4. Update profile
await supabase
  .from('profiles')
  .update({ credits_monthly: newMonthly })
  .eq('id', userId)

// 5. Log rollover transaction
await supabase.from('credit_transactions').insert({
  user_id: userId,
  transaction_type: 'rollover',
  amount: rolloverAmount,
  balance_after: newMonthly,
  metadata: { tier, base_credits: baseCredits, rollover_cap: rolloverCap }
})
```

**Lines of code:** ~20 lines added (simple!)

**What changes functionality-wise:**
- Monthly reset now ADDS to existing credits instead of REPLACING
- Rollover is capped at 100 (Plus) or 200 (Pro)
- New transaction type: 'rollover'

---

### **Phase 2: One-Time Credit Add-Ons** ⏱️ 2-3 hours

#### **Step 2.1: Create Credit Packs Pricing in Stripe**

**Manual step in Stripe Dashboard:**

1. Go to Products → Add Product
2. Create 3 products:
   - **Small Pack**: 10 credits, $5 (one-time payment)
   - **Medium Pack**: 50 credits, $20 (one-time payment)
   - **Large Pack**: 100 credits, $35 (one-time payment)
3. Copy product IDs

**No code changes yet!**

#### **Step 2.2: Add "Buy Credits" UI**

**File:** `components/layout/AppSidebar.tsx`

**Add button below credit display:**

```tsx
{/* Credits Display */}
<div className="space-y-1">
  <div className="flex items-center justify-between">
    <span className="text-sm text-gray-600 dark:text-gray-300">Credits</span>
    <span className="text-sm font-medium text-gray-900 dark:text-white">
      {loading ? '...' : current}
    </span>
  </div>

  {/* NEW: Buy Credits Button */}
  <Button
    onClick={() => setShowBuyCreditsModal(true)}
    variant="outline"
    className="w-full text-xs"
  >
    <Plus className="h-3 w-3 mr-1" />
    Buy Credits
  </Button>
</div>
```

**Lines of code:** ~10 lines

#### **Step 2.3: Create Buy Credits Modal**

**New file:** `components/dashboard/BuyCreditsModal.tsx`

```tsx
'use client'

import { useState } from 'react'
import { X, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface BuyCreditsModalProps {
  open: boolean
  onClose: () => void
}

const creditPacks = [
  { id: 'small', credits: 10, price: 5, priceId: 'price_xxx_small' },
  { id: 'medium', credits: 50, price: 20, priceId: 'price_xxx_medium', popular: true },
  { id: 'large', credits: 100, price: 35, priceId: 'price_xxx_large' },
]

export function BuyCreditsModal({ open, onClose }: BuyCreditsModalProps) {
  const [loading, setLoading] = useState(false)

  const handlePurchase = async (priceId: string, credits: number) => {
    setLoading(true)

    const response = await fetch('/api/stripe/checkout-credits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceId, credits })
    })

    const { url } = await response.json()
    if (url) window.location.href = url
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-[#1A1A1A] rounded-lg p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Buy Credits</h2>
          <button onClick={onClose}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          {creditPacks.map((pack) => (
            <div
              key={pack.id}
              className="border rounded-lg p-4 flex items-center justify-between"
            >
              <div>
                <div className="font-medium">{pack.credits} Credits</div>
                <div className="text-sm text-gray-500">${pack.price}</div>
              </div>
              <Button
                onClick={() => handlePurchase(pack.priceId, pack.credits)}
                disabled={loading}
                className="bg-[#F5D563] hover:bg-[#E5C553] text-gray-900"
              >
                <Zap className="h-4 w-4 mr-2" />
                Buy
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
```

**Lines of code:** ~70 lines (simple modal)

#### **Step 2.4: Create Checkout API Route for Credits**

**New file:** `app/api/stripe/checkout-credits/route.ts`

```ts
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createSupabaseBrowser } from '@/app/lib/supabase'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-10-29.clover',
})

export async function POST(req: NextRequest) {
  try {
    const { priceId, credits } = await req.json()

    const supabase = createSupabaseBrowser()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get or create Stripe customer
    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_customer_id')
      .eq('id', user.id)
      .single()

    let customerId = profile?.stripe_customer_id

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email!,
        metadata: { supabase_user_id: user.id }
      })
      customerId = customer.id

      await supabase
        .from('profiles')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id)
    }

    // Create one-time checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'payment', // ✅ One-time payment (not subscription)
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?credits_purchased=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
      metadata: {
        supabase_user_id: user.id,
        credits_amount: credits.toString(),
        purchase_type: 'one_time_credits'
      }
    })

    return NextResponse.json({ url: session.url })
  } catch (error: any) {
    console.error('Checkout error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
```

**Lines of code:** ~60 lines

**What changes functionality-wise:**
- New API route for one-time credit purchases
- Uses `mode: 'payment'` (not subscription)
- Passes credits amount in metadata

#### **Step 2.5: Update Webhook Handler for One-Time Purchases**

**File:** `app/api/stripe/webhook/route.ts`

**Add new case to switch statement:**

```typescript
case 'checkout.session.completed': {
  const session = event.data.object as Stripe.Checkout.Session

  // Check if this is a one-time credit purchase
  if (session.metadata?.purchase_type === 'one_time_credits') {
    const userId = session.metadata?.supabase_user_id
    const creditsAmount = parseInt(session.metadata?.credits_amount || '0')

    if (!userId || creditsAmount === 0) {
      console.error('[Webhook] Invalid one-time purchase metadata')
      await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, 'Invalid metadata')
      break
    }

    // Add credits to monthly pool (will participate in rollover)
    const { error } = await supabase.rpc('add_credits', {
      p_user_id: userId,
      p_amount: creditsAmount,
      p_transaction_type: 'one_time_purchase',
      p_is_daily: false // Add to monthly pool
    })

    if (error) {
      console.error('[Webhook] Failed to add one-time credits:', error)
      await logWebhookEvent(eventId, eventType, 'failed', userId, 0, error.message)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    console.log(`💰 [Webhook] Added ${creditsAmount} credits (one-time purchase) for user ${userId}`)

    await logWebhookEvent(
      eventId,
      eventType,
      'success',
      userId,
      creditsAmount,
      undefined,
      { purchase_type: 'one_time', credits: creditsAmount, session_id: session.id }
    )
    break
  }

  // ... existing subscription logic continues below
}
```

**Lines of code:** ~30 lines added (inside existing case)

**What changes functionality-wise:**
- Webhook now handles both subscriptions and one-time purchases
- One-time credits added to monthly pool
- New transaction type: 'one_time_purchase'

---

## 🧪 Testing Plan

### **Test Rollover:**

1. **Setup:** Create Plus user with 30 remaining credits
2. **Trigger:** `stripe trigger invoice.paid`
3. **Expected:** credits_monthly = 80 (50 new + 30 rollover)
4. **Verify:**
   ```sql
   SELECT credits_monthly FROM profiles WHERE id = 'user-id';
   -- Expected: 80

   SELECT * FROM credit_transactions
   WHERE transaction_type = 'rollover'
   ORDER BY created_at DESC LIMIT 1;
   -- Expected: amount = 30, metadata shows rollover_cap
   ```

### **Test Rollover Cap:**

1. **Setup:** Create Plus user with 120 remaining credits
2. **Trigger:** `stripe trigger invoice.paid`
3. **Expected:** credits_monthly = 150 (50 new + 100 rollover, capped)
4. **Verify:** User loses 20 credits (capped at 100)

### **Test One-Time Purchase:**

1. **Go to:** `/dashboard`
2. **Click:** "Buy Credits" button
3. **Select:** Medium pack (50 credits)
4. **Complete:** Stripe checkout (test card: 4242...)
5. **Verify:** Credits increased by 50
6. **Check:** `credit_transactions` shows 'one_time_purchase'

---

## 📊 Database Changes Summary

### **No new tables or columns needed!** ✅

Existing schema supports everything:
- `profiles.credits_monthly` - Holds base + rollover + one-time credits
- `profiles.credits_daily` - Unchanged
- `credit_transactions` - Logs all operations

### **New Transaction Types:**

1. `'rollover'` - Monthly rollover event
2. `'one_time_purchase'` - Credit pack purchase

---

## 🎯 Success Criteria

### **Rollover Working When:**

✅ Plus user with 30 remaining → Gets 80 next month (50 + 30)
✅ Pro user with 150 remaining → Gets 250 next month (100 + 150)
✅ Plus user with 120 remaining → Gets 150 next month (50 + 100, capped)
✅ User downgrades → Rollover respects new tier cap
✅ Payment fails → No rollover occurs
✅ All rollover events logged in credit_transactions

### **One-Time Purchases Working When:**

✅ Free user can buy credits
✅ Paid user can buy credits
✅ Credits added instantly after payment
✅ Credits participate in rollover
✅ All purchases logged in credit_transactions
✅ Webhook handles both subscriptions and one-time purchases

---

## 📈 Estimated Impact

### **User Benefits:**

- **Rollover:** Encourages purchasing higher tiers, reduces "wasted" credits anxiety
- **Add-Ons:** Flexibility for users who occasionally need more credits
- **Revenue:** Additional revenue stream from one-time purchases

### **Technical Complexity:**

- **Rollover:** Low (just math in existing webhook)
- **Add-Ons:** Medium (new UI, API route, webhook logic)
- **Total Lines:** ~190 lines of code
- **Time:** 4-5 hours total

---

## 🚀 Deployment Checklist

- [ ] Update `invoice.paid` webhook handler with rollover logic
- [ ] Create 3 credit pack products in Stripe Dashboard
- [ ] Copy Stripe price IDs to `BuyCreditsModal.tsx`
- [ ] Create `BuyCreditsModal.tsx` component
- [ ] Create `app/api/stripe/checkout-credits/route.ts` API route
- [ ] Update `AppSidebar.tsx` with "Buy Credits" button
- [ ] Update webhook handler for one-time purchases
- [ ] Test rollover with `stripe trigger invoice.paid`
- [ ] Test one-time purchase with Stripe test card
- [ ] Deploy to production
- [ ] Monitor webhook_logs for new transaction types

---

## 📝 Notes

### **Design Decisions:**

1. **One-time credits go to monthly pool** (not separate pool)
   - Simpler to implement
   - Participate in rollover
   - Users see one total balance

2. **Rollover caps prevent infinite accumulation**
   - Plus: 100 (2 months)
   - Pro: 200 (2 months)
   - Prevents abuse, encourages usage

3. **Free tier no rollover** (by design)
   - Only daily credits that expire
   - Encourages upgrading

### **Future Enhancements (Optional):**

- **Gift credits:** Users can gift credits to others
- **Referral bonus:** Give credits for successful referrals
- **Credit expiry warning:** Email when rollover cap will be hit
- **Usage analytics:** Show credit usage patterns

---

**Ready to implement?** Let's proceed step-by-step! 🚀
