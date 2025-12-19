import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: any) {
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          // Re-apply COOP/COEP headers after creating new response
          response.headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
          response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: any) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          // Re-apply COOP/COEP headers after creating new response
          response.headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
          response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
          response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  // Get user session
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Define protected routes
  const isProtectedRoute = request.nextUrl.pathname.startsWith('/dashboard') ||
                          request.nextUrl.pathname.startsWith('/chat') ||
                          request.nextUrl.pathname.startsWith('/projects') ||
                          request.nextUrl.pathname.startsWith('/settings') ||
                          request.nextUrl.pathname.startsWith('/billing')

  // Define auth routes
  const isAuthRoute = request.nextUrl.pathname.startsWith('/login') ||
                     request.nextUrl.pathname.startsWith('/signup') ||
                     request.nextUrl.pathname.startsWith('/forgot-password')

  // Redirect logic
  if (isProtectedRoute && !user) {
    // Redirect to login if accessing protected route without auth
    const redirectResponse = NextResponse.redirect(new URL('/login', request.url))
    redirectResponse.headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
    redirectResponse.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
    return redirectResponse
  }

  if (isAuthRoute && user) {
    // Redirect to dashboard if accessing auth routes while logged in
    const redirectResponse = NextResponse.redirect(new URL('/dashboard', request.url))
    redirectResponse.headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
    redirectResponse.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
    return redirectResponse
  }

  // CRITICAL: Add COOP/COEP headers for WebContainer support
  // These headers enable cross-origin isolation, which is required for SharedArrayBuffer
  response.headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}