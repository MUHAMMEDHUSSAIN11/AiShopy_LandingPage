'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import CatalogVariantPicker from '@/components/store/CatalogVariantPicker'
import type { Product } from '@/types/product'

type CatalogVariantPickerContextValue = {
  openPicker: (product: Product) => void
}

const CatalogVariantPickerContext = createContext<CatalogVariantPickerContextValue | null>(null)

export function CatalogVariantPickerProvider({
  storeSlug,
  children,
}: {
  storeSlug: string
  children: ReactNode
}) {
  const [product, setProduct] = useState<Product | null>(null)

  const openPicker = useCallback((next: Product) => {
    setProduct(next)
  }, [])

  const closePicker = useCallback(() => {
    setProduct(null)
  }, [])

  const value = useMemo(() => ({ openPicker }), [openPicker])

  return (
    <CatalogVariantPickerContext.Provider value={value}>
      {children}
      <CatalogVariantPicker storeSlug={storeSlug} product={product} onClose={closePicker} />
    </CatalogVariantPickerContext.Provider>
  )
}

export function useCatalogVariantPicker(): CatalogVariantPickerContextValue | null {
  return useContext(CatalogVariantPickerContext)
}
