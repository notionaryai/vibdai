import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    // Handle OAuth errors
    if (error) {
      console.error('[Vercel OAuth] Error:', error, errorDescription);
      return NextResponse.redirect(
        new URL(
          `/dashboard?vercel_error=${encodeURIComponent(errorDescription || 'Failed to connect to Vercel')}`,
          request.url
        )
      );
    }

    // Validate code parameter
    if (!code) {
      console.error('[Vercel OAuth] No code provided');
      return NextResponse.redirect(
        new URL('/dashboard?vercel_error=No authorization code provided', request.url)
      );
    }

    // Create Supabase client with cookie handling
    let response = NextResponse.next();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value;
          },
          set(name: string, value: string, options: any) {
            response.cookies.set({ name, value, ...options });
          },
          remove(name: string, options: any) {
            response.cookies.set({ name, value: '', ...options });
          },
        },
      }
    );

    // Get authenticated user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      console.error('[Vercel OAuth] No authenticated user');
      return NextResponse.redirect(
        new URL('/login?error=Please login first', request.url)
      );
    }

    // Exchange authorization code for access token
    const tokenResponse = await fetch('https://api.vercel.com/v2/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.VERCEL_CLIENT_ID!,
        client_secret: process.env.VERCEL_CLIENT_SECRET!,
        code: code,
        redirect_uri: process.env.VERCEL_REDIRECT_URI!,
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error('[Vercel OAuth] Token exchange failed:', errorData);
      return NextResponse.redirect(
        new URL('/dashboard?vercel_error=Failed to exchange authorization code', request.url)
      );
    }

    const tokenData = await tokenResponse.json();
    const {
      access_token,
      token_type,
      installation_id,
      user_id,
      team_id,
    } = tokenData;

    if (!access_token) {
      console.error('[Vercel OAuth] No access token received');
      return NextResponse.redirect(
        new URL('/dashboard?vercel_error=No access token received', request.url)
      );
    }

    // Store the Vercel connection in the database
    const { data, error: dbError } = await supabase
      .from('user_vercel_connections')
      .upsert(
        {
          user_id: user.id,
          access_token: access_token,
          token_type: token_type || 'Bearer',
          vercel_user_id: user_id,
          vercel_team_id: team_id,
          installation_id: installation_id,
        },
        {
          onConflict: 'user_id',
        }
      )
      .select()
      .single();

    if (dbError) {
      console.error('[Vercel OAuth] Database error:', dbError);
      return NextResponse.redirect(
        new URL('/dashboard?vercel_error=Failed to save Vercel connection', request.url)
      );
    }

    console.log('[Vercel OAuth] Successfully connected Vercel account for user:', user.id);

    // Redirect to dashboard with success message
    return NextResponse.redirect(
      new URL('/dashboard?vercel_success=true', request.url)
    );
  } catch (err) {
    console.error('[Vercel OAuth] Unexpected error:', err);
    return NextResponse.redirect(
      new URL('/dashboard?vercel_error=An unexpected error occurred', request.url)
    );
  }
}
