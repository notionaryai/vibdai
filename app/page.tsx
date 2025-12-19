import Header from '@/components/landing/Header'
import Footer from '@/components/landing/Footer'
import Hero from '@/components/landing/Hero'
import FeatureGrid from '@/components/landing/FeatureGrid'
import Pricing from '@/components/landing/Pricing'
import CallToAction from '@/components/landing/CallToAction'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <main>
        <Hero />
        <FeatureGrid />
        <Pricing />
        <CallToAction />
      </main>
      <Footer />
    </div>
  )
}
