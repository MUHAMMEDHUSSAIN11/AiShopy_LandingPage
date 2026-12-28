'use client'

import OrderSuccessCelebration from '@/components/store/OrderSuccessCelebration'
import OrderSuccessDetails from '@/components/store/OrderSuccessDetails'
import StoreHeader from '@/components/store/StoreHeader'
import type { OrderSuccessTemplateProps } from '@/components/store/templates/types'

export default function ClassicOrderSuccess({
  store,
  orderNumber,
  previewMode,
}: OrderSuccessTemplateProps) {
  return (
    <div className="min-h-screen bg-store-bg-shell template-page-enter">
      <StoreHeader store={store} />
      <OrderSuccessCelebration
        orderNumber={orderNumber}
        storeName={store.name}
        storeSlug={store.slug}
        customerWhatsapp={store.orderWhatsapp ?? store.customerWhatsapp}
        previewMode={previewMode}
      />
      <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-store-primary/30 bg-store-primary-soft p-8 text-center">
          <div className="text-4xl">✓</div>
          <h1 className="mt-4 text-2xl font-bold text-store-text">Order Placed!</h1>
          <p className="mt-2 text-store-muted">
            {orderNumber ? (
              <>
                Your order <span className="font-semibold text-store-text">{orderNumber}</span> has
                been submitted to {store.name}.
              </>
            ) : (
              <>Your order has been submitted to {store.name}.</>
            )}{' '}
            They will contact you shortly.
          </p>
          <OrderSuccessDetails
            storeSlug={store.slug}
            orderNumber={orderNumber}
            previewMode={previewMode}
          />
        </div>
      </main>
    </div>
  )
}
