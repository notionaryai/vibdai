/**
 * Admin API: Check for Missed Stripe Webhooks
 *
 * This endpoint allows admins to manually check if any Stripe subscriptions
 * are missing webhooks and auto-grant credits.
 *
 * Usage: POST /api/admin/check-missed-webhooks
 * Body: { adminSecret: "YOUR_SECRET" }
 */

import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-10-29.clover',
})

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Simple admin authentication (you can improve this)
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'change-me-in-production'

export async function POST(req: NextRequest) {
  try {
    const { adminSecret } = await req.json()

    // Simple auth check
    if (adminSecret !== ADMIN_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('[Missed Webhook Check] Starting...')

    let subscriptionsChecked = 0
    let missingWebhooksFound = 0
    let creditsGranted = 0
    let errors = 0
    const details: any[] = []

    // Fetch all active Stripe subscriptions
    const subscriptions = await stripe.subscriptions.list({
      status: 'active',
      limit: 100, // Adjust as needed
    })

    console.log(`[Missed Webhook Check] Found ${subscriptions.data.length} active subscriptions`)

    for (const subscription of subscriptions.data) {
      subscriptionsChecked++

      const subscriptionId = subscription.id
      const customerId = subscription.customer as string
      const tier = subscription.metadata?.tier || 'unknown'
      const userId = subscription.metadata?.supabase_user_id

      console.log(`[Missed Webhook Check] Checking subscription: ${subscriptionId}`)

      // Skip if no user ID in metadata
      if (!userId) {
        console.log(`  ⚠️ Skipping: No supabase_user_id in metadata`)
        details.push({
          subscription_id: subscriptionId,
          status: 'skipped',
          reason: 'no_user_id'
        })
        continue
      }

      // Check if webhook was processed
      const { data: webhookLog } = await supabase
        .from('webhook_logs')
        .select('id')
        .eq('event_type', 'checkout.session.completed')
        .contains('metadata', { stripe_subscription_id: subscriptionId })
        .eq('status', 'success')
        .maybeSingle()

      if (webhookLog) {
        console.log(`  ✅ Webhook already processed`)
        details.push({
          subscription_id: subscriptionId,
          status: 'ok',
          reason: 'webhook_exists'
        })
        continue
      }

      // Missing webhook! Grant credits
      console.log(`  🚨 Missing webhook! Granting credits...`)
      missingWebhooksFound++

      try {
        const amountPaid = subscription.items.data[0]?.price?.unit_amount || 0

        const { data, error } = await supabase
          .rpc('grant_missed_subscription_credits', {
            p_user_id: userId,
            p_stripe_subscription_id: subscriptionId,
            p_stripe_customer_id: customerId,
            p_tier: tier,
            p_amount_paid: amountPaid
          })

        if (error) throw error

        const result = data?.[0]
        if (result?.success) {
          creditsGranted += result.credits_granted
          console.log(`  ✅ Granted ${result.credits_granted} credits`)
          details.push({
            subscription_id: subscriptionId,
            user_id: userId,
            status: 'recovered',
            credits_granted: result.credits_granted,
            tier: tier
          })
        }
      } catch (err: any) {
        errors++
        console.error(`  ❌ Failed to grant credits:`, err.message)
        details.push({
          subscription_id: subscriptionId,
          status: 'error',
          error: err.message
        })
      }
    }

    // Log to stripe_sync_log
    await supabase.from('stripe_sync_log').insert({
      sync_type: 'manual',
      subscriptions_checked: subscriptionsChecked,
      missing_webhooks_found: missingWebhooksFound,
      credits_granted: creditsGranted,
      errors_encountered: errors,
      sync_details: { details }
    })

    console.log('[Missed Webhook Check] Complete!')
    console.log(`  Checked: ${subscriptionsChecked}`)
    console.log(`  Missing: ${missingWebhooksFound}`)
    console.log(`  Credits granted: ${creditsGranted}`)
    console.log(`  Errors: ${errors}`)

    return NextResponse.json({
      success: true,
      summary: {
        subscriptions_checked: subscriptionsChecked,
        missing_webhooks_found: missingWebhooksFound,
        credits_granted: creditsGranted,
        errors_encountered: errors
      },
      details
    })

  } catch (error: any) {
    console.error('[Missed Webhook Check] Fatal error:', error)
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 })
  }
}
