# VIBD AI Landing Page - Implementation Guide

## Quick Start (6-8 Hour Implementation)

This guide provides step-by-step instructions to implement the VIBD AI landing page design system within a single development sprint.

---

## Phase 1: Foundation Setup (1-2 hours)

### Step 1.1: Update Tailwind Config

**File:** `tailwind.config.ts`

Add custom gradient utilities and animations:

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        vibd: {
          golden: '#F5D563',
          pink: '#EC4899',
          orange: '#F97316',
          purple: '#9333EA',
          dark: '#030303',
          'dark-secondary': '#1D1D1D',
          'dark-tertiary': '#181818',
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(circle, var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'gradient-orb-purple': 'radial-gradient(circle at 30% 50%, rgba(147,51,234,0.4) 0%, transparent 50%)',
        'gradient-orb-pink': 'radial-gradient(circle at 70% 50%, rgba(236,72,153,0.3) 0%, transparent 50%)',
        'gradient-orb-orange': 'radial-gradient(circle at 50% 80%, rgba(249,115,22,0.2) 0%, transparent 50%)',
      },
      animation: {
        'float': 'float 20s ease-in-out infinite',
        'float-slow': 'float 30s ease-in-out infinite',
        'float-reverse': 'float 25s ease-in-out infinite reverse',
        'slide-up': 'slideUp 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'slide-left': 'slideLeft 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'slide-right': 'slideRight 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'scale-in': 'scaleIn 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'fade-in': 'fadeIn 0.8s ease-out forwards',
        'glow': 'glowPulse 2s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '33%': { transform: 'translate(30px, -30px) scale(1.1)' },
          '66%': { transform: 'translate(-30px, 30px) scale(0.9)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(30px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideLeft: {
          from: { opacity: '0', transform: 'translateX(-50px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        slideRight: {
          from: { opacity: '0', transform: 'translateX(50px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.9)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(245,213,99,0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(245,213,99,0.6)' },
        },
      },
    },
  },
  plugins: [],
}

export default config
```

### Step 1.2: Update Global Styles

**File:** `app/globals.css`

Add custom utilities and animation delays:

```css
@import "tailwindcss";

/* CSS Custom Properties for theming */
@layer base {
  :root {
    /* Light mode colors */
    --background: 255 255 255;
    --background-secondary: 249 250 251;
    --background-tertiary: 243 244 246;
    --foreground: 17 24 39;
    --foreground-secondary: 75 85 99;
    --foreground-tertiary: 156 163 175;
    --border: 229 231 235;
    --accent-primary: 255 0 110;
    --accent-secondary: 0 0 0;
  }

  .dark {
    /* Dark mode colors from VIBD brand */
    --background: 3 3 3; /* #030303 */
    --background-secondary: 29 29 29; /* #1D1D1D */
    --background-tertiary: 24 24 24; /* #181818 */
    --foreground: 255 255 255;
    --foreground-secondary: 128 128 128;
    --foreground-tertiary: 102 102 102;
    --border: 42 42 42;
    --accent-primary: 245 213 99; /* #F5D563 golden */
    --accent-secondary: 236 72 153; /* pink */
  }

  * {
    border-color: rgb(var(--border));
  }

  body {
    background-color: rgb(var(--background));
    color: rgb(var(--foreground));
    font-feature-settings: "rlig" 1, "calt" 1;
  }
}

/* Animation delays */
.animation-delay-100 {
  animation-delay: 0.1s;
}

.animation-delay-200 {
  animation-delay: 0.2s;
}

.animation-delay-300 {
  animation-delay: 0.3s;
}

.animation-delay-400 {
  animation-delay: 0.4s;
}

.animation-delay-600 {
  animation-delay: 0.6s;
}

.animation-delay-700 {
  animation-delay: 0.7s;
}

.animation-delay-800 {
  animation-delay: 0.8s;
}

/* Initial state for animations */
.animate-slide-up,
.animate-slide-left,
.animate-slide-right,
.animate-scale-in,
.animate-fade-in {
  opacity: 0;
}

/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

/* Scrollbar styles */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: #0A0A0A;
}

::-webkit-scrollbar-thumb {
  background: #3A3A3A;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #4A4A4A;
}

/* Selection styles */
::selection {
  background: rgba(245, 213, 99, 0.3);
  color: #ffffff;
}
```

---

## Phase 2: Base UI Components (2 hours)

### Step 2.1: Create GradientOrb Component

**File:** `components/ui/GradientOrb.tsx`

```typescript
import React from 'react';

interface GradientOrbProps {
  variant: 'purple' | 'pink' | 'orange';
  size?: 'sm' | 'md' | 'lg';
  position: {
    top?: string;
    bottom?: string;
    left?: string;
    right?: string;
  };
  animationDuration?: number;
  className?: string;
}

const orbVariants = {
  purple: 'from-purple-600/40 to-transparent',
  pink: 'from-pink-500/30 to-transparent',
  orange: 'from-orange-500/20 to-transparent',
};

const orbSizes = {
  sm: 'w-[400px] h-[400px]',
  md: 'w-[500px] h-[500px]',
  lg: 'w-[600px] h-[600px]',
};

export function GradientOrb({
  variant,
  size = 'md',
  position,
  animationDuration = 20,
  className = '',
}: GradientOrbProps) {
  return (
    <div
      className={`
        absolute rounded-full pointer-events-none
        bg-gradient-radial ${orbVariants[variant]} ${orbSizes[size]}
        blur-[80px] opacity-60
        ${animationDuration === 20 ? 'animate-float' : ''}
        ${animationDuration === 25 ? 'animate-float-reverse' : ''}
        ${animationDuration === 30 ? 'animate-float-slow' : ''}
        ${className}
      `}
      style={{
        top: position.top,
        bottom: position.bottom,
        left: position.left,
        right: position.right,
      }}
    />
  );
}
```

### Step 2.2: Create GlassCard Component

**File:** `components/ui/GlassCard.tsx`

```typescript
import React from 'react';

interface GlassCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  delay?: number;
  className?: string;
}

export function GlassCard({
  icon,
  title,
  description,
  delay = 0,
  className = '',
}: GlassCardProps) {
  const delayClass = delay > 0 ? `animation-delay-${delay}` : '';

  return (
    <div className={`group relative animate-slide-up ${delayClass}`}>
      {/* Gradient border effect on hover */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-vibd-golden to-vibd-pink rounded-2xl opacity-0 group-hover:opacity-100 blur transition-opacity duration-500" />

      {/* Card content */}
      <div
        className={`
          relative bg-[rgba(29,29,29,0.6)] backdrop-blur-xl border border-white/10
          rounded-2xl p-8 hover:bg-[rgba(29,29,29,0.8)] hover:-translate-y-2
          transition-all duration-300 h-full
          ${className}
        `}
      >
        {/* Icon container */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-vibd-golden/20 to-vibd-pink/20 border border-vibd-golden/30 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
          {icon}
        </div>

        {/* Title */}
        <h3 className="text-2xl font-semibold text-white mb-4">{title}</h3>

        {/* Description */}
        <p className="text-[#808080] leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
```

### Step 2.3: Create Button Components

**File:** `components/ui/PrimaryButton.tsx`

```typescript
import React from 'react';

interface PrimaryButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  type?: 'button' | 'submit';
}

const buttonSizes = {
  sm: 'px-6 py-3 text-base',
  md: 'px-8 py-4 text-lg',
  lg: 'px-10 py-5 text-xl',
};

export function PrimaryButton({
  children,
  onClick,
  loading = false,
  disabled = false,
  size = 'md',
  className = '',
  type = 'button',
}: PrimaryButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        relative group overflow-hidden
        bg-gradient-to-br from-vibd-golden to-vibd-pink
        text-[#030303] font-semibold rounded-xl
        shadow-[0_4px_24px_rgba(245,213,99,0.4)]
        hover:shadow-[0_8px_32px_rgba(245,213,99,0.6)]
        hover:-translate-y-1
        active:translate-y-0
        transition-all duration-300
        disabled:opacity-50 disabled:cursor-not-allowed
        ${buttonSizes[size]}
        ${className}
      `}
    >
      {/* Shine effect on hover */}
      <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      {/* Content */}
      <span className="relative flex items-center justify-center gap-2">
        {loading ? (
          <svg
            className="animate-spin h-5 w-5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : (
          children
        )}
      </span>
    </button>
  );
}
```

**File:** `components/ui/GhostButton.tsx`

```typescript
import React from 'react';

interface GhostButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const buttonSizes = {
  sm: 'px-6 py-3 text-base',
  md: 'px-8 py-4 text-lg',
  lg: 'px-10 py-5 text-xl',
};

export function GhostButton({
  children,
  onClick,
  size = 'md',
  className = '',
}: GhostButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`
        bg-transparent text-white font-semibold rounded-xl
        border border-white/20 backdrop-blur-lg
        hover:bg-white/5 hover:border-white/30
        active:bg-white/10
        transition-all duration-300
        ${buttonSizes[size]}
        ${className}
      `}
    >
      {children}
    </button>
  );
}
```

### Step 2.4: Create FAQItem Component

**File:** `components/ui/FAQItem.tsx`

```typescript
'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

interface FAQItemProps {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}

export function FAQItem({ question, answer, isOpen, onToggle }: FAQItemProps) {
  return (
    <div
      className={`
        bg-[rgba(29,29,29,0.6)] backdrop-blur-xl border rounded-xl mb-4
        transition-all duration-300 overflow-hidden
        ${isOpen ? 'border-vibd-golden/30' : 'border-white/10'}
      `}
    >
      {/* Question */}
      <button
        onClick={onToggle}
        className="w-full px-6 py-5 flex items-center justify-between text-left hover:text-vibd-golden transition-colors duration-300"
      >
        <span className="text-lg font-semibold text-white pr-8">{question}</span>
        <ChevronDown
          className={`
            w-5 h-5 flex-shrink-0 text-vibd-golden
            transition-transform duration-300
            ${isOpen ? 'rotate-180' : ''}
          `}
        />
      </button>

      {/* Answer */}
      <div
        className={`
          overflow-hidden transition-all duration-300
          ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}
        `}
      >
        <div className="px-6 pb-5 text-[#808080] leading-relaxed">{answer}</div>
      </div>
    </div>
  );
}
```

---

## Phase 3: Landing Page Sections (3-4 hours)

### Step 3.1: Create HeroSection

**File:** `components/landing/HeroSection.tsx`

```typescript
'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Play, Check, ChevronDown } from 'lucide-react';
import { GradientOrb } from '@/components/ui/GradientOrb';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { GhostButton } from '@/components/ui/GhostButton';

export function HeroSection() {
  const router = useRouter();

  const scrollToDemo = () => {
    document.getElementById('product-showcase')?.scrollIntoView({
      behavior: 'smooth',
    });
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#030303]">
      {/* Background Orbs */}
      <GradientOrb
        variant="purple"
        size="lg"
        position={{ top: '10%', left: '5%' }}
        animationDuration={20}
      />
      <GradientOrb
        variant="pink"
        size="md"
        position={{ top: '40%', right: '10%' }}
        animationDuration={25}
      />
      <GradientOrb
        variant="orange"
        size="sm"
        position={{ bottom: '10%', left: '50%' }}
        animationDuration={30}
      />

      {/* Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-6 md:px-8 text-center pt-20">
        {/* Headline */}
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 animate-slide-up leading-tight">
          Turn your vision into{' '}
          <span className="bg-gradient-to-r from-vibd-golden via-vibd-pink to-vibd-orange bg-clip-text text-transparent">
            reality
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-xl md:text-2xl text-[#808080] mb-12 max-w-3xl mx-auto animate-slide-up animation-delay-200 leading-relaxed">
          Just vibe it. We'll build it. Transform your ideas into production-ready apps
          using natural language and AI.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up animation-delay-400">
          <PrimaryButton size="lg" onClick={() => router.push('/signup')}>
            Start Building Free
          </PrimaryButton>
          <GhostButton size="lg" onClick={scrollToDemo}>
            <div className="flex items-center gap-2">
              <Play className="w-5 h-5" />
              <span>Watch Demo</span>
            </div>
          </GhostButton>
        </div>

        {/* Trust indicators */}
        <div className="mt-16 flex flex-wrap justify-center gap-8 text-sm text-[#666666] animate-slide-up animation-delay-600">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-vibd-golden" />
            <span>No credit card required</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-vibd-golden" />
            <span>10 free generations</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-vibd-golden" />
            <span>Deploy in seconds</span>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <ChevronDown className="w-6 h-6 text-[#666666]" />
      </div>
    </section>
  );
}
```

### Step 3.2: Create ValuePropSection

**File:** `components/landing/ValuePropSection.tsx`

```typescript
import React from 'react';
import { Sparkles, Eye, Rocket } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';

export function ValuePropSection() {
  return (
    <section className="relative py-24 md:py-32 bg-[#030303]">
      <div className="max-w-7xl mx-auto px-6 md:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Build faster than ever before
          </h2>
          <p className="text-xl text-[#808080] max-w-2xl mx-auto">
            From idea to deployed app in minutes, not months
          </p>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <GlassCard
            icon={<Sparkles className="w-8 h-8 text-vibd-golden" />}
            title="Natural Language to App"
            description="Just describe what you want. Our AI translates your ideas into production-ready code instantly."
            delay={0}
          />

          <GlassCard
            icon={<Eye className="w-8 h-8 text-vibd-pink" />}
            title="Live Preview"
            description="See your app come to life in real-time. Edit, iterate, and perfect your vision as you chat."
            delay={100}
          />

          <GlassCard
            icon={<Rocket className="w-8 h-8 text-vibd-orange" />}
            title="Deploy in Seconds"
            description="From conversation to deployment in minutes. Full-stack apps with database, auth, and hosting included."
            delay={200}
          />
        </div>
      </div>
    </section>
  );
}
```

### Step 3.3: Create ProductShowcase

**File:** `components/landing/ProductShowcase.tsx`

```typescript
import React from 'react';
import Image from 'next/image';
import { Check, ArrowRight } from 'lucide-react';
import { PrimaryButton } from '@/components/ui/PrimaryButton';

const features = [
  {
    title: 'Full-stack Next.js apps',
    description: 'Modern React with App Router, TypeScript, and best practices built-in',
  },
  {
    title: 'Supabase backend included',
    description:
      'PostgreSQL database with auto-generated APIs and real-time subscriptions',
  },
  {
    title: 'Responsive design system',
    description: 'Mobile-first layouts with Tailwind CSS and consistent components',
  },
  {
    title: 'Authentication ready',
    description: 'Email/password, OAuth providers, and protected routes configured',
  },
  {
    title: 'Deploy to Vercel instantly',
    description: 'One-click deployment with custom domain support',
  },
];

export function ProductShowcase() {
  return (
    <section
      id="product-showcase"
      className="relative py-24 md:py-32 bg-gradient-to-b from-[#030303] to-[#0A0A0A]"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left: Mockup */}
          <div className="relative animate-slide-left">
            {/* Glow effect */}
            <div className="absolute -inset-4 bg-gradient-to-r from-vibd-golden/20 to-vibd-pink/20 blur-3xl opacity-50" />

            {/* Mockup container */}
            <div className="relative bg-[rgba(29,29,29,0.6)] backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl">
              <div className="aspect-video bg-[#0A0A0A] rounded-xl flex items-center justify-center">
                <span className="text-[#666666]">Product Mockup Image</span>
              </div>
            </div>

            {/* Floating element */}
            <div className="absolute -top-6 -right-6 bg-[rgba(29,29,29,0.9)] backdrop-blur-xl border border-vibd-golden/30 rounded-xl p-4 shadow-xl animate-float">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-sm text-white font-mono">Building...</span>
              </div>
            </div>
          </div>

          {/* Right: Features */}
          <div className="animate-slide-right">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Build anything in minutes
            </h2>

            <p className="text-xl text-[#808080] mb-8 leading-relaxed">
              From simple landing pages to complex SaaS applications, VIBD AI generates
              production-ready code that actually works.
            </p>

            {/* Feature list */}
            <div className="space-y-4">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-start gap-4 p-4 rounded-xl bg-[rgba(29,29,29,0.4)] border border-white/5 hover:border-vibd-golden/30 transition-colors duration-300"
                >
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-vibd-golden to-vibd-pink flex items-center justify-center">
                    <Check className="w-4 h-4 text-[#030303]" />
                  </div>
                  <div>
                    <h4 className="text-white font-semibold mb-1">{feature.title}</h4>
                    <p className="text-sm text-[#808080]">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="mt-10">
              <PrimaryButton size="lg">
                <div className="flex items-center gap-2">
                  <span>See Examples</span>
                  <ArrowRight className="w-5 h-5" />
                </div>
              </PrimaryButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
```

### Step 3.4: Create HowItWorksSection

**File:** `components/landing/HowItWorksSection.tsx`

```typescript
import React from 'react';
import { MessageCircle, Code, Rocket } from 'lucide-react';

const steps = [
  {
    number: '01',
    icon: MessageCircle,
    title: 'Describe Your Idea',
    description:
      'Tell our AI what you want to build using natural language. Be as detailed or high-level as you like.',
    color: 'from-vibd-golden to-vibd-pink',
    iconColor: 'text-vibd-golden',
  },
  {
    number: '02',
    icon: Code,
    title: 'AI Generates Code',
    description:
      'Watch as your app is built in real-time with best practices, proper structure, and clean code.',
    color: 'from-vibd-pink to-vibd-orange',
    iconColor: 'text-vibd-pink',
  },
  {
    number: '03',
    icon: Rocket,
    title: 'Deploy & Share',
    description:
      'One-click deployment to production with custom domain. Share your creation with the world instantly.',
    color: 'from-vibd-orange to-vibd-golden',
    iconColor: 'text-vibd-orange',
  },
];

export function HowItWorksSection() {
  return (
    <section className="relative py-24 md:py-32 bg-[#030303]">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0A0A0A]/50 to-transparent" />

      <div className="relative max-w-7xl mx-auto px-6 md:px-8">
        {/* Section Header */}
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            How it works
          </h2>
          <p className="text-xl text-[#808080]">
            Three simple steps to your production app
          </p>
        </div>

        {/* Steps */}
        <div className="relative">
          {/* Connecting line (desktop) */}
          <div className="hidden lg:block absolute top-16 left-0 right-0 h-0.5 bg-gradient-to-r from-vibd-golden via-vibd-pink to-vibd-orange" />

          {/* Steps grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const delay = index * 200;

              return (
                <div
                  key={index}
                  className={`relative text-center animate-scale-in animation-delay-${delay}`}
                >
                  {/* Number badge */}
                  <div
                    className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br ${step.color} text-[#030303] font-bold text-2xl mb-6 shadow-[0_0_40px_rgba(245,213,99,0.6)] animate-glow`}
                  >
                    {step.number}
                  </div>

                  {/* Icon */}
                  <div className="mb-6">
                    <Icon className={`w-12 h-12 ${step.iconColor} mx-auto`} />
                  </div>

                  {/* Content */}
                  <h3 className="text-2xl font-semibold text-white mb-4">
                    {step.title}
                  </h3>
                  <p className="text-[#808080] leading-relaxed">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
```

### Step 3.5: Create FAQSection

**File:** `components/landing/FAQSection.tsx`

```typescript
'use client';

import React, { useState } from 'react';
import { FAQItem } from '@/components/ui/FAQItem';

const faqs = [
  {
    question: 'How long does it take to generate an app?',
    answer:
      "Most apps are generated in 30-90 seconds. Complex applications with multiple features may take up to 3 minutes. You'll see progress in real-time as your app is built.",
  },
  {
    question: 'What kind of apps can I build?',
    answer:
      'You can build full-stack web applications including dashboards, SaaS tools, landing pages, AI apps, e-commerce sites, portfolio sites, and more. Our AI generates Next.js apps with Supabase backend.',
  },
  {
    question: 'Do I need coding knowledge?',
    answer:
      'No coding knowledge is required to generate apps. However, developers can access and customize the generated code. All code is clean, well-structured, and follows industry best practices.',
  },
  {
    question: "What's included in the free plan?",
    answer:
      '10 free app generations per month, instant preview in browser, access to all templates, community support, and ability to export code. Upgrade for unlimited generations and deployment features.',
  },
  {
    question: 'Can I export the code?',
    answer:
      'Yes, all code is yours to keep. Export to GitHub repository, download as ZIP file, or deploy directly to Vercel. You have full ownership and can modify the code however you like.',
  },
  {
    question: 'What tech stack do you use?',
    answer:
      'We generate apps using Next.js 15, React 19, TypeScript, Tailwind CSS 4, Supabase (PostgreSQL database), and deploy to Vercel. This stack provides excellent performance and developer experience.',
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState(-1);

  return (
    <section className="relative py-24 md:py-32 bg-gradient-to-b from-[#030303] to-[#0A0A0A]">
      <div className="max-w-3xl mx-auto px-6 md:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Frequently asked questions
          </h2>
          <p className="text-xl text-[#808080]">
            Everything you need to know about VIBD AI
          </p>
        </div>

        {/* FAQ Items */}
        <div>
          {faqs.map((faq, index) => (
            <FAQItem
              key={index}
              question={faq.question}
              answer={faq.answer}
              isOpen={openIndex === index}
              onToggle={() => setOpenIndex(openIndex === index ? -1 : index)}
            />
          ))}
        </div>

        {/* Contact CTA */}
        <div className="mt-12 text-center">
          <p className="text-[#808080] mb-4">Still have questions?</p>
          <button className="text-vibd-golden hover:text-vibd-pink font-semibold transition-colors duration-300">
            Contact our support team
          </button>
        </div>
      </div>
    </section>
  );
}
```

### Step 3.6: Create FinalCTA

**File:** `components/landing/FinalCTA.tsx`

```typescript
'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { GradientOrb } from '@/components/ui/GradientOrb';
import { PrimaryButton } from '@/components/ui/PrimaryButton';

export function FinalCTA() {
  const router = useRouter();

  return (
    <section className="relative py-32 overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-vibd-golden/10 via-vibd-pink/10 to-vibd-orange/10" />

      {/* Orbs */}
      <GradientOrb variant="purple" size="lg" position={{ top: '50%', left: '0' }} />
      <GradientOrb variant="pink" size="md" position={{ top: '30%', right: '0' }} />

      <div className="relative max-w-4xl mx-auto px-6 md:px-8 text-center">
        {/* Main headline */}
        <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 animate-scale-in">
          Ready to build your{' '}
          <span className="bg-gradient-to-r from-vibd-golden via-vibd-pink to-vibd-orange bg-clip-text text-transparent">
            next big idea?
          </span>
        </h2>

        {/* Subtext */}
        <p className="text-xl md:text-2xl text-[#808080] mb-12 animate-fade-in animation-delay-200">
          Join thousands of creators building faster with AI
        </p>

        {/* CTA Button */}
        <div className="animate-fade-in animation-delay-400">
          <PrimaryButton
            size="lg"
            className="text-xl px-12 py-6"
            onClick={() => router.push('/signup')}
          >
            <div className="flex items-center gap-3">
              <span>Start Building Free</span>
              <ArrowRight className="w-6 h-6" />
            </div>
          </PrimaryButton>

          {/* Small print */}
          <p className="mt-4 text-sm text-[#666666]">
            No credit card required • 10 free generations • Cancel anytime
          </p>
        </div>

        {/* Social proof stats */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="animate-fade-in animation-delay-600">
            <div className="text-4xl font-bold bg-gradient-to-r from-vibd-golden to-vibd-pink bg-clip-text text-transparent mb-2">
              10,000+
            </div>
            <div className="text-[#808080]">Apps Generated</div>
          </div>

          <div className="animate-fade-in animation-delay-700">
            <div className="text-4xl font-bold bg-gradient-to-r from-vibd-pink to-vibd-orange bg-clip-text text-transparent mb-2">
              95%
            </div>
            <div className="text-[#808080]">Success Rate</div>
          </div>

          <div className="animate-fade-in animation-delay-800">
            <div className="text-4xl font-bold bg-gradient-to-r from-vibd-orange to-vibd-golden bg-clip-text text-transparent mb-2">
              &lt;2 min
            </div>
            <div className="text-[#808080]">Avg. Build Time</div>
          </div>
        </div>
      </div>
    </section>
  );
}
```

---

## Phase 4: Compose Landing Page (30 minutes)

### Update Main Page

**File:** `app/page.tsx`

```typescript
import { HeroSection } from '@/components/landing/HeroSection';
import { ValuePropSection } from '@/components/landing/ValuePropSection';
import { ProductShowcase } from '@/components/landing/ProductShowcase';
import { HowItWorksSection } from '@/components/landing/HowItWorksSection';
import { FAQSection } from '@/components/landing/FAQSection';
import { FinalCTA } from '@/components/landing/FinalCTA';

export default function HomePage() {
  return (
    <div className="dark">
      <HeroSection />
      <ValuePropSection />
      <ProductShowcase />
      <HowItWorksSection />
      <FAQSection />
      <FinalCTA />
    </div>
  );
}
```

---

## Phase 5: Testing & Optimization (1 hour)

### Testing Checklist

- [ ] **Visual Testing**
  - Test on mobile (375px, 414px)
  - Test on tablet (768px, 1024px)
  - Test on desktop (1366px, 1920px)
  - Test all hover states
  - Test all animations

- [ ] **Functionality Testing**
  - Click all buttons
  - Test FAQ accordion
  - Test smooth scroll
  - Test navigation

- [ ] **Performance Testing**
  - Run Lighthouse audit (target 90+)
  - Check Core Web Vitals
  - Optimize images
  - Check bundle size

- [ ] **Accessibility Testing**
  - Test keyboard navigation
  - Test with screen reader
  - Check color contrast (WCAG AA)
  - Test focus indicators

- [ ] **Browser Testing**
  - Chrome
  - Firefox
  - Safari
  - Edge

### Performance Optimization Commands

```bash
# Build and analyze bundle
npm run build
npm run analyze

# Lighthouse CI
npx lighthouse https://localhost:3000 --view

# Check bundle size
npx next-bundle-analyzer
```

---

## Quick Start Commands

```bash
# Install dependencies (if needed)
npm install lucide-react

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

---

## File Structure Summary

```
vibdai/
├── app/
│   ├── globals.css (updated)
│   └── page.tsx (new)
│
├── components/
│   ├── ui/
│   │   ├── GradientOrb.tsx (new)
│   │   ├── GlassCard.tsx (new)
│   │   ├── PrimaryButton.tsx (new)
│   │   ├── GhostButton.tsx (new)
│   │   └── FAQItem.tsx (new)
│   │
│   └── landing/
│       ├── HeroSection.tsx (new)
│       ├── ValuePropSection.tsx (new)
│       ├── ProductShowcase.tsx (new)
│       ├── HowItWorksSection.tsx (new)
│       ├── FAQSection.tsx (new)
│       └── FinalCTA.tsx (new)
│
└── tailwind.config.ts (updated)
```

---

## Timeline Breakdown

| Phase | Time | Tasks |
|-------|------|-------|
| 1. Foundation | 1-2 hours | Tailwind config, global styles |
| 2. Base Components | 2 hours | Orb, Card, Buttons, FAQ item |
| 3. Sections | 3-4 hours | Hero, ValueProp, Showcase, How It Works, FAQ, CTA |
| 4. Composition | 30 min | Assemble page |
| 5. Testing | 1 hour | Visual, functional, performance testing |
| **Total** | **6-8 hours** | Complete landing page |

---

## Deployment Checklist

- [ ] Add product mockup image to `/public/images/`
- [ ] Add favicon files
- [ ] Add Open Graph image
- [ ] Update metadata in layout.tsx
- [ ] Test on production build
- [ ] Run Lighthouse audit
- [ ] Deploy to Vercel

---

## Next Steps (Post-Launch)

1. **Add Analytics**
   - Integrate PostHog/Google Analytics
   - Track CTA clicks
   - Monitor scroll depth

2. **A/B Testing**
   - Test different headlines
   - Test CTA button copy
   - Test color variants

3. **Performance Monitoring**
   - Set up Sentry
   - Monitor Core Web Vitals
   - Track conversion rates

4. **SEO Optimization**
   - Add structured data
   - Optimize meta descriptions
   - Add sitemap

---

## Support & Resources

- **Design System**: `/LANDING_PAGE_DESIGN_SYSTEM.md`
- **Component Specs**: `/LANDING_PAGE_COMPONENTS.md`
- **Tailwind Docs**: https://tailwindcss.com/docs
- **Next.js Docs**: https://nextjs.org/docs
- **Lucide Icons**: https://lucide.dev

---

**Implementation Philosophy:**

This guide prioritizes speed and quality. Every component is production-ready with full styling, animations, and responsiveness. Follow the phases sequentially for efficient implementation. The design system ensures consistency, and all components are optimized for performance.

**Estimated ROI:** 6-8 hours of development for a premium landing page that converts.
