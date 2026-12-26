import Image from 'next/image'
import Link from 'next/link'
import MetaTechProviderBadge from '@/components/MetaTechProviderBadge'
import { COMPANY_NAME, CONTACT_EMAIL, WEB_APP_LOGIN_URL } from '@/lib/constants'

export default function Footer() {
  return (
    <footer id="contact" className="border-t border-[#f0f2f5] bg-white pb-11 pt-10">
      <div className="mx-auto flex max-w-[1120px] flex-col items-center justify-between gap-5 px-5 text-[15px] text-[#667080] md:flex-row md:px-6">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="AiShopy" width={120} height={32} className="h-[26px] w-auto" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-[26px] gap-y-3">
          <Link href="/privacy" className="transition-colors hover:text-[#16191e]">
            Privacy
          </Link>
          <Link href="/terms" className="transition-colors hover:text-[#16191e]">
            Terms
          </Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className="transition-colors hover:text-[#16191e]">
            Contact
          </a>
          <a href={WEB_APP_LOGIN_URL} className="transition-colors hover:text-[#16191e]">
            Log in
          </a>
        </div>
      </div>
      <div className="mx-auto mt-6 flex max-w-[1120px] flex-col items-center gap-2 px-5 text-center md:px-6">
        <MetaTechProviderBadge variant="footer" />
        <p className="text-sm text-[#9aa3af]">
          &copy; {new Date().getFullYear()} {COMPANY_NAME}
        </p>
      </div>
    </footer>
  )
}
