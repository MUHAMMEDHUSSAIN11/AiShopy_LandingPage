'use client'

import { useEffect, useState } from 'react'
import { fetchPublicOrderDetails } from '@/lib/customer'
import { formatPrice } from '@/lib/format'
import { readOrderSuccessSession } from '@/lib/order-success-session'
import type { PublicOrderDetails } from '@/types/customer'

type OrderSuccessDetailsProps = {
  storeSlug: string
  orderNumber?: string
  previewMode?: boolean
}

function fulfillmentLabel(value: string | null): string | null {
  if (value === 'pickup') return 'Pickup'
  if (value === 'local_delivery') return 'Local delivery'
  if (value === 'courier') return 'Courier'
  if (value === 'dine_in') return 'Dine-in'
  return value
}

function fulfillmentInstruction(details: PublicOrderDetails): string | null {
  if (details.fulfillment_type === 'pickup') return 'Collect from shop'
  if (details.fulfillment_type === 'dine_in') {
    const table = details.table_number?.trim()
    return table ? `Table ${table}` : 'Dine-in at the restaurant'
  }
  if (details.fulfillment_type === 'local_delivery') return 'We will deliver to your address'
  if (details.fulfillment_type === 'courier') {
    const tracking = details.tracking_number?.trim()
    return tracking ? `Tracking: ${tracking}` : 'Tracking later'
  }
  return null
}

function paymentMethodLabel(value: string | null): string | null {
  if (!value) return null
  if (value === 'cod' || value === 'manual') return 'Cash on delivery'
  if (value === 'upi' || value === 'upi_manual') return 'UPI'
  if (value === 'razorpay') return 'Online payment'
  return value
}

function statusLabel(value: string): string {
  if (!value) return '—'
  return value.replace(/_/g, ' ')
}

export default function OrderSuccessDetails({
  storeSlug,
  orderNumber,
  previewMode = false,
}: OrderSuccessDetailsProps) {
  const [details, setDetails] = useState<PublicOrderDetails | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!previewMode)

  useEffect(() => {
    if (previewMode) {
      setLoading(false)
      return
    }

    const session = readOrderSuccessSession(storeSlug)
    if (!session) {
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    void fetchPublicOrderDetails(storeSlug, session.orderId, session.checkoutToken)
      .then((next) => {
        if (!cancelled) setDetails(next)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load order details.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [previewMode, storeSlug])

  const invoice = details?.order_number || orderNumber
  const fulfillment = fulfillmentLabel(details?.fulfillment_type ?? null)
  const fulfillmentNote = details ? fulfillmentInstruction(details) : null
  const paymentMethod = paymentMethodLabel(details?.payment_method ?? null)

  return (
    <section className="mt-6 rounded-2xl border border-store-border bg-store-bg p-5 text-left">
      <h2 className="text-sm font-bold uppercase tracking-wide text-store-muted">Order details</h2>
      {invoice ? (
        <p className="mt-2 text-base font-semibold text-store-text">Invoice {invoice}</p>
      ) : null}

      {loading ? <p className="mt-3 text-sm text-store-muted">Loading order details…</p> : null}
      {error ? <p className="mt-3 text-sm text-store-muted">{error}</p> : null}

      {details ? (
        <div className="mt-4 flex flex-col gap-4">
          <ul className="flex flex-col gap-2">
            {details.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                <span className="text-store-text">
                  {item.product_name}
                  {item.variant_name ? (
                    <span className="text-store-muted">{` · ${item.variant_name}`}</span>
                  ) : null}
                  <span className="text-store-muted">{` × ${item.quantity}`}</span>
                </span>
                <span className="shrink-0 font-medium text-store-text">
                  {formatPrice(item.total_price)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-1.5 border-t border-store-border pt-3 text-sm">
            <div className="flex justify-between text-store-muted">
              <span>Items</span>
              <span>{formatPrice(details.subtotal)}</span>
            </div>
            <div className="flex justify-between text-store-muted">
              <span>Delivery fee</span>
              <span>{details.shipping_fee > 0 ? formatPrice(details.shipping_fee) : 'Free'}</span>
            </div>
            <div className="flex justify-between font-semibold text-store-text">
              <span>Total</span>
              <span>{formatPrice(details.total)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-1 text-sm text-store-muted">
            {fulfillment ? <p>Fulfillment: {fulfillment}</p> : null}
            {fulfillmentNote ? (
              <p className="font-medium text-store-text">{fulfillmentNote}</p>
            ) : null}
            {paymentMethod ? <p>Payment: {paymentMethod}</p> : null}
            <p>Payment status: {statusLabel(details.payment_status)}</p>
            <p>Order status: {statusLabel(details.order_status)}</p>
          </div>
        </div>
      ) : null}

      {!loading && !details && !error ? (
        <p className="mt-3 text-sm text-store-muted">
          {previewMode
            ? 'Demo checkout does not create a real order.'
            : 'Order details are available right after checkout in this browser.'}
        </p>
      ) : null}
    </section>
  )
}
