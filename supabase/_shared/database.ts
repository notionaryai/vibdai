/**
 * Database Helper - Supabase Client for Edge Functions
 * Minimal Supabase client setup for server-side operations
 */

import { createClient } from 'jsr:@supabase/supabase-js@2'

/**
 * Get Supabase client with service role access
 * Use this for server-side operations that bypass RLS
 */
export function getSupabaseAdmin() {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables')
  }

  return createClient(supabaseUrl, supabaseServiceKey)
}

/**
 * Get Supabase client with user's auth token
 * Use this for operations that respect RLS policies
 */
export function getSupabaseUser(authToken: string) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables')
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    },
  })
}
