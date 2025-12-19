/**
 * AppSidebar Component
 *
 * Shared sidebar component used across dashboard and project pages.
 * Displays user credits, plan info, and provides navigation/logout functionality.
 *
 * Features:
 * - Dynamic credit display from database
 * - Subscription tier badge
 * - User avatar and name
 * - Logout functionality
 * - Flexible content area for project list or file tree
 */

'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BuyCreditsModal } from '@/components/dashboard/BuyCreditsModal'
import { useSidebarCredits } from '@/lib/hooks/useSidebarCredits'
import { useRouter } from 'next/navigation'
import { Search, Plus, PanelLeft, Sparkles, Zap } from 'lucide-react'
import { ReactNode, useState } from 'react'

interface AppSidebarProps {
  isOpen: boolean
  onToggle: () => void
  user: { name: string; email: string } | null
  children?: ReactNode
  onNewApp?: () => void
  showSearch?: boolean
  showNewApp?: boolean
  newAppDisabled?: boolean
}

export function AppSidebar({
  isOpen,
  onToggle,
  user,
  children,
  onNewApp,
  showSearch = true,
  showNewApp = true,
  newAppDisabled = false
}: AppSidebarProps) {
  const router = useRouter()
  const { current, max, plan, loading, creditsMonthly, creditsDaily } = useSidebarCredits()
  const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false)

  return (
    <div
      className={`${isOpen ? 'w-60' : 'w-0'} transition-all duration-300 bg-gray-50 dark:bg-[#030303] flex-shrink-0 overflow-hidden`}
      style={{ width: isOpen ? '240px' : '0' }}
    >
      <div className="h-full flex flex-col">
        {/* Sidebar Header */}
        <div className="p-6 relative">
          <div className="absolute bottom-0 left-6 right-6 h-px bg-gray-300 dark:bg-[#2A2A2A]"></div>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggle}
                className="w-10 h-10 p-0 hover:bg-gray-100 dark:hover:bg-[#2A2A2A] rounded-lg"
              >
                <PanelLeft className="w-3.5 h-3.5 text-gray-900 dark:text-white" />
              </Button>
            </div>
            {showSearch && (
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Search className="h-4 w-4 text-gray-500 dark:text-gray-400" />
              </Button>
            )}
          </div>

          {/* New App Button */}
          {showNewApp && onNewApp && (
            <Button
              onClick={onNewApp}
              disabled={newAppDisabled}
              className="w-full text-black border-0 rounded-full py-3 font-medium shadow-none"
              style={{ backgroundColor: '#FFDF7D' } as React.CSSProperties}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FFD700')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFDF7D')}
            >
              <Plus className="h-4 w-4 mr-2" />
              New App
            </Button>
          )}
        </div>

        {/* Sidebar Content (scrollable) */}
        <div className="flex-1 p-6 overflow-y-auto">{children}</div>

        {/* Sidebar Footer */}
        <div className="p-6 border-t border-gray-100 dark:border-[#2A2A2A]">
          <div className="space-y-3">
            {/* Credits Display */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-300">Credits</span>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {loading ? '...' : current}
                </span>
              </div>

              {/* Buy Credits Button */}
              <Button
                onClick={() => setShowBuyCreditsModal(true)}
                variant="outline"
                size="sm"
                className="w-full text-xs border-gray-300 dark:border-[#3A3A3A] hover:bg-gray-100 dark:hover:bg-[#2A2A2A]"
              >
                <Zap className="h-3 w-3 mr-1" />
                Buy Credits
              </Button>
            </div>

            {/* User Info */}
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-green-500 text-white text-sm font-medium">
                  {user?.name.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="text-sm font-medium text-gray-900 dark:text-white">
                  {user?.name || 'User'}
                </div>
                <div className="flex items-center gap-1">
                  <Badge
                    variant="secondary"
                    className="text-xs bg-gray-100 dark:bg-[#2A2A2A] text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#3A3A3A]"
                  >
                    {plan}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Upgrade Button for Free Tier */}
            {!loading && plan === 'Free Plan' && (
              <Button
                onClick={() => router.push('/pricing')}
                className="w-full bg-gradient-to-r from-[#F5D563] to-[#FFD700] hover:from-[#E5C553] hover:to-[#EFC700] text-gray-900 font-medium shadow-md hover:shadow-lg transition-all duration-200"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Upgrade to Pro
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Buy Credits Modal */}
      <BuyCreditsModal
        open={showBuyCreditsModal}
        onClose={() => setShowBuyCreditsModal(false)}
      />
    </div>
  )
}
