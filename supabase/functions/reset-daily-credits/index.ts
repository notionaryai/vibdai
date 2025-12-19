import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

/**
 * Daily Credit Reset Edge Function
 *
 * Runs daily at midnight UTC via Supabase Edge Function cron
 * Resets all free tier users to 5 credits
 *
 * Setup:
 * 1. Deploy: npx supabase functions deploy reset-daily-credits
 * 2. Set cron: Use Supabase Dashboard > Edge Functions > Cron
 *    Schedule: "0 0 * * *" (midnight UTC daily)
 *
 * Or use pg_cron via SQL:
 * SELECT cron.schedule(
 *   'reset-daily-credits',
 *   '0 0 * * *',
 *   $$ SELECT net.http_post(
 *     url:='https://YOUR_PROJECT.supabase.co/functions/v1/reset-daily-credits',
 *     headers:='{"Authorization": "Bearer YOUR_ANON_KEY"}'::jsonb
 *   ) $$
 * );
 */

Deno.serve(async (req) => {
  try {
    // Create Supabase client with service role key (bypass RLS)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    console.log('[Daily Reset] Starting credit reset at:', new Date().toISOString())

    let freeResetCount = 0
    let plusResetCount = 0
    let proResetCount = 0

    // =================================================================
    // FREE TIER: Reset main credits to 5
    // =================================================================
    const { data: freeData, error: freeError, count: freeCount } = await supabaseAdmin
      .from('profiles')
      .update({ credits: 5 })
      .eq('subscription_tier', 'free')
      .select('id', { count: 'exact' })

    if (freeError) {
      console.error('[Daily Reset] Error resetting free tier:', freeError)
      throw freeError
    }

    freeResetCount = freeCount || 0
    console.log(`[Daily Reset] Reset ${freeResetCount} free tier users to 5 credits`)

    // =================================================================
    // PLUS TIER: Reset daily credits to 5 (expires tomorrow)
    // =================================================================
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(0, 0, 0, 0) // Midnight tomorrow UTC

    const { error: plusError, count: plusCount } = await supabaseAdmin
      .from('profiles')
      .update({
        credits_daily: 5,
        daily_credits_expires_at: tomorrow.toISOString()
      })
      .eq('subscription_tier', 'plus')
      .select('id', { count: 'exact' })

    if (plusError) {
      console.error('[Daily Reset] Error resetting Plus tier:', plusError)
      // Don't fail entire function, continue with Pro tier
    } else {
      plusResetCount = plusCount || 0
      console.log(`[Daily Reset] Reset ${plusResetCount} Plus tier users to 5 daily credits`)
    }

    // =================================================================
    // PRO TIER: Reset daily credits to 5 (expires tomorrow)
    // =================================================================
    const { error: proError, count: proCount } = await supabaseAdmin
      .from('profiles')
      .update({
        credits_daily: 5,
        daily_credits_expires_at: tomorrow.toISOString()
      })
      .eq('subscription_tier', 'pro')
      .select('id', { count: 'exact' })

    if (proError) {
      console.error('[Daily Reset] Error resetting Pro tier:', proError)
      // Continue, don't fail
    } else {
      proResetCount = proCount || 0
      console.log(`[Daily Reset] Reset ${proResetCount} Pro tier users to 5 daily credits`)
    }

    // =================================================================
    // AUDIT LOG: Log resets to credit_transactions
    // =================================================================
    const transactions: any[] = []

    // Free tier transactions
    if (freeData && freeData.length > 0) {
      transactions.push(...freeData.map(user => ({
        user_id: user.id,
        amount: 0,
        transaction_type: 'daily_reset_free',
        balance_after: 5,
        created_at: new Date().toISOString(),
        metadata: { tier: 'free', reset_type: 'main_credits' }
      })))
    }

    // Log transactions if any
    if (transactions.length > 0) {
      const { error: txError } = await supabaseAdmin
        .from('credit_transactions')
        .insert(transactions)

      if (txError) {
        console.warn('[Daily Reset] Could not log transactions:', txError)
        // Don't fail the entire reset if logging fails
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Daily reset complete`,
        free_tier_reset: freeResetCount,
        plus_tier_reset: plusResetCount,
        pro_tier_reset: proResetCount,
        total_users_reset: freeResetCount + plusResetCount + proResetCount,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error: any) {
    console.error('[Daily Reset] Fatal error:', error)

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})
