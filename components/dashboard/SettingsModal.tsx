'use client'

/**
 * Settings Modal Component
 * Modern dark-themed slide-over modal for app settings
 */

import { X, LogOut } from 'lucide-react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SupabaseConnection } from './SupabaseConnection'
import { GitHubConnection } from './GitHubConnection'
import { VercelConnection } from '../settings/VercelConnection'
import { useSidebarCredits } from '@/lib/hooks/useSidebarCredits'
import { createSupabaseBrowser } from '@/app/lib/supabase'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

type SettingsTab = 'general' | 'supabase' | 'github' | 'vercel' | 'billing'

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('supabase')
  const { current, max, plan, loading } = useSidebarCredits()
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createSupabaseBrowser()
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (!isOpen) return null

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'supabase', label: 'Supabase' },
    { id: 'github', label: 'GitHub' },
    { id: 'vercel', label: 'Vercel' },
    { id: 'billing', label: 'Billing' }
  ]

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-2xl bg-[#1D1D1D] shadow-2xl z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-[#2A2A2A]">
          <h2 className="text-2xl font-bold text-white">Settings</h2>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#2A2A2A] transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-8 py-4 border-b border-[#2A2A2A]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#FFDF7D] text-black'
                  : 'text-gray-400 hover:text-white hover:bg-[#2A2A2A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">General Settings</h3>
                <p className="text-sm text-gray-400 mb-6">
                  Configure your account preferences and application settings.
                </p>

                <div className="p-6 bg-[#2A2A2A] rounded-lg border border-[#3A3A3A] space-y-6">
                  {/* Account Section */}
                  <div>
                    <h4 className="text-sm font-medium text-white mb-4">Account</h4>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-[#3A3A3A] rounded-lg transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Log out</span>
                    </button>
                  </div>

                  {/* Future Settings Placeholder */}
                  <div className="pt-6 border-t border-[#3A3A3A]">
                    <p className="text-sm text-gray-400 text-center py-4">
                      More settings coming soon...
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'supabase' && <SupabaseConnection onClose={onClose} />}

          {activeTab === 'github' && <GitHubConnection onClose={onClose} />}

          {activeTab === 'vercel' && <VercelConnection />}

          {activeTab === 'billing' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Billing & Usage</h3>
                <p className="text-sm text-gray-400 mb-6">
                  Manage your subscription and view usage statistics.
                </p>

                <div className="p-6 bg-[#2A2A2A] rounded-lg border border-[#3A3A3A]">
                  <div className="space-y-4">
                    {/* Current Plan */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-300">Current Plan</span>
                        <span className="px-3 py-1 bg-[#3A3A3A] text-gray-300 text-xs rounded-full">
                          {loading ? '...' : plan}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        {loading ? '...' : `${current} / ${max} credits used today`}
                      </p>
                    </div>

                    {/* Usage Bar */}
                    <div className="w-full bg-[#3A3A3A] rounded-full h-2">
                      <div
                        className="bg-[#FFDF7D] h-2 rounded-full transition-all"
                        style={{ width: loading ? '0%' : `${(current / max) * 100}%` }}
                      ></div>
                    </div>

                    {/* Upgrade Button */}
                    <button className="w-full mt-4 px-6 py-3 bg-[#FFDF7D] hover:bg-[#FFD700] text-black font-medium rounded-lg transition-colors">
                      Upgrade Plan
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 py-4 border-t border-[#2A2A2A]">
          <p className="text-xs text-gray-500 text-center">
            © 2025 VIBD Labs, Inc. All rights reserved.
          </p>
        </div>
      </div>
    </>
  )
}
