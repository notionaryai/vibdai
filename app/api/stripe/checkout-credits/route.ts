import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import Stripe from 'stripe'
import { createServerClient } from '@supabase/ssr'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-10-29.clover',
})

export async function POST(req: NextRequest) {
  try {
    const { credits, price } = await req.json()

    // Create Supabase client with cookie support for API routes
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          },
        },
      }
    )

    // Get authenticated user
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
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
        email: user.email!,
        metadata: { supabase_user_id: user.id }
      })
      customerId = customer.id

      await supabase
        .from('profiles')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id)
    }

    // Create checkout session for one-time payment
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'payment', // One-time payment (not subscription)
      allow_promotion_codes: true,
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `${credits} Credits`,
            description: `One-time purchase of ${credits} credits`,
          },
          unit_amount: price * 100, // Convert dollars to cents
        },
        quantity: 1,
      }],
      success_url: `${req.headers.get('origin')}/dashboard?credits_purchased=true`,
      cancel_url: `${req.headers.get('origin')}/dashboard`,
      metadata: {
        supabase_user_id: user.id,
        credits_amount: credits.toString(),
        purchase_type: 'one_time_credits'
      }
    })

    return NextResponse.json({ url: session.url })
  } catch (error: any) {
    console.error('[Checkout Credits] Error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
