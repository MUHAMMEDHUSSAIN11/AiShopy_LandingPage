import type { PublicOrderDetails } from '@/types/customer'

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

function shortOrderConfirmText(orderNumber: string): string {
  return `Hi, I just placed order ${orderNumber}. Please confirm.`
}

function formatReceiptMoney(amount: number, currency: string): string {
  const code = currency.trim() || 'INR'
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${code} ${amount.toFixed(2)}`
  }
}

function paymentMethodLabel(value: string | null): string | null {
  if (!value) return null
  if (value === 'cod' || value === 'manual') return 'Cash on delivery'
  if (value === 'upi' || value === 'upi_manual') return 'UPI'
  if (value === 'razorpay') return 'Online payment'
  return value
}

function paymentStatusLabel(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return trimmed.replace(/_/g, ' ').replace(/^\w/, (char) => char.toUpperCase())
}

function serviceLabel(details: PublicOrderDetails): string | null {
  if (details.fulfillment_type === 'pickup') return 'Pickup'
  if (details.fulfillment_type === 'local_delivery') return 'Local delivery'
  if (details.fulfillment_type === 'courier') return 'Delivery'
  if (details.fulfillment_type === 'dine_in') {
    const table = details.table_number?.trim()
    return table ? `Dine-in · ${table}` : 'Dine-in'
  }
  return details.fulfillment_type
}

export function buildOrderReceiptWhatsAppText(details: PublicOrderDetails): string {
  const orderNumber = details.order_number.trim()
  const money = (amount: number) => formatReceiptMoney(amount, details.currency)
  const lines: string[] = [`*${orderNumber}*`]

  for (const item of details.items) {
    lines.push(`*${item.quantity}× ${item.product_name}*`)
    const variant = item.variant_name?.trim()
    const note = item.customer_note?.trim()
    if (variant) lines.push(`  ↳ ${variant}`)
    if (note) lines.push(`  ↳ ${note}`)
  }

  const quantity = details.items.reduce((sum, item) => sum + item.quantity, 0)
  lines.push(`Item total: ${money(details.subtotal)} (Qty: ${quantity})`)
  if (details.discount_amount > 0) {
    lines.push(`Discount: -${money(details.discount_amount)}`)
  }
  lines.push(`Delivery: ${money(details.shipping_fee)}`)
  if (details.tax_amount > 0) {
    lines.push(`Tax: ${money(details.tax_amount)}`)
  }
  lines.push(`*Total: ${money(details.total)}*`)

  const customer = [details.customer_name?.trim(), details.customer_phone?.trim()]
    .filter(Boolean)
    .join(' ')
  if (customer) lines.push(`Customer: ${customer}`)

  const service = serviceLabel(details)
  if (service) lines.push(`Service: ${service}`)

  const method = paymentMethodLabel(details.payment_method)
  const status = paymentStatusLabel(details.payment_status)
  if (method || status) {
    lines.push(`Payment: ${[method, status ? `(${status})` : null].filter(Boolean).join(' ')}`)
  }

  lines.push('', shortOrderConfirmText(orderNumber))
  return lines.join('\n')
}

export function storeOrderWhatsAppUrl(
  number: string | null | undefined,
  orderNumber: string,
  details?: PublicOrderDetails | null,
): string | null {
  const digits = storeWhatsAppDigits(number)
  const invoice = orderNumber.trim()
  if (!digits || !invoice) return null
  const text =
    details && details.items.length > 0 && details.order_number.trim()
      ? buildOrderReceiptWhatsAppText(details)
      : shortOrderConfirmText(invoice)
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
