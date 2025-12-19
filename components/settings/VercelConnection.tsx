'use client';

/**
 * Vercel Connection Component
 * Handles Vercel OAuth connection within Settings modal
 * Modern dark theme matching dashboard design
 */

import { useEffect, useState } from 'react';
import { Check, AlertCircle, Loader2, ExternalLink } from 'lucide-react';
import { createSupabaseBrowser } from '@/app/lib/supabase';

interface VercelConnectionStatus {
  connected: boolean;
  loading: boolean;
  vercelUserId?: string;
  installationId?: string;
}

export function VercelConnection() {
  const [status, setStatus] = useState<VercelConnectionStatus>({
    connected: false,
    loading: true,
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);

  useEffect(() => {
    checkConnection();
  }, []);

  // Check for OAuth callback success/error on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const vercelSuccess = params.get('vercel_success');
    const vercelError = params.get('vercel_error');

    if (vercelSuccess === 'true') {
      setSuccess('Successfully connected to Vercel!');
      checkConnection();

      // Clean up URL parameters
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    } else if (vercelError) {
      setError(decodeURIComponent(vercelError));

      // Clean up URL parameters
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  async function checkConnection() {
    try {
      setStatus(prev => ({ ...prev, loading: true }));
      const supabase = createSupabaseBrowser();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setStatus({ connected: false, loading: false });
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('user_vercel_connections')
        .select('vercel_user_id, installation_id')
        .eq('user_id', user.id)
        .single();

      if (fetchError || !data) {
        setStatus({ connected: false, loading: false });
      } else {
        setStatus({
          connected: true,
          loading: false,
          vercelUserId: data.vercel_user_id || undefined,
          installationId: data.installation_id || undefined,
        });
      }
    } catch (err) {
      console.error('Error checking Vercel connection:', err);
      setStatus({ connected: false, loading: false });
    }
  }

  async function handleConnect() {
    try {
      setError(null);
      setSuccess(null);

      // Redirect to Vercel OAuth
      const clientId = process.env.NEXT_PUBLIC_VERCEL_CLIENT_ID;
      const redirectUri = process.env.NEXT_PUBLIC_VERCEL_REDIRECT_URI;

      if (!clientId || !redirectUri) {
        setError('Vercel integration is not properly configured. Please contact support.');
        return;
      }

      const vercelAuthUrl = new URL('https://vercel.com/integrations/vibd/new');
      window.location.href = vercelAuthUrl.toString();
    } catch (err) {
      console.error('Failed to start OAuth flow:', err);
      setError('Failed to start connection flow');
    }
  }

  async function handleDisconnect() {
    try {
      setDisconnecting(true);
      setError(null);
      setSuccess(null);

      const supabase = createSupabaseBrowser();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('Not authenticated');
      }

      const { error: deleteError } = await supabase
        .from('user_vercel_connections')
        .delete()
        .eq('user_id', user.id);

      if (deleteError) {
        throw deleteError;
      }

      setStatus({ connected: false, loading: false });
      setSuccess('Disconnected successfully');
    } catch (err) {
      console.error('Failed to disconnect:', err);
      setError('Failed to disconnect Vercel account');
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-2">Vercel Connection</h3>
        <p className="text-sm text-gray-400 mb-6">
          Connect your Vercel account to deploy generated projects with one click.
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
        {status.loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-[#FFDF7D] animate-spin" />
          </div>
        ) : status.connected ? (
          // Connected State
          <div className="space-y-4">
            <div className="p-6 bg-green-500/10 border border-green-500/20 rounded-lg">
              <div className="flex items-start gap-3 mb-4">
                <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-green-400">Vercel Connected</p>
                  <p className="text-sm text-gray-400 mt-1">
                    You can now deploy your projects to Vercel with one click
                  </p>
                  {status.installationId && (
                    <p className="text-xs text-gray-500 mt-2 font-mono">
                      Installation ID: {status.installationId}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* What you can do */}
            <div className="p-6 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg">
              <h4 className="text-sm font-semibold text-white mb-3">What you can do:</h4>
              <ul className="text-sm text-gray-400 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-[#FFDF7D]">•</span>
                  <span>Deploy generated projects to Vercel instantly</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#FFDF7D]">•</span>
                  <span>Automatically configure environment variables</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#FFDF7D]">•</span>
                  <span>Get production URLs immediately</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#FFDF7D]">•</span>
                  <span>Track deployment status in real-time</span>
                </li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => window.open('https://vercel.com/dashboard', '_blank')}
                className="flex-1 px-4 py-2.5 bg-[#2A2A2A] hover:bg-[#3A3A3A] text-white border border-[#3A3A3A] rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Open Vercel Dashboard
              </button>
              <button
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {disconnecting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    Disconnecting...
                  </>
                ) : (
                  'Disconnect'
                )}
              </button>
            </div>
          </div>
        ) : (
          // Not Connected State
          <div className="space-y-4">
            {/* Benefits */}
            <div className="p-6 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <h4 className="font-medium text-blue-400 mb-3">Why connect Vercel?</h4>
              <ul className="text-sm text-gray-400 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-blue-400">•</span>
                  <span>Deploy projects with a single click</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-400">•</span>
                  <span>Automatic environment variable setup</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-400">•</span>
                  <span>Production-ready hosting with global CDN</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-400">•</span>
                  <span>Instant HTTPS and custom domains</span>
                </li>
              </ul>
            </div>

            {/* How it works */}
            <div className="p-6 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg">
              <h4 className="text-sm font-semibold text-white mb-3">How it works:</h4>
              <ol className="text-sm text-gray-400 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-[#FFDF7D] font-medium">1.</span>
                  <span>Click "Connect Vercel" below</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#FFDF7D] font-medium">2.</span>
                  <span>Authorize VIBD AI in your Vercel account</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#FFDF7D] font-medium">3.</span>
                  <span>Start deploying projects instantly</span>
                </li>
              </ol>
            </div>

            {/* Connect Button */}
            <button
              onClick={handleConnect}
              className="w-full px-6 py-3 bg-[#FFDF7D] hover:bg-[#FFD700] text-black font-medium rounded-lg transition-colors"
            >
              Connect Vercel Account
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
