'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { EASE, Phone, Reveal } from '@/components/landing/ui'

function Row({
  soft,
  flip,
  title,
  text,
  children,
  extra,
}: {
  soft?: boolean
  flip?: boolean
  title: string
  text: string
  children: React.ReactNode
  extra?: React.ReactNode
}) {
  return (
    <section className={`${soft ? 'bg-[#f6f8fa]' : 'bg-white'} py-16 md:py-[88px]`}>
      <div className="mx-auto grid max-w-[1120px] items-center gap-11 px-5 md:grid-cols-2 md:gap-20 md:px-6">
        <Reveal className={`mx-auto max-w-[440px] text-center md:text-left ${flip ? 'md:order-2 md:justify-self-end' : ''}`}>
          <h2 className="text-balance text-[31px] font-semibold leading-[1.12] tracking-[-0.022em] text-[#16191e] md:text-[42px]">
            {title}
          </h2>
          <p className="mt-[18px] text-[17px] text-[#667080] md:text-[19px]">{text}</p>
          {extra}
        </Reveal>
        <Reveal delay={0.12} className={flip ? 'md:order-1' : ''}>
          {children}
        </Reveal>
      </div>
    </section>
  )
}

const CHATS = {
  whatsapp: [
    { from: 'customer', text: 'Do you have a check shirt?' },
    { from: 'ai', text: 'Yes! Check Shirt, ₹499. Which size?', photo: true },
    { from: 'customer', text: 'M, please' },
    { from: 'ai', text: 'Order placed. Thank you!' },
  ],
  instagram: [
    { from: 'customer', text: 'Hi, is the check shirt still available?' },
    { from: 'ai', text: 'Yes! Check Shirt, ₹499. Which size?', photo: true },
    { from: 'customer', text: 'M, please' },
    { from: 'ai', text: 'Here is your order link. Thank you!' },
  ],
} as const

type Channel = keyof typeof CHATS

function ChatDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.45 })
  const reduce = useReducedMotion()
  const [channel, setChannel] = useState<Channel>('whatsapp')
  const chat = CHATS[channel]
  const [shown, setShown] = useState(reduce ? chat.length : 0)

  useEffect(() => {
    if (!inView) return
    if (reduce) {
      setShown(chat.length)
      return
    }
    if (shown < chat.length) {
      const id = window.setTimeout(() => setShown((n) => n + 1), shown === 0 ? 300 : 900)
      return () => window.clearTimeout(id)
    }
    const id = window.setTimeout(() => {
      setChannel((current) => (current === 'whatsapp' ? 'instagram' : 'whatsapp'))
      setShown(1)
    }, 1800)
    return () => window.clearTimeout(id)
  }, [chat.length, inView, reduce, shown])

  const instagram = channel === 'instagram'

  return (
    <div className="mx-auto max-w-[460px]">
      <div className="mb-3 flex justify-center gap-2 md:justify-start">
        {(['whatsapp', 'instagram'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setChannel(item)
              setShown(reduce ? CHATS[item].length : 1)
            }}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              channel === item ? 'bg-[#16191e] text-white' : 'bg-white text-[#667080] ring-1 ring-[#e6e9ee]'
            }`}
          >
            {item === 'whatsapp' ? 'WhatsApp' : 'Instagram'}
          </button>
        ))}
      </div>
      <motion.div
        ref={ref}
        layout
        className={`flex min-h-[330px] flex-col gap-3 rounded-[28px] p-5 md:p-7 ${instagram ? 'bg-white ring-1 ring-[#e6e9ee]' : 'bg-[#f3efe6]'}`}
      >
        <p className="text-sm font-semibold text-[#667080]">{instagram ? 'Instagram' : 'WhatsApp'}</p>
        <AnimatePresence initial={false}>
          {chat.slice(0, shown).map((msg, i) => (
            <motion.div
              key={`${channel}-${i}`}
              layout
              initial={reduce ? false : { opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, ease: EASE }}
              className={`flex ${msg.from === 'ai' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-[15px] leading-snug shadow-[0_1px_2px_rgba(0,0,0,0.06)] md:text-base ${
                  msg.from === 'ai'
                    ? instagram
                      ? 'rounded-br-md bg-[linear-gradient(135deg,#f58529,#dd2a7b_60%,#8134af)] text-white'
                      : 'rounded-br-md bg-[#dcf5d2] text-[#16191e]'
                    : instagram
                      ? 'rounded-bl-md bg-[#efefef] text-[#16191e]'
                      : 'rounded-bl-md bg-white text-[#16191e]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span>{msg.text}</span>
                  {'photo' in msg && msg.photo ? (
                    <span className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                      <Image
                        src="/landing/app-screens/store-marketplace-ui.png"
                        alt="Check Shirt"
                        fill
                        sizes="56px"
                        className="scale-[2.6] object-cover"
                        style={{ objectPosition: '78% 62%' }}
                      />
                    </span>
                  ) : null}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

function StoreCard() {
  return (
    <div className="flex justify-center">
      <Phone
        src="/landing/app-screens/store-website.png"
        alt="Customer storefront at yourstore.aishopy.io"
        className="w-[248px] md:w-[272px]"
      />
    </div>
  )
}

const ORDERS = [
  { id: 'DEC26-8', name: 'Anjali', total: '₹1,564', pay: 'Paid', status: 'Fulfilled' },
  { id: 'DEC26-7', name: 'Rahul', total: '₹469', pay: 'Paid', status: 'Ready' },
  { id: 'DEC26-6', name: 'Fathima', total: '₹368', pay: 'Pending', status: 'Confirmed' },
  { id: 'DEC26-5', name: 'Arjun', total: '₹566', pay: 'Paid', status: 'Fulfilled' },
]

function pill(value: string) {
  if (value === 'Paid' || value === 'Fulfilled') return 'bg-[#e7f6ec] text-[#15803d]'
  if (value === 'Pending') return 'bg-[#f1f3f5] text-[#667080]'
  return 'bg-[#fff4e0] text-[#b45309]'
}

function OrdersCard() {
  return (
    <div className="mx-auto max-w-[560px] overflow-hidden rounded-[24px] border border-[#e6e9ee] bg-white shadow-[0_24px_50px_-24px_rgba(22,25,30,0.25)]">
      <div className="grid grid-cols-[1.1fr_1fr_0.9fr] gap-2 border-b border-[#eef0f3] px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#667080] md:grid-cols-[1fr_1fr_0.9fr_0.9fr_1fr] md:px-6">
        <span>Order</span>
        <span>Customer</span>
        <span>Total</span>
        <span className="hidden md:block">Payment</span>
        <span className="hidden md:block">Status</span>
      </div>
      {ORDERS.map((o, i) => (
        <Reveal key={o.id} delay={i * 0.08} y={12} className="border-b border-[#f3f5f7] last:border-0">
          <div className="grid grid-cols-[1.1fr_1fr_0.9fr] items-center gap-2 px-4 py-3.5 text-sm text-[#16191e] md:grid-cols-[1fr_1fr_0.9fr_0.9fr_1fr] md:px-6 md:text-[15px]">
            <span className="font-medium">{o.id}</span>
            <span>{o.name}</span>
            <span className="font-medium">{o.total}</span>
            <span className="hidden md:block">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${pill(o.pay)}`}>{o.pay}</span>
            </span>
            <span className="hidden md:block">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${pill(o.status)}`}>{o.status}</span>
            </span>
          </div>
        </Reveal>
      ))}
    </div>
  )
}

function CheckoutCard() {
  return (
    <div className="flex justify-center">
      <Phone
        src="/landing/app-screens/store-cartPage.png"
        alt="Customer cart with total and checkout"
        className="w-[248px] md:w-[272px]"
      />
    </div>
  )
}

export default function FeatureRows() {
  return (
    <div>
      <Row soft title="AI replies like your best salesman." text="It answers WhatsApp and Instagram, finds the product, size and price, then takes the order in chat.">
        <ChatDemo />
      </Row>
      <Row
        flip
        title="Your own online store."
        text="Share one link on WhatsApp and Instagram. Customers browse, add to cart and pay."
        extra={
          <span className="mt-6 inline-block rounded-full border border-[#e6e9ee] bg-white px-5 py-2.5 font-medium text-[#16191e]">
            <span className="font-semibold text-[#15803d]">yourstore</span>.aishopy.io
          </span>
        }
      >
        <StoreCard />
      </Row>
      <Row soft title="Every order in one place." text="Each order shows the customer name, phone number, delivery address, and the items they bought.">
        <OrdersCard />
      </Row>
      <Row flip title="Get paid your way." text="Accept UPI, Razorpay and cash on delivery.">
        <CheckoutCard />
      </Row>
    </div>
  )
}
