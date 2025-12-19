# VIBD AI Landing Page Components

A stunning, modern landing page built with Next.js 14, TypeScript, Tailwind CSS, and Framer Motion.

## Components Overview

### 1. HeroSection (`HeroSection.tsx`)
The main hero section with animated gradient orbs and compelling CTAs.

**Features:**
- Large headline with gradient text effects
- Animated background gradient orbs using Framer Motion
- Primary and secondary CTA buttons with gradient styling
- Trust indicators (no credit card, free tier)
- Fully responsive design

**Animations:**
- Fade-in on mount
- Pulsing/moving gradient orbs
- Staggered text animations

### 2. ValuePropsSection (`ValuePropsSection.tsx`)
Three glassmorphic cards showcasing the platform's core value propositions.

**Features:**
- 3-column grid (responsive to single column on mobile)
- Glassmorphism design with backdrop-blur
- Custom gradient icons for each card
- Hover lift animation effects
- Gradient glow effects on hover

**Value Props:**
- Lightning Fast: Generate apps in minutes
- Production Ready: Clean, maintainable code
- Deploy Instantly: One-click deployment

### 3. FeaturesSection (`FeaturesSection.tsx`)
8 feature cards in a responsive grid showcasing all platform capabilities.

**Features:**
- 4-column grid (responsive)
- Icon-based feature cards
- Hover scale effects
- Glassmorphic card design
- Staggered reveal animations

**Features Listed:**
- AI-Powered Generation
- Modern Tech Stack
- Backend Included
- Beautiful UI
- Secure by Default
- Real-time Preview
- Git Integration
- One-Click Deploy

### 4. ProductShowcase (`ProductShowcase.tsx`)
Interactive dashboard mockup showing generated app capabilities.

**Features:**
- Metrics cards with icons (Revenue, Users, Conversion, Sales)
- Animated bar chart with hover tooltips
- Gradient border with glassmorphic container
- Background gradient orb animation
- Smooth reveal animations

**Chart Data:**
- 8 months of revenue data
- Animated bar growth on scroll
- Interactive hover states with tooltips

### 5. FAQSection (`FAQSection.tsx`)
Accordion-based FAQ section with 7 common questions.

**Features:**
- Radix UI Accordion component
- Smooth expand/collapse animations
- Glassmorphic container
- Contact support CTA
- Single-item expansion

**Questions Covered:**
1. What is VIBD AI?
2. How does the AI generation work?
3. What kind of applications can I build?
4. Do I need coding experience?
5. What technologies does VIBD use?
6. Can I export the code?
7. How much does it cost?

### 6. CTASection (`CTASection.tsx`)
Final call-to-action section encouraging sign-ups.

**Features:**
- Large headline with gradient text
- Animated gradient orbs background
- Primary and secondary CTAs
- Trust indicators at bottom
- Staggered fade-in animations

## Design System

### Color Palette
```typescript
colors: {
  yellow: '#f4d03f',
  orange: '#f97316',
  purple: '#8b5cf6',
  pink: '#ec4899'
}
```

### Gradients
- **Yellow-Orange**: `from-[#f4d03f] via-[#f97316] to-[#ec4899]`
- **Purple-Pink**: `from-[#8b5cf6] to-[#ec4899]`
- **Pink-Orange**: `from-[#ec4899] to-[#f97316]`

### Typography
- **Headlines**: 4xl-7xl font-bold
- **Subheadings**: lg-xl text-foreground-secondary
- **Body**: sm-base text-foreground-secondary

### Spacing
- **Section Padding**: py-24
- **Container Max Width**: max-w-7xl
- **Gap Sizes**: 4, 6, 8 (Tailwind units)

## Animations

### Framer Motion Variants
All sections use Framer Motion for scroll-triggered animations:

```typescript
// Container with stagger
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.2 }
  }
}

// Item fade-up
const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
}
```

### Gradient Orbs
```typescript
animate={{
  scale: [1, 1.2, 1],
  x: [0, 50, 0],
  y: [0, 30, 0],
}}
transition={{
  duration: 8,
  repeat: Infinity,
  ease: "easeInOut",
}}
```

### Hover Effects
- **Card Lift**: `whileHover={{ y: -8 }}`
- **Button Scale**: `whileHover={{ scale: 1.05 }}`
- **Icon Translate**: `group-hover:translate-x-1`

## Responsive Breakpoints

- **Mobile**: < 640px (1 column)
- **Tablet**: 640px-1024px (2 columns)
- **Desktop**: > 1024px (3-4 columns)

### Mobile Optimizations
- Stacked layouts for all grid sections
- Reduced font sizes on mobile
- Hidden non-essential elements
- Touch-friendly button sizes

## Performance Considerations

### Optimization Techniques
1. **Lazy Loading**: Components use `viewport={{ once: true }}` to trigger animations only once
2. **Code Splitting**: Each section is a separate component
3. **Image Optimization**: Using Next.js Image component where applicable
4. **CSS-in-JS**: Minimal runtime CSS with Tailwind
5. **Framer Motion**: Optimized animations with GPU acceleration

### Bundle Impact
- Framer Motion: ~60KB gzipped
- Radix Accordion: ~8KB gzipped
- Total landing page: ~222KB First Load JS

## Accessibility

### WCAG 2.1 AA Compliance
- Semantic HTML elements (`<section>`, `<nav>`, `<header>`)
- Proper heading hierarchy (h1 → h2 → h3)
- ARIA labels on interactive elements
- Keyboard navigation support
- Focus visible states
- Color contrast ratios > 4.5:1

### Screen Reader Support
- Descriptive link text
- Alt text for decorative elements
- ARIA labels for icon buttons
- Accordion accessible via keyboard

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile Safari iOS 14+
- Chrome Mobile Android 90+

## Installation & Usage

### Prerequisites
```bash
npm install framer-motion @radix-ui/react-accordion
```

### Import Components
```typescript
import {
  HeroSection,
  ValuePropsSection,
  FeaturesSection,
  ProductShowcase,
  FAQSection,
  CTASection
} from '@/components/landing'
```

### Usage in Page
```typescript
export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header user={null} />
      <main className="flex-1">
        <HeroSection />
        <ValuePropsSection />
        <FeaturesSection />
        <ProductShowcase />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  )
}
```

## Customization Guide

### Changing Colors
Update gradient colors in each component:
```typescript
// Example: Change hero gradient
<span className="bg-gradient-to-r from-[#YOUR_COLOR] to-[#YOUR_COLOR] bg-clip-text text-transparent">
  vibe it
</span>
```

### Adding New Features
1. Create feature object in `FeaturesSection.tsx`
2. Import icon from `lucide-react`
3. Add to features array

### Modifying FAQs
Edit the `faqs` array in `FAQSection.tsx`:
```typescript
const faqs = [
  {
    question: "Your question?",
    answer: "Your answer..."
  }
]
```

## File Structure
```
components/
  landing/
    ├── HeroSection.tsx          # Hero with CTAs
    ├── ValuePropsSection.tsx    # 3 value prop cards
    ├── FeaturesSection.tsx      # 8 feature cards
    ├── ProductShowcase.tsx      # Dashboard mockup
    ├── FAQSection.tsx           # Accordion FAQ
    ├── CTASection.tsx           # Final CTA
    ├── index.ts                 # Exports
    └── README.md                # This file
```

## Related Files
- `/app/page.tsx` - Main landing page composition
- `/app/globals.css` - Global styles & animations
- `/components/ui/accordion.tsx` - Accordion component
- `/components/layout/Header.tsx` - Site header
- `/components/layout/Footer.tsx` - Site footer

## Future Enhancements

### Planned Features
- [ ] Video/animation in hero section
- [ ] Customer testimonials carousel
- [ ] Live code preview demo
- [ ] Pricing comparison table
- [ ] Integration logos section
- [ ] Blog post previews
- [ ] Analytics tracking

### Performance Optimizations
- [ ] Implement Intersection Observer for lazy animations
- [ ] Add `loading="lazy"` to images
- [ ] Optimize gradient blur filters
- [ ] Reduce initial JavaScript bundle
- [ ] Add service worker for offline support

## Troubleshooting

### Common Issues

**Animations not working:**
- Ensure `framer-motion` is installed
- Check `viewport={{ once: true }}` is set
- Verify no CSS conflicts with `transform`

**Accordion not expanding:**
- Verify `@radix-ui/react-accordion` is installed
- Check CSS animations are defined in `globals.css`
- Ensure `type="single"` is set on Accordion

**Gradients not showing:**
- Confirm Tailwind is processing the gradient classes
- Check `bg-clip-text text-transparent` is applied
- Verify color values are correct

## Support

For issues or questions:
- GitHub Issues: [github.com/vibd/vibdai/issues](https://github.com/vibd/vibdai/issues)
- Discord: [discord.gg/vibd](https://discord.gg/vibd)
- Email: support@vibd.ai

---

Built with love by the VIBD AI team | Last updated: 2025-11-12
