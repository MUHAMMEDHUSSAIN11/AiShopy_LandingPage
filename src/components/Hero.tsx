'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { EASE, Phone } from '@/components/landing/ui'

const HERO_CHATS = [
  { channel: 'WhatsApp', text: 'Do you have this in black?' },
  { channel: 'Instagram', text: 'Is the check shirt in stock?' },
] as const

export default function Hero() {
  const reduce = useReducedMotion()
  const [chat, setChat] = useState(0)

  useEffect(() => {
    if (reduce) return
    const id = window.setInterval(() => setChat((i) => (i + 1) % HERO_CHATS.length), 3200)
    return () => window.clearInterval(id)
  }, [reduce])

  const rise = (delay: number, y = 20) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.85, delay, ease: EASE },
        }

  return (
    <section className="overflow-hidden bg-white pb-0 pt-[100px] md:pt-[132px]">
      <div className="mx-auto max-w-[1120px] px-5 text-center md:px-6">
        <motion.div {...rise(0, 10)} className="mb-6 inline-flex">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e6e9ee] bg-white px-4 py-2 text-sm font-medium text-[#16191e] shadow-[0_2px_8px_rgba(22,25,30,0.05)]">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#2db84c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 3l7.5 2.6v6.2c0 4.5-3 7.8-7.5 9.2-4.5-1.4-7.5-4.7-7.5-9.2V5.6z" />
              <path d="M8.7 12l2.3 2.3 4.4-4.6" />
            </svg>
            Official Meta Tech Provider
          </span>
        </motion.div>

        <motion.h1
          {...rise(0.08)}
          className="mx-auto max-w-3xl text-balance text-[40px] font-semibold leading-[1.06] tracking-[-0.03em] text-[#16191e] md:text-[60px]"
        >
          Turn WhatsApp and Instagram chats into sales.
        </motion.h1>

        <motion.p {...rise(0.16)} className="mx-auto mt-5 max-w-[640px] text-balance text-[17px] text-[#667080] md:text-[19px]">
          AI replies on both apps, shares your products and takes the order.
        </motion.p>

        <motion.div {...rise(0.24)} className="mx-auto mt-8 flex max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
          <a
            href="#get-started"
            className="inline-flex h-[52px] items-center justify-center rounded-full bg-[#16191e] px-7 text-base font-semibold text-white transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
          >
            Get the app
          </a>
          <a
            href="#demo"
            className="inline-flex h-[52px] items-center justify-center gap-2.5 rounded-full bg-white px-7 text-base font-semibold text-[#16191e] shadow-[inset_0_0_0_1px_#d5dae1] transition-colors duration-200 hover:bg-[#f6f8fa]"
          >
            <svg width="13" height="14" viewBox="0 0 13 14" aria-hidden>
              <path d="M1 1l11 6-11 6z" fill="#16191e" />
            </svg>
            Watch demo
          </a>
        </motion.div>

        <div className="relative mx-auto mt-12 h-[430px] max-w-[760px] md:mt-16 md:h-[470px]">
          <motion.div
            className="absolute left-1/2 top-0 -translate-x-1/2"
            initial={reduce ? false : { opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.05, delay: 0.28, ease: EASE }}
          >
            <Phone
              src="/landing/app-screens/dashboard.png"
              alt="AiShopy dashboard with products, orders, chats and sales"
              className="w-[264px] md:w-[290px]"
              priority
            />
          </motion.div>

          <motion.div
            className="absolute left-0 top-[150px] hidden md:block"
            initial={reduce ? false : { opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.9, ease: EASE }}
          >
            <motion.div
              className="min-w-[230px] rounded-2xl rounded-bl-md bg-white px-5 py-3.5 text-left text-[15px] text-[#16191e] shadow-[0_12px_30px_-10px_rgba(22,25,30,0.18)] ring-1 ring-black/5"
              animate={reduce ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={HERO_CHATS[chat].channel}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: EASE }}
                >
                  <p className="text-[12px] font-semibold text-[#667080]">{HERO_CHATS[chat].channel}</p>
                  <p className="mt-0.5">{HERO_CHATS[chat].text}</p>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </motion.div>

          <motion.div
            className="absolute right-0 top-[230px] hidden md:block"
            initial={reduce ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 1.2, ease: EASE }}
          >
            <motion.div
              className="flex items-center gap-2 rounded-2xl rounded-br-md bg-white px-5 py-3.5 text-[15px] font-medium text-[#16191e] shadow-[0_12px_30px_-10px_rgba(22,25,30,0.18)] ring-1 ring-black/5"
              animate={reduce ? undefined : { y: [0, 8, 0] }}
              transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#15803d]">
                <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M3 8.5l3.2 3.2L13 4.8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              New order ₹499
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
