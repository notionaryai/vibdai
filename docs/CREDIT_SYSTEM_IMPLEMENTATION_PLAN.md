# Credit System & Stripe Integration - Implementation Plan

**Date:** November 19, 2025
**Status:** Missing Critical Features
**Priority:** HIGH

---

## 📋 Overview

This document outlines the step-by-step implementation plan for completing the credit system and Stripe integration. The plan is divided into phases based on priority.

---

## 🎯 Phase 1: Monthly Credit Reset (CRITICAL)

### **Problem:**
Monthly credits don't reset at subscription renewal. Users will accumulate credits indefinitely.

### **Solution:**
Handle the `invoice.paid` webhook to reset monthly credits at billing cycle renewal.

### **Implementation Steps:**

#### **Step 1.1: Update Webhook Handler**
**File:** `app/api/stripe/webhook/route.ts`

```typescript
case 'invoice.paid': {
  const invoice = event.data.object as Stripe.Invoice
  const subscriptionId = invoice.subscription as string

  // Skip if not a subscription invoice
  if (!subscriptionId) {
    console.log('[Webhook] Invoice not related to subscription - skipping')
    break
  }

  // Get subscription to find user and tier
  const subscription = await stripe.subscriptions.retrieve(subscriptionId)
  const userId = subscription.metadata?.supabase_user_id
  const tier = subscription.metadata?.tier

  if (!userId || !tier) {
    console.error('[Webhook] Missing metadata in subscription:', subscriptionId)
    await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, 'Missing metadata')
    break
  }

  // Determine monthly credit amount based on tier
  const monthlyCredits = tier === 'plus' ? 50 : tier === 'pro' ? 100 : 0

  if (monthlyCredits === 0) {
    console.error('[Webhook] Invalid tier:', tier)
    await logWebhookEvent(eventId, eventType, 'failed', userId, 0, `Invalid tier: ${tier}`)
    break
  }

  // Reset monthly credits to base amount
  const { error } = await supabase
    .from('profiles')
    .update({ credits_monthly: monthlyCredits })
    .eq('id', userId)

  if (error) {
    console.error('[Webhook] Failed to reset monthly credits:', error)
    await logWebhookEvent(eventId, eventType, 'failed', userId, 0, error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Log the monthly reset
  await supabase.from('credit_transactions').insert({
    user_id: userId,
    amount: 0, // Not adding, just resetting
    transaction_type: 'monthly_reset',
    balance_after: monthlyCredits,
    metadata: {
      tier,
      invoice_id: invoice.id,
      subscription_id: subscriptionId,
      billing_reason: invoice.billing_reason
    }
  })

  console.log(`✅ [Webhook] Reset monthly credits for user ${userId} (${tier} tier) to ${monthlyCredits}`)

  await logWebhookEvent(
    eventId,
    eventType,
    'success',
    userId,
    monthlyCredits,
    undefined,
    { tier, invoice_id: invoice.id, subscription_id: subscriptionId }
  )
  break
}
```

#### **Step 1.2: Test Monthly Reset**

**Using Stripe CLI:**
```bash
# Trigger test invoice.paid event
stripe trigger invoice.paid
```

**Manual Testing:**
1. Create test subscription
2. Wait for first invoice to be paid (or use Stripe dashboard to mark as paid)
3. Verify credits reset to base amount (50 or 100)
4. Check `credit_transactions` table for `monthly_reset` entry

#### **Step 1.3: Verify Edge Cases**

Test scenarios:
- [ ] User upgraded mid-cycle (should reset to new tier amount)
- [ ] User downgraded mid-cycle (should reset to new tier amount)
- [ ] User used some monthly credits before reset (should still reset to base)
- [ ] Duplicate `invoice.paid` events (idempotency should handle)

**Expected Result:** Monthly credits reset to 50 (Plus) or 100 (Pro) every billing cycle.

---

## 🚨 Phase 2: Payment Failure Handling (CRITICAL)

### **Problem:**
When a user's card fails, subscription continues but no payment is collected. Users can abuse this.

### **Solution:**
Handle `invoice.payment_failed` webhook to notify users and take action.

### **Implementation Steps:**

#### **Step 2.1: Add Email Notification System**

**Create:** `lib/email/sendPaymentFailedEmail.ts`

```typescript
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function sendPaymentFailedEmail(
  userEmail: string,
  userName: string,
  attemptCount: number,
  invoiceUrl: string
) {
  // Using Resend or your email provider
  const { error } = await supabase.functions.invoke('send-email', {
    body: {
      to: userEmail,
      subject: `Payment Failed - Update Your Payment Method`,
      html: `
        <h1>Hi ${userName},</h1>
        <p>We were unable to process your subscription payment.</p>
        <p><strong>Attempt ${attemptCount} of 3</strong></p>
        <p>Please update your payment method to avoid service interruption:</p>
        <a href="${invoiceUrl}">Update Payment Method</a>
        <p>If payment fails after 3 attempts, your account will be downgraded to the free plan.</p>
      `
    }
  })

  if (error) {
    console.error('Failed to send payment failed email:', error)
  }
}
```

#### **Step 2.2: Add Payment Failure Webhook**

**File:** `app/api/stripe/webhook/route.ts`

```typescript
case 'invoice.payment_failed': {
  const invoice = event.data.object as Stripe.Invoice
  const subscriptionId = invoice.subscription as string

  if (!subscriptionId) {
    console.log('[Webhook] Invoice not related to subscription - skipping')
    break
  }

  // Get subscription to find user
  const subscription = await stripe.subscriptions.retrieve(subscriptionId)
  const userId = subscription.metadata?.supabase_user_id
  const tier = subscription.metadata?.tier

  if (!userId) {
    console.error('[Webhook] Missing user_id in subscription metadata')
    await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, 'Missing user_id')
    break
  }

  // Get user email
  const { data: profile } = await supabase
    .from('profiles')
    .select('email, name')
    .eq('id', userId)
    .single()

  if (!profile) {
    console.error('[Webhook] User profile not found:', userId)
    await logWebhookEvent(eventId, eventType, 'failed', userId, 0, 'Profile not found')
    break
  }

  // Track payment attempt count
  const attemptCount = invoice.attempt_count || 1

  // Send email notification
  await sendPaymentFailedEmail(
    profile.email,
    profile.name,
    attemptCount,
    invoice.hosted_invoice_url || ''
  )

  // If this is the 3rd failed attempt, downgrade to free
  if (attemptCount >= 3) {
    console.warn(`⚠️ [Webhook] 3rd payment failure for user ${userId} - downgrading to free`)

    const { error } = await supabase
      .from('profiles')
      .update({
        subscription_tier: 'free',
        stripe_subscription_id: null,
        credits_monthly: 0,
        // Keep existing credits as grace period
      })
      .eq('id', userId)

    if (error) {
      console.error('[Webhook] Failed to downgrade user:', error)
      await logWebhookEvent(eventId, eventType, 'failed', userId, 0, error.message)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Send downgrade notification email
    // TODO: Implement sendDowngradeEmail()

    console.log(`❌ [Webhook] User ${userId} downgraded to free due to payment failure`)
  }

  await logWebhookEvent(
    eventId,
    eventType,
    'success',
    userId,
    0,
    undefined,
    {
      tier,
      attempt_count: attemptCount,
      invoice_id: invoice.id,
      action: attemptCount >= 3 ? 'downgraded' : 'notified'
    }
  )
  break
}
```

#### **Step 2.3: Create Grace Period Table (Optional but Recommended)**

**Migration:** `supabase/migrations/YYYYMMDD_payment_failures.sql`

```sql
-- Track payment failures for grace period management
CREATE TABLE IF NOT EXISTS public.payment_failures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  invoice_id VARCHAR NOT NULL,
  subscription_id VARCHAR NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 1,
  last_attempt_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  resolved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT unique_invoice_per_user UNIQUE(user_id, invoice_id)
);

-- Index for quick lookups
CREATE INDEX idx_payment_failures_user_id ON public.payment_failures(user_id);
CREATE INDEX idx_payment_failures_resolved ON public.payment_failures(resolved);

-- Enable RLS
ALTER TABLE public.payment_failures ENABLE ROW LEVEL SECURITY;

-- Users can view their own payment failures
CREATE POLICY "Users can view own payment failures"
  ON public.payment_failures
  FOR SELECT
  USING (auth.uid() = user_id);
```

#### **Step 2.4: Test Payment Failure**

**Using Stripe CLI:**
```bash
# Trigger payment failure
stripe trigger invoice.payment_failed
```

**Test Scenarios:**
- [ ] 1st failure: User receives email, subscription continues
- [ ] 2nd failure: User receives another email, subscription continues
- [ ] 3rd failure: User downgraded to free, receives downgrade email
- [ ] Verify existing credits are preserved as grace period

---

## 💰 Phase 3: Refund Handling (IMPORTANT)

### **Problem:**
If you refund a customer, they keep their subscription and credits.

### **Solution:**
Handle `charge.refunded` webhook to deduct credits or downgrade.

### **Implementation Steps:**

#### **Step 3.1: Add Refund Webhook**

**File:** `app/api/stripe/webhook/route.ts`

```typescript
case 'charge.refunded': {
  const charge = event.data.object as Stripe.Charge
  const invoiceId = charge.invoice as string

  if (!invoiceId) {
    console.log('[Webhook] Charge not related to invoice - skipping')
    break
  }

  // Get invoice to find subscription
  const invoice = await stripe.invoices.retrieve(invoiceId)
  const subscriptionId = invoice.subscription as string

  if (!subscriptionId) {
    console.log('[Webhook] Invoice not related to subscription - skipping')
    break
  }

  // Get subscription to find user
  const subscription = await stripe.subscriptions.retrieve(subscriptionId)
  const userId = subscription.metadata?.supabase_user_id
  const tier = subscription.metadata?.tier

  if (!userId) {
    console.error('[Webhook] Missing user_id in subscription metadata')
    await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, 'Missing user_id')
    break
  }

  // Cancel subscription in Stripe
  await stripe.subscriptions.cancel(subscriptionId)

  // Downgrade user to free
  const { error } = await supabase
    .from('profiles')
    .update({
      subscription_tier: 'free',
      stripe_subscription_id: null,
      credits_monthly: 0,
      // Optionally deduct remaining monthly credits
      // credits: 5 // Reset to free tier amount
    })
    .eq('id', userId)

  if (error) {
    console.error('[Webhook] Failed to downgrade user:', error)
    await logWebhookEvent(eventId, eventType, 'failed', userId, 0, error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Log refund
  await supabase.from('credit_transactions').insert({
    user_id: userId,
    amount: 0,
    transaction_type: 'refund_downgrade',
    balance_after: 5, // Free tier credits
    metadata: {
      tier,
      charge_id: charge.id,
      invoice_id: invoiceId,
      refund_amount: charge.amount_refunded
    }
  })

  console.log(`💰 [Webhook] Refund processed for user ${userId} - downgraded to free`)

  await logWebhookEvent(
    eventId,
    eventType,
    'success',
    userId,
    0,
    undefined,
    { tier, charge_id: charge.id, invoice_id: invoiceId }
  )
  break
}
```

#### **Step 3.2: Test Refund Handling**

**Using Stripe Dashboard:**
1. Go to recent payment
2. Click "Refund payment"
3. Choose full or partial refund
4. Verify user is downgraded to free
5. Check credit balance

**Test Scenarios:**
- [ ] Full refund: User downgraded immediately
- [ ] Partial refund: User keeps subscription (decide your policy)
- [ ] Verify Stripe subscription is cancelled
- [ ] Verify user sees downgrade in UI

---

## 📧 Phase 4: Email Notifications (IMPORTANT)

### **Problem:**
Users don't receive important notifications about their subscription.

### **Solution:**
Set up email system for critical events.

### **Implementation Steps:**

#### **Step 4.1: Create Email Edge Function**

**File:** `supabase/functions/send-email/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

// Using Resend (you can use SendGrid, Postmark, etc.)
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!

serve(async (req) => {
  try {
    const { to, subject, html } = await req.json()

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`
      },
      body: JSON.stringify({
        from: 'VIBD <noreply@vibd.ai>',
        to,
        subject,
        html
      })
    })

    const data = await response.json()

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error: any) {
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})
```

#### **Step 4.2: Deploy Email Function**

```bash
# Set Resend API key
npx supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxxx

# Deploy function
npx supabase functions deploy send-email
```

#### **Step 4.3: Create Email Templates**

**File:** `lib/email/templates.ts`

```typescript
export const emailTemplates = {
  paymentFailed: (userName: string, attemptCount: number, invoiceUrl: string) => ({
    subject: `Payment Failed - Action Required (Attempt ${attemptCount}/3)`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Payment Failed</h1>
        <p>Hi ${userName},</p>
        <p>We were unable to process your subscription payment.</p>
        <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; font-weight: bold;">Attempt ${attemptCount} of 3</p>
        </div>
        <p>Please update your payment method to avoid service interruption:</p>
        <a href="${invoiceUrl}" style="display: inline-block; background: #FFDF7D; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">
          Update Payment Method
        </a>
        <p style="color: #666; font-size: 14px; margin-top: 20px;">
          If payment fails after 3 attempts, your account will be downgraded to the free plan.
        </p>
      </div>
    `
  }),

  downgradeNotice: (userName: string, tier: string) => ({
    subject: 'Your Account Has Been Downgraded',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Account Downgraded</h1>
        <p>Hi ${userName},</p>
        <p>Due to multiple failed payment attempts, your ${tier} subscription has been downgraded to the free plan.</p>
        <p>You now have 5 daily credits.</p>
        <p>To restore your subscription:</p>
        <a href="https://vibd.ai/pricing" style="display: inline-block; background: #FFDF7D; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">
          Upgrade Now
        </a>
      </div>
    `
  }),

  subscriptionUpgraded: (userName: string, newTier: string, newCredits: number) => ({
    subject: `Welcome to ${newTier}!`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>🎉 Welcome to ${newTier}!</h1>
        <p>Hi ${userName},</p>
        <p>Your subscription has been upgraded successfully.</p>
        <div style="background: #F0FDF4; border-left: 4px solid #22C55E; padding: 16px; margin: 20px 0;">
          <p style="margin: 0;">You now have <strong>${newCredits} monthly credits + 5 daily credits</strong></p>
        </div>
        <p>Start building amazing apps with your new credits!</p>
        <a href="https://vibd.ai/dashboard" style="display: inline-block; background: #FFDF7D; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">
          Go to Dashboard
        </a>
      </div>
    `
  }),

  monthlyReset: (userName: string, tier: string, resetAmount: number) => ({
    subject: 'Your Monthly Credits Have Been Refreshed',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>✨ Credits Refreshed!</h1>
        <p>Hi ${userName},</p>
        <p>Your ${tier} monthly credits have been reset to ${resetAmount}.</p>
        <p>Plus, you get 5 fresh daily credits every day!</p>
        <a href="https://vibd.ai/dashboard" style="display: inline-block; background: #FFDF7D; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">
          Start Building
        </a>
      </div>
    `
  })
}
```

#### **Step 4.4: Integrate Email Notifications**

Update webhook handlers to send emails:

```typescript
// In checkout.session.completed
await sendEmail(
  profile.email,
  emailTemplates.subscriptionUpgraded(profile.name, tier, credits)
)

// In invoice.paid (monthly reset)
await sendEmail(
  profile.email,
  emailTemplates.monthlyReset(profile.name, tier, monthlyCredits)
)

// In invoice.payment_failed
await sendEmail(
  profile.email,
  emailTemplates.paymentFailed(profile.name, attemptCount, invoice.hosted_invoice_url)
)

// In customer.subscription.deleted or after 3 failed payments
await sendEmail(
  profile.email,
  emailTemplates.downgradeNotice(profile.name, oldTier)
)
```

---

## ⏸️ Phase 5: Subscription Pause/Resume (OPTIONAL)

### **When Needed:**
Only if you enable Stripe's subscription pause feature.

### **Implementation Steps:**

#### **Step 5.1: Add Pause/Resume Webhooks**

```typescript
case 'customer.subscription.paused': {
  const subscription = event.data.object as Stripe.Subscription
  const userId = subscription.metadata?.supabase_user_id

  if (!userId) break

  // Stop granting daily credits
  await supabase
    .from('profiles')
    .update({
      subscription_status: 'paused',
      // Keep existing credits, just stop granting new ones
    })
    .eq('id', userId)

  break
}

case 'customer.subscription.resumed': {
  const subscription = event.data.object as Stripe.Subscription
  const userId = subscription.metadata?.supabase_user_id

  if (!userId) break

  // Resume granting daily credits
  await supabase
    .from('profiles')
    .update({
      subscription_status: 'active',
      credits_daily: 5,
      daily_credits_expires_at: tomorrow
    })
    .eq('id', userId)

  break
}
```

---

## 🧪 Phase 6: Testing & Monitoring

### **Step 6.1: Set Up Webhook Testing**

**Install Stripe CLI:**
```bash
brew install stripe/stripe-cli/stripe
stripe login
```

**Forward webhooks to local:**
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

**Trigger test events:**
```bash
stripe trigger invoice.paid
stripe trigger invoice.payment_failed
stripe trigger charge.refunded
stripe trigger customer.subscription.updated
stripe trigger customer.subscription.deleted
```

### **Step 6.2: Create Test Checklist**

**File:** `docs/WEBHOOK_TEST_CHECKLIST.md`

```markdown
# Webhook Testing Checklist

## checkout.session.completed
- [ ] User profile updated with tier
- [ ] Monthly credits granted (50 for Plus, 100 for Pro)
- [ ] Daily credits granted (5)
- [ ] Stripe customer ID saved
- [ ] Stripe subscription ID saved
- [ ] Welcome email sent
- [ ] Credit transaction logged
- [ ] Webhook logged as success

## invoice.paid (Monthly Reset)
- [ ] Monthly credits reset to base amount
- [ ] Daily credits remain unchanged
- [ ] Credit transaction logged with type "monthly_reset"
- [ ] Monthly reset email sent
- [ ] Webhook logged as success

## invoice.payment_failed
- [ ] Payment failure logged
- [ ] Email sent with attempt count
- [ ] After 3rd attempt: User downgraded to free
- [ ] After 3rd attempt: Downgrade email sent
- [ ] Webhook logged with attempt count

## customer.subscription.updated
- [ ] Upgrade: New tier applied
- [ ] Upgrade: Credits pro-rated correctly
- [ ] Downgrade: Credits adjusted
- [ ] Subscription ID updated
- [ ] Webhook logged with tier change

## customer.subscription.deleted
- [ ] User downgraded to free
- [ ] Stripe subscription ID cleared
- [ ] Monthly credits set to 0
- [ ] Existing credits preserved (grace period)
- [ ] Cancellation email sent
- [ ] Webhook logged

## charge.refunded
- [ ] Subscription cancelled in Stripe
- [ ] User downgraded to free
- [ ] Refund logged in transactions
- [ ] Refund email sent
- [ ] Webhook logged
```

### **Step 6.3: Set Up Monitoring Dashboard**

**File:** `app/(dashboard)/admin/webhooks/page.tsx`

Create an admin dashboard to monitor:
- Recent webhook events
- Failed webhooks
- Payment failures
- Subscription status
- Credit transactions

---

## 📊 Phase 7: Analytics & Reporting

### **Step 7.1: Add Webhook Analytics**

Track important metrics:
- Total subscriptions (active, paused, cancelled)
- Monthly recurring revenue (MRR)
- Churn rate
- Payment failure rate
- Average credits used per tier
- Upgrade/downgrade trends

### **Step 7.2: Create Database Views**

```sql
-- Subscription metrics view
CREATE VIEW subscription_metrics AS
SELECT
  subscription_tier,
  COUNT(*) as total_users,
  SUM(credits) as total_credits_remaining,
  AVG(credits) as avg_credits_per_user
FROM profiles
WHERE subscription_tier != 'free'
GROUP BY subscription_tier;

-- Payment failure rate
CREATE VIEW payment_failure_metrics AS
SELECT
  DATE_TRUNC('day', created_at) as date,
  COUNT(*) as total_failures,
  COUNT(DISTINCT user_id) as unique_users
FROM webhook_logs
WHERE event_type = 'invoice.payment_failed'
  AND status = 'success'
GROUP BY date
ORDER BY date DESC;
```

---

## 🔄 Deployment Checklist

Before deploying to production:

### **Environment Variables:**
- [ ] `STRIPE_SECRET_KEY` set in production
- [ ] `STRIPE_WEBHOOK_SECRET` set in production
- [ ] `RESEND_API_KEY` set in Supabase secrets
- [ ] `NEXT_PUBLIC_SUPABASE_URL` correct
- [ ] `SUPABASE_SERVICE_ROLE_KEY` set

### **Stripe Configuration:**
- [ ] Webhook endpoint configured: `https://vibd.ai/api/stripe/webhook`
- [ ] All webhook events enabled:
  - `checkout.session.completed`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.paid`
  - `invoice.payment_failed`
  - `charge.refunded`
- [ ] Webhook signing secret saved

### **Database:**
- [ ] All migrations applied
- [ ] `payment_failures` table created
- [ ] RLS policies enabled
- [ ] Indexes created

### **Edge Functions:**
- [ ] `reset-daily-credits` deployed
- [ ] `send-email` deployed
- [ ] Cron job configured for daily reset

### **Testing:**
- [ ] All webhook test scenarios passed
- [ ] End-to-end subscription flow tested
- [ ] Payment failure flow tested
- [ ] Refund flow tested
- [ ] Monthly reset tested (wait for actual billing cycle or manually trigger)

---

## 📈 Success Metrics

After implementation, track:
- ✅ Zero duplicate credit grants
- ✅ 100% webhook success rate
- ✅ Payment failure rate < 5%
- ✅ Email delivery rate > 98%
- ✅ Zero credit system bugs reported
- ✅ Monthly reset accuracy: 100%

---

## 🆘 Troubleshooting

### **Webhook not firing:**
1. Check Stripe dashboard > Developers > Webhooks
2. Verify endpoint URL is correct
3. Check webhook signing secret matches
4. Test with Stripe CLI: `stripe listen --forward-to <url>`

### **Credits not updating:**
1. Check `webhook_logs` table for errors
2. Check `credit_transactions` for transaction history
3. Verify RPC functions work: Test in Supabase SQL editor
4. Check user's subscription_tier value

### **Payment failures not handled:**
1. Verify `invoice.payment_failed` webhook is enabled
2. Check if emails are being sent (check email logs)
3. Verify attempt_count logic
4. Check if user was downgraded after 3 attempts

### **Monthly reset not working:**
1. Check if `invoice.paid` webhook fired (Stripe dashboard)
2. Verify user's subscription is active
3. Check if invoice was for subscription renewal
4. Test manually: `stripe trigger invoice.paid`

---

## 📝 Summary

### **Phase 1 (CRITICAL):** Monthly Credit Reset
- Estimated time: 2-3 hours
- Complexity: Medium
- Impact: HIGH

### **Phase 2 (CRITICAL):** Payment Failure Handling
- Estimated time: 4-5 hours
- Complexity: High
- Impact: HIGH

### **Phase 3 (IMPORTANT):** Refund Handling
- Estimated time: 2-3 hours
- Complexity: Medium
- Impact: MEDIUM

### **Phase 4 (IMPORTANT):** Email Notifications
- Estimated time: 3-4 hours
- Complexity: Medium
- Impact: MEDIUM

### **Phase 5 (OPTIONAL):** Pause/Resume
- Estimated time: 1-2 hours
- Complexity: Low
- Impact: LOW

### **Phase 6 (REQUIRED):** Testing
- Estimated time: 3-4 hours
- Complexity: Low
- Impact: HIGH

### **Phase 7 (NICE TO HAVE):** Analytics
- Estimated time: 2-3 hours
- Complexity: Low
- Impact: LOW

**Total Estimated Time:** 17-24 hours

---

## 🎯 Next Steps

1. Review this plan with the team
2. Set up development environment for testing
3. Start with Phase 1 (Monthly Credit Reset)
4. Test thoroughly before moving to Phase 2
5. Deploy each phase incrementally
6. Monitor webhook logs after each deployment

---

**End of Implementation Plan**
