// GitHub OAuth Integration Module
// Handles GitHub authentication and repository operations

import { createSupabaseBrowser } from '@/app/lib/supabase'

const GITHUB_API_URL = 'https://api.github.com'
const GITHUB_OAUTH_URL = 'https://github.com/login/oauth'

// Types
export interface GitHubConnection {
  id: string
  user_id: string
  access_token: string
  github_user_id: string
  github_username: string
  github_email: string | null
  github_avatar_url: string | null
  scopes: string[]
  created_at: string
  updated_at: string
}

export interface GitHubUser {
  id: number
  login: string
  email: string | null
  avatar_url: string
  name: string | null
}

export interface GitHubRepo {
  id: number
  name: string
  full_name: string
  html_url: string
  private: boolean
}

// Generate random state for CSRF protection
function generateRandomState(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

// Initiate GitHub OAuth flow
export function initiateGitHubOAuth(): string {
  const clientId = process.env.NEXT_PUBLIC_GITHUB_OAUTH_CLIENT_ID
  const redirectUri = process.env.NEXT_PUBLIC_GITHUB_OAUTH_REDIRECT_URI

  if (!clientId || !redirectUri) {
    console.error('Missing GitHub OAuth environment variables:', {
      clientId: !!clientId,
      redirectUri: !!redirectUri
    })
    throw new Error('GitHub OAuth is not configured. Please check environment variables.')
  }

  const state = generateRandomState()

  // Store state in sessionStorage for validation
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('github_oauth_state', state)
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'repo user workflow',
    state,
  })

  return `${GITHUB_OAUTH_URL}/authorize?${params.toString()}`
}

// Get user's GitHub connection
export async function getUserGitHubConnection(userId: string): Promise<GitHubConnection | null> {
  const supabase = createSupabaseBrowser()

  const { data, error } = await supabase
    .from('user_github_connections')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error) return null
  return data
}

// Check if user has GitHub connection
export async function hasGitHubConnection(userId: string): Promise<boolean> {
  const connection = await getUserGitHubConnection(userId)
  return connection !== null
}

// Disconnect GitHub
export async function disconnectGitHub(userId: string): Promise<void> {
  const supabase = createSupabaseBrowser()

  await supabase
    .from('user_github_connections')
    .delete()
    .eq('user_id', userId)
}

// Get GitHub user info from API
export async function getGitHubUserInfo(accessToken: string): Promise<GitHubUser> {
  const response = await fetch(`${GITHUB_API_URL}/user`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Accept': 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error('Failed to fetch GitHub user info')
  }

  return response.json()
}

// Create GitHub repository
export async function createGitHubRepository(
  accessToken: string,
  name: string,
  description: string,
  isPrivate: boolean = false
): Promise<GitHubRepo> {
  const response = await fetch(`${GITHUB_API_URL}/user/repos`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      description,
      private: isPrivate,
      auto_init: true, // Create with README to have main branch
    }),
  })

  if (!response.ok) {
    const errorData = await response.json()
    console.error('[GitHub] Repository creation failed:', {
      status: response.status,
      statusText: response.statusText,
      error: errorData,
      repoName: name
    })

    // Provide specific error messages for common issues
    if (response.status === 401) {
      throw new Error('GitHub token expired or invalid. Please reconnect your GitHub account in Settings.')
    }
    if (response.status === 422 && errorData.errors?.some((e: any) => e.message?.includes('already exists'))) {
      throw new Error(`Repository "${name}" already exists in your GitHub account.`)
    }
    if (response.status === 403) {
      throw new Error('GitHub API rate limit exceeded. Please try again later.')
    }

    throw new Error(errorData.message || `Failed to create repository (HTTP ${response.status})`)
  }

  return response.json()
}

// Push files to GitHub repository
export async function pushFilesToGitHub(
  accessToken: string,
  repoFullName: string,
  files: Record<string, string>,
  commitMessage: string
): Promise<{ success: boolean; commitUrl: string }> {
  const [owner, repo] = repoFullName.split('/')
  const baseUrl = `${GITHUB_API_URL}/repos/${owner}/${repo}`
  const headers = {
    'Authorization': `Bearer ${accessToken}`,
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  }

  // Get latest commit SHA on main branch
  const refResponse = await fetch(`${baseUrl}/git/refs/heads/main`, { headers })
  const refData = await refResponse.json()
  const latestCommitSha = refData.object.sha

  // Get base tree SHA
  const commitResponse = await fetch(`${baseUrl}/git/commits/${latestCommitSha}`, { headers })
  const commitData = await commitResponse.json()
  const baseTreeSha = commitData.tree.sha

  // Create blobs for all files
  const blobs = await Promise.all(
    Object.entries(files).map(async ([path, content]) => {
      const blobResponse = await fetch(`${baseUrl}/git/blobs`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          content: Buffer.from(content).toString('base64'),
          encoding: 'base64',
        }),
      })
      const blobData = await blobResponse.json()
      return { path, sha: blobData.sha, mode: '100644', type: 'blob' }
    })
  )

  // Create new tree
  const treeResponse = await fetch(`${baseUrl}/git/trees`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: blobs,
    }),
  })
  const treeData = await treeResponse.json()

  // Create commit
  const newCommitResponse = await fetch(`${baseUrl}/git/commits`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      message: commitMessage,
      tree: treeData.sha,
      parents: [latestCommitSha],
    }),
  })
  const newCommitData = await newCommitResponse.json()

  // Update main branch reference
  await fetch(`${baseUrl}/git/refs/heads/main`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ sha: newCommitData.sha }),
  })

  return {
    success: true,
    commitUrl: newCommitData.html_url,
  }
}
