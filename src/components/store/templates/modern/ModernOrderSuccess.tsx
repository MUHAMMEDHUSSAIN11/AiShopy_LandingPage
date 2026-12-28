'use client'

import OrderSuccessCelebration from '@/components/store/OrderSuccessCelebration'
import OrderSuccessDetails from '@/components/store/OrderSuccessDetails'
import type { OrderSuccessTemplateProps } from '@/components/store/templates/types'

export default function ModernOrderSuccess({
  store,
  orderNumber,
  previewMode,
}: OrderSuccessTemplateProps) {
  return (
    <div className="min-h-screen bg-store-bg template-page-enter">
      <OrderSuccessCelebration
        orderNumber={orderNumber}
        storeName={store.name}
        storeSlug={store.slug}
        customerWhatsapp={store.orderWhatsapp ?? store.customerWhatsapp}
        previewMode={previewMode}
      />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md bg-store-primary text-3xl text-white">
            ✓
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-store-primary">Step 3 · Done</p>
            <h1 className="mt-1 text-2xl font-bold text-store-text">You&apos;re all set</h1>
            <p className="mt-2 text-sm text-store-muted">
              {orderNumber ? (
                <>
                  Order <span className="font-semibold text-store-text">{orderNumber}</span> is with{' '}
                  {store.name}.
                </>
              ) : (
                <>Your demo order was sent to {store.name}.</>
              )}
            </p>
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
