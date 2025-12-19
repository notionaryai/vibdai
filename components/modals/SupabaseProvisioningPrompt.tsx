'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Database, Settings, FileCode } from 'lucide-react'

interface SupabaseProvisioningPromptProps {
  isOpen: boolean
  onClose: () => void
  onAutoProvision: () => void
  onManualSetup: () => void
  hasOAuthConnection: boolean
  isCheckingConnection: boolean
}

/**
 * SupabaseProvisioningPrompt Component
 *
 * Shows when user creates an app that needs a database.
 * Offers three options:
 * 1. Auto-Provision (if OAuth connected)
 * 2. Connect Supabase (if not connected)
 * 3. Set Up Manually (skip OAuth)
 */
export function SupabaseProvisioningPrompt({
  isOpen,
  onClose,
  onAutoProvision,
  onManualSetup,
  hasOAuthConnection,
  isCheckingConnection
}: SupabaseProvisioningPromptProps) {
  const [isProvisioning, setIsProvisioning] = useState(false)

  const handleAutoProvision = async () => {
    setIsProvisioning(true)
    try {
      await onAutoProvision()
    } finally {
      setIsProvisioning(false)
    }
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="max-w-lg">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-full bg-[#FFDF7D]/20 flex items-center justify-center">
              <Database className="w-6 h-6 text-[#FFDF7D]" />
            </div>
            <div>
              <AlertDialogTitle className="text-xl">
                Database Setup Required
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                This app will use a Supabase database
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>

        <div className="space-y-4 py-4">
          {isCheckingConnection ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FFDF7D]"></div>
              <span className="ml-3 text-sm text-gray-600 dark:text-gray-400">
                Checking Supabase connection...
              </span>
            </div>
          ) : (
            <>
              {/* Option 1: Auto-Provision (if OAuth connected) */}
              {hasOAuthConnection ? (
                <div className="border-2 border-[#FFDF7D] rounded-lg p-4 bg-[#FFDF7D]/10">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#FFDF7D] flex items-center justify-center flex-shrink-0">
                      <Database className="w-5 h-5 text-black" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                        ✨ Auto-Provision (Recommended)
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        Automatically create a new Supabase project, deploy the database schema,
                        and connect it to your app. Ready in ~90 seconds.
                      </p>
                      <ul className="text-xs text-gray-500 dark:text-gray-500 space-y-1 mb-3">
                        <li>✓ Creates fresh Supabase project</li>
                        <li>✓ Deploys database schema automatically</li>
                        <li>✓ Injects credentials into preview</li>
                        <li>✓ Zero manual setup required</li>
                      </ul>
                      <Button
                        onClick={handleAutoProvision}
                        disabled={isProvisioning}
                        className="w-full bg-[#FFDF7D] hover:bg-[#FFD700] text-black font-semibold"
                      >
                        {isProvisioning ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-black mr-2"></div>
                            Provisioning...
                          </>
                        ) : (
                          'Auto-Provision Database'
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Option 1b: Connect Supabase (if not connected) */
                <div className="border-2 border-[#FFDF7D] rounded-lg p-4 bg-[#FFDF7D]/10">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#FFDF7D] flex items-center justify-center flex-shrink-0">
                      <Settings className="w-5 h-5 text-black" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                        🔗 Connect Supabase Account
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        Connect your Supabase account once to enable automatic database
                        provisioning for all future apps.
                      </p>
                      <Button
                        onClick={() => {
                          // Store where to return after OAuth (both storage types)
                          sessionStorage.setItem('supabase_oauth_return_url', window.location.pathname)
                          // Cookie so server can read it in callback
                          document.cookie = `supabase_return_url=${encodeURIComponent(window.location.pathname)}; path=/; max-age=600; samesite=lax`
                          window.location.href = '/dashboard?openSettings=true'
                        }}
                        className="w-full bg-[#FFDF7D] hover:bg-[#FFD700] text-black font-semibold"
                      >
                        Connect in Settings
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Option 2: Manual Setup */}
              <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-900/50">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
                    <FileCode className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                      Manual Setup
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                      Continue without automatic provisioning. You'll need to manually create
                      a Supabase project and configure credentials.
                    </p>
                    <ul className="text-xs text-gray-500 dark:text-gray-500 space-y-1 mb-3">
                      <li>• Create Supabase project manually</li>
                      <li>• Run database migrations</li>
                      <li>• Copy credentials to .env.local</li>
                      <li>• Restart dev server</li>
                    </ul>
                    <Button
                      onClick={() => {
                        onManualSetup()
                        onClose()
                      }}
                      variant="outline"
                      className="w-full"
                    >
                      Continue with Manual Setup
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <AlertDialogFooter>
          <Button
            onClick={onClose}
            variant="ghost"
            disabled={isProvisioning}
          >
            Cancel
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
