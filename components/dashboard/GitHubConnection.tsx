'use client'

/**
 * GitHub Connection Component
 * Handles GitHub OAuth connection within Settings modal
 * Modern dark theme matching dashboard design
 */

import { useEffect, useState } from 'react'
import { Check, AlertCircle, Loader2, Github } from 'lucide-react'
import { initiateGitHubOAuth, getUserGitHubConnection, disconnectGitHub } from '@/lib/github-integration'
import type { GitHubConnection as GitHubConnectionType } from '@/lib/github-integration'
import { createSupabaseBrowser } from '@/app/lib/supabase'

interface GitHubConnectionProps {
  onClose: () => void
}

export function GitHubConnection({ onClose }: GitHubConnectionProps) {
  const [loading, setLoading] = useState(true)
  const [connection, setConnection] = useState<GitHubConnectionType | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Check connection status on mount
  useEffect(() => {
    checkConnection()
  }, [])

  // Check for OAuth callback success/error on mount
  useEffect(() => {
    if (typeof window === 'undefined') return

    const params = new URLSearchParams(window.location.search)
    const oauthSuccess = params.get('github_success')
    const oauthError = params.get('github_error')

    if (oauthSuccess === 'true') {
      setSuccess('Successfully connected to GitHub!')
      // Re-check connection status to update UI
      checkConnection()

      // Clean up URL parameters - keep openSettings to keep modal open
      const newUrl = '/dashboard?openSettings=true'
      window.history.replaceState({}, '', newUrl)
    } else if (oauthError) {
      setError(decodeURIComponent(oauthError))

      // Clean up URL parameters - keep openSettings to keep modal open
      const newUrl = '/dashboard?openSettings=true'
      window.history.replaceState({}, '', newUrl)
    }
  }, [])

  async function checkConnection() {
    try {
      setLoading(true)
      const supabase = createSupabaseBrowser()

      const {
        data: { user }
      } = await supabase.auth.getUser()

      if (!user) {
        setError('You must be logged in')
        setLoading(false)
        return
      }

      const userConnection = await getUserGitHubConnection(user.id)
      setConnection(userConnection)
    } catch (err) {
      console.error('Failed to check connection:', err)
      setError('Failed to check connection status')
    } finally {
      setLoading(false)
    }
  }

  function handleConnect() {
    try {
      setLoading(true)
      setError(null)
      setSuccess(null)

      const authUrl = initiateGitHubOAuth()
      window.location.href = authUrl
    } catch (err) {
      console.error('Failed to start OAuth flow:', err)
      setError('Failed to start connection flow')
      setLoading(false)
    }
  }

  async function handleDisconnect() {
    try {
      setLoading(true)
      setError(null)
      setSuccess(null)

      const supabase = createSupabaseBrowser()

      const {
        data: { user }
      } = await supabase.auth.getUser()

      if (!user) {
        throw new Error('Not authenticated')
      }

      await disconnectGitHub(user.id)

      setConnection(null)
      setSuccess('Disconnected successfully')
    } catch (err) {
      console.error('Failed to disconnect:', err)
      setError('Failed to disconnect GitHub account')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-2">GitHub Connection</h3>
        <p className="text-sm text-gray-400 mb-6">
          Connect your GitHub account to push generated apps directly to your repositories.
        </p>

        {/* Success/Error Messages */}
        {success && (
          <div className="mb-4 p-4 bg-green-500/10 border border-green-500/20 rounded-lg flex items-start gap-3">
            <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green-400">{success}</p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Benefits Card */}
        <div className="p-6 bg-[#2A2A2A] rounded-lg border border-[#3A3A3A] mb-6">
          <h4 className="text-base font-semibold text-white mb-4">Why connect GitHub?</h4>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Check className="w-5 h-5 text-[#FFDF7D] flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-300">
                Push generated code directly to your GitHub repositories
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Check className="w-5 h-5 text-[#FFDF7D] flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-300">
                Automatic repository creation with proper structure
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Check className="w-5 h-5 text-[#FFDF7D] flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-300">
                You own and control all code - no vendor lock-in
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Check className="w-5 h-5 text-[#FFDF7D] flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-300">
                Production-ready apps with version control from day 1
              </p>
            </div>
          </div>
        </div>

        {/* Connection Status / Action Button */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-[#FFDF7D] animate-spin" />
          </div>
        ) : connection ? (
          <>
            {/* Connected State */}
            <div className="p-6 bg-green-500/10 border border-green-500/20 rounded-lg mb-4">
              <div className="flex items-center gap-4">
                {connection.github_avatar_url && (
                  <img
                    src={connection.github_avatar_url}
                    alt={connection.github_username}
                    className="w-12 h-12 rounded-full"
                  />
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-base font-semibold text-white">
                      {connection.github_username}
                    </p>
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                  <p className="text-sm text-gray-400">{connection.github_email || 'GitHub connected'}</p>
                </div>
              </div>
            </div>

            {/* Disconnect Button */}
            <button
              onClick={handleDisconnect}
              disabled={loading}
              className="w-full px-6 py-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/30 rounded-lg font-medium text-red-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Disconnect GitHub Account
            </button>
          </>
        ) : (
          <>
            {/* Not Connected State */}
            <button
              onClick={handleConnect}
              disabled={loading}
              className="w-full px-6 py-3 bg-[#FFDF7D] hover:bg-[#FFD700] rounded-lg font-semibold text-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Github className="w-5 h-5" />
              Connect GitHub Account
            </button>

            <p className="text-sm text-gray-500 text-center mt-4">
              <strong>Note:</strong> You&apos;ll be redirected to GitHub to authorize VIBD. We only request
              permissions to create and manage repositories on your behalf.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
