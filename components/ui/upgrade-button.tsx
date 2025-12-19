/**
 * Upgrade Button Component
 * Handles Stripe checkout for Plus/Pro plans
 */

'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

interface UpgradeButtonProps {
  tier: 'plus' | 'pro'
  className?: string
  children: React.ReactNode
}

export function UpgradeButton({ tier, className, children }: UpgradeButtonProps) {
  const [loading, setLoading] = useState(false)

  async function handleUpgrade() {
    setLoading(true)

    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier }),
      })

      const { url, error } = await response.json()

      if (error) {
        alert('Error: ' + error)
        setLoading(false)
        return
      }

      // Redirect to Stripe checkout
      window.location.href = url
    } catch (error) {
      console.error('Upgrade error:', error)
      alert('Failed to start checkout')
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleUpgrade}
      disabled={loading}
      className={className}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
          Loading...
        </>
      ) : (
        children
      )}
    </button>
  )
}
