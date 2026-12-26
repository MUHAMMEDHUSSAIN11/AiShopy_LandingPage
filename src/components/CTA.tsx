import AppStoreBadges from '@/components/AppStoreBadges'
import { Reveal } from '@/components/landing/ui'

export default function CTA() {
  return (
    <section id="get-started" className="bg-white py-[72px] md:py-[104px]">
      <div className="mx-auto max-w-[1120px] px-5 md:px-6">
        <Reveal>
          <div className="rounded-[28px] bg-[#16191e] px-[22px] py-[60px] text-center text-white md:rounded-[36px] md:px-8 md:py-[84px]">
            <h2 className="text-balance text-[31px] font-semibold leading-[1.12] tracking-[-0.022em] md:text-[42px]">
              Open your store today.
            </h2>
            <p className="mt-4 text-[17px] text-[#b4bbc6] md:text-[19px]">Free to start.</p>
            <div className="mt-8 flex justify-center">
              <AppStoreBadges size="md" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
