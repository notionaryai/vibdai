"use client"

import React from 'react';
import { Check } from 'lucide-react';
import Link from 'next/link';

const Pricing: React.FC = () => {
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
    <section className="py-20 md:py-32 bg-[#020202] relative overflow-hidden">
      {/* Background Glows - Enhanced */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-[600px] bg-amber-500/20 blur-[120px] rounded-full pointer-events-none mix-blend-screen opacity-60"></div>
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-yellow-500/20 blur-[100px] rounded-full pointer-events-none mix-blend-screen opacity-50"></div>
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-orange-500/20 blur-[100px] rounded-full pointer-events-none mix-blend-screen opacity-50"></div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-12 md:mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 md:mb-6 tracking-tight">
            Simple, transparent pricing
          </h2>
          <p className="text-zinc-400 text-base md:text-lg">
            Choose the plan that fits your needs
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 max-w-5xl mx-auto items-start">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className={`p-6 md:p-8 rounded-3xl flex flex-col transition-all ${
                tier.highlighted
                  ? 'bg-[#F5D563] text-black'
                  : 'border border-white/5 bg-zinc-900/20 hover:border-white/10 backdrop-blur-sm'
              }`}
            >
              {/* Tier Name & Credits */}
              <div className="mb-6 md:mb-8">
                <h3 className={`text-lg font-bold mb-1 ${tier.highlighted ? 'text-black' : 'text-white'}`}>
                  {tier.name}
                </h3>
                <p className={`text-sm ${tier.highlighted ? 'text-gray-700' : 'text-zinc-400'}`}>
                  {tier.credits}
                </p>

                {/* Price */}
                <div className="flex items-baseline gap-1 mt-4">
                  <span className={`text-4xl font-bold ${tier.highlighted ? 'text-black' : 'text-white'}`}>
                    ${tier.price}
                  </span>
                  <span className={tier.highlighted ? 'text-gray-700' : 'text-zinc-500'}>/month</span>
                </div>
              </div>

              {/* Features */}
              <ul className="space-y-4 mb-8 flex-1">
                {tier.features.map((feature) => (
                  <li key={feature} className={`flex items-center gap-3 text-sm ${tier.highlighted ? 'text-black' : 'text-zinc-300'}`}>
                    <Check size={16} className={tier.highlighted ? 'text-black' : 'text-[#F5D563]'} />
                    {feature}
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              {tier.price === 0 ? (
                <Link
                  href="/signup"
                  className={`block w-full py-3 rounded-xl font-medium transition-all text-center ${
                    tier.highlighted
                      ? 'bg-black text-white hover:bg-gray-900'
                      : 'bg-white/5 text-white border border-white/5 hover:bg-white/10'
                  }`}
                >
                  Get Started
                </Link>
              ) : (
                <Link
                  href="/pricing"
                  className={`block w-full py-3 rounded-xl font-medium transition-all text-center ${
                    tier.highlighted
                      ? 'bg-black text-white hover:bg-gray-900'
                      : 'bg-[#F5D563] text-black hover:bg-[#FFD700]'
                  }`}
                >
                  Upgrade to {tier.name}
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Pricing;
