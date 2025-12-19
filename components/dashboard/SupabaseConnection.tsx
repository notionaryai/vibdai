'use client'

/**
 * Supabase Connection Component
 * Handles Supabase OAuth connection within Settings modal
 * Modern dark theme matching dashboard design
 */

import { useEffect, useState } from 'react'
import { Check, AlertCircle, Loader2 } from 'lucide-react'
import { initiateSupabaseOAuth } from '@/lib/supabase-integration'
import type { SupabaseConnection as SupabaseConnectionType } from '@/lib/supabase-integration'
import { createSupabaseBrowser } from '@/app/lib/supabase'

interface SupabaseConnectionProps {
  onClose: () => void
}

export function SupabaseConnection({ onClose }: SupabaseConnectionProps) {
  const [loading, setLoading] = useState(true)
  const [connection, setConnection] = useState<SupabaseConnectionType | null>(null)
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
    const oauthSuccess = params.get('supabase_success')
    const oauthError = params.get('supabase_error')

    if (oauthSuccess === 'true') {
      setSuccess('Successfully connected to Supabase!')
      // Re-check connection status to update UI
      checkConnection()

      // Clean up URL parameters
      const newUrl = window.location.pathname
      window.history.replaceState({}, '', newUrl)
    } else if (oauthError) {
      setError(decodeURIComponent(oauthError))

      // Clean up URL parameters
      const newUrl = window.location.pathname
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

      // Query directly with authenticated client to pass RLS policy
      const { data: userConnection, error: connectionError } = await supabase
        .from('user_supabase_connections')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (connectionError) {
        // Not an error if user hasn't connected yet (404)
        if (connectionError.code === 'PGRST116') {
          setConnection(null)
        } else {
          console.error('Failed to fetch connection:', connectionError)
          setError('Failed to check connection status')
        }
      } else {
        setConnection(userConnection as SupabaseConnectionType)
      }
    } catch (err) {
      console.error('Failed to check connection:', err)
      setError('Failed to check connection status')
    } finally {
      setLoading(false)
    }
  }

  async function handleConnect() {
    try {
      setLoading(true)
      setError(null)
      setSuccess(null)

      const authUrl = await initiateSupabaseOAuth()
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

      const { error: deleteError } = await supabase
        .from('user_supabase_connections')
        .delete()
        .eq('user_id', user.id)

      if (deleteError) {
        throw deleteError
      }

      setConnection(null)
      setSuccess('Disconnected successfully')
    } catch (err) {
      console.error('Failed to disconnect:', err)
      setError('Failed to disconnect Supabase account')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-2">Supabase Connection</h3>
        <p className="text-sm text-gray-400 mb-6">
          Connect your Supabase account to automatically provision backend infrastructure for
          generated apps.
        </p>

        {/* Success Message */}
        {success && (
          <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-lg flex items-start gap-3">
            <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green-400">{success}</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-[#FFDF7D] animate-spin" />
          </div>
        ) : connection ? (
          // Connected State
          <div className="space-y-4">
            <div className="p-6 bg-green-500/10 border border-green-500/20 rounded-lg">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                  <Check className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-green-400 mb-2">
                    Supabase account connected
                  </h4>
                  <p className="text-sm text-green-300/80 mb-4">
                    VIBD can now create Supabase projects for your generated apps automatically.
                  </p>
                  <div className="space-y-1 text-xs text-green-300/60">
                    <p>
                      <span className="font-medium">Connected:</span>{' '}
                      {new Date(connection.created_at).toLocaleDateString()}
                    </p>
                    {connection.supabase_org_id && (
                      <p>
                        <span className="font-medium">Organization:</span> {connection.supabase_org_id}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={handleDisconnect}
              disabled={loading}
              className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Disconnect Supabase
            </button>
          </div>
        ) : (
          // Not Connected State
          <div className="space-y-6">
            <div className="p-6 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg">
              <h4 className="text-sm font-semibold text-white mb-3">Why connect Supabase?</h4>
              <ul className="space-y-2.5">
                {[
                  'Automatically create dedicated Supabase projects for each app',
                  'Deploy database schemas and configurations automatically',
                  'You own and control all infrastructure - no vendor lock-in',
                  'Production-ready apps from day 1'
                ].map((benefit, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-gray-400">
                    <Check className="w-4 h-4 text-[#FFDF7D] flex-shrink-0 mt-0.5" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={handleConnect}
              disabled={loading}
              className="w-full px-8 py-4 bg-[#FFDF7D] hover:bg-[#FFD700] text-black font-semibold text-lg rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Connect Supabase Account
            </button>

            <div className="p-4 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg">
              <p className="text-xs text-gray-500">
                <strong className="text-gray-400">Note:</strong> You&apos;ll be redirected to Supabase
                to authorize VIBD. We only request permissions to create and manage projects on your
                behalf.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
