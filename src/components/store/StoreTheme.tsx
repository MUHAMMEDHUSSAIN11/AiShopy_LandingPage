import type { ReactNode } from 'react'
import { StoreTemplateProvider } from '@/contexts/StoreTemplateContext'
import { getTemplateId, getThemeStyle, getThemeSurface } from '@/lib/store-theme'
import type { ThemeConfig } from '@/types/store'
import StoreWhatsAppButton from '@/components/store/StoreWhatsAppButton'

type StoreThemeProps = {
  themeConfig?: ThemeConfig | null
  storeName?: string
  customerWhatsapp?: string | null
  children: ReactNode
}

/**
 * Server-rendered wrapper for storefront routes. Applies the store's theme
 * colors as CSS variable overrides via inline style, so every store-*
 * Tailwind token underneath resolves per-store with no client-side flash.
 */
export default function StoreTheme({
  themeConfig,
  storeName,
  customerWhatsapp,
  children,
}: StoreThemeProps) {
  const template = getTemplateId(themeConfig)
  const surface = getThemeSurface(themeConfig)

  return (
    <div
      className="store-theme"
      data-template={template}
      data-surface={surface}
      style={getThemeStyle(themeConfig)}
    >
      <StoreTemplateProvider template={template}>{children}</StoreTemplateProvider>
      <StoreWhatsAppButton storeName={storeName} customerWhatsapp={customerWhatsapp} />
    </div>
  )
}
