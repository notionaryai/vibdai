import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

/**
 * Auto-Refund Crashed Generations
 *
 * Runs every 5 minutes to refund credits for stuck generations
 * (browser crash, network timeout, etc.)
 *
 * Schedule: "*/5 * * * *" (every 5 minutes)
 */

Deno.serve(async (_req) => {
  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    console.log('[Auto-Refund] Running at:', new Date().toISOString())

    // Call the database function to refund stuck generations
    const { data, error } = await supabaseAdmin
      .rpc('refund_stuck_generations')

    if (error) {
      console.error('[Auto-Refund] Error:', error)
      throw error
    }

    const result = data?.[0] || { refunded_count: 0, total_credits_refunded: 0 }

    console.log(`[Auto-Refund] ✅ Refunded ${result.total_credits_refunded} credits across ${result.refunded_count} stuck generations`)

    return new Response(
      JSON.stringify({
        success: true,
        refunded_count: result.refunded_count,
        total_credits_refunded: result.total_credits_refunded,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error: any) {
    console.error('[Auto-Refund] Fatal error:', error)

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
