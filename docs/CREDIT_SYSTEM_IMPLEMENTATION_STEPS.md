# Credit System & Payment Integration - Step-by-Step Implementation Guide

**Version:** 1.0
**Date:** November 15, 2025
**Pricing Model:** Flat Rate (1 credit = 1 prompt)
**Tiers:** Free, Plus ($10/month), Pro ($20/month)

---

## Overview

This document provides detailed, step-by-step instructions for implementing the complete credit system and Stripe payment integration for VIBD AI.

**Total Estimated Time:** 16-20 hours
**Total Steps:** 10 major phases
**Current Status:** Phase 1 Complete (Database Schema)

---

## ✅ Phase 1: Database Schema Setup (COMPLETED)

**Status:** Complete
**Time:** 1 hour
**Files Modified:** 1 migration file

### What's Done

- ✅ Extended `profiles` table with credit columns
- ✅ Created `credit_transactions` table for audit trail
- ✅ Added PostgreSQL functions: `deduct_credits()` and `add_credits()`
- ✅ Set existing users to 30 credits with 'free' tier
- ✅ RLS policies configured

### Verification

```sql
-- Check profiles table
SELECT id, email, credits, subscription_tier FROM profiles LIMIT 5;

-- Check credit transactions table exists
SELECT * FROM credit_transactions LIMIT 5;

-- Test deduct_credits function
SELECT * FROM deduct_credits(
  'user-uuid-here',
  1,
  'generation'
);
```

---

## 🔄 Phase 2: Credit Display in UI

**Status:** Not Started
**Estimated Time:** 2 hours
**Priority:** High (needed for user visibility)

### Step 2.1: Create Credit Badge Component

**File:** `components/ui/credit-badge.tsx`

**Purpose:** Display user's credit balance in dashboard header

**Implementation:**

```typescript
// components/ui/credit-badge.tsx
'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/app/lib/supabase'
import { Zap } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface CreditBadgeProps {
  userId?: string
}

export function CreditBadge({ userId }: CreditBadgeProps) {
  const [credits, setCredits] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    fetchCredits()

    // Subscribe to credit changes
    const subscription = supabase
      .channel('credit-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: userId ? `id=eq.${userId}` : undefined,
        },
        (payload) => {
          setCredits(payload.new.credits)
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [userId])

  async function fetchCredits() {
    try {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('credits, credits_monthly, credits_daily, credits_rollover, subscription_tier')
        .eq('id', user.id)
        .single()

      if (error) throw error

      setCredits(data.credits)
    } catch (error) {
      console.error('Error fetching credits:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Zap className="h-4 w-4" />
        <span>Loading...</span>
      </div>
    )
  }

  if (credits === null) return null

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-primary/10 text-primary cursor-pointer hover:bg-primary/20 transition-colors">
            <Zap className="h-4 w-4 fill-current" />
            <span className="font-medium">{credits}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>You have {credits} credits remaining</p>
          <p className="text-xs text-muted-foreground mt-1">
            1 credit = 1 generation
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
```

**Lines of Code:** ~90 lines

### Step 2.2: Add Credit Badge to Dashboard Header

**Files to Modify:**
- `components/layout/Header.tsx` (or wherever your main nav is)
- `app/(dashboard)/layout.tsx`

**Implementation:**

```typescript
// components/layout/Header.tsx
import { CreditBadge } from '@/components/ui/credit-badge'

export function Header() {
  return (
    <header className="border-b">
      <div className="flex h-16 items-center px-4 gap-4">
        {/* Existing nav items */}
        <nav className="flex items-center space-x-4">
          {/* ... existing nav items ... */}
        </nav>

        {/* Add Credit Badge */}
        <div className="ml-auto flex items-center gap-4">
          <CreditBadge />
          {/* Other header items (avatar, settings, etc.) */}
        </div>
      </div>
    </header>
  )
}
```

**Lines of Code:** ~5 lines added

### Step 2.3: Create Credit Details Modal (Optional but Recommended)

**File:** `components/modals/credit-details-modal.tsx`

**Purpose:** Show detailed credit breakdown when user clicks on badge

```typescript
// components/modals/credit-details-modal.tsx
'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/app/lib/supabase'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Zap, TrendingUp, Calendar, Gift } from 'lucide-react'

interface CreditDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface CreditBreakdown {
  total: number
  monthly: number
  daily: number
  rollover: number
  tier: string
}

export function CreditDetailsModal({ open, onOpenChange }: CreditDetailsModalProps) {
  const [breakdown, setBreakdown] = useState<CreditBreakdown | null>(null)
  const supabase = createClient()

  useEffect(() => {
    if (open) {
      fetchCreditBreakdown()
    }
  }, [open])

  async function fetchCreditBreakdown() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('profiles')
      .select('credits, credits_monthly, credits_daily, credits_rollover, subscription_tier')
      .eq('id', user.id)
      .single()

    if (data) {
      setBreakdown({
        total: data.credits,
        monthly: data.credits_monthly || 0,
        daily: data.credits_daily || 0,
        rollover: data.credits_rollover || 0,
        tier: data.subscription_tier || 'free',
      })
    }
  }

  if (!breakdown) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Your Credits</DialogTitle>
          <DialogDescription>
            Credit breakdown and usage details
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Total Credits */}
          <div className="flex items-center justify-between p-4 bg-primary/10 rounded-lg">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              <span className="font-medium">Total Credits</span>
            </div>
            <span className="text-2xl font-bold">{breakdown.total}</span>
          </div>

          {/* Breakdown */}
          <div className="space-y-2">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Monthly Credits</span>
              </div>
              <span className="font-medium">{breakdown.monthly}</span>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Daily Credits</span>
              </div>
              <span className="font-medium">{breakdown.daily}</span>
            </div>

            {breakdown.rollover > 0 && (
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Rollover Credits</span>
                </div>
                <span className="font-medium">{breakdown.rollover}</span>
              </div>
            )}
          </div>

          {/* Current Tier */}
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Current Plan</p>
            <p className="text-lg font-semibold capitalize">{breakdown.tier}</p>
          </div>

          {/* Upgrade CTA */}
          {breakdown.tier === 'free' && (
            <Button className="w-full" onClick={() => {
              window.location.href = '/pricing'
            }}>
              Upgrade for More Credits
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
```

**Lines of Code:** ~120 lines

### Verification Checklist

- [ ] Credit badge displays in dashboard header
- [ ] Shows correct credit count for logged-in user
- [ ] Updates in real-time when credits change
- [ ] Tooltip shows on hover
- [ ] Modal shows detailed breakdown (if implemented)
- [ ] Works on mobile responsive view

---

## 🔄 Phase 3: Credit Check Before Generation

**Status:** Not Started
**Estimated Time:** 3 hours
**Priority:** Critical (blocks all generation)

### Step 3.1: Create Credit Check Hook

**File:** `lib/hooks/useCreditCheck.ts`

**Purpose:** Reusable hook to check if user has enough credits

```typescript
// lib/hooks/useCreditCheck.ts
import { useState } from 'react'
import { createClient } from '@/app/lib/supabase'

interface CreditCheckResult {
  hasEnoughCredits: boolean
  currentCredits: number
  requiredCredits: number
  error?: string
}

export function useCreditCheck() {
  const [checking, setChecking] = useState(false)
  const supabase = createClient()

  async function checkCredits(requiredCredits: number = 1): Promise<CreditCheckResult> {
    setChecking(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        return {
          hasEnoughCredits: false,
          currentCredits: 0,
          requiredCredits,
          error: 'User not authenticated',
        }
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', user.id)
        .single()

      if (error) throw error

      const hasEnough = data.credits >= requiredCredits

      return {
        hasEnoughCredits: hasEnough,
        currentCredits: data.credits,
        requiredCredits,
      }
    } catch (error) {
      console.error('Error checking credits:', error)
      return {
        hasEnoughCredits: false,
        currentCredits: 0,
        requiredCredits,
        error: 'Failed to check credits',
      }
    } finally {
      setChecking(false)
    }
  }

  async function deductCredits(amount: number = 1): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return false

      const { data, error } = await supabase.rpc('deduct_credits', {
        p_user_id: user.id,
        p_amount: amount,
        p_transaction_type: 'generation',
      })

      if (error) throw error

      return data[0]?.success || false
    } catch (error) {
      console.error('Error deducting credits:', error)
      return false
    }
  }

  async function refundCredits(amount: number = 1): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return false

      const { data, error } = await supabase.rpc('add_credits', {
        p_user_id: user.id,
        p_amount: amount,
        p_transaction_type: 'refund',
      })

      if (error) throw error

      return data[0]?.success || false
    } catch (error) {
      console.error('Error refunding credits:', error)
      return false
    }
  }

  return {
    checking,
    checkCredits,
    deductCredits,
    refundCredits,
  }
}
```

**Lines of Code:** ~95 lines

### Step 3.2: Create Insufficient Credits Modal

**File:** `components/modals/insufficient-credits-modal.tsx`

```typescript
// components/modals/insufficient-credits-modal.tsx
'use client'

import { AlertTriangle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

interface InsufficientCreditsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentCredits: number
  requiredCredits: number
}

export function InsufficientCreditsModal({
  open,
  onOpenChange,
  currentCredits,
  requiredCredits,
}: InsufficientCreditsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <DialogTitle>Insufficient Credits</DialogTitle>
          </div>
          <DialogDescription>
            You need {requiredCredits} credit{requiredCredits > 1 ? 's' : ''} but have {currentCredits}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Your options:</p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>Wait for daily reset (+5 credits at midnight UTC)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>Purchase additional credits</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>Upgrade to Plus ($10/month for 50 monthly credits)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>Upgrade to Pro ($20/month for 100 monthly credits)</span>
              </li>
            </ul>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Link href="/pricing">
            <Button>View Plans</Button>
          </Link>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

**Lines of Code:** ~70 lines

### Step 3.3: Integrate Credit Check into Generation Flow

**File to Modify:** `app/(dashboard)/project/[id]/page.tsx`

**Changes Needed:**

```typescript
// In app/(dashboard)/project/[id]/page.tsx

import { useCreditCheck } from '@/lib/hooks/useCreditCheck'
import { InsufficientCreditsModal } from '@/components/modals/insufficient-credits-modal'

export default function ProjectPage() {
  // Existing state...
  const v3 = useV3Generation()
  const { checkCredits, deductCredits, refundCredits } = useCreditCheck()

  const [showInsufficientCredits, setShowInsufficientCredits] = useState(false)
  const [creditCheckResult, setCreditCheckResult] = useState<any>(null)

  async function handleGenerate(prompt: string) {
    // 1. Check credits BEFORE generation
    const creditCheck = await checkCredits(1)

    if (!creditCheck.hasEnoughCredits) {
      setCreditCheckResult(creditCheck)
      setShowInsufficientCredits(true)
      return
    }

    // 2. Deduct credits immediately (optimistic)
    const deducted = await deductCredits(1)

    if (!deducted) {
      toast.error('Failed to deduct credits')
      return
    }

    // 3. Start generation
    try {
      await v3.startGeneration(messages, projectId)

      // Success! Credits already deducted
      toast.success('App generated successfully!')

    } catch (error) {
      // 4. Refund credits if generation failed
      await refundCredits(1)

      toast.error('Generation failed. Credit refunded.')
      console.error('Generation error:', error)
    }
  }

  return (
    <>
      {/* Existing UI */}

      {/* Add Insufficient Credits Modal */}
      <InsufficientCreditsModal
        open={showInsufficientCredits}
        onOpenChange={setShowInsufficientCredits}
        currentCredits={creditCheckResult?.currentCredits || 0}
        requiredCredits={1}
      />
    </>
  )
}
```

**Lines of Code:** ~40 lines modified

### Verification Checklist

- [ ] Credit check happens before generation starts
- [ ] Modal shows if insufficient credits
- [ ] Credits deducted immediately on generation
- [ ] Credits refunded if generation fails
- [ ] Credit balance updates in UI after deduction
- [ ] Toast notifications show appropriate messages

---

## 🔄 Phase 4: Stripe Account Setup

**Status:** Not Started
**Estimated Time:** 1 hour
**Priority:** High (required for payments)

### Step 4.1: Create Stripe Account

1. Go to https://stripe.com
2. Sign up for account (use business email)
3. Complete business verification
4. Enable test mode for development

### Step 4.2: Create Products in Stripe Dashboard

**Plus Tier Product:**
```
Product Name: VIBD Plus
Description: 50 monthly credits + 5 daily credits
Price: $10/month (recurring)
Metadata:
  - tier: plus
  - credits_monthly: 50
  - credits_daily: 5
  - rollover_max: 100
```

**Pro Tier Product:**
```
Product Name: VIBD Pro
Description: 100 monthly credits + 5 daily credits
Price: $20/month (recurring)
Metadata:
  - tier: pro
  - credits_monthly: 100
  - credits_daily: 5
  - rollover_max: 200
```

### Step 4.3: Create Credit Packages (One-Time Payments)

**10 Credits Pack:**
```
Product Name: 10 Credits
Price: $5 (one-time)
Metadata:
  - credits: 10
  - type: one-time
```

**50 Credits Pack:**
```
Product Name: 50 Credits
Price: $20 (one-time)
Metadata:
  - credits: 50
  - type: one-time
  - discount: 20% off
```

**100 Credits Pack:**
```
Product Name: 100 Credits
Price: $35 (one-time)
Metadata:
  - credits: 100
  - type: one-time
  - discount: 30% off
```

### Step 4.4: Get API Keys

1. Go to Stripe Dashboard → Developers → API Keys
2. Copy **Publishable key** (starts with `pk_test_`)
3. Copy **Secret key** (starts with `sk_test_`)
4. Keep these safe for next step

### Step 4.5: Set Up Webhook Endpoint

1. Go to Stripe Dashboard → Developers → Webhooks
2. Click "Add endpoint"
3. URL: `https://yourdomain.com/api/stripe/webhook`
4. Events to listen for:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `checkout.session.completed`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
5. Copy **Webhook signing secret** (starts with `whsec_`)

### Step 4.6: Add Environment Variables

**File:** `.env.local`

```bash
# Stripe Keys (Test Mode)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx

# Stripe Price IDs (get from Stripe Dashboard after creating products)
STRIPE_PLUS_PRICE_ID=price_xxxxx
STRIPE_PRO_PRICE_ID=price_xxxxx

# One-time credit packs
STRIPE_CREDITS_10_PRICE_ID=price_xxxxx
STRIPE_CREDITS_50_PRICE_ID=price_xxxxx
STRIPE_CREDITS_100_PRICE_ID=price_xxxxx
```

### Verification Checklist

- [ ] Stripe account created and verified
- [ ] Test mode enabled
- [ ] Plus and Pro products created
- [ ] Credit pack products created
- [ ] API keys copied to .env.local
- [ ] Webhook endpoint configured
- [ ] Webhook secret copied to .env.local

---

## 🔄 Phase 5: Stripe Checkout Integration

**Status:** Not Started
**Estimated Time:** 3 hours
**Priority:** High

### Step 5.1: Install Stripe SDK

```bash
npm install @stripe/stripe-js stripe
```

### Step 5.2: Create Stripe Client Utility

**File:** `lib/stripe.ts`

```typescript
// lib/stripe.ts
import { loadStripe, Stripe } from '@stripe/stripe-js'

let stripePromise: Promise<Stripe | null>

export function getStripe(): Promise<Stripe | null> {
  if (!stripePromise) {
    stripePromise = loadStripe(
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
    )
  }
  return stripePromise
}
```

**Lines of Code:** ~10 lines

### Step 5.3: Create Checkout API Route

**File:** `app/api/stripe/checkout/route.ts`

```typescript
// app/api/stripe/checkout/route.ts
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@/app/lib/supabase'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia',
})

export async function POST(req: NextRequest) {
  try {
    const { tier, type } = await req.json()

    // Get user from Supabase
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get or create Stripe customer
    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_customer_id, email')
      .eq('id', user.id)
      .single()

    let customerId = profile?.stripe_customer_id

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: profile?.email || user.email!,
        metadata: {
          supabase_user_id: user.id,
        },
      })
      customerId = customer.id

      // Save customer ID to profile
      await supabase
        .from('profiles')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id)
    }

    // Determine price ID based on tier/type
    let priceId: string
    let mode: 'subscription' | 'payment' = 'subscription'

    if (type === 'credits') {
      // One-time credit purchase
      mode = 'payment'
      if (tier === '10') priceId = process.env.STRIPE_CREDITS_10_PRICE_ID!
      else if (tier === '50') priceId = process.env.STRIPE_CREDITS_50_PRICE_ID!
      else if (tier === '100') priceId = process.env.STRIPE_CREDITS_100_PRICE_ID!
      else {
        return NextResponse.json(
          { error: 'Invalid credit package' },
          { status: 400 }
        )
      }
    } else {
      // Subscription
      if (tier === 'plus') priceId = process.env.STRIPE_PLUS_PRICE_ID!
      else if (tier === 'pro') priceId = process.env.STRIPE_PRO_PRICE_ID!
      else {
        return NextResponse.json(
          { error: 'Invalid tier' },
          { status: 400 }
        )
      }
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${req.headers.get('origin')}/dashboard?checkout=success`,
      cancel_url: `${req.headers.get('origin')}/pricing?checkout=cancelled`,
      metadata: {
        supabase_user_id: user.id,
        tier: tier,
        type: type || 'subscription',
      },
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Stripe checkout error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

**Lines of Code:** ~100 lines

### Step 5.4: Create Webhook Handler

**File:** `app/api/stripe/webhook/route.ts`

```typescript
// app/api/stripe/webhook/route.ts
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia',
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

// Use service role for admin operations
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get('stripe-signature')!

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      webhookSecret
    )
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message)
    return NextResponse.json(
      { error: 'Invalid signature' },
      { status: 400 }
    )
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionUpdate(event.data.object as Stripe.Subscription)
        break

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break

      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session)
        break

      case 'invoice.payment_succeeded':
        await handlePaymentSucceeded(event.data.object as Stripe.Invoice)
        break

      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object as Stripe.Invoice)
        break

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook handler error:', error)
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    )
  }
}

async function handleSubscriptionUpdate(subscription: Stripe.Subscription) {
  const userId = subscription.metadata.supabase_user_id
  const tier = subscription.metadata.tier

  if (!userId) {
    console.error('No user ID in subscription metadata')
    return
  }

  // Determine monthly credits based on tier
  const creditsMonthly = tier === 'plus' ? 50 : tier === 'pro' ? 100 : 0

  // Update user profile
  await supabaseAdmin
    .from('profiles')
    .update({
      subscription_tier: tier,
      stripe_subscription_id: subscription.id,
      credits_monthly: creditsMonthly,
    })
    .eq('id', userId)

  // Grant initial monthly credits
  await supabaseAdmin.rpc('add_credits', {
    p_user_id: userId,
    p_amount: creditsMonthly,
    p_transaction_type: 'subscription',
  })
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const userId = subscription.metadata.supabase_user_id

  if (!userId) return

  // Downgrade to free tier
  await supabaseAdmin
    .from('profiles')
    .update({
      subscription_tier: 'free',
      stripe_subscription_id: null,
      credits_monthly: 0,
    })
    .eq('id', userId)

  // Note: We keep existing credits, just stop granting new monthly ones
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.supabase_user_id
  const type = session.metadata?.type

  if (!userId) return

  if (type === 'credits') {
    // One-time credit purchase
    const tier = session.metadata?.tier
    let credits = 0

    if (tier === '10') credits = 10
    else if (tier === '50') credits = 50
    else if (tier === '100') credits = 100

    if (credits > 0) {
      await supabaseAdmin.rpc('add_credits', {
        p_user_id: userId,
        p_amount: credits,
        p_transaction_type: 'purchase',
      })
    }
  }
  // Subscription handling is done in subscription.created event
}

async function handlePaymentSucceeded(invoice: Stripe.Invoice) {
  // Additional logic if needed for recurring payments
  console.log('Payment succeeded:', invoice.id)
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  // Notify user, perhaps suspend account
  console.error('Payment failed:', invoice.id)
}
```

**Lines of Code:** ~180 lines

### Step 5.5: Create Upgrade Button Component

**File:** `components/ui/upgrade-button.tsx`

```typescript
// components/ui/upgrade-button.tsx
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface UpgradeButtonProps {
  tier: 'plus' | 'pro'
  type?: 'subscription' | 'credits'
  children?: React.ReactNode
  variant?: 'default' | 'outline' | 'ghost'
}

export function UpgradeButton({
  tier,
  type = 'subscription',
  children,
  variant = 'default',
}: UpgradeButtonProps) {
  const [loading, setLoading] = useState(false)

  async function handleUpgrade() {
    setLoading(true)

    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tier, type }),
      })

      const { url, error } = await response.json()

      if (error) {
        toast.error(error)
        return
      }

      // Redirect to Stripe checkout
      window.location.href = url
    } catch (error) {
      console.error('Upgrade error:', error)
      toast.error('Failed to start checkout')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      onClick={handleUpgrade}
      disabled={loading}
      variant={variant}
    >
      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {children || `Upgrade to ${tier === 'plus' ? 'Plus' : 'Pro'}`}
    </Button>
  )
}
```

**Lines of Code:** ~60 lines

### Verification Checklist

- [ ] Stripe SDK installed
- [ ] Checkout API route returns valid session URL
- [ ] Webhook endpoint receives events from Stripe
- [ ] Subscription creation updates user profile
- [ ] Credits granted on subscription
- [ ] One-time credit purchases work
- [ ] Webhook signature verification passes
- [ ] User can complete checkout successfully

---

## 🔄 Phase 6: Pricing Page

**Status:** Not Started
**Estimated Time:** 2 hours
**Priority:** Medium

### Step 6.1: Create Pricing Page

**File:** `app/(marketing)/pricing/page.tsx`

```typescript
// app/(marketing)/pricing/page.tsx
import { Check } from 'lucide-react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { UpgradeButton } from '@/components/ui/upgrade-button'

const tiers = [
  {
    name: 'Free',
    price: 0,
    description: 'Perfect for testing and learning',
    features: [
      '5 daily credits (150/month max)',
      'Basic app generation',
      'Community templates',
      '24-hour project saves',
      'Community support',
    ],
    limitations: [
      'No rollover credits',
      'Limited project saves',
    ],
    cta: 'Get Started',
    highlighted: false,
  },
  {
    name: 'Plus',
    price: 10,
    badge: 'Best Value',
    description: 'For hobbyists and side projects',
    features: [
      '50 monthly credits + 5 daily',
      'Up to 200 generations/month',
      'Unlimited project saves',
      'GitHub export',
      'Rollover up to 100 credits',
      'Basic support',
    ],
    cta: 'Upgrade to Plus',
    tier: 'plus' as const,
    highlighted: true,
  },
  {
    name: 'Pro',
    price: 20,
    badge: 'Most Popular',
    description: 'For professionals and agencies',
    features: [
      '100 monthly credits + 5 daily',
      'Up to 250 generations/month',
      'Everything in Plus',
      'Vercel deployment',
      'Rollover up to 200 credits',
      'Priority support',
      'Advanced templates',
    ],
    cta: 'Upgrade to Pro',
    tier: 'pro' as const,
    highlighted: false,
  },
]

export default function PricingPage() {
  return (
    <div className="container py-24 sm:py-32">
      <div className="mx-auto max-w-2xl text-center mb-16">
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
          Simple, transparent pricing
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted-foreground">
          Choose the plan that fits your needs. All plans include our core app generation features.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 max-w-7xl mx-auto">
        {tiers.map((tier) => (
          <Card
            key={tier.name}
            className={`relative ${
              tier.highlighted
                ? 'border-primary shadow-lg scale-105'
                : ''
            }`}
          >
            {tier.badge && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
                  {tier.badge}
                </span>
              </div>
            )}

            <CardHeader>
              <CardTitle className="text-2xl">{tier.name}</CardTitle>
              <CardDescription>{tier.description}</CardDescription>
              <div className="mt-4">
                <span className="text-4xl font-bold">${tier.price}</span>
                <span className="text-muted-foreground">/month</span>
              </div>
            </CardHeader>

            <CardContent>
              <ul className="space-y-3">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>
            </CardContent>

            <CardFooter>
              {tier.tier ? (
                <UpgradeButton
                  tier={tier.tier}
                  variant={tier.highlighted ? 'default' : 'outline'}
                  className="w-full"
                >
                  {tier.cta}
                </UpgradeButton>
              ) : (
                <Button variant="outline" className="w-full" asChild>
                  <a href="/signup">{tier.cta}</a>
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* FAQ Section */}
      <div className="mt-24 max-w-3xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-12">
          Frequently Asked Questions
        </h2>

        <div className="space-y-6">
          <div>
            <h3 className="font-semibold mb-2">How do credits work?</h3>
            <p className="text-muted-foreground">
              1 credit = 1 app generation. All prompts cost the same, whether simple or complex.
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Do credits roll over?</h3>
            <p className="text-muted-foreground">
              On Plus and Pro plans, unused monthly credits roll over to the next month (up to 100 for Plus, 200 for Pro). Daily credits don't roll over.
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Can I cancel anytime?</h3>
            <p className="text-muted-foreground">
              Yes! You can cancel your subscription anytime. You'll keep your remaining credits but won't receive new monthly credits.
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Can I buy additional credits?</h3>
            <p className="text-muted-foreground">
              Yes! You can purchase credit packs (10, 50, or 100 credits) at any time, regardless of your plan.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
```

**Lines of Code:** ~160 lines

### Verification Checklist

- [ ] Pricing page displays all 3 tiers
- [ ] Prices and features match documentation
- [ ] Upgrade buttons work for Plus and Pro
- [ ] Free tier button links to signup
- [ ] Page is mobile responsive
- [ ] FAQ section displays correctly

---

## 🔄 Phase 7: Billing Dashboard

**Status:** Not Started
**Estimated Time:** 3 hours
**Priority:** Medium

### Step 7.1: Create Billing Page

**File:** `app/(dashboard)/settings/billing/page.tsx`

```typescript
// app/(dashboard)/settings/billing/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/app/lib/supabase'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Calendar, Zap, TrendingUp, Gift } from 'lucide-react'

interface CreditInfo {
  total: number
  monthly: number
  daily: number
  rollover: number
  tier: string
  monthlyAllocation: number
}

interface Transaction {
  id: string
  created_at: string
  amount: number
  transaction_type: string
  balance_after: number
}

export default function BillingPage() {
  const [credits, setCredits] = useState<CreditInfo | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    fetchBillingData()
  }, [])

  async function fetchBillingData() {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Get credit info
      const { data: profile } = await supabase
        .from('profiles')
        .select('credits, credits_monthly, credits_daily, credits_rollover, subscription_tier')
        .eq('id', user.id)
        .single()

      if (profile) {
        const monthlyAllocation =
          profile.subscription_tier === 'plus' ? 50 :
          profile.subscription_tier === 'pro' ? 100 : 0

        setCredits({
          total: profile.credits,
          monthly: profile.credits_monthly || 0,
          daily: profile.credits_daily || 0,
          rollover: profile.credits_rollover || 0,
          tier: profile.subscription_tier,
          monthlyAllocation,
        })
      }

      // Get recent transactions
      const { data: txns } = await supabase
        .from('credit_transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10)

      if (txns) {
        setTransactions(txns)
      }
    } catch (error) {
      console.error('Error fetching billing data:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleManageSubscription() {
    // Redirect to Stripe portal
    const response = await fetch('/api/stripe/portal', {
      method: 'POST',
    })

    const { url } = await response.json()
    window.location.href = url
  }

  if (loading) {
    return <div>Loading...</div>
  }

  if (!credits) {
    return <div>Error loading billing information</div>
  }

  const usedCredits = credits.monthlyAllocation - credits.monthly
  const usagePercentage = credits.monthlyAllocation > 0
    ? (usedCredits / credits.monthlyAllocation) * 100
    : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Billing & Credits</h1>
        <p className="text-muted-foreground mt-2">
          Manage your subscription and view credit usage
        </p>
      </div>

      {/* Current Plan */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Current Plan</CardTitle>
              <CardDescription>
                {credits.tier === 'free' && 'Free tier'}
                {credits.tier === 'plus' && 'Plus - $10/month'}
                {credits.tier === 'pro' && 'Pro - $20/month'}
              </CardDescription>
            </div>
            <Badge variant="secondary" className="capitalize">
              {credits.tier}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {credits.tier !== 'free' && (
            <Button onClick={handleManageSubscription}>
              Manage Subscription
            </Button>
          )}
          {credits.tier === 'free' && (
            <Button asChild>
              <a href="/pricing">Upgrade Plan</a>
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Credit Balance */}
      <Card>
        <CardHeader>
          <CardTitle>Credit Balance</CardTitle>
          <CardDescription>Your available credits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-primary/10 rounded-lg">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              <span className="font-medium">Total Credits</span>
            </div>
            <span className="text-3xl font-bold">{credits.total}</span>
          </div>

          {/* Breakdown */}
          <div className="grid gap-3">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Monthly Credits</span>
              </div>
              <span className="font-medium">{credits.monthly}</span>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Daily Credits</span>
              </div>
              <span className="font-medium">{credits.daily}</span>
            </div>

            {credits.rollover > 0 && (
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Rollover Credits</span>
                </div>
                <span className="font-medium">{credits.rollover}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Usage This Month */}
      {credits.monthlyAllocation > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Usage This Month</CardTitle>
            <CardDescription>
              {usedCredits} of {credits.monthlyAllocation} monthly credits used
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={usagePercentage} className="h-2" />
            <p className="text-sm text-muted-foreground mt-2">
              {credits.monthly} credits remaining
            </p>
          </CardContent>
        </Card>
      )}

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Your credit transaction history</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {transactions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No transactions yet</p>
            ) : (
              transactions.map((txn) => (
                <div
                  key={txn.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="text-sm font-medium capitalize">
                        {txn.transaction_type.replace('_', ' ')}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(txn.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-medium ${
                      txn.amount > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {txn.amount > 0 ? '+' : ''}{txn.amount}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Balance: {txn.balance_after}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
```

**Lines of Code:** ~260 lines

### Step 7.2: Create Stripe Portal API Route

**File:** `app/api/stripe/portal/route.ts`

```typescript
// app/api/stripe/portal/route.ts
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@/app/lib/supabase'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia',
})

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get Stripe customer ID
    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_customer_id')
      .eq('id', user.id)
      .single()

    if (!profile?.stripe_customer_id) {
      return NextResponse.json(
        { error: 'No Stripe customer found' },
        { status: 404 }
      )
    }

    // Create portal session
    const session = await stripe.billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${req.headers.get('origin')}/settings/billing`,
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Portal session error:', error)
    return NextResponse.json(
      { error: 'Failed to create portal session' },
      { status: 500 }
    )
  }
}
```

**Lines of Code:** ~50 lines

### Verification Checklist

- [ ] Billing page displays current plan
- [ ] Shows credit breakdown correctly
- [ ] Usage progress bar accurate
- [ ] Transaction history displays
- [ ] "Manage Subscription" redirects to Stripe portal
- [ ] Stripe portal allows cancellation
- [ ] Cancellation updates tier to 'free'

---

## 🔄 Phase 8: Daily Credit Reset

**Status:** Not Started
**Estimated Time:** 2 hours
**Priority:** Medium

### Option A: On-Demand Reset (Recommended)

**File:** `lib/utils/credit-reset.ts`

```typescript
// lib/utils/credit-reset.ts
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function checkAndResetDailyCredits(userId: string): Promise<boolean> {
  try {
    // Get user's last reset timestamp
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('last_daily_reset, credits')
      .eq('id', userId)
      .single()

    if (!profile) return false

    const lastReset = profile.last_daily_reset
      ? new Date(profile.last_daily_reset)
      : new Date(0)

    const now = new Date()
    const hoursSinceReset = (now.getTime() - lastReset.getTime()) / (1000 * 60 * 60)

    // Reset if more than 24 hours have passed
    if (hoursSinceReset >= 24) {
      // Add 5 daily credits
      const { data, error } = await supabaseAdmin.rpc('add_credits', {
        p_user_id: userId,
        p_amount: 5,
        p_transaction_type: 'daily_reset',
      })

      if (error) throw error

      // Update last reset timestamp
      await supabaseAdmin
        .from('profiles')
        .update({ last_daily_reset: now.toISOString() })
        .eq('id', userId)

      return true
    }

    return false
  } catch (error) {
    console.error('Daily reset error:', error)
    return false
  }
}
```

**Lines of Code:** ~50 lines

**Migration to add column:**
```sql
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS last_daily_reset TIMESTAMP WITH TIME ZONE;
```

**Call this on user login:**
```typescript
// In your auth callback or dashboard layout
useEffect(() => {
  const resetDaily = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await checkAndResetDailyCredits(user.id)
    }
  }
  resetDaily()
}, [])
```

### Option B: Scheduled Cron Job

**File:** `.github/workflows/daily-credit-reset.yml`

```yaml
name: Daily Credit Reset

on:
  schedule:
    # Runs at 00:00 UTC every day
    - cron: '0 0 * * *'
  workflow_dispatch: # Allow manual trigger

jobs:
  reset-credits:
    runs-on: ubuntu-latest
    steps:
      - name: Call reset endpoint
        run: |
          curl -X POST https://yourdomain.com/api/cron/daily-reset \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
```

**API Route:** `app/api/cron/daily-reset/route.ts`

```typescript
// app/api/cron/daily-reset/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: NextRequest) {
  // Verify cron secret
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Get all active users
    const { data: users } = await supabaseAdmin
      .from('profiles')
      .select('id')

    if (!users) {
      return NextResponse.json({ error: 'No users found' }, { status: 404 })
    }

    // Reset credits for each user
    let resetCount = 0
    for (const user of users) {
      const { error } = await supabaseAdmin.rpc('add_credits', {
        p_user_id: user.id,
        p_amount: 5,
        p_transaction_type: 'daily_reset',
      })

      if (!error) resetCount++
    }

    return NextResponse.json({
      success: true,
      message: `Reset credits for ${resetCount} users`,
    })
  } catch (error) {
    console.error('Cron reset error:', error)
    return NextResponse.json(
      { error: 'Reset failed' },
      { status: 500 }
    )
  }
}
```

### Verification Checklist

- [ ] Daily reset logic implemented
- [ ] Credits added correctly (5 per user)
- [ ] Transaction logged as 'daily_reset'
- [ ] Timestamp updated to prevent double reset
- [ ] Works for all user tiers
- [ ] Cron job scheduled (if using Option B)

---

## 🔄 Phase 9: Monthly Rollover Logic

**Status:** Not Started
**Estimated Time:** 2 hours
**Priority:** Low (can implement later)

### Implementation

**File:** `app/api/cron/monthly-rollover/route.ts`

```typescript
// app/api/cron/monthly-rollover/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: NextRequest) {
  // Verify cron secret
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Get all paid users (Plus and Pro)
    const { data: users } = await supabaseAdmin
      .from('profiles')
      .select('id, subscription_tier, credits_monthly, credits_rollover')
      .in('subscription_tier', ['plus', 'pro'])

    if (!users) {
      return NextResponse.json({ success: true, message: 'No paid users' })
    }

    let processedCount = 0

    for (const user of users) {
      const monthlyAllocation = user.subscription_tier === 'plus' ? 50 : 100
      const maxRollover = user.subscription_tier === 'plus' ? 100 : 200

      // Calculate unused credits
      const unusedCredits = user.credits_monthly

      // Calculate new rollover (capped at max)
      const newRollover = Math.min(unusedCredits, maxRollover)

      // Update profile
      await supabaseAdmin
        .from('profiles')
        .update({
          credits_monthly: monthlyAllocation,
          credits_rollover: newRollover,
        })
        .eq('id', user.id)

      // Log rollover transaction
      if (newRollover > 0) {
        await supabaseAdmin.rpc('add_credits', {
          p_user_id: user.id,
          p_amount: 0, // No actual change, just logging
          p_transaction_type: 'rollover',
        })
      }

      processedCount++
    }

    return NextResponse.json({
      success: true,
      message: `Processed rollover for ${processedCount} users`,
    })
  } catch (error) {
    console.error('Monthly rollover error:', error)
    return NextResponse.json(
      { error: 'Rollover failed' },
      { status: 500 }
    )
  }
}
```

**Cron Job:** `.github/workflows/monthly-rollover.yml`

```yaml
name: Monthly Rollover

on:
  schedule:
    # Runs at 00:00 UTC on the 1st of every month
    - cron: '0 0 1 * *'
  workflow_dispatch:

jobs:
  rollover:
    runs-on: ubuntu-latest
    steps:
      - name: Call rollover endpoint
        run: |
          curl -X POST https://yourdomain.com/api/cron/monthly-rollover \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
```

### Verification Checklist

- [ ] Rollover logic calculates correctly
- [ ] Respects max rollover limits (Plus: 100, Pro: 200)
- [ ] Grants new monthly allocation
- [ ] Transaction logged
- [ ] Cron scheduled for 1st of month

---

## 🔄 Phase 10: Testing & Polish

**Status:** Not Started
**Estimated Time:** 4 hours
**Priority:** Critical

### Test Scenarios

#### Credit System Tests

1. **Credit Display**
   - [ ] Credit badge shows correct count
   - [ ] Updates in real-time after generation
   - [ ] Shows breakdown in modal

2. **Credit Deduction**
   - [ ] 1 credit deducted per generation
   - [ ] Transaction logged in database
   - [ ] Balance updates immediately

3. **Insufficient Credits**
   - [ ] Modal appears when balance = 0
   - [ ] Generation blocked
   - [ ] Upgrade prompts shown

4. **Credit Refund**
   - [ ] Refunded if generation fails
   - [ ] Transaction logged as 'refund'

#### Payment Tests (Stripe Test Mode)

1. **Subscription Flow**
   - [ ] Plus checkout works ($10/month)
   - [ ] Pro checkout works ($20/month)
   - [ ] User redirected to Stripe
   - [ ] Can complete payment with test card: `4242 4242 4242 4242`

2. **Webhook Handling**
   - [ ] Subscription created webhook updates profile
   - [ ] Credits granted on subscription
   - [ ] Cancellation downgrades to free

3. **One-Time Purchases**
   - [ ] 10 credits package works
   - [ ] 50 credits package works
   - [ ] 100 credits package works
   - [ ] Credits added to balance

#### Billing Dashboard Tests

1. **Display**
   - [ ] Shows current plan
   - [ ] Displays credit breakdown
   - [ ] Transaction history correct

2. **Stripe Portal**
   - [ ] Redirects to portal
   - [ ] Can update payment method
   - [ ] Can cancel subscription

### Test Cards (Stripe Test Mode)

```
Success: 4242 4242 4242 4242
Decline: 4000 0000 0000 0002
Requires 3DS: 4000 0027 6000 3184
```

### Manual Testing Checklist

- [ ] Sign up as new user → gets 30 credits
- [ ] Generate app → deducts 1 credit
- [ ] Run out of credits → see insufficient modal
- [ ] Upgrade to Plus → subscription created
- [ ] Receive 50 monthly credits
- [ ] Generate 10 apps → credits deducted correctly
- [ ] View billing page → see transactions
- [ ] Cancel subscription → tier changes to free
- [ ] Purchase credit pack → credits added
- [ ] Daily reset → +5 credits added

---

## Environment Variables Summary

**Required for Production:**

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Stripe Price IDs
STRIPE_PLUS_PRICE_ID=
STRIPE_PRO_PRICE_ID=
STRIPE_CREDITS_10_PRICE_ID=
STRIPE_CREDITS_50_PRICE_ID=
STRIPE_CREDITS_100_PRICE_ID=

# Cron (for automated tasks)
CRON_SECRET=
```

---

## Deployment Checklist

### Before Launch

- [ ] All 10 phases completed
- [ ] All tests passing
- [ ] Environment variables set in production
- [ ] Stripe webhook configured for production domain
- [ ] Stripe account in production mode
- [ ] Database migrations applied to production
- [ ] Cron jobs scheduled (if using scheduled approach)

### Launch Day

- [ ] Monitor Stripe webhook logs
- [ ] Monitor credit deductions
- [ ] Check for errors in Sentry/logs
- [ ] Test subscription flow end-to-end
- [ ] Test credit purchases

### Post-Launch

- [ ] Monitor conversion rates
- [ ] Track credit usage patterns
- [ ] Identify heavy users
- [ ] Adjust pricing if needed
- [ ] Optimize costs

---

## Implementation Timeline

| Phase | Task | Time | Dependencies |
|-------|------|------|--------------|
| 1 | ✅ Database Setup | 1h | None |
| 2 | Credit Display UI | 2h | Phase 1 |
| 3 | Credit Check Logic | 3h | Phase 1, 2 |
| 4 | Stripe Account Setup | 1h | None |
| 5 | Stripe Checkout | 3h | Phase 4 |
| 6 | Pricing Page | 2h | Phase 5 |
| 7 | Billing Dashboard | 3h | Phase 5 |
| 8 | Daily Reset | 2h | Phase 1 |
| 9 | Monthly Rollover | 2h | Phase 1 |
| 10 | Testing & Polish | 4h | All phases |

**Total Estimated Time:** 23 hours

**Recommended Schedule:**
- Week 1: Phases 1-3 (Core credit system)
- Week 2: Phases 4-7 (Payments & UI)
- Week 3: Phases 8-10 (Automation & testing)

---

## Support & Troubleshooting

### Common Issues

**Credits not deducting:**
- Check if `deduct_credits()` function exists
- Verify RLS policies allow user to call function
- Check Supabase logs for errors

**Webhook not receiving events:**
- Verify webhook URL is correct
- Check webhook secret matches
- Use Stripe CLI for local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`

**Checkout fails:**
- Verify price IDs are correct
- Check Stripe API keys
- Ensure user has stripe_customer_id

**Daily reset not working:**
- Check cron job is running
- Verify CRON_SECRET is set
- Check GitHub Actions logs

---

## Next Steps After Implementation

1. **Analytics:**
   - Track conversion rate (free → paid)
   - Monitor average revenue per user
   - Analyze credit usage patterns

2. **Optimizations:**
   - Add credit usage charts
   - Implement usage alerts
   - Add email notifications

3. **Features:**
   - Referral credits program
   - Team sharing (future Team tier)
   - Enterprise custom pricing

---

## Document History

- **v1.0** (Nov 15, 2025): Initial comprehensive implementation guide created

---

**Related Documents:**
- [CREDIT_SYSTEM_PAYMENT_FLOW.md](./CREDIT_SYSTEM_PAYMENT_FLOW.md) - Flow and functionality design
- [ARCHITECTURE_V3.md](./ARCHITECTURE_V3.md) - V3 generation system architecture
