'use client'

import Image from 'next/image'
import { motion, useReducedMotion } from 'framer-motion'

export const EASE = [0.16, 1, 0.3, 1] as const

export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 18,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
  y?: number
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

export function Phone({
  src,
  alt,
  className = '',
  priority = false,
  children,
}: {
  src?: string
  alt?: string
  className?: string
  priority?: boolean
  children?: React.ReactNode
}) {
  return (
    <div
      className={`relative shrink-0 rounded-[2.4rem] bg-[#0c0d10] p-[7px] shadow-[0_30px_60px_-20px_rgba(22,25,30,0.28)] ring-1 ring-black/10 ${className}`}
    >
      <div className="relative aspect-[9/19.2] w-full overflow-hidden rounded-[2rem] bg-black">
        {children ?? (
          <Image
            src={src ?? ''}
            alt={alt ?? ''}
            fill
            sizes="(max-width: 768px) 70vw, 290px"
            className="object-cover object-top"
            priority={priority}
          />
        )}
      </div>
    </div>
  )
}

export function SectionHeading({
  title,
  subtitle,
}: {
  title: string
  subtitle?: string
}) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <h2 className="text-balance text-[31px] font-semibold leading-[1.12] tracking-[-0.022em] text-[#16191e] md:text-[42px]">
        {title}
      </h2>
      {subtitle ? (
        <p className="mt-4 text-balance text-[17px] text-[#667080] md:text-[19px]">{subtitle}</p>
      ) : null}
    </Reveal>
  )
}

export function Check() {
  return (
    <svg className="mt-[3px] h-4 w-4 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M3 8.5l3.2 3.2L13 4.8"
        stroke="#15803d"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
