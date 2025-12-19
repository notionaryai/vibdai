# VIBD AI Landing Page - Component Specifications

## Component Architecture

All components are designed for rapid implementation with Tailwind CSS and shadcn/ui. Copy-paste ready with full styling and animations.

---

## 1. GradientOrb Component

**Purpose:** Animated background decoration element

**Visual Specs:**
- Circular gradient blur effect
- Floating animation (20-30s duration)
- Multiple color variants
- Positioned absolutely

**Props Interface:**
```typescript
interface GradientOrbProps {
  variant: 'purple' | 'pink' | 'orange';
  size?: 'sm' | 'md' | 'lg'; // 400px | 500px | 600px
  position: { top?: string; bottom?: string; left?: string; right?: string };
  animationDuration?: number; // seconds
}
```

**Variant Styles:**
```typescript
const orbVariants = {
  purple: 'bg-gradient-radial from-purple-600/40 to-transparent',
  pink: 'bg-gradient-radial from-pink-500/30 to-transparent',
  orange: 'bg-gradient-radial from-orange-500/20 to-transparent',
};

const orbSizes = {
  sm: 'w-[400px] h-[400px]',
  md: 'w-[500px] h-[500px]',
  lg: 'w-[600px] h-[600px]',
};
```

**Implementation:**
```tsx
<div
  className={`
    absolute rounded-full pointer-events-none
    ${orbVariants[variant]} ${orbSizes[size]}
    blur-[80px] animate-float opacity-60
  `}
  style={{
    top: position.top,
    bottom: position.bottom,
    left: position.left,
    right: position.right,
    animationDuration: `${animationDuration}s`,
  }}
/>
```

**CSS Animation:**
```css
@keyframes float {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(30px, -30px) scale(1.1); }
  66% { transform: translate(-30px, 30px) scale(0.9); }
}
```

---

## 2. GlassCard Component

**Purpose:** Glassmorphic content card with hover effects

**Visual Specs:**
- Semi-transparent dark background
- Backdrop blur effect
- Subtle border with gradient on hover
- Lift animation on hover
- Icon container with gradient

**Props Interface:**
```typescript
interface GlassCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  delay?: number; // animation delay in ms
  className?: string;
}
```

**Structure:**
```tsx
<div className="group relative">
  {/* Gradient border effect on hover */}
  <div className="absolute -inset-0.5 bg-gradient-to-r from-[#F5D563] to-[#EC4899] rounded-2xl opacity-0 group-hover:opacity-100 blur transition-opacity duration-500" />

  {/* Card content */}
  <div className="relative bg-[rgba(29,29,29,0.6)] backdrop-blur-xl border border-white/10 rounded-2xl p-8 hover:bg-[rgba(29,29,29,0.8)] hover:-translate-y-2 transition-all duration-300">
    {/* Icon container */}
    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F5D563]/20 to-[#EC4899]/20 border border-[#F5D563]/30 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
      {icon}
    </div>

    {/* Title */}
    <h3 className="text-2xl font-semibold text-white mb-4">
      {title}
    </h3>

    {/* Description */}
    <p className="text-[#808080] leading-relaxed">
      {description}
    </p>
  </div>
</div>
```

**Animation:**
```css
/* Add to globals.css */
@keyframes slideUp {
  from { opacity: 0; transform: translateY(30px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-slide-up {
  animation: slideUp 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
```

---

## 3. PrimaryButton Component

**Purpose:** Main CTA button with gradient and glow

**Visual Specs:**
- Gradient background (golden to pink)
- Dark text for contrast
- Glow shadow effect
- Lift on hover
- Loading state support

**Props Interface:**
```typescript
interface PrimaryButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}
```

**Size Variants:**
```typescript
const buttonSizes = {
  sm: 'px-6 py-3 text-base',
  md: 'px-8 py-4 text-lg',
  lg: 'px-10 py-5 text-xl',
};
```

**Implementation:**
```tsx
<button
  className={`
    relative group overflow-hidden
    bg-gradient-to-br from-[#F5D563] to-[#EC4899]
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
  onClick={onClick}
  disabled={disabled || loading}
>
  {/* Shine effect on hover */}
  <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent" />

  {/* Content */}
  <span className="relative flex items-center justify-center gap-2">
    {loading ? (
      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
      </svg>
    ) : children}
  </span>
</button>
```

---

## 4. GhostButton Component

**Purpose:** Secondary button with transparent background

**Visual Specs:**
- Transparent background with blur
- White border
- White text
- Subtle background on hover

**Implementation:**
```tsx
<button
  className={`
    bg-transparent text-white font-semibold rounded-xl
    border border-white/20 backdrop-blur-lg
    hover:bg-white/5 hover:border-white/30
    active:bg-white/10
    transition-all duration-300
    ${buttonSizes[size]}
    ${className}
  `}
  onClick={onClick}
>
  {children}
</button>
```

---

## 5. HeroSection Component

**Purpose:** Main landing section with headline, subtitle, and CTAs

**Layout:**
- Full viewport height (min-h-screen)
- Centered content
- 3 gradient orbs in background
- Animated entrance

**Structure:**
```tsx
<section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#030303]">
  {/* Background Orbs */}
  <GradientOrb variant="purple" size="lg" position={{ top: '10%', left: '5%' }} animationDuration={20} />
  <GradientOrb variant="pink" size="md" position={{ top: '40%', right: '10%' }} animationDuration={25} />
  <GradientOrb variant="orange" size="sm" position={{ bottom: '10%', left: '50%' }} animationDuration={30} />

  {/* Content */}
  <div className="relative z-10 max-w-5xl mx-auto px-6 md:px-8 text-center">
    {/* Headline */}
    <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 animate-slide-up leading-tight">
      Turn your vision into{' '}
      <span className="bg-gradient-to-r from-[#F5D563] via-[#EC4899] to-[#F97316] bg-clip-text text-transparent">
        reality
      </span>
    </h1>

    {/* Subtitle */}
    <p className="text-xl md:text-2xl text-[#808080] mb-12 max-w-3xl mx-auto animate-slide-up animation-delay-200 leading-relaxed">
      Just vibe it. We'll build it. Transform your ideas into production-ready apps using natural language and AI.
    </p>

    {/* CTAs */}
    <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up animation-delay-400">
      <PrimaryButton size="lg" onClick={() => router.push('/signup')}>
        Start Building Free
      </PrimaryButton>
      <GhostButton size="lg" onClick={() => scrollToDemo()}>
        <Play className="w-5 h-5 mr-2" />
        Watch Demo
      </GhostButton>
    </div>

    {/* Trust indicators */}
    <div className="mt-16 flex flex-wrap justify-center gap-8 text-sm text-[#666666] animate-slide-up animation-delay-600">
      <div className="flex items-center gap-2">
        <Check className="w-4 h-4 text-[#F5D563]" />
        <span>No credit card required</span>
      </div>
      <div className="flex items-center gap-2">
        <Check className="w-4 h-4 text-[#F5D563]" />
        <span>10 free generations</span>
      </div>
      <div className="flex items-center gap-2">
        <Check className="w-4 h-4 text-[#F5D563]" />
        <span>Deploy in seconds</span>
      </div>
    </div>
  </div>

  {/* Scroll Indicator */}
  <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
    <ChevronDown className="w-6 h-6 text-[#666666]" />
  </div>
</section>
```

---

## 6. ValuePropSection Component

**Purpose:** 3-card feature showcase

**Layout:**
- Max-width container
- 3-column grid (responsive)
- Staggered animation

**Card Content:**

**Card 1: Natural Language**
```tsx
<GlassCard
  icon={<Sparkles className="w-8 h-8 text-[#F5D563]" />}
  title="Natural Language to App"
  description="Just describe what you want. Our AI translates your ideas into production-ready code instantly."
  delay={0}
/>
```

**Card 2: Live Preview**
```tsx
<GlassCard
  icon={<Eye className="w-8 h-8 text-[#EC4899]" />}
  title="Live Preview"
  description="See your app come to life in real-time. Edit, iterate, and perfect your vision as you chat."
  delay={100}
/>
```

**Card 3: Production Ready**
```tsx
<GlassCard
  icon={<Rocket className="w-8 h-8 text-[#F97316]" />}
  title="Deploy in Seconds"
  description="From conversation to deployment in minutes. Full-stack apps with database, auth, and hosting included."
  delay={200}
/>
```

**Full Section:**
```tsx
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
      {/* Card 1 */}
      <GlassCard {...card1Props} />

      {/* Card 2 */}
      <GlassCard {...card2Props} />

      {/* Card 3 */}
      <GlassCard {...card3Props} />
    </div>
  </div>
</section>
```

---

## 7. ProductShowcase Component

**Purpose:** Visual demonstration with mockup and features

**Layout:**
- Split 60/40 layout (image/content)
- Image on left with glow effect
- Feature list on right
- Stacked on mobile

**Structure:**
```tsx
<section className="relative py-24 md:py-32 bg-gradient-to-b from-[#030303] to-[#0A0A0A]">
  <div className="max-w-7xl mx-auto px-6 md:px-8">
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
      {/* Left: Mockup */}
      <div className="relative animate-slide-left">
        {/* Glow effect */}
        <div className="absolute -inset-4 bg-gradient-to-r from-[#F5D563]/20 to-[#EC4899]/20 blur-3xl opacity-50" />

        {/* Mockup container */}
        <div className="relative bg-[rgba(29,29,29,0.6)] backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl">
          <Image
            src="/images/vibd-interface-mockup.png"
            alt="VIBD Interface"
            width={800}
            height={600}
            className="rounded-xl"
            priority
          />
        </div>

        {/* Floating elements */}
        <div className="absolute -top-6 -right-6 bg-[rgba(29,29,29,0.9)] backdrop-blur-xl border border-[#F5D563]/30 rounded-xl p-4 shadow-xl animate-float">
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
          From simple landing pages to complex SaaS applications, VIBD AI generates production-ready code that actually works.
        </p>

        {/* Feature list */}
        <div className="space-y-4">
          {features.map((feature, index) => (
            <div
              key={index}
              className="flex items-start gap-4 p-4 rounded-xl bg-[rgba(29,29,29,0.4)] border border-white/5 hover:border-[#F5D563]/30 transition-colors duration-300"
            >
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-[#F5D563] to-[#EC4899] flex items-center justify-center">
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
            See Examples
            <ArrowRight className="w-5 h-5 ml-2" />
          </PrimaryButton>
        </div>
      </div>
    </div>
  </div>
</section>
```

**Features Data:**
```typescript
const features = [
  {
    title: 'Full-stack Next.js apps',
    description: 'Modern React with App Router, TypeScript, and best practices built-in'
  },
  {
    title: 'Supabase backend included',
    description: 'PostgreSQL database with auto-generated APIs and real-time subscriptions'
  },
  {
    title: 'Responsive design system',
    description: 'Mobile-first layouts with Tailwind CSS and consistent components'
  },
  {
    title: 'Authentication ready',
    description: 'Email/password, OAuth providers, and protected routes configured'
  },
  {
    title: 'Deploy to Vercel instantly',
    description: 'One-click deployment with custom domain support'
  }
];
```

---

## 8. HowItWorksSection Component

**Purpose:** Step-by-step process visualization

**Layout:**
- Horizontal timeline on desktop
- Vertical steps on mobile
- 3 numbered steps with icons

**Structure:**
```tsx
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
      <div className="hidden lg:block absolute top-16 left-0 right-0 h-0.5 bg-gradient-to-r from-[#F5D563] via-[#EC4899] to-[#F97316]" />

      {/* Steps grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Step 1 */}
        <div className="relative text-center animate-scale-in">
          {/* Number badge */}
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F5D563] to-[#EC4899] text-[#030303] font-bold text-2xl mb-6 shadow-[0_0_40px_rgba(245,213,99,0.6)] animate-glow">
            01
          </div>

          {/* Icon */}
          <div className="mb-6">
            <MessageCircle className="w-12 h-12 text-[#F5D563] mx-auto" />
          </div>

          {/* Content */}
          <h3 className="text-2xl font-semibold text-white mb-4">
            Describe Your Idea
          </h3>
          <p className="text-[#808080] leading-relaxed">
            Tell our AI what you want to build using natural language. Be as detailed or high-level as you like.
          </p>
        </div>

        {/* Step 2 */}
        <div className="relative text-center animate-scale-in animation-delay-200">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#EC4899] to-[#F97316] text-[#030303] font-bold text-2xl mb-6 shadow-[0_0_40px_rgba(236,72,153,0.6)] animate-glow animation-delay-200">
            02
          </div>

          <div className="mb-6">
            <Code className="w-12 h-12 text-[#EC4899] mx-auto" />
          </div>

          <h3 className="text-2xl font-semibold text-white mb-4">
            AI Generates Code
          </h3>
          <p className="text-[#808080] leading-relaxed">
            Watch as your app is built in real-time with best practices, proper structure, and clean code.
          </p>
        </div>

        {/* Step 3 */}
        <div className="relative text-center animate-scale-in animation-delay-400">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F97316] to-[#F5D563] text-[#030303] font-bold text-2xl mb-6 shadow-[0_0_40px_rgba(249,115,22,0.6)] animate-glow animation-delay-400">
            03
          </div>

          <div className="mb-6">
            <Rocket className="w-12 h-12 text-[#F97316] mx-auto" />
          </div>

          <h3 className="text-2xl font-semibold text-white mb-4">
            Deploy & Share
          </h3>
          <p className="text-[#808080] leading-relaxed">
            One-click deployment to production with custom domain. Share your creation with the world instantly.
          </p>
        </div>
      </div>
    </div>
  </div>
</section>
```

---

## 9. FAQSection Component

**Purpose:** Accordion-style frequently asked questions

**Layout:**
- Single column, max-width 800px
- 5-6 expandable items
- Smooth animations

**FAQ Item Component:**
```tsx
interface FAQItemProps {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}

function FAQItem({ question, answer, isOpen, onToggle }: FAQItemProps) {
  return (
    <div
      className={`
        bg-[rgba(29,29,29,0.6)] backdrop-blur-xl border rounded-xl mb-4
        transition-all duration-300 overflow-hidden
        ${isOpen ? 'border-[#F5D563]/30' : 'border-white/10'}
      `}
    >
      {/* Question */}
      <button
        onClick={onToggle}
        className="w-full px-6 py-5 flex items-center justify-between text-left hover:text-[#F5D563] transition-colors duration-300"
      >
        <span className="text-lg font-semibold text-white pr-8">
          {question}
        </span>
        <ChevronDown
          className={`
            w-5 h-5 flex-shrink-0 text-[#F5D563]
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
        <div className="px-6 pb-5 text-[#808080] leading-relaxed">
          {answer}
        </div>
      </div>
    </div>
  );
}
```

**Full Section:**
```tsx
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
      <p className="text-[#808080] mb-4">
        Still have questions?
      </p>
      <button className="text-[#F5D563] hover:text-[#EC4899] font-semibold transition-colors duration-300">
        Contact our support team
      </button>
    </div>
  </div>
</section>
```

**FAQ Data:**
```typescript
const faqs = [
  {
    question: 'How long does it take to generate an app?',
    answer: 'Most apps are generated in 30-90 seconds. Complex applications with multiple features may take up to 3 minutes. You\'ll see progress in real-time as your app is built.'
  },
  {
    question: 'What kind of apps can I build?',
    answer: 'You can build full-stack web applications including dashboards, SaaS tools, landing pages, AI apps, e-commerce sites, portfolio sites, and more. Our AI generates Next.js apps with Supabase backend.'
  },
  {
    question: 'Do I need coding knowledge?',
    answer: 'No coding knowledge is required to generate apps. However, developers can access and customize the generated code. All code is clean, well-structured, and follows industry best practices.'
  },
  {
    question: 'What\'s included in the free plan?',
    answer: '10 free app generations per month, instant preview in browser, access to all templates, community support, and ability to export code. Upgrade for unlimited generations and deployment features.'
  },
  {
    question: 'Can I export the code?',
    answer: 'Yes, all code is yours to keep. Export to GitHub repository, download as ZIP file, or deploy directly to Vercel. You have full ownership and can modify the code however you like.'
  },
  {
    question: 'What tech stack do you use?',
    answer: 'We generate apps using Next.js 15, React 19, TypeScript, Tailwind CSS 4, Supabase (PostgreSQL database), and deploy to Vercel. This stack provides excellent performance and developer experience.'
  }
];
```

---

## 10. FinalCTASection Component

**Purpose:** High-impact conversion section at end of page

**Layout:**
- Full-width with gradient background
- Centered content
- Large CTA button
- Social proof elements

**Structure:**
```tsx
<section className="relative py-32 overflow-hidden">
  {/* Gradient Background */}
  <div className="absolute inset-0 bg-gradient-to-br from-[#F5D563]/10 via-[#EC4899]/10 to-[#F97316]/10" />

  {/* Orbs */}
  <GradientOrb variant="purple" size="lg" position={{ top: '50%', left: '0' }} />
  <GradientOrb variant="pink" size="md" position={{ top: '30%', right: '0' }} />

  <div className="relative max-w-4xl mx-auto px-6 md:px-8 text-center">
    {/* Main headline */}
    <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 animate-scale-in">
      Ready to build your{' '}
      <span className="bg-gradient-to-r from-[#F5D563] via-[#EC4899] to-[#F97316] bg-clip-text text-transparent">
        next big idea?
      </span>
    </h2>

    {/* Subtext */}
    <p className="text-xl md:text-2xl text-[#808080] mb-12 animate-fade-in animation-delay-200">
      Join thousands of creators building faster with AI
    </p>

    {/* CTA Button */}
    <div className="animate-fade-in animation-delay-400">
      <PrimaryButton size="lg" className="text-xl px-12 py-6">
        Start Building Free
        <ArrowRight className="w-6 h-6 ml-3" />
      </PrimaryButton>

      {/* Small print */}
      <p className="mt-4 text-sm text-[#666666]">
        No credit card required • 10 free generations • Cancel anytime
      </p>
    </div>

    {/* Social proof stats */}
    <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="animate-fade-in animation-delay-600">
        <div className="text-4xl font-bold bg-gradient-to-r from-[#F5D563] to-[#EC4899] bg-clip-text text-transparent mb-2">
          10,000+
        </div>
        <div className="text-[#808080]">Apps Generated</div>
      </div>

      <div className="animate-fade-in animation-delay-700">
        <div className="text-4xl font-bold bg-gradient-to-r from-[#EC4899] to-[#F97316] bg-clip-text text-transparent mb-2">
          95%
        </div>
        <div className="text-[#808080]">Success Rate</div>
      </div>

      <div className="animate-fade-in animation-delay-800">
        <div className="text-4xl font-bold bg-gradient-to-r from-[#F97316] to-[#F5D563] bg-clip-text text-transparent mb-2">
          &lt;2 min
        </div>
        <div className="text-[#808080]">Avg. Build Time</div>
      </div>
    </div>
  </div>
</section>
```

---

## Animation Utilities

Add these to your `globals.css`:

```css
/* Animation delays */
.animation-delay-200 {
  animation-delay: 0.2s;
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

/* Slide animations */
@keyframes slideLeft {
  from {
    opacity: 0;
    transform: translateX(-50px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes slideRight {
  from {
    opacity: 0;
    transform: translateX(50px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.animate-slide-left {
  animation: slideLeft 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

.animate-slide-right {
  animation: slideRight 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

/* Scale animation */
@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.animate-scale-in {
  animation: scaleIn 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

/* Glow pulse */
@keyframes glowPulse {
  0%, 100% {
    box-shadow: 0 0 20px rgba(245,213,99,0.3);
  }
  50% {
    box-shadow: 0 0 40px rgba(245,213,99,0.6);
  }
}

.animate-glow {
  animation: glowPulse 2s ease-in-out infinite;
}

/* Fade in */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.animate-fade-in {
  animation: fadeIn 0.8s ease-out forwards;
  opacity: 0;
}
```

---

## Responsive Behavior

### Mobile (< 768px)
- Single column layouts
- Reduced orb sizes (300px)
- Smaller text sizes (clamp handles this)
- Stack hero CTAs vertically
- Vertical timeline for "How It Works"
- Reduce padding (py-16 instead of py-32)

### Tablet (768px - 1024px)
- 2-column grid for value props
- Medium orb sizes (400px)
- Side-by-side CTAs
- Maintain single column for FAQ

### Desktop (> 1024px)
- Full 3-column grids
- Large orb sizes (600px)
- Split layouts for showcase section
- Horizontal timeline for "How It Works"

---

## Accessibility Checklist

- [ ] All interactive elements have focus states
- [ ] Color contrast ratios meet WCAG AA (4.5:1)
- [ ] Keyboard navigation works for all components
- [ ] ARIA labels on icon buttons
- [ ] Reduced motion support via media query
- [ ] Semantic HTML structure
- [ ] Alt text for all images
- [ ] Skip to main content link
- [ ] Form labels properly associated

---

## Performance Optimization

### Images
- Use `next/image` with priority for hero images
- Lazy load below-fold images
- Provide width/height to prevent layout shift
- Use WebP format with fallbacks

### Animations
- Use CSS transforms (GPU accelerated)
- Avoid animating layout properties
- Use `will-change` sparingly
- Implement intersection observer for scroll animations

### Code Splitting
- Lazy load FAQ section with dynamic import
- Separate component bundles
- Load fonts with `font-display: swap`

---

## Component File Structure

```
components/
  landing/
    HeroSection.tsx
    ValuePropSection.tsx
    ProductShowcase.tsx
    HowItWorks.tsx
    FAQSection.tsx
    FinalCTA.tsx

  ui/
    GradientOrb.tsx
    GlassCard.tsx
    PrimaryButton.tsx
    GhostButton.tsx
    FAQItem.tsx
```

---

All components are production-ready and can be composed into the final landing page with minimal effort. Each component is self-contained with all necessary styling and animations.
