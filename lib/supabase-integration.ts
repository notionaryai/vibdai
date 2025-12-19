/**
 * Supabase OAuth Integration Module
 * Handles OAuth flow, token management, and project provisioning
 * Step 3.3.3: Supabase Integration Module
 */

import { createClient } from '@supabase/supabase-js'

// Types
export interface OAuth2Tokens {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type: string
}

export interface SupabaseConnection {
  id: string
  user_id: string
  access_token: string
  refresh_token: string
  token_expires_at: string
  supabase_org_id?: string
  created_at: string
  updated_at: string
}

export interface SupabaseProject {
  id: string
  name: string
  organization_id: string
  region: string
  database: {
    host: string
    version: string
  }
}

export interface CreatedSupabaseProject {
  supabase_project_id: string
  supabase_project_ref: string
  supabase_url: string
  supabase_anon_key: string
  supabase_service_key: string
  db_password: string
  region: string
}

// Constants
const SUPABASE_OAUTH_URL = 'https://api.supabase.com/v1/oauth'
const SUPABASE_MANAGEMENT_API_URL = process.env.SUPABASE_MANAGEMENT_API_URL || 'https://api.supabase.com/v1'
const CLIENT_ID = process.env.NEXT_PUBLIC_SUPABASE_OAUTH_CLIENT_ID!
const REDIRECT_URI = process.env.NEXT_PUBLIC_SUPABASE_OAUTH_REDIRECT_URI!

/**
 * Get client secret (server-side only)
 * Lazy evaluation to avoid undefined in client-side bundles
 */
function getClientSecret(): string {
  const secret = process.env.SUPABASE_OAUTH_CLIENT_SECRET
  if (!secret) {
    throw new Error('SUPABASE_OAUTH_CLIENT_SECRET environment variable is not set')
  }
  return secret
}

/**
 * Generate random string for PKCE code_verifier
 * Uses crypto.getRandomValues() for secure randomness
 */
function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
  let result = ''
  const randomValues = new Uint8Array(length)
  crypto.getRandomValues(randomValues)
  for (let i = 0; i < length; i++) {
    result += chars[randomValues[i] % chars.length]
  }
  return result
}

/**
 * Step 1: Initiate Supabase OAuth flow
 * Redirects user to Supabase authorization page
 */
export async function initiateSupabaseOAuth(): Promise<string> {
  // Generate PKCE parameters
  const codeVerifier = generateRandomString(128)
  const encoder = new TextEncoder()
  const data = encoder.encode(codeVerifier)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const codeChallenge = btoa(String.fromCharCode(...new Uint8Array(hashBuffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')

  // Store code_verifier in cookie (will be used in callback)
  if (typeof window !== 'undefined') {
    document.cookie = `supabase_oauth_code_verifier=${codeVerifier}; path=/; max-age=600; samesite=lax`
  }

  // Build authorization URL
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: 'all', // Request all available scopes
    code_challenge: codeChallenge,
    code_challenge_method: 'S256'
  })

  return `${SUPABASE_OAUTH_URL}/authorize?${params.toString()}`
}

/**
 * Step 2: Handle OAuth callback
 * Exchanges authorization code for access and refresh tokens
 * Note: Caller is responsible for storing tokens in database with authenticated client
 */
export async function handleOAuthCallback(
  code: string,
  codeVerifier: string
): Promise<OAuth2Tokens> {
  if (!codeVerifier) {
    throw new Error('Missing code_verifier from PKCE flow')
  }

  // Exchange authorization code for tokens
  // Use form data format with Basic Auth as per Supabase OAuth spec
  const response = await fetch(`${SUPABASE_OAUTH_URL}/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${btoa(`${CLIENT_ID}:${getClientSecret()}`)}`
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      code_verifier: codeVerifier
    })
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to exchange authorization code: ${error}`)
  }

  const tokens: OAuth2Tokens = await response.json()
  return tokens
}

/**
 * Step 3: Refresh expired OAuth token
 * Uses refresh token to obtain new access token
 */
export async function refreshSupabaseToken(userId: string): Promise<SupabaseConnection> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Get current connection
  const { data: connection, error: fetchError } = await supabase
    .from('user_supabase_connections')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (fetchError || !connection) {
    throw new Error('No Supabase connection found for user')
  }

  // Request new access token using refresh token
  // Use form data format with Basic Auth as per Supabase OAuth spec
  const response = await fetch(`${SUPABASE_OAUTH_URL}/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${btoa(`${CLIENT_ID}:${getClientSecret()}`)}`
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: connection.refresh_token
    })
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to refresh token: ${error}`)
  }

  const tokens: OAuth2Tokens = await response.json()
  const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

  // Update stored tokens
  const { data: updatedConnection, error: updateError } = await supabase
    .from('user_supabase_connections')
    .update({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      token_expires_at: expiresAt,
      updated_at: new Date().toISOString()
    })
    .eq('user_id', userId)
    .select()
    .single()

  if (updateError) {
    throw new Error(`Failed to update tokens: ${updateError.message}`)
  }

  return updatedConnection as SupabaseConnection
}

/**
 * Step 4: Create new Supabase project via Management API
 * Creates a dedicated Supabase project for a generated app
 */
export async function createSupabaseProject(
  userId: string,
  projectName: string,
  region: string = 'us-east-1'
): Promise<CreatedSupabaseProject> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Get user's access token
  const { data: connection, error: fetchError } = await supabase
    .from('user_supabase_connections')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (fetchError || !connection) {
    throw new Error('User must connect Supabase account first')
  }

  // Check if token is expired
  const expiresAt = new Date(connection.token_expires_at)
  if (expiresAt < new Date()) {
    // Refresh token if expired
    const refreshedConnection = await refreshSupabaseToken(userId)
    connection.access_token = refreshedConnection.access_token
  }

  // Generate secure database password
  const dbPassword = generateRandomString(32)

  // Call Supabase Management API to create project
  const response = await fetch(`${SUPABASE_MANAGEMENT_API_URL}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${connection.access_token}`
    },
    body: JSON.stringify({
      name: projectName,
      organization_id: connection.supabase_org_id,
      region,
      plan: 'free', // Start with free tier
      db_pass: dbPassword
    })
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to create Supabase project: ${error}`)
  }

  const project: SupabaseProject = await response.json()

  // Extract project details
  // Note: Actual API response structure may vary, adjust as needed
  return {
    supabase_project_id: project.id,
    supabase_project_ref: project.id, // Project ref is typically the ID
    supabase_url: `https://${project.id}.supabase.co`,
    supabase_anon_key: '', // Will be populated after project is ready
    supabase_service_key: '', // Will be populated after project is ready
    db_password: dbPassword,
    region
  }
}

/**
 * Step 5: Deploy SQL schema to user's Supabase project
 * Executes migration SQL on the newly created project
 */
export async function deploySchemaToSupabase(
  userId: string,
  projectRef: string,
  sqlMigration: string
): Promise<{ success: boolean; message: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Get user's access token
  const { data: connection } = await supabase
    .from('user_supabase_connections')
    .select('access_token')
    .eq('user_id', userId)
    .single()

  if (!connection) {
    throw new Error('User must connect Supabase account first')
  }

  // Execute SQL migration via Management API
  // Note: Actual endpoint may vary depending on Supabase Management API
  const response = await fetch(
    `${SUPABASE_MANAGEMENT_API_URL}/projects/${projectRef}/database/migrations`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${connection.access_token}`
      },
      body: JSON.stringify({
        name: `generated_schema_${Date.now()}`,
        sql: sqlMigration
      })
    }
  )

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to deploy schema: ${error}`)
  }

  return {
    success: true,
    message: 'Schema deployed successfully'
  }
}

/**
 * Helper: Get user's Supabase connection status
 */
export async function getUserSupabaseConnection(
  userId: string
): Promise<SupabaseConnection | null> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const { data, error } = await supabase
    .from('user_supabase_connections')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error) {
    return null
  }

  return data as SupabaseConnection
}

/**
 * Helper: Check if user has connected their Supabase account
 */
export async function hasSupabaseConnection(userId: string): Promise<boolean> {
  const connection = await getUserSupabaseConnection(userId)
  return connection !== null
}
