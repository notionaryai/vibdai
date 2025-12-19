'use client'

import { useState } from 'react'
import { X, Zap, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface BuyCreditsModalProps {
  open: boolean
  onClose: () => void
}

interface CreditPack {
  id: string
  credits: number
  price: number
  popular?: boolean
}

// Credit pack options
const creditPacks: CreditPack[] = [
  { id: 'small', credits: 10, price: 5 },
  { id: 'medium', credits: 50, price: 20, popular: true },
  { id: 'large', credits: 100, price: 35 },
]

export function BuyCreditsModal({ open, onClose }: BuyCreditsModalProps) {
  const [loading, setLoading] = useState(false)
  const [selectedPack, setSelectedPack] = useState<string | null>(null)

  const handlePurchase = async (pack: CreditPack) => {
    setLoading(true)
    setSelectedPack(pack.id)

    try {
      // Call checkout API
      const response = await fetch('/api/stripe/checkout-credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credits: pack.credits,
          price: pack.price,
        }),
      })

      const data = await response.json()

      // Debug: Log the full response
      console.log('[BuyCreditsModal] API Response:', { status: response.status, data })

      if (data.url) {
        // Redirect to Stripe checkout
        window.location.href = data.url
      } else {
        console.error('No checkout URL returned. Full response:', data)
        setLoading(false)
        setSelectedPack(null)
      }
    } catch (error) {
      console.error('Purchase error:', error)
      setLoading(false)
      setSelectedPack(null)
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#1A1A1A] rounded-lg p-6 w-full max-w-md border border-gray-200 dark:border-[#2A2A2A]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Buy Credits
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Description */}
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          Purchase additional credits anytime. Credits never expire and can roll over to next month.
        </p>

        {/* Credit Packs */}
        <div className="space-y-3">
          {creditPacks.map((pack) => (
            <div
              key={pack.id}
              className={`border rounded-lg p-4 flex items-center justify-between transition-all ${
                pack.popular
                  ? 'border-[#F5D563] dark:border-[#F5D563] bg-[#F5D563]/5'
                  : 'border-gray-200 dark:border-[#2A2A2A] hover:border-gray-300 dark:hover:border-[#3A3A3A]'
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900 dark:text-white">
                    {pack.credits} Credits
                  </span>
                  {pack.popular && (
                    <span className="text-xs bg-[#F5D563] text-gray-900 px-2 py-0.5 rounded-full font-medium">
                      Popular
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  ${pack.price}.00
                </div>
              </div>

              <Button
                onClick={() => handlePurchase(pack)}
                disabled={loading}
                className={`${
                  pack.popular
                    ? 'bg-gradient-to-r from-[#F5D563] to-[#FFD700] hover:from-[#E5C553] hover:to-[#EFC700] text-gray-900'
                    : 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100'
                }`}
              >
                {loading && selectedPack === pack.id ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Loading...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4" />
                    <span>Buy</span>
                  </div>
                )}
              </Button>
            </div>
          ))}
        </div>

        {/* Footer Note */}
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-[#2A2A2A]">
          <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Credits are added instantly after payment
          </p>
        </div>
      </div>
    </div>
  )
}
