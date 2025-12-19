/**
 * useSidebarCredits Hook
 *
 * Centralized hook for fetching and managing user credit data across the application.
 * This ensures consistent credit display in sidebar, modals, and other components.
 *
 * Credit System:
 * - Free: 5 credits/day (resets daily at midnight UTC)
 * - Plus: 50 credits/month + 5 credits/day (daily expires at midnight)
 * - Pro: 100 credits/month + 5 credits/day (daily expires at midnight)
 */

import { useState, useEffect, useCallback } from 'react'
import { createSupabaseBrowser } from '@/app/lib/supabase'

interface SidebarCredits {
  current: number
  max: number
  plan: string
  loading: boolean
  // Separate pools for paid tiers
  creditsFree?: number
  creditsMonthly?: number
  creditsDaily?: number
  dailyExpiresAt?: string | null
}

export function useSidebarCredits() {
  const [credits, setCredits] = useState<SidebarCredits>({
    current: 0,
    max: 5,  // Default to free tier
    plan: 'Free Plan',
    loading: true
  })

  const fetchCredits = useCallback(async () => {
    try {
      const supabase = createSupabaseBrowser()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setCredits(prev => ({ ...prev, loading: false }))
        return
      }

      // Use new helper function to get all credit pools
      const { data, error } = await supabase.rpc('get_available_credits', {
        p_user_id: user.id
      })

      if (error) throw error

      // Also get subscription tier for plan name
      const { data: profile } = await supabase
        .from('profiles')
        .select('subscription_tier')
        .eq('id', user.id)
        .single()

      if (data && data.length > 0) {
        const result = data[0]
        const tier = profile?.subscription_tier || 'free'

        // Calculate max credits based on subscription tier
        // Free: 5/day, Plus: 50+5 = 55, Pro: 100+5 = 105
        const maxCredits = tier === 'pro' ? 105 : tier === 'plus' ? 55 : 5
        const planName = tier === 'pro' ? 'Pro Plan' : tier === 'plus' ? 'Plus Plan' : 'Free Plan'

        setCredits({
          current: result.total_available || 0,
          max: maxCredits,
          plan: planName,
          loading: false,
          creditsFree: result.credits_free || 0,
          creditsMonthly: result.credits_monthly || 0,
          creditsDaily: result.credits_daily || 0,
          dailyExpiresAt: result.daily_expires_at || null
        })
      }
    } catch (error) {
      console.error('Error fetching sidebar credits:', error)
      setCredits(prev => ({ ...prev, loading: false }))
    }
  }, [])

  const refresh = useCallback(() => {
    setCredits(prev => ({ ...prev, loading: true }))
    fetchCredits()
  }, [fetchCredits])

  useEffect(() => {
    fetchCredits()
  }, [fetchCredits])

  return {
    current: credits.current,
    max: credits.max,
    plan: credits.plan,
    loading: credits.loading,
    creditsFree: credits.creditsFree,
    creditsMonthly: credits.creditsMonthly,
    creditsDaily: credits.creditsDaily,
    dailyExpiresAt: credits.dailyExpiresAt,
    refresh
  }
}
