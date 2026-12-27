'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export type CheckoutTotals = {
  itemsTotal: number
  deliveryFee: number
  payableTotal: number
  showDeliveryFee: boolean
}

type CheckoutTotalsContextValue = {
  totals: CheckoutTotals | null
  setTotals: (totals: CheckoutTotals) => void
}

const CheckoutTotalsContext = createContext<CheckoutTotalsContextValue | null>(null)

export function CheckoutTotalsProvider({ children }: { children: ReactNode }) {
  const [totals, setTotals] = useState<CheckoutTotals | null>(null)
  const value = useMemo(() => ({ totals, setTotals }), [totals])
  return <CheckoutTotalsContext.Provider value={value}>{children}</CheckoutTotalsContext.Provider>
}

export function useCheckoutTotals() {
  return useContext(CheckoutTotalsContext)
}
