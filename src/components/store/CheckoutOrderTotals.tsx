'use client'

import { useCheckoutTotals } from '@/contexts/CheckoutTotalsContext'
import { formatPrice } from '@/lib/format'

export default function CheckoutOrderTotals({
  fallbackTotal,
  className = '',
}: {
  fallbackTotal: number
  className?: string
}) {
  const checkoutTotals = useCheckoutTotals()
  const itemsTotal = checkoutTotals?.totals?.itemsTotal ?? fallbackTotal
  const deliveryFee = checkoutTotals?.totals?.deliveryFee ?? 0
  const payableTotal = checkoutTotals?.totals?.payableTotal ?? fallbackTotal
  const showDeliveryFee = checkoutTotals?.totals?.showDeliveryFee ?? false

  return (
    <div className={className}>
      {showDeliveryFee ? (
        <>
          <div className="flex justify-between text-sm text-store-muted">
            <span>Items</span>
            <span>{formatPrice(itemsTotal)}</span>
          </div>
          <div className="mt-1 flex justify-between text-sm text-store-muted">
            <span>Delivery fee</span>
            <span>{deliveryFee > 0 ? formatPrice(deliveryFee) : 'Free delivery'}</span>
          </div>
        </>
      ) : null}
      <div
        className={`flex justify-between font-bold text-store-text ${
          showDeliveryFee ? 'mt-2' : ''
        }`}
      >
        <span>Total</span>
        <span className="text-store-primary">{formatPrice(payableTotal)}</span>
      </div>
    </div>
  )
}
