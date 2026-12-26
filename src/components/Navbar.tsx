'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { navLinks } from '@/lib/data'
import { WEB_APP_LOGIN_URL } from '@/lib/constants'
import { EASE } from '@/components/landing/ui'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const reduce = useReducedMotion()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <motion.header
      className={`fixed inset-x-0 top-0 z-50 bg-white/85 backdrop-blur-xl transition-[border-color,box-shadow] duration-300 ${
        scrolled || open ? 'border-b border-[#e6e9ee]' : 'border-b border-transparent'
      }`}
      initial={reduce ? false : { y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      <nav className="mx-auto flex h-[60px] max-w-[1120px] items-center justify-between px-5 md:h-[68px] md:px-6">
        <a href="#" aria-label="AiShopy home" className="flex items-center">
          <Image src="/logo.png" alt="AiShopy" width={120} height={32} className="h-[26px] w-auto md:h-[30px]" priority />
        </a>

        <div className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[15px] font-medium text-[#667080] transition-colors duration-200 hover:text-[#16191e]"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-5 md:flex">
          <a
            href={WEB_APP_LOGIN_URL}
            className="text-[15px] font-medium text-[#16191e] transition-opacity hover:opacity-70"
          >
            Log in
          </a>
          <a
            href="#get-started"
            className="inline-flex h-10 items-center rounded-full bg-[#16191e] px-[18px] text-sm font-semibold text-white transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
          >
            Get the app
          </a>
        </div>

        <button
          type="button"
          className="-mr-2 flex h-10 w-10 items-center justify-center md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          <span className="relative block h-4 w-6">
            <span
              className={`absolute left-0 top-0 h-[2px] w-6 rounded bg-[#16191e] transition-transform duration-300 ${open ? 'translate-y-[7px] rotate-45' : ''}`}
            />
            <span
              className={`absolute left-0 top-[7px] h-[2px] w-6 rounded bg-[#16191e] transition-opacity duration-200 ${open ? 'opacity-0' : ''}`}
            />
            <span
              className={`absolute left-0 top-[14px] h-[2px] w-6 rounded bg-[#16191e] transition-transform duration-300 ${open ? '-translate-y-[7px] -rotate-45' : ''}`}
            />
          </span>
        </button>
      </nav>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="menu"
            className="overflow-hidden border-t border-[#f0f2f5] bg-white md:hidden"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.38, ease: EASE }}
          >
            <div className="px-5 pb-6 pt-2">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="block border-b border-[#f0f2f5] py-4 text-[17px] font-medium text-[#16191e]"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </a>
              ))}
              <a
                href={WEB_APP_LOGIN_URL}
                className="block py-4 text-[17px] font-medium text-[#16191e]"
                onClick={() => setOpen(false)}
              >
                Log in
              </a>
              <a
                href="#get-started"
                className="mt-2 flex h-[52px] items-center justify-center rounded-full bg-[#16191e] text-base font-semibold text-white"
                onClick={() => setOpen(false)}
              >
                Get the app
              </a>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  )
}
