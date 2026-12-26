'use client'

import { Phone, Reveal, SectionHeading } from '@/components/landing/ui'

const STEPS = [
  {
    title: '1. Add products',
    text: 'Photos, sizes, price and stock.',
    src: '/landing/app-screens/products-light.jpg',
    alt: 'Product list in the AiShopy app',
  },
  {
    title: '2. Connect your chats',
    text: 'WhatsApp and Instagram.',
    src: '/landing/app-screens/admin-dashboard.jpg',
    alt: 'Connect WhatsApp and Instagram in the AiShopy app',
  },
  {
    title: '3. Get orders',
    text: 'See every sale in one place.',
    src: '/landing/app-screens/dashboard.png',
    alt: 'AiShopy dashboard with sales and orders',
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-white py-[72px] md:py-[104px]">
      <div className="mx-auto max-w-[1120px] px-5 md:px-6">
        <SectionHeading title="Start in three steps." />
        <div className="mt-10 grid gap-9 md:mt-[60px] md:grid-cols-3 md:gap-8">
          {STEPS.map((step, i) => (
            <Reveal key={step.title} delay={i * 0.12} className="text-center">
              <div className="group flex h-[350px] justify-center overflow-hidden rounded-[28px] bg-[#f6f8fa] pt-10 md:h-[400px]">
                <Phone
                  src={step.src}
                  alt={step.alt}
                  className="w-[220px] transition-transform duration-500 ease-out group-hover:-translate-y-2"
                />
              </div>
              <h3 className="mt-[22px] text-xl font-semibold text-[#16191e]">{step.title}</h3>
              <p className="mt-1 text-[#667080]">{step.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
