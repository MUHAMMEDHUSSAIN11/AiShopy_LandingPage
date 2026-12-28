'use client'

import OrderSuccessCelebration from '@/components/store/OrderSuccessCelebration'
import OrderSuccessDetails from '@/components/store/OrderSuccessDetails'
import type { OrderSuccessTemplateProps } from '@/components/store/templates/types'

export default function BoutiqueOrderSuccess({
  store,
  orderNumber,
  previewMode,
}: OrderSuccessTemplateProps) {
  return (
    <div className="success-boutique min-h-screen bg-store-bg-shell px-4 py-12 template-page-enter">
      <OrderSuccessCelebration
        orderNumber={orderNumber}
        storeName={store.name}
        storeSlug={store.slug}
        customerWhatsapp={store.orderWhatsapp ?? store.customerWhatsapp}
        previewMode={previewMode}
      />
      <main className="mx-auto max-w-lg">
        <div className="relative overflow-hidden rounded-3xl border border-store-border bg-store-bg shadow-md">
          <div className="h-2 bg-store-primary" />
          <div className="border-b border-dashed border-store-border px-6 py-8 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-store-muted">Receipt</p>
            <h1 className="marketplace-title mt-3 text-2xl font-bold text-store-text">Order received</h1>
            {orderNumber ? (
              <p className="mt-2 font-mono text-sm font-semibold text-store-text">{orderNumber}</p>
            ) : null}
            <p className="mt-4 text-sm text-store-muted">
              {store.name} will confirm your order and reach out for delivery.
            </p>
          </div>
          <div className="px-6 pb-6">
            <OrderSuccessDetails
              storeSlug={store.slug}
              orderNumber={orderNumber}
              previewMode={previewMode}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
