'use client'

import { Check, Reveal, SectionHeading } from '@/components/landing/ui'
import { pricingPlans } from '@/lib/pricing'

export default function Pricing() {
  return (
    <section id="pricing" className="bg-white py-[72px] md:py-[104px]">
      <div className="mx-auto max-w-[1120px] px-5 md:px-6">
        <SectionHeading title="Start free. Upgrade as you grow." />

        <div className="mt-10 grid gap-6 md:mt-[60px] md:grid-cols-3">
          {pricingPlans.map((plan, i) => (
            <Reveal key={plan.id} delay={i * 0.1} className="h-full">
              <div
                className={`relative flex h-full flex-col rounded-[26px] bg-white p-7 md:p-[34px] ${
                  plan.highlighted ? 'border-2 border-[#16191e]' : 'border border-[#e6e9ee]'
                }`}
              >
                {plan.highlighted ? (
                  <span className="absolute -top-[15px] left-[30px] rounded-full bg-[#15803d] px-3.5 py-[5px] text-[13px] font-semibold text-white">
                    Most popular
                  </span>
                ) : null}
                <h3 className="text-lg font-semibold text-[#16191e]">{plan.name}</h3>
                <p className="mt-3 text-[44px] font-semibold leading-none tracking-[-0.03em] text-[#16191e]">
                  {plan.price}
                  {plan.id === 'business' ? <span className="ml-1 text-base font-medium tracking-normal text-[#667080]">/ month</span> : null}
                </p>
                <p className={`mb-6 mt-2 text-[15px] ${plan.highlighted ? 'font-medium text-[#15803d]' : 'text-[#667080]'}`}>
                  {plan.id === 'business' ? '14 days free' : plan.priceNote}
                </p>
                <a
                  href={plan.ctaHref}
                  className={`flex h-12 items-center justify-center rounded-full text-[15px] font-semibold transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] ${
                    plan.highlighted
                      ? 'bg-[#16191e] text-white'
                      : 'bg-white text-[#16191e] shadow-[inset_0_0_0_1px_#d5dae1] hover:bg-[#f6f8fa]'
                  }`}
                >
                  {plan.cta}
                </a>
                <ul className="mt-[26px] grid gap-3 text-[15px] text-[#16191e]">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
