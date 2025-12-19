// GitHub OAuth Callback Handler
// Exchanges authorization code for access token and stores user connection

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getGitHubUserInfo } from '@/lib/github-integration'

const GITHUB_OAUTH_URL = 'https://github.com/login/oauth'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get('code')
  const state = searchParams.get('state')

  // Validate required parameters
  if (!code || !state) {
    return NextResponse.redirect(
      new URL('/dashboard?github_error=missing_parameters', request.url)
    )
  }

  try {
    // Create server-side Supabase client with cookie access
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

    // Get current user with server client
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      console.error('Auth error in GitHub callback:', authError)
      return NextResponse.redirect(
        new URL('/login?error=unauthenticated', request.url)
      )
    }

    // Exchange code for access token
    const tokenResponse = await fetch(`${GITHUB_OAUTH_URL}/access_token`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: process.env.NEXT_PUBLIC_GITHUB_OAUTH_CLIENT_ID!,
        client_secret: process.env.GITHUB_OAUTH_CLIENT_SECRET!,
        code,
        redirect_uri: process.env.NEXT_PUBLIC_GITHUB_OAUTH_REDIRECT_URI!,
      }),
    })

    const tokenData = await tokenResponse.json()

    if (tokenData.error || !tokenData.access_token) {
      throw new Error(tokenData.error_description || 'Failed to get access token')
    }

    // Get GitHub user info
    const githubUser = await getGitHubUserInfo(tokenData.access_token)

    console.log('[GitHub OAuth] User authenticated:', {
      userId: user.id,
      githubUsername: githubUser.login,
      scopes: tokenData.scope
    })

    // Store connection in database
    const { data: connectionData, error: dbError } = await supabase
      .from('user_github_connections')
      .upsert({
        user_id: user.id,
        access_token: tokenData.access_token,
        github_user_id: String(githubUser.id),
        github_username: githubUser.login,
        github_email: githubUser.email,
        github_avatar_url: githubUser.avatar_url,
        scopes: tokenData.scope ? tokenData.scope.split(',') : ['repo', 'user', 'workflow'],
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id'
      })
      .select()

    if (dbError) {
      console.error('[GitHub OAuth] Database error:', dbError)
      throw new Error(`Failed to store GitHub connection: ${dbError.message}`)
    }

    console.log('[GitHub OAuth] Connection stored successfully:', connectionData)

    // Redirect to dashboard with success message
    return NextResponse.redirect(
      new URL('/dashboard?github_success=true&openSettings=true', request.url)
    )

  } catch (error) {
    console.error('[GitHub OAuth] Callback error:', error)
    return NextResponse.redirect(
      new URL(`/dashboard?github_error=${encodeURIComponent(error instanceof Error ? error.message : 'unknown_error')}`, request.url)
    )
  }
}
