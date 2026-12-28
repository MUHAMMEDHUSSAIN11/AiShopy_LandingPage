export interface PaymentMethod {
  enabled: boolean
  // UPI-only metadata (where the customer should send the payment).
  vpa?: string
  displayName?: string
  qrImageUrl?: string
}

export type StorePaymentMethods = Record<string, PaymentMethod>

export interface StoreUpiDetails {
  vpa?: string
  displayName?: string
  qrImageUrl?: string
}

export function getStoreUpiDetails(store: Store): StoreUpiDetails | null {
  const upi = store.paymentMethods?.upi
  if (!upi || !upi.enabled) return null
  return {
    vpa: upi.vpa,
    displayName: upi.displayName,
    qrImageUrl: upi.qrImageUrl,
  }
}

export type StoreTemplateId = 'classic' | 'boutique' | 'modern'
export type ProductCardStyle = 'classic' | 'minimal' | 'bold'

export interface ThemeColors {
  primary?: string
  background?: string
  text?: string
}

/**
 * Per-store theming configured from the merchant app (stores.theme_config).
 * Every field is optional — missing/null config must render exactly the
 * default AiShopy look (classic template, brand-green palette, classic card).
 */
export interface ThemeConfig {
  template?: StoreTemplateId
  colors?: ThemeColors
  productCard?: ProductCardStyle
}

export interface Store {
  id: string
  name: string
  slug: string
  description?: string
  logoUrl?: string
  bannerUrl?: string
  paymentMethods?: StorePaymentMethods
  themeConfig?: ThemeConfig
  /** Live storefront origin: active custom domain, otherwise the subdomain. */
  publicUrl?: string
  /** Digits-only customer chat number from shop policies. Absent when the button should stay hidden. */
  customerWhatsapp?: string
  /** Digits-only number for order confirmation. WABA number when WhatsApp is connected. */
  orderWhatsapp?: string
  pickupEnabled?: boolean
  localDeliveryEnabled?: boolean
  localDeliveryFee?: number | null
  localFreeDeliveryAbove?: number | null
  localDeliveryNote?: string
  localDeliveryRadiusKm?: number | null
  storeLat?: number | null
  storeLng?: number | null
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery',
  razorpay: 'Razorpay',
  upi: 'UPI',
}

export function getEnabledPaymentMethods(store: Store): { key: string; label: string }[] {
  if (!store.paymentMethods) return []

  return Object.entries(store.paymentMethods)
    .filter(([, method]) => method.enabled)
    .map(([key]) => ({
      key,
      label: PAYMENT_METHOD_LABELS[key] ?? key.toUpperCase(),
    }))
}
