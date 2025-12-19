import { useState } from 'react'
import { createSupabaseBrowser } from '@/app/lib/supabase'

interface CreditCheckResult {
  hasEnoughCredits: boolean
  currentCredits: number
  creditsFree?: number
  creditsMonthly?: number
  creditsDaily?: number
  dailyExpiresAt?: string | null
  error?: string
}

export function useCreditCheck() {
  const [checking, setChecking] = useState(false)
  const supabase = createSupabaseBrowser()

  async function checkCredits(): Promise<CreditCheckResult> {
    setChecking(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        return {
          hasEnoughCredits: false,
          currentCredits: 0,
          error: 'User not authenticated',
        }
      }

      // Use new helper function to get all credit pools
      const { data, error } = await supabase.rpc('get_available_credits', {
        p_user_id: user.id
      })

      if (error) throw error

      const result = data?.[0]
      const totalAvailable = result?.total_available || 0
      const hasEnough = totalAvailable >= 1

      return {
        hasEnoughCredits: hasEnough,
        currentCredits: totalAvailable,
        creditsFree: result?.credits_free || 0,
        creditsMonthly: result?.credits_monthly || 0,
        creditsDaily: result?.credits_daily || 0,
        dailyExpiresAt: result?.daily_expires_at || null,
      }
    } catch (error) {
      console.error('Error checking credits:', error)
      return {
        hasEnoughCredits: false,
        currentCredits: 0,
        error: 'Failed to check credits',
      }
    } finally {
      setChecking(false)
    }
  }

  async function deductCredits(): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return false

      const { data, error } = await supabase.rpc('deduct_credits', {
        p_user_id: user.id,
        p_amount: 1,
        p_transaction_type: 'generation',
      })

      if (error) throw error

      return data?.[0]?.success || false
    } catch (error) {
      console.error('Error deducting credits:', error)
      return false
    }
  }

  async function refundCredits(): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return false

      const { data, error } = await supabase.rpc('add_credits', {
        p_user_id: user.id,
        p_amount: 1,
        p_transaction_type: 'refund',
      })

      if (error) throw error

      return data?.[0]?.success || false
    } catch (error) {
      console.error('Error refunding credits:', error)
      return false
    }
  }

  return {
    checking,
    checkCredits,
    deductCredits,
    refundCredits,
  }
}
