'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import ProductAvailability from '@/components/store/ProductAvailability'
import { useStoreTemplate } from '@/contexts/StoreTemplateContext'
import { formatPrice } from '@/lib/format'
import {
  buildCartLineFromProduct,
  findVariantByOptions,
  formatSelectedOptionsLabel,
  getCompareAtPrice,
  getDefaultVariant,
  getDisplayPrice,
  getProductImages,
  getProductStockLabel,
  getVariantOptionGroups,
  isProductSoldOut,
  isVariantPurchasable,
  resolveVariantForSelection,
} from '@/lib/product-utils'
import { getStorefrontPortalRoot } from '@/lib/storefront-portal'
import { useCartStore } from '@/stores/cart-store'
import type { Product, ProductVariant } from '@/types/product'

type CatalogVariantPickerProps = {
  storeSlug: string
  product: Product | null
  onClose: () => void
}

function isOptionValueAvailable(
  variants: ProductVariant[],
  key: string,
  value: string,
): boolean {
  return variants.some(
    (variant) => isVariantPurchasable(variant) && variant.options[key] === value,
  )
}

export default function CatalogVariantPicker({
  storeSlug,
  product,
  onClose,
}: CatalogVariantPickerProps) {
  const template = useStoreTemplate()
  const reduceMotion = useReducedMotion()
  const addItem = useCartStore((state) => state.addItem)
  const isAddingRef = useRef(false)
  const [mounted, setMounted] = useState(false)
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({})
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null)
  const [added, setAdded] = useState(false)

  const optionGroups = useMemo(
    () => (product ? getVariantOptionGroups(product.variants) : []),
    [product],
  )
  const usesNamedVariants = Boolean(product && optionGroups.length === 0)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!product) return
    const defaultVariant = getDefaultVariant(product)
    setSelectedOptions(defaultVariant?.options ?? {})
    setSelectedVariantId(defaultVariant?.id ?? null)
    setAdded(false)
    isAddingRef.current = false
  }, [product])

  useEffect(() => {
    if (!product) {
      document.body.style.overflow = ''
      return
    }

    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [product, onClose])

  const selectedVariant = useMemo(() => {
    if (!product) return null
    if (usesNamedVariants) {
      return product.variants.find((variant) => variant.id === selectedVariantId) ?? null
    }
    return findVariantByOptions(product.variants, selectedOptions) ?? null
  }, [product, selectedOptions, selectedVariantId, usesNamedVariants])

  const chipShape = template === 'modern' ? 'rounded-md' : 'rounded-full'
  const sheetShape = template === 'modern' ? 'sm:rounded-xl' : 'sm:rounded-3xl'
  const images = product ? getProductImages(product, selectedVariant) : []
  const price = product ? getDisplayPrice(product, selectedVariant) : 0
  const compareAtPrice = product ? getCompareAtPrice(product, selectedVariant) : undefined
  const inStock = selectedVariant ? isVariantPurchasable(selectedVariant) : false
  const soldOut = product ? isProductSoldOut(product, selectedVariant) : false
  const availabilityLabel = product
    ? getProductStockLabel(product, selectedVariant)
    : 'Available'
  const selectedLabel = usesNamedVariants
    ? selectedVariant?.name ?? ''
    : formatSelectedOptionsLabel(optionGroups, selectedOptions)

  const handleOptionSelect = (key: string, value: string) => {
    if (!product) return
    if (!isOptionValueAvailable(product.variants, key, value)) return
    const { options } = resolveVariantForSelection(product.variants, selectedOptions, key, value)
    setSelectedOptions(options)
    setAdded(false)
  }

  const handleNamedVariantSelect = (variant: ProductVariant) => {
    if (!isVariantPurchasable(variant)) return
    setSelectedVariantId(variant.id)
    setSelectedOptions(variant.options)
    setAdded(false)
  }

  const handleAddToCart = () => {
    if (!product || !selectedVariant || !inStock || isAddingRef.current) return
    isAddingRef.current = true
    addItem(storeSlug, buildCartLineFromProduct(product, selectedVariant))
    setAdded(true)
    window.setTimeout(() => {
      onClose()
    }, 450)
  }

  if (!mounted) return null

  return createPortal(
    <AnimatePresence>
      {product ? (
        <motion.div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="catalog-variant-picker-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={`catalog-variant-sheet relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-store-border bg-store-bg shadow-2xl ${sheetShape}`}
            initial={reduceMotion ? { opacity: 0 } : { y: 40, opacity: 0 }}
            animate={reduceMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { y: 24, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-store-border sm:hidden" />

            <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4 sm:px-6 sm:pt-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-store-muted">
                  Choose options
                </p>
                <h2
                  id="catalog-variant-picker-title"
                  className="mt-1 text-lg font-semibold text-store-text sm:text-xl"
                >
                  {product.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="glass-icon-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-store-border text-store-muted transition hover:text-store-text"
                aria-label="Close"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 sm:px-6">
              <div className="flex gap-4">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-store-subtle sm:h-28 sm:w-28">
                  {images[0] ? (
                    <Image
                      src={images[0]}
                      alt={product.name}
                      fill
                      className="object-contain"
                      sizes="112px"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-store-muted">
                      No image
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <p className="text-xl font-bold text-store-primary">{formatPrice(price)}</p>
                    {compareAtPrice ? (
                      <p className="text-sm text-store-muted line-through">{formatPrice(compareAtPrice)}</p>
                    ) : null}
                  </div>
                  <div className="mt-2">
                    <ProductAvailability
                      label={availabilityLabel}
                      outOfStock={!inStock}
                      soldOut={soldOut}
                      size="md"
                    />
                  </div>
                  {selectedLabel ? (
                    <p className="mt-2 text-sm text-store-muted">Selected: {selectedLabel}</p>
                  ) : null}
                </div>
              </div>

              {usesNamedVariants ? (
                <div className="mt-5 space-y-2">
                  <p className="text-sm font-semibold text-store-text">Variant</p>
                  <div className="flex flex-col gap-2">
                    {product.variants.map((variant) => {
                      const available = isVariantPurchasable(variant)
                      const isSelected = selectedVariant?.id === variant.id
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          disabled={!available}
                          onClick={() => handleNamedVariantSelect(variant)}
                          className={`glass-chip flex items-center justify-between border px-4 py-3 text-left text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${chipShape} ${
                            isSelected
                              ? 'glass-chip-active border-store-primary bg-store-primary text-white'
                              : 'border-store-border bg-store-bg text-store-text hover:border-store-primary'
                          }`}
                        >
                          <span>{variant.name}</span>
                          <span className={isSelected ? 'text-white/90' : 'text-store-muted'}>
                            {available ? formatPrice(variant.price) : variant.markAsSold ? 'Sold out' : 'Unavailable'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {optionGroups.map((group) => (
                    <div key={group.key}>
                      <p
                        className={`text-sm font-semibold text-store-text ${
                          template === 'modern' ? 'text-xs font-bold uppercase tracking-wide text-store-muted' : ''
                        }`}
                      >
                        {group.key}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {group.values.map((value) => {
                          const isSelected = selectedOptions[group.key] === value
                          const available = isOptionValueAvailable(
                            product.variants,
                            group.key,
                            value,
                          )
                          return (
                            <button
                              key={value}
                              type="button"
                              disabled={!available}
                              onClick={() => handleOptionSelect(group.key, value)}
                              className={`glass-chip border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${chipShape} ${
                                isSelected
                                  ? 'glass-chip-active border-store-primary bg-store-primary text-white'
                                  : 'border-store-border bg-store-bg text-store-text hover:border-store-primary'
                              }`}
                            >
                              {value}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-store-border px-5 py-4 sm:px-6">
              <button
                type="button"
                disabled={!inStock || added}
                onClick={handleAddToCart}
                className={`glass-btn-accent inline-flex w-full items-center justify-center bg-store-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-store-primary-hover disabled:cursor-not-allowed disabled:bg-store-subtle disabled:text-store-muted ${
                  template === 'modern' ? 'rounded-md' : 'rounded-full'
                }`}
              >
                {added ? 'Added to cart' : inStock ? 'Add to cart' : soldOut ? 'Sold out' : 'Unavailable'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    getStorefrontPortalRoot(),
  )
}
