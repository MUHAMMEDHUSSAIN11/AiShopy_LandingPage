export function storeWhatsAppDigits(number: string | null | undefined): string | null {
  const digits = (number ?? '').replace(/\D/g, '')
  return /^\d{8,15}$/.test(digits) ? digits : null
}

export function storeChatWhatsAppUrl(
  number: string | null | undefined,
  storeName: string,
): string | null {
  const digits = storeWhatsAppDigits(number)
  if (!digits) return null
  const name = storeName.trim() || 'this store'
  const text = `Hi, I am visiting ${name} and would like to know more.`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

export function storeOrderWhatsAppUrl(
  number: string | null | undefined,
  orderNumber: string,
): string | null {
  const digits = storeWhatsAppDigits(number)
  const invoice = orderNumber.trim()
  if (!digits || !invoice) return null
  const text = `Hi, I just placed order ${invoice}. Please confirm.`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
