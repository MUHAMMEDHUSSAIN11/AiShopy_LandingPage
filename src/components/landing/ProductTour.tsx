'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import InstagramChat from '@/components/landing/InstagramChat'
import { EASE, Phone, SectionHeading } from '@/components/landing/ui'

type TourScreen = { src: string; alt: string } | { instagram: true; alt: string }

type TourTab = {
  id: string
  label: string
  screens: TourScreen[]
}

const TABS: TourTab[] = [
  {
    id: 'store',
    label: 'Online store',
    screens: [
      { src: '/landing/app-screens/store-marketplace-ui.png', alt: 'Customer storefront catalog' },
      { src: '/landing/app-screens/store-productDetails.png', alt: 'Customer product page with photos' },
    ],
  },
  {
    id: 'ai',
    label: 'AI replies',
    screens: [
      { src: '/landing/app-screens/whatsapp-aireply.png', alt: 'AI answering a customer on WhatsApp with a product link' },
      { instagram: true, alt: 'AI answering a customer on Instagram' },
    ],
  },
  {
    id: 'orders',
    label: 'Orders',
    screens: [{ src: '/landing/app-screens/orders-light.jpg', alt: 'Order list with payment and status' }],
  },
  {
    id: 'payments',
    label: 'Payments',
    screens: [{ src: '/landing/app-screens/store-cartPage.png', alt: 'Customer cart ready for checkout' }],
  },
]

const ROTATE_MS = 5000

export default function ProductTour() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [aiScreen, setAiScreen] = useState(0)
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.4 })

  useEffect(() => {
    if (reduce || paused || !inView) return
    const id = window.setTimeout(() => setActive((i) => (i + 1) % TABS.length), ROTATE_MS)
    return () => window.clearTimeout(id)
  }, [active, inView, paused, reduce])

  const tab = TABS[active]

  return (
    <section id="features" className="bg-[#f6f8fa] py-[72px] md:py-[104px]">
      <div className="mx-auto max-w-[1120px] px-5 md:px-6">
        <SectionHeading title="Everything in one app." subtitle="Tap to see each part." />

        <div
          ref={ref}
          className="mt-9 md:mt-11"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="flex justify-center">
            <div
              role="tablist"
              aria-label="Product tour"
              className="flex max-w-full gap-1.5 overflow-x-auto rounded-full border border-[#e6e9ee] bg-white p-1.5 [scrollbar-width:none]"
            >
              {TABS.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  onClick={() => setActive(i)}
                  className={`relative shrink-0 rounded-full px-4 py-2.5 text-sm font-medium transition-colors duration-300 md:px-5 md:text-[15px] ${
                    i === active ? 'text-white' : 'text-[#667080] hover:text-[#16191e]'
                  }`}
                >
                  {i === active ? (
                    <motion.span
                      layoutId="tour-pill"
                      className="absolute inset-0 rounded-full bg-[#16191e]"
                      transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.7 }}
                    />
                  ) : null}
                  <span className="relative">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="relative mt-7 h-[470px] overflow-hidden rounded-[26px] border border-[#e6e9ee] bg-white md:mt-11 md:h-[540px] md:rounded-[32px]">
            <AnimatePresence initial={false}>
              <motion.div
                key={tab.id}
                className="absolute inset-0 flex items-start justify-center gap-12 pt-9 md:pt-14"
                initial={reduce ? false : { opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: -10, scale: 0.99 }}
                transition={{ duration: 0.55, ease: EASE }}
              >
                {tab.screens.map((screen, i) => {
                  const mobileHidden = tab.id === 'ai' ? i !== aiScreen : i > 0
                  const phoneClass = `w-[248px] md:w-[270px] ${i > 0 && tab.id !== 'ai' ? 'md:mt-14' : ''} ${mobileHidden ? 'hidden md:block' : ''}`
                  if ('instagram' in screen) {
                    return (
                      <Phone key="instagram" className={phoneClass}>
                        <InstagramChat />
                      </Phone>
                    )
                  }
                  return <Phone key={screen.src} src={screen.src} alt={screen.alt} className={phoneClass} />
                })}
                {tab.id === 'ai' ? (
                  <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2 md:hidden">
                    {['WhatsApp', 'Instagram'].map((label, i) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setAiScreen(i)}
                        className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${
                          aiScreen === i ? 'bg-[#16191e] text-white' : 'bg-[#f6f8fa] text-[#667080]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
