# Credit System & Payment Integration - Complete Flow & Functionality

**Version:** 1.2
**Date:** November 15, 2025
**Status:** Planning & Design Document
**Pricing Model:** Flat Rate (1 credit = 1 prompt)
**Pricing Tiers:** Free, Plus, Pro (no Team plan)

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    VIBD AI Platform                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  User Interface ──→ Credit Check ──→ AI Generation          │
│       ↓                  ↓                  ↓                │
│  Credit Display    Deduct Credits    Log Transaction        │
│       ↓                  ↓                  ↓                │
│  Payment Flow      Update Balance    Track Usage            │
│                                                              │
└─────────────────────────────────────────────────────────────┘
         ↓                                    ↓
    Stripe API                          Supabase DB
```

---

## 1. Credit System Flow (Core Mechanics)

### How Credits Work

**Every user has 3 types of credits:**

1. **Monthly Credits** - Base allocation from subscription
   - Free: 0 monthly credits
   - Plus: 50 monthly credits
   - Pro: 100 monthly credits

2. **Daily Credits** - Bonus credits that reset daily
   - All tiers: 5 daily credits
   - Resets at midnight UTC
   - Don't roll over (use them or lose them)

3. **Rollover Credits** - Unused monthly credits from previous month
   - Only for paid tiers (Plus & Pro)
   - Max rollover: Plus (100), Pro (200)
   - Prevents credit hoarding

**Total Available = Monthly + Daily + Rollover**

### Credit Calculation Example

**User on Pro tier (end of month):**
```
Monthly allocation: 100 credits
Used this month: 70 credits
Remaining: 30 credits

Next month:
  Monthly (new): 100 credits
  Daily: 5 credits
  Rollover: 30 credits (from last month)
  ─────────────────
  Total: 135 credits available
```

---

## 2. Generation Flow with Credit System

### Before Generation Starts

```
User enters prompt: "Build me a recipe sharing app"
         ↓
Check user's balance: 42 credits available
         ↓
   42 ≥ 1 ? ✅ YES
         ↓
Show confirmation modal (optional):
┌──────────────────────────────────┐
│  Generate Recipe Sharing App?    │
│                                  │
│  Cost: ⚡ 1 credit               │
│  Your balance: ⚡ 42 credits     │
│  After: ⚡ 41 credits             │
│                                  │
│  [Cancel]  [Generate] ←          │
└──────────────────────────────────┘
         ↓
   User clicks "Generate"
         ↓
   Generation starts...
```

### During Generation

```
AI generates app (30-90 seconds)
         ↓
Files stream to frontend
         ↓
User sees progress in real-time
```

### After Generation Completes

```
Generation successful ✅
         ↓
Deduct credits from user account
         ↓
Database transaction:
  - UPDATE profiles SET credits = 41 WHERE id = user_id
  - INSERT INTO credit_transactions (
      user_id,
      amount: -1,
      type: 'generation',
      balance_after: 41
    )
         ↓
Update UI immediately:
  Header shows: ⚡ 41 credits
         ↓
Save generated files to project
```

### If Insufficient Credits

```
User has: ⚡ 0 credits
Generation needs: ⚡ 1 credit
         ↓
Show error modal:
┌──────────────────────────────────┐
│  ⚠️ Insufficient Credits          │
│                                  │
│  You need 1 credit but have 0    │
│                                  │
│  Options:                        │
│  • Wait for daily reset (5 more) │
│  • Buy credits now               │
│  • Upgrade to Plus ($10/month)   │
│  • Upgrade to Pro ($20/month)    │
│                                  │
│  [Buy Credits]  [Upgrade]        │
└──────────────────────────────────┘
```

---

## 3. Credit Cost Calculation Logic

### Flat Rate Pricing

**Simple and transparent:**

```
Every generation = 1 credit

No complexity detection
No keyword analysis
No variable pricing
```

**Rationale:**
- ✅ Simple for users to understand
- ✅ Predictable costs
- ✅ No surprises
- ✅ Easy mental math
- ✅ Encourages experimentation

### Examples

| Prompt | Cost |
|--------|------|
| "Build a landing page for my startup" | 1 credit |
| "Create a todo app with categories" | 1 credit |
| "Build an e-commerce store with Stripe payments" | 1 credit |
| "Add dark mode to my app" (modification) | 1 credit |
| "Fix the button styling" (small change) | 1 credit |
| "Build a complete SaaS platform" (complex) | 1 credit |

**All prompts cost the same: 1 credit**

### Benefits of Flat Rate Pricing

**User Benefits:**
- 💡 **No guessing** - Always know exactly what you'll pay
- 🎯 **Simple budgeting** - 100 credits = 100 generations (easy!)
- 🚀 **Encourages experimentation** - No penalty for trying complex ideas
- 📊 **Easy to track** - "I have 50 credits left" = "I can generate 50 apps"
- 🎓 **No learning curve** - New users understand immediately

**Business Benefits:**
- 📈 **Higher perceived value** - Users feel they get more for complex apps
- 🔄 **Predictable usage** - Easier to forecast costs and revenue
- 🛠️ **No complex logic** - No keyword detection or AI analysis needed
- 📱 **Better UX** - No confirmation modals asking "is this worth 5 credits?"
- 💪 **Competitive advantage** - Simpler than most competitors

### Considerations

**Cost Management:**
- Simple apps cost you ~$0.10 in API fees
- Complex apps cost you ~$0.60 in API fees
- Average expected cost: ~$0.30 per generation
- At $20/100 credits ($0.20/credit), you need to manage margins carefully

**Mitigation Strategies:**
1. **Fair pricing tiers** - Pro at $20/month gives 100 credits (plus 150 daily = 250 total)
2. **Upsell one-time purchases** - Charge premium ($0.35-0.50/credit) for credit packs
3. **Monitor usage patterns** - Track if users abuse system with only complex apps
4. **Rate limiting** - Prevent spam (e.g., max 10 generations/hour)
5. **Free tier limits** - 5 daily credits only (prevents abuse, encourages upgrades)

**Expected Economics (Pro Tier Example):**
```
Pro User: $20/month
Credits: 100 monthly + 150 daily (30 days × 5) = 250 total
Average usage: 100 generations/month
Average cost: 100 × $0.30 = $30 in API costs

⚠️ Loss scenario: $20 revenue - $30 costs = -$10/month

✅ Profitable scenario:
  - User generates 50 apps/month
  - Cost: 50 × $0.30 = $15
  - Profit: $20 - $15 = $5/month (25% margin)

Goal: Most users use 30-70% of their credits
```

**Action Items if Costs Too High:**
- Adjust pricing: $25/month for Pro (or reduce credits to 75)
- Add usage caps: Max 10 generations/day on Pro
- Introduce credit expiration: Credits expire after 3 months
- Analytics: Track and optimize heavy users

---

## 4. Payment Integration Flow (Stripe)

### A. Subscription Flow (Plus/Pro Tier)

**User Journey:**

```
1. User clicks "Upgrade to Pro" on pricing page
         ↓
2. Frontend calls: POST /api/stripe/checkout
   Body: { tier: 'pro', userId: '...' }
         ↓
3. Backend creates Stripe checkout session
   - Price: $10/month (STRIPE_PLUS_PRICE_ID) or $20/month (STRIPE_PRO_PRICE_ID)
   - Customer: Create or retrieve existing
   - Success URL: /dashboard?upgrade=success
   - Cancel URL: /pricing?upgrade=cancelled
         ↓
4. User redirected to Stripe hosted checkout
┌────────────────────────────────────┐
│  Stripe Checkout Page              │
│  ────────────────────────────      │
│  VIBD Plus - $10/month             │
│  (or Pro - $20/month)              │
│                                    │
│  Card Number: [____________]       │
│  Expiry: [____]  CVC: [___]        │
│                                    │
│  [Pay Now]                         │
└────────────────────────────────────┘
         ↓
5. User completes payment
         ↓
6. Stripe sends webhook to: /api/stripe/webhook
   Event: customer.subscription.created
         ↓
7. Backend processes webhook:
   a. Verify webhook signature
   b. Extract subscription details
   c. Update database:
      - profiles.subscription_tier = 'plus' or 'pro'
      - profiles.stripe_subscription_id = 'sub_xxx'
      - profiles.credits_monthly = 50 (Plus) or 100 (Pro)
      - Add 50 or 100 credits to balance
   d. Log transaction (type: 'subscription')
         ↓
8. User redirected back to dashboard
   Plus: "⚡ 55 credits (50 monthly + 5 daily)"
   Pro: "⚡ 105 credits (100 monthly + 5 daily)"
```

### B. One-Time Credit Purchase Flow

**User Journey:**

```
1. User clicks "⚡ Buy Credits" button
         ↓
2. Modal shows credit packages:
┌────────────────────────────────────┐
│  Purchase Credits                  │
│                                    │
│  ○ 10 credits - $5                 │
│  ○ 50 credits - $20 (20% off)      │
│  ● 100 credits - $35 (30% off) ←   │
│                                    │
│  [Buy Now]                         │
└────────────────────────────────────┘
         ↓
3. Similar Stripe checkout flow
   - One-time payment (not subscription)
   - Metadata: { credits: 100 }
         ↓
4. Webhook: checkout.session.completed
         ↓
5. Backend adds credits:
   - Call add_credits(user_id, 100, 'purchase')
   - Update balance immediately
         ↓
6. User sees updated balance: ⚡ 142 credits
```

---

## 5. Subscription Management Flow

### User Views Billing Page

```
Dashboard → Settings → Billing
         ↓
Display:
┌────────────────────────────────────────────┐
│  Current Plan: Pro                         │
│  Status: Active                            │
│  Next billing: Dec 15, 2025 ($20)          │
│                                            │
│  Credit Usage This Month:                  │
│  ████████░░ 70/100 used                    │
│                                            │
│  Credit Breakdown:                         │
│  • Monthly: 30 remaining                   │
│  • Daily: 5 (resets in 8 hours)            │
│  • Rollover: 12 from last month            │
│  Total: ⚡ 47 credits                       │
│                                            │
│  Recent Transactions:                      │
│  Nov 15  Generation      -1    46          │
│  Nov 14  Generation      -1    47          │
│  Nov 14  Daily reset     +5    48          │
│  Nov 13  Purchase        +50   43          │
│                                            │
│  [Manage Subscription] [Buy Credits]       │
└────────────────────────────────────────────┘
```

### Manage Subscription (Stripe Portal)

```
User clicks "Manage Subscription"
         ↓
Backend calls Stripe API:
  - Create customer portal session
  - Return URL to portal
         ↓
User redirected to Stripe portal:
  - Update payment method
  - View invoice history
  - Cancel subscription
  - Download receipts
         ↓
User cancels subscription
         ↓
Webhook: customer.subscription.deleted
         ↓
Backend updates:
  - subscription_tier = 'free'
  - credits_monthly = 0
  - Keep existing credit balance (don't remove)
  - User keeps unused credits but won't get new monthly allocation
         ↓
Next month:
  - No new monthly credits
  - Still gets 5 daily credits (free tier)
  - Can still use existing rollover credits
```

---

## 6. Daily Credit Reset Flow

### Automated Daily Process

```
Every day at 00:00 UTC (midnight)
         ↓
Supabase Edge Function or Cron Job triggers
         ↓
For each active user:
  1. Reset daily_credits to 5
  2. Add 5 credits to total balance
  3. Log transaction (type: 'daily_reset')
         ↓
Users wake up to refreshed daily credits
```

**Implementation Options:**

**Option A: Supabase Edge Function + Cron**
- GitHub Actions triggers function daily
- Function loops through users
- Updates credits in batches

**Option B: On-Demand Reset**
- Check last reset timestamp when user logs in
- If > 24 hours, reset credits
- More reliable, no cron needed

---

## 7. Monthly Rollover Flow

### End of Month Process

```
Last day of month at 23:59 UTC
         ↓
Calculate for each paid user:
  monthly_allocation = 50 (Plus) or 100 (Pro)
  credits_used = monthly_allocation - current_monthly
  unused_credits = current_monthly (what's left)
         ↓
Check rollover limit:
  Plus: max 100 rollover
  Pro: max 200 rollover
         ↓
Next month (1st day at 00:00):
  new_monthly = monthly_allocation
  new_rollover = min(unused_credits, max_rollover)
  total_credits = new_monthly + daily + new_rollover
         ↓
Log transaction (type: 'rollover')
```

**Examples:**

```
Plus user on Nov 30:
  Monthly: 20 remaining
  Rollover: 10 (from last month)

Dec 1:
  New monthly: 50
  New rollover: 20 (from Nov unused)
  Daily: 5
  ───────────
  Total: 75 credits
```

```
Pro user on Nov 30:
  Monthly: 40 remaining
  Rollover: 20 (from last month)

Dec 1:
  New monthly: 100
  New rollover: 40 (from Nov unused)
  Daily: 5
  ───────────
  Total: 145 credits
```

---

## 8. Credit Transaction Logging

### Every Credit Change Records:

```sql
INSERT INTO credit_transactions (
  user_id: UUID,
  amount: INTEGER,              -- Positive or negative
  transaction_type: VARCHAR,    -- Type of transaction
  balance_after: INTEGER,       -- Snapshot of balance
  created_at: TIMESTAMP
)
```

### Transaction Types:

| Type | Amount | Description |
|------|--------|-------------|
| `generation` | -1 | App generation cost (always 1 credit) |
| `subscription` | +50 or +100 | Monthly credits granted (Plus or Pro) |
| `purchase` | +10, +50, +100 | One-time credit purchase |
| `daily_reset` | +5 | Daily credit refresh |
| `rollover` | +N | Unused credits rolled over |
| `admin_adjustment` | ±N | Manual admin adjustment |
| `refund` | +1 | Refund for failed generation |

---

## 9. Error Handling & Edge Cases

### Concurrent Generations

**Problem:** User clicks "Generate" multiple times quickly

**Solution:**
```
Database uses row-level locking:
  SELECT credits FOR UPDATE

First request:
  - Locks user row
  - Checks balance: 10 credits
  - Deducts 1 credit
  - Releases lock

Second request (simultaneous):
  - Waits for lock
  - Gets updated balance: 9 credits
  - Checks: 9 ≥ 1? Yes
  - Deducts 1 credit

Third request:
  - Gets balance: 8 credits
  - Checks: 8 ≥ 1? Yes
  - Deducts 1 credit
  - Continues successfully ✅
```

### Failed Generations

**Problem:** Generation fails after starting

**Solution:**
```
1. Generation fails (API error, timeout, etc.)
         ↓
2. Refund credits to user
   - Call add_credits(user_id, 1, 'refund')
         ↓
3. Show error with explanation:
   "Generation failed. 1 credit refunded."
```

### Webhook Failures

**Problem:** Stripe webhook fails or arrives late

**Solution:**
```
Stripe retries webhooks automatically:
  - Immediate retry
  - 1 hour later
  - 6 hours later
  - 24 hours later

Backend uses idempotency:
  - Check if stripe_subscription_id already exists
  - If yes, skip (already processed)
  - If no, process webhook

This prevents double-crediting
```

---

## 10. User Experience Flows

### First-Time User (Free Tier)

```
1. Signs up → Gets 30 credits (0 monthly + 5 daily + 25 bonus)
2. Generates first app → Uses 1 credit
3. Balance: 29 credits
4. Next day: +5 daily credits → 34 credits
5. Generates 10 apps over the week → Uses 10 credits
6. Balance: 24 credits remaining
7. Can generate 24 more apps before needing to upgrade
8. Sees upgrade prompts:
   • "Upgrade to Plus for 50 monthly credits ($10/month)"
   • "Upgrade to Pro for 100 monthly credits ($20/month)"
```

### Regular User (Plus Tier)

```
1. Subscribes to Plus → Gets 50 credits immediately
2. Daily: +5 credits every day
3. Generates 25 apps in month (1 credit each = 25 used)
4. End of month: 25 credits unused
5. Next month: 50 new + 25 rollover + 5 daily = 80 credits
6. With daily credits: 50 + (30 × 5) = 200 total credits per month
7. Can generate up to 200 apps per month on Plus tier
8. Perfect for hobbyists and side project builders
```

### Power User (Pro Tier)

```
1. Subscribes to Pro → Gets 100 credits immediately
2. Daily: +5 credits every day
3. Generates 45 apps in month (1 credit each = 45 used)
4. End of month: 55 credits unused
5. Next month: 100 new + 55 rollover + 5 daily = 160 credits
6. Can go on vacation without losing credits
7. With daily credits: 100 + (30 × 5) = 250 total credits per month
8. Can generate up to 250 apps per month on Pro tier
9. Ideal for freelancers and professional developers
```

---

## 11. Implementation Steps (High-Level)

### Phase 1: Core Credit System (Week 1)
- ✅ Database schema (done)
- Credit display in UI
- Credit deduction on generation
- Insufficient credits handling
- Transaction logging

### Phase 2: Stripe Integration (Week 2)
- Stripe account setup
- Subscription checkout flow
- Webhook handling
- One-time purchase flow

### Phase 3: User Management (Week 3)
- Pricing page
- Billing dashboard
- Subscription management portal
- Credit purchase modal

### Phase 4: Automation & Polish (Week 4)
- Daily credit reset cron
- Monthly rollover logic
- Usage analytics
- Email notifications
- Testing & bug fixes

---

## 12. Key Metrics to Track

### Business Metrics
- Monthly Recurring Revenue (MRR)
- Average Revenue Per User (ARPU)
- Conversion rate (free → paid)
- Churn rate
- Credit purchase frequency

### Usage Metrics
- Average credits used per user
- Generation success rate
- Rollover credit utilization
- Daily active users by tier

### Technical Metrics
- Webhook success rate
- Payment failure rate
- Credit deduction accuracy
- Database transaction volume

---

## 13. Pricing Tiers Summary

### Quick Comparison Table

| Feature | Free | Plus | Pro |
|---------|------|------|-----|
| **Price** | $0/month | $10/month | $20/month |
| **Monthly Credits** | 0 | 50 | 100 |
| **Daily Credits** | 5 | 5 | 5 |
| **Max Credits/Month** | 150 | 200 | 250 |
| **Rollover** | ❌ No | ✅ Up to 100 | ✅ Up to 200 |
| **Project Saves** | 24 hours only | ✅ Unlimited | ✅ Unlimited |
| **GitHub Export** | ❌ No | ✅ Yes | ✅ Yes |
| **Vercel Deploy** | ❌ No | ❌ No | ✅ Yes |
| **Support** | Community | Basic | Priority |
| **Templates** | Basic | Basic | Advanced |
| **Best For** | Testing | Hobbyists | Professionals |

---

### Free Tier - $0/month
- **Credits:** 5 daily credits only (150/month maximum)
- **Total:** Up to 150 generations per month
- **Features:** Basic app generation, community templates
- **Limitations:** Cannot save projects beyond 24 hours, daily credits don't roll over
- **Best for:** Testing the platform, occasional use, learning

### Plus Tier - $10/month ⭐ Best Value
- **Credits:** 50 monthly credits + 5 daily credits
- **Total:** Up to 200 generations per month (50 monthly + 150 daily)
- **Features:** Unlimited project saves, GitHub export, basic support
- **Rollover:** Unused monthly credits roll over (max 100)
- **Best for:** Hobbyists, side projects, regular users

### Pro Tier - $20/month 🚀 Most Popular
- **Credits:** 100 monthly credits + 5 daily credits
- **Total:** Up to 250 generations per month (100 monthly + 150 daily)
- **Features:** Everything in Plus + priority support, Vercel deployment, advanced templates
- **Rollover:** Unused monthly credits roll over (max 200)
- **Best for:** Freelancers, agencies, professional developers

---

## 14. Summary: The Complete Flow

```
User Signs Up
    ↓
Gets Initial Credits (30 free)
    ↓
Uses Platform
    ↓
    ├─ Has Credits → Generate App → Deduct Credits
    │                                     ↓
    │                              Track Usage
    │
    ├─ Low Credits → See Upgrade Prompt
    │                     ↓
    │              Stripe Checkout
    │                     ↓
    │              Subscription Active
    │                     ↓
    │              Get Monthly Credits
    │
    └─ Daily → +5 Credits (all tiers)
       Monthly → Rollover unused credits (paid)
```

**The system is designed to:**
1. ✅ Be fair (transparent costs, refunds on failures)
2. ✅ Encourage upgrades (show value of paid tiers)
3. ✅ Prevent abuse (credit limits, tracking)
4. ✅ Reward loyalty (rollover credits)
5. ✅ Be flexible (one-time purchases, daily bonuses)

This creates a sustainable business model while keeping free users engaged!

---

## 15. Current Implementation Status

**Database Layer:** ✅ Complete (Step 1/8 done)
- Tables: `profiles` (extended), `credit_transactions`
- Functions: `deduct_credits()`, `add_credits()`
- RLS policies configured
- Default credits set for users

**Frontend/Backend Integration:** ❌ Not Started
- No credit checks in generation flow
- No Stripe integration
- No UI components for credits
- No automated processes (daily reset, rollover)

**Next Steps:**
1. Add credit display in dashboard header
2. Implement credit check before generation
3. Set up Stripe account and products
4. Build checkout and webhook flows
5. Create pricing and billing pages

---

## Document History

- **v1.0** (Nov 15, 2025): Initial flow documentation created
- **v1.1** (Nov 15, 2025): Updated to flat rate pricing (1 credit = 1 prompt)
- **v1.2** (Nov 15, 2025): Updated to 3-tier pricing (Free, Plus, Pro) - removed Team plan

---

**Related Documents:**
- [CREDIT_PRICING_IMPLEMENTATION_PLAN.md](./CREDIT_PRICING_IMPLEMENTATION_PLAN.md) - Detailed implementation plan with code specs
- [ARCHITECTURE_V3.md](./ARCHITECTURE_V3.md) - V3 generation system architecture
