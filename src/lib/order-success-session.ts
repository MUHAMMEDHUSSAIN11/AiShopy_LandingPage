export type OrderSuccessSession = {
  orderId: string
  checkoutToken: string
  orderNumber?: string
}

function storageKey(storeSlug: string): string {
  return `katlogue-order-success:${storeSlug}`
}

export function saveOrderSuccessSession(storeSlug: string, session: OrderSuccessSession): void {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(storageKey(storeSlug), JSON.stringify(session))
  } catch {
    // Ignore quota / private-mode failures; confirmation can still show the invoice number.
  }
}

export function readOrderSuccessSession(storeSlug: string): OrderSuccessSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(storageKey(storeSlug))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<OrderSuccessSession>
    if (!parsed.orderId || !parsed.checkoutToken) return null
    return {
      orderId: String(parsed.orderId),
      checkoutToken: String(parsed.checkoutToken),
      orderNumber: typeof parsed.orderNumber === 'string' ? parsed.orderNumber : undefined,
    }
  } catch {
    return null
  }
}
