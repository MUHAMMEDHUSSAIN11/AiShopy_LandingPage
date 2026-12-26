import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import ProductTour from '@/components/landing/ProductTour'
import HowItWorks from '@/components/landing/HowItWorks'
import FeatureRows from '@/components/landing/FeatureRows'
import DemoSale from '@/components/landing/DemoSale'
import Pricing from '@/components/Pricing'
import Faq from '@/components/Faq'
import CTA from '@/components/CTA'
import Footer from '@/components/Footer'
import WhatsAppChatButton from '@/components/landing/WhatsAppChatButton'

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white">
      <Navbar />
      <main>
        <Hero />
        <ProductTour />
        <HowItWorks />
        <FeatureRows />
        <DemoSale />
        <Pricing />
        <Faq />
        <CTA />
      </main>
      <Footer />
      <WhatsAppChatButton />
    </div>
  )
}
