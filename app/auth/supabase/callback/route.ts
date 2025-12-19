/**
 * Supabase OAuth Callback Handler
 * Handles the OAuth redirect from Supabase authorization
 * Step 3.3.4: OAuth UI Pages
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { handleOAuthCallback } from '@/lib/supabase-integration'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  // Handle OAuth error
  if (error) {
    return NextResponse.redirect(
      new URL(
        `/dashboard?supabase_error=${encodeURIComponent(errorDescription || error)}`,
        request.url
      )
    )
  }

  // Validate authorization code
  if (!code) {
    return NextResponse.redirect(
      new URL('/dashboard?supabase_error=Missing+authorization+code', request.url)
    )
  }

  // Extract code_verifier from cookie
  const codeVerifier = request.cookies.get('supabase_oauth_code_verifier')?.value

  if (!codeVerifier) {
    return NextResponse.redirect(
      new URL('/dashboard?supabase_error=Missing+PKCE+code+verifier', request.url)
    )
  }

  try {
    // Get current user with server client (has cookie access)
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
          set(name: string, value: string, options: Record<string, unknown>) {
            cookieStore.set({ name, value, ...options })
          },
          remove(name: string, options: Record<string, unknown>) {
            cookieStore.set({ name, value: '', ...options })
          },
        },
      }
    )

    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.redirect(
        new URL('/dashboard?supabase_error=Authentication+required', request.url)
      )
    }

    // Exchange authorization code for tokens
    const tokens = await handleOAuthCallback(code, codeVerifier)

    // Calculate token expiration time
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

    // Store tokens in database using authenticated client
    const { error: dbError } = await supabase
      .from('user_supabase_connections')
      .upsert({
        user_id: user.id,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        token_expires_at: expiresAt,
        updated_at: new Date().toISOString()
      })

    if (dbError) {
      throw new Error(`Failed to store OAuth tokens: ${dbError.message}`)
    }

    // Read return URL from cookie
    const returnUrl = request.cookies.get('supabase_return_url')?.value
    const redirectPath = returnUrl ? decodeURIComponent(returnUrl) : '/dashboard'

    // Create response and redirect back to project page (or dashboard as fallback)
    const response = NextResponse.redirect(
      new URL(`${redirectPath}?supabase_success=true`, request.url)
    )

    // Clean up cookies
    response.cookies.delete('supabase_oauth_code_verifier')
    response.cookies.delete('supabase_return_url')

    return response
  } catch (err) {
    console.error('OAuth callback error:', err)
    const errorMessage = err instanceof Error ? err.message : 'Unknown error'

    const response = NextResponse.redirect(
      new URL(`/dashboard?supabase_error=${encodeURIComponent(errorMessage)}`, request.url)
    )
    // Clean up cookie even on error
    response.cookies.delete('supabase_oauth_code_verifier')

    return response
  }
}
