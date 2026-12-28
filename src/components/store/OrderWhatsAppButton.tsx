import { storeOrderWhatsAppUrl } from '@/lib/store-whatsapp'
import type { PublicOrderDetails } from '@/types/customer'

type OrderWhatsAppButtonProps = {
  customerWhatsapp?: string | null
  orderNumber?: string
  orderDetails?: PublicOrderDetails | null
  className?: string
}

export default function OrderWhatsAppButton({
  customerWhatsapp,
  orderNumber,
  orderDetails,
  className = '',
}: OrderWhatsAppButtonProps) {
  if (!orderNumber) return null
  const href = storeOrderWhatsAppUrl(customerWhatsapp, orderNumber, orderDetails)
  if (!href) return null

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1ebe5d] ${className}`}
    >
      Send on WhatsApp
    </a>
  )
}
