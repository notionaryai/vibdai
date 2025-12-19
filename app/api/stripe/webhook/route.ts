/**
 * Stripe Webhook Handler with Idempotency Protection
 *
 * CRITICAL: Stripe may send duplicate webhooks due to:
 * - Network timeouts
 * - Server restarts
 * - Automatic retries (up to 3 days)
 *
 * This handler ensures each webhook is processed EXACTLY ONCE.
 */

import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-10-29.clover',
})

// Use service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

/**
 * Log webhook event to database for monitoring
 */
async function logWebhookEvent(
  eventId: string,
  eventType: string,
  status: 'success' | 'failed' | 'duplicate',
  userId?: string,
  creditsAffected?: number,
  errorMessage?: string,
  metadata?: Record<string, any>
) {
  try {
    await supabase.from('webhook_logs').insert({
      event_id: eventId,
      event_type: eventType,
      status,
      user_id: userId || null,
      credits_affected: creditsAffected || 0,
      error_message: errorMessage || null,
      metadata: metadata || {},
    })
  } catch (err) {
    console.error('Failed to log webhook:', err)
    // Don't fail the webhook if logging fails
  }
}

/**
 * Check if webhook has already been processed
 */
async function isWebhookProcessed(eventId: string): Promise<boolean> {
  const { data } = await supabase
    .from('webhook_logs')
    .select('id')
    .eq('event_id', eventId)
    .maybeSingle()

  return !!data
}

export async function POST(req: NextRequest) {
  let eventId = 'unknown'
  let eventType = 'unknown'

  try {
    const body = await req.text()
    const signature = req.headers.get('stripe-signature')!

    // Verify webhook signature (prevents fake webhooks)
    const event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )

    eventId = event.id
    eventType = event.type

    console.log(`[Webhook] Received: ${eventType} (${eventId})`)

    // ========================================
    // IDEMPOTENCY CHECK - CRITICAL!
    // ========================================
    const alreadyProcessed = await isWebhookProcessed(eventId)
    if (alreadyProcessed) {
      console.log(`⚠️ [Webhook] Duplicate detected: ${eventId} - Skipping`)
      await logWebhookEvent(eventId, eventType, 'duplicate')
      return NextResponse.json({
        received: true,
        duplicate: true,
        message: 'Webhook already processed'
      })
    }

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session

        // Check if this is a one-time credit purchase (not a subscription)
        if (session.metadata?.purchase_type === 'one_time_credits') {
          const userId = session.metadata?.supabase_user_id
          const creditsAmount = parseInt(session.metadata?.credits_amount || '0')

          if (!userId || creditsAmount === 0) {
            const errorMsg = `Invalid one-time purchase metadata: ${session.id}`
            console.error(`[Webhook] ${errorMsg}`)
            await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, errorMsg)
            return NextResponse.json({ error: errorMsg }, { status: 400 })
          }

          // Add credits to user's account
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

        // Original subscription logic continues below
        const userId = session.metadata?.supabase_user_id
        const tier = session.metadata?.tier
        const subscriptionId = session.subscription as string

        if (!userId || !tier) {
          const errorMsg = `Missing metadata in session: ${session.id}`
          console.error(`[Webhook] ${errorMsg}`)
          await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, errorMsg)
          return NextResponse.json({ error: errorMsg }, { status: 400 })
        }

        // Determine credits based on tier
        const credits = tier === 'plus' ? 50 : tier === 'pro' ? 100 : 0

        if (credits === 0) {
          const errorMsg = `Invalid tier: ${tier}`
          console.error(`[Webhook] ${errorMsg}`)
          await logWebhookEvent(eventId, eventType, 'failed', userId, 0, errorMsg)
          return NextResponse.json({ error: errorMsg }, { status: 400 })
        }

        // Update user profile (don't set credits here, use RPC below)
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            subscription_tier: tier,
            stripe_subscription_id: subscriptionId,
            stripe_customer_id: session.customer as string,
          })
          .eq('id', userId)

        if (profileError) {
          console.error('[Webhook] Failed to update profile:', profileError)
          await logWebhookEvent(
            eventId,
            eventType,
            'failed',
            userId,
            0,
            profileError.message
          )
          return NextResponse.json({ error: profileError.message }, { status: 500 })
        }

        // Grant initial monthly credits via RPC
        const { error: creditsError } = await supabase.rpc('add_credits', {
          p_user_id: userId,
          p_amount: credits,
          p_transaction_type: 'subscription',
          p_is_daily: false // Monthly credits
        })

        if (creditsError) {
          console.error('[Webhook] Failed to grant monthly credits:', creditsError)
          await logWebhookEvent(
            eventId,
            eventType,
            'failed',
            userId,
            0,
            creditsError.message
          )
          return NextResponse.json({ error: creditsError.message }, { status: 500 })
        }

        // Grant initial daily credits (5) via RPC
        const { error: dailyCreditsError } = await supabase.rpc('add_credits', {
          p_user_id: userId,
          p_amount: 5,
          p_transaction_type: 'daily_bonus',
          p_is_daily: true // Daily credits
        })

        if (dailyCreditsError) {
          console.error('[Webhook] Failed to grant daily credits:', dailyCreditsError)
          // Don't fail the entire webhook if daily credits fail
          // Monthly credits already granted successfully
        }

        // Update credit transaction with Stripe metadata for tracking
        await supabase
          .from('credit_transactions')
          .update({
            metadata: {
              stripe_session_id: session.id,
              stripe_subscription_id: subscriptionId,
              stripe_event_id: eventId,
              tier: tier,
            }
          })
          .eq('user_id', userId)
          .eq('transaction_type', 'subscription')
          .order('created_at', { ascending: false })
          .limit(1)

        console.log(`✅ [Webhook] Granted ${credits} credits to user ${userId} (${tier} tier)`)

        // Log success
        await logWebhookEvent(
          eventId,
          eventType,
          'success',
          userId,
          credits,
          undefined,
          { tier, session_id: session.id, subscription_id: subscriptionId }
        )
        break
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        const userId = subscription.metadata?.supabase_user_id
        const newTier = subscription.metadata?.tier

        if (!userId) {
          console.log('[Webhook] No user ID in subscription metadata - skipping')
          await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, 'Missing user_id')
          break
        }

        // Get current profile state
        const { data: profile } = await supabase
          .from('profiles')
          .select('subscription_tier, credits_monthly, credits')
          .eq('id', userId)
          .single()

        if (!profile) {
          console.error('[Webhook] User profile not found:', userId)
          await logWebhookEvent(eventId, eventType, 'failed', userId, 0, 'Profile not found')
          break
        }

        const oldTier = profile.subscription_tier
        const oldMonthlyCredits = profile.credits_monthly
        const newMonthlyCredits = newTier === 'plus' ? 50 : newTier === 'pro' ? 100 : 0

        // Calculate credit adjustment for upgrade/downgrade
        let creditAdjustment = 0

        if (oldTier === 'free') {
          // Upgrading from free → Grant full monthly credits
          creditAdjustment = newMonthlyCredits
        } else if (newTier === 'free') {
          // Downgrading to free → Don't touch credits (generous policy)
          creditAdjustment = 0
        } else {
          // Upgrading/downgrading between paid tiers (plus ↔ pro)
          // Pro-rate based on current usage
          const usedCredits = oldMonthlyCredits - profile.credits
          const usagePercent = usedCredits / oldMonthlyCredits
          const remainingPercent = 1 - usagePercent

          // Grant pro-rated new tier credits
          const proratedNewCredits = Math.floor(newMonthlyCredits * remainingPercent)
          creditAdjustment = proratedNewCredits - profile.credits
        }

        // Update profile
        await supabase
          .from('profiles')
          .update({
            subscription_tier: newTier,
            stripe_subscription_id: subscription.id,
            credits_monthly: newMonthlyCredits,
          })
          .eq('id', userId)

        // Adjust credits if needed
        if (creditAdjustment > 0) {
          await supabase.rpc('add_credits', {
            p_user_id: userId,
            p_amount: creditAdjustment,
            p_transaction_type: 'subscription_upgrade'
          })
        } else if (creditAdjustment < 0) {
          await supabase.rpc('deduct_credits', {
            p_user_id: userId,
            p_amount: Math.abs(creditAdjustment),
            p_transaction_type: 'subscription_downgrade'
          })
        }

        console.log(`🔄 [Webhook] Updated subscription for user ${userId}: ${oldTier} → ${newTier} (${creditAdjustment > 0 ? '+' : ''}${creditAdjustment} credits)`)

        await logWebhookEvent(
          eventId,
          eventType,
          'success',
          userId,
          creditAdjustment,
          undefined,
          { old_tier: oldTier, new_tier: newTier, subscription_id: subscription.id }
        )
        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        const userId = subscription.metadata?.supabase_user_id

        if (!userId) {
          console.log('[Webhook] No user ID in subscription metadata - skipping')
          await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, 'Missing user_id')
          break
        }

        // Downgrade to free tier (keep existing credits - generous policy)
        const { error } = await supabase
          .from('profiles')
          .update({
            subscription_tier: 'free',
            stripe_subscription_id: null,
            credits_monthly: 0,
            // Note: We keep existing credits, just stop granting new monthly ones
          })
          .eq('id', userId)

        if (error) {
          console.error('[Webhook] Failed to downgrade user:', error)
          await logWebhookEvent(eventId, eventType, 'failed', userId, 0, error.message)
          return NextResponse.json({ error: error.message }, { status: 500 })
        }

        console.log(`❌ [Webhook] Downgraded user ${userId} to free tier (subscription cancelled)`)

        await logWebhookEvent(
          eventId,
          eventType,
          'success',
          userId,
          0,
          undefined,
          { subscription_id: subscription.id, action: 'downgrade_to_free' }
        )
        break
      }

      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice
        const subscriptionId = invoice.subscription as string

        // Skip if not a subscription invoice
        if (!subscriptionId) break

        // Get subscription to find user and tier
        const subscription = await stripe.subscriptions.retrieve(subscriptionId)
        const userId = subscription.metadata?.supabase_user_id
        const tier = subscription.metadata?.tier

        if (!userId || !tier) {
          console.error('[Webhook] Missing metadata:', subscriptionId)
          await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, 'Missing metadata')
          break
        }

        // Determine base credits and rollover cap based on tier
        const baseCredits = tier === 'plus' ? 50 : tier === 'pro' ? 100 : 0
        const rolloverCap = tier === 'plus' ? 100 : tier === 'pro' ? 200 : 0

        if (baseCredits === 0) break

        // Get current monthly credits (for rollover calculation)
        const { data: profile } = await supabase
          .from('profiles')
          .select('credits_monthly')
          .eq('id', userId)
          .single()

        const currentMonthly = profile?.credits_monthly || 0

        // Calculate rollover (capped)
        const rolloverAmount = Math.min(currentMonthly, rolloverCap)
        const newMonthly = baseCredits + rolloverAmount

        // Update monthly credits with rollover
        const { error } = await supabase
          .from('profiles')
          .update({ credits_monthly: newMonthly })
          .eq('id', userId)

        if (error) {
          console.error('[Webhook] Failed to reset monthly credits:', error)
          await logWebhookEvent(eventId, eventType, 'failed', userId, 0, error.message)
          return NextResponse.json({ error: error.message }, { status: 500 })
        }

        // Log rollover transaction if any credits rolled over
        if (rolloverAmount > 0) {
          await supabase.from('credit_transactions').insert({
            user_id: userId,
            transaction_type: 'rollover',
            amount: rolloverAmount,
            balance_after: newMonthly,
            metadata: {
              tier,
              base_credits: baseCredits,
              rollover_cap: rolloverCap,
              previous_monthly: currentMonthly
            }
          })
        }

        console.log(`✅ [Webhook] Reset monthly credits for user ${userId}: ${baseCredits} (base) + ${rolloverAmount} (rollover) = ${newMonthly}`)

        await logWebhookEvent(eventId, eventType, 'success', userId, newMonthly, undefined, {
          tier,
          base_credits: baseCredits,
          rollover_amount: rolloverAmount,
          total: newMonthly
        })
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        const subscriptionId = invoice.subscription as string

        // Skip if not a subscription invoice
        if (!subscriptionId) break

        // Get subscription to find user
        const subscription = await stripe.subscriptions.retrieve(subscriptionId)
        const userId = subscription.metadata?.supabase_user_id
        const tier = subscription.metadata?.tier

        if (!userId) {
          console.error('[Webhook] Missing user_id:', subscriptionId)
          await logWebhookEvent(eventId, eventType, 'failed', undefined, 0, 'Missing user_id')
          break
        }

        // Track payment attempt count
        const attemptCount = invoice.attempt_count || 1

        console.warn(`⚠️ [Webhook] Payment failure ${attemptCount}/3 for user ${userId}`)

        // If this is the 3rd failed attempt, downgrade to free
        if (attemptCount >= 3) {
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

          console.log(`❌ [Webhook] User ${userId} downgraded to free (3 payment failures)`)
        }

        await logWebhookEvent(
          eventId,
          eventType,
          'success',
          userId,
          0,
          undefined,
          { tier, attempt_count: attemptCount, action: attemptCount >= 3 ? 'downgraded' : 'logged' }
        )
        break
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge
        const invoiceId = charge.invoice as string

        // Skip if not related to an invoice
        if (!invoiceId) break

        // Get invoice to find subscription
        const invoice = await stripe.invoices.retrieve(invoiceId)
        const subscriptionId = invoice.subscription as string

        // Skip if not a subscription invoice
        if (!subscriptionId) break

        // Get subscription to find user
        const subscription = await stripe.subscriptions.retrieve(subscriptionId)
        const userId = subscription.metadata?.supabase_user_id
        const tier = subscription.metadata?.tier

        if (!userId) {
          console.error('[Webhook] Missing user_id:', subscriptionId)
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
            // Keep existing credits as courtesy
          })
          .eq('id', userId)

        if (error) {
          console.error('[Webhook] Failed to downgrade refunded user:', error)
          await logWebhookEvent(eventId, eventType, 'failed', userId, 0, error.message)
          return NextResponse.json({ error: error.message }, { status: 500 })
        }

        console.log(`💰 [Webhook] Refund processed - User ${userId} downgraded to free`)

        await logWebhookEvent(
          eventId,
          eventType,
          'success',
          userId,
          0,
          undefined,
          { tier, charge_id: charge.id, amount_refunded: charge.amount_refunded }
        )
        break
      }

      default:
        console.log(`[Webhook] Unhandled event type: ${event.type}`)
        await logWebhookEvent(eventId, eventType, 'success', undefined, 0, 'Unhandled event type')
    }

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error(`[Webhook] Error processing ${eventType}:`, error.message)
    await logWebhookEvent(
      eventId,
      eventType,
      'failed',
      undefined,
      0,
      error.message,
      { stack: error.stack }
    )
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
