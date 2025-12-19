'use client'

/**
 * Simple Pricing Page
 * Displays Free, Plus, and Pro tiers
 */

import { Check } from 'lucide-react'
import Link from 'next/link'
import { UpgradeButton } from '@/components/ui/upgrade-button'

export default function PricingPage() {
  const tiers = [
    {
      name: 'Free',
      price: 0,
      credits: '5 daily credits',
      features: [
        '5 credits per day',
        'Resets at midnight UTC',
        'Basic app generation',
        'Community support',
      ],
    },
    {
      name: 'Plus',
      price: 20,
      credits: '50 monthly credits',
      features: [
        '50 monthly credits',
        '+ 5 daily credits',
        'Everything in Free',
        'Unlimited project saves',
      ],
      highlighted: true,
    },
    {
      name: 'Pro',
      price: 40,
      credits: '100 monthly credits',
      features: [
        '100 monthly credits',
        '+ 5 daily credits',
        'Everything in Plus',
        'Priority support',
      ],
    },
  ]

  return (
    <div className="min-h-screen bg-[#030303] py-24 px-4">
      {/* Header */}
      <div className="max-w-4xl mx-auto text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
          Simple, transparent pricing
        </h1>
        <p className="text-lg text-gray-400">
          Choose the plan that fits your needs
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className={`relative rounded-2xl p-8 ${
              tier.highlighted
                ? 'bg-[#FFDF7D] text-black'
                : 'bg-[#1D1D1D] text-white border border-[#2A2A2A]'
            }`}
          >
            {/* Tier Name */}
            <h3 className="text-2xl font-bold mb-2">{tier.name}</h3>
            <p className={tier.highlighted ? 'text-gray-700' : 'text-gray-400'}>
              {tier.credits}
            </p>

            {/* Price */}
            <div className="my-6">
              <span className="text-5xl font-bold">${tier.price}</span>
              <span className={tier.highlighted ? 'text-gray-700' : 'text-gray-400'}>
                /month
              </span>
            </div>

            {/* Features */}
            <ul className="space-y-3 mb-8">
              {tier.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <Check className={`h-5 w-5 ${tier.highlighted ? 'text-black' : 'text-[#FFDF7D]'} shrink-0 mt-0.5`} />
                  <span className="text-sm">{feature}</span>
                </li>
              ))}
            </ul>

            {/* CTA Button */}
            {tier.price === 0 ? (
              <Link
                href="/signup"
                className={`block w-full py-3 px-6 rounded-lg text-center font-medium transition-colors ${
                  tier.highlighted
                    ? 'bg-black text-white hover:bg-gray-900'
                    : 'bg-[#FFDF7D] text-black hover:bg-[#FFD700]'
                }`}
              >
                Get Started
              </Link>
            ) : (
              <UpgradeButton
                tier={tier.name.toLowerCase() as 'plus' | 'pro'}
                className={`w-full py-3 px-6 rounded-lg font-medium transition-colors ${
                  tier.highlighted
                    ? 'bg-black text-white hover:bg-gray-900'
                    : 'bg-[#FFDF7D] text-black hover:bg-[#FFD700]'
                }`}
              >
                Upgrade to {tier.name}
              </UpgradeButton>
            )}
          </div>
        ))}
      </div>

      {/* Back to Dashboard */}
      <div className="max-w-6xl mx-auto mt-12 text-center">
        <Link href="/dashboard" className="text-gray-400 hover:text-white transition-colors">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
