'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { usePreview, useStoreHref } from '@/contexts/PreviewContext'
import { useStoreTemplate } from '@/contexts/StoreTemplateContext'
import {
  createCartOrder,
  lookupCustomerByPhone,
  uploadCustomerPhoto,
  uploadPaymentProof,
  verifyRazorpayPayment,
} from '@/lib/customer'
import {
  getRazorpayThemeColor,
  loadRazorpayScript,
  type RazorpayHandlerResponse,
} from '@/lib/razorpay'
import {
  checkoutSchema,
  localDeliveryCheckoutSchema,
  phoneSchema,
  pickupCheckoutSchema,
  type CheckoutFormData,
} from '@/lib/checkout-schema'
import { MapPinPicker } from '@/components/store/MapPinPicker'
import { useCheckoutTotals } from '@/contexts/CheckoutTotalsContext'
import { readChatConversationId } from '@/lib/chat-attribution'
import { saveOrderSuccessSession } from '@/lib/order-success-session'
import { formatPrice } from '@/lib/format'
import { haversineKm, localDeliveryFeeAmount } from '@/lib/geo'
import { getTemplateId, getThemeStyle, getThemeSurface } from '@/lib/store-theme'
import { buildUpiAppLinks } from '@/lib/upi-pay-link'
import UpiAppPills from '@/components/store/UpiAppPills'
import type { OrderCreateResponse, ShippingAddress } from '@/types/customer'
import { getEnabledPaymentMethods, getStoreUpiDetails, type Store } from '@/types/store'
import type { StoreTemplateId } from '@/types/store'

const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024 // 5MB, matches the upload API limit.
const MAX_CUSTOMER_PHOTO_BYTES = 15 * 1024 * 1024

function frameLineKey(item: { productId: string; variantId?: string }): string {
  return item.variantId ? `${item.productId}:${item.variantId}` : item.productId
}

function requiredFramePhotos(item: { customerPhotoCount?: number; quantity: number }): number {
  const perUnit = item.customerPhotoCount ?? 0
  if (perUnit <= 0) return 0
  return perUnit * item.quantity
}

function isPrintPhoto(file: File): boolean {
  const type = file.type.toLowerCase()
  if (type === 'image/jpeg' || type === 'image/jpg' || type === 'image/png') return true
  const name = file.name.toLowerCase()
  return name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png')
}

type PickedFramePhoto = {
  file: File
  previewUrl: string
}

function takePrintPhotos(
  files: File[],
  room: number,
): { kept: PickedFramePhoto[]; error: string | null } {
  const kept: PickedFramePhoto[] = []
  let error: string | null = null
  for (const file of files) {
    if (kept.length >= room) break
    if (!isPrintPhoto(file)) {
      error = 'Photos must be JPEG or PNG.'
      continue
    }
    if (file.size > MAX_CUSTOMER_PHOTO_BYTES) {
      error = 'Each photo must be 15MB or smaller.'
      continue
    }
    kept.push({ file, previewUrl: URL.createObjectURL(file) })
  }
  return { kept, error }
}

function FramePhotoTiles({
  needed,
  photos,
  onAdd,
  onRemove,
}: {
  needed: number
  photos: PickedFramePhoto[]
  onAdd: (files: File[]) => void
  onRemove: (index: number) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const filled = photos.length

  return (
    <div className="space-y-2">
      <p className="text-xs text-store-muted">
        {filled} of {needed} added. JPEG or PNG, up to 15MB.
      </p>
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {filled < needed ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-[88px] w-[88px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-store-text bg-white"
          >
            <span className="text-2xl font-semibold leading-none text-store-primary">+</span>
            <span className="text-xs font-semibold text-store-text">Add</span>
          </button>
        ) : null}
        {photos.map((photo, index) => (
          <div key={photo.previewUrl} className="relative h-[88px] w-[88px] shrink-0">
            <div className="h-[88px] w-[88px] overflow-hidden rounded-xl border border-store-border bg-white">
              {/* Blob previews are local files, not remote images. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.previewUrl} alt="" className="h-full w-full object-contain" />
            </div>
            <button
              type="button"
              aria-label={`Remove photo ${index + 1}`}
              onClick={() => onRemove(index)}
              className="absolute right-1 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[12px] font-bold text-[#EF4444] shadow"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ''
          if (files.length > 0) onAdd(files)
        }}
      />
    </div>
  )
}

export type CheckoutLineItem = {
  productId: string
  variantId?: string
  name: string
  variantName?: string
  price: number
  quantity: number
  imageUrl?: string
  customerPhotoCount?: number
}

type CheckoutExperienceProps = {
  store: Store
  items: CheckoutLineItem[]
  emptyState?: ReactNode
  onOrderPlaced?: () => void
  previewMode?: boolean
  layout?: StoreTemplateId
}

type FormErrors = Partial<Record<keyof CheckoutFormData, string>>
type Step = 'phone' | 'details'

const FALLBACK_PAYMENT_METHOD = { key: 'cod', label: 'Cash on Delivery' }

const emptyForm: CheckoutFormData = {
  name: '',
  phone_number: '',
  address: '',
  city: '',
  district: '',
  state: '',
  postcode: '',
}

function addressToForm(address: ShippingAddress, fallbackPhone: string): CheckoutFormData {
  return {
    name: address.name ?? '',
    phone_number: (address.phone_number || fallbackPhone).replace(/\D/g, '').slice(0, 10),
    address: address.address ?? '',
    city: address.city ?? '',
    district: address.district ?? '',
    state: address.state ?? '',
    postcode: (address.postcode ?? '').replace(/\D/g, '').slice(0, 6),
  }
}

function summariseAddress(address: ShippingAddress): string {
  return [address.address, address.city, address.district, address.state, address.postcode]
    .filter((part) => part && part.trim().length > 0)
    .join(', ')
}

export default function CheckoutExperience({
  store,
  items,
  emptyState,
  onOrderPlaced,
  previewMode: previewModeProp,
  layout: layoutProp,
}: CheckoutExperienceProps) {
  const router = useRouter()
  const { isPreview } = usePreview()
  const getHref = useStoreHref()
  const layoutFromContext = useStoreTemplate()
  const layout = layoutProp ?? layoutFromContext
  const shellClass =
    layout === 'boutique'
      ? 'checkout-boutique'
      : layout === 'modern'
        ? 'checkout-modern'
        : 'checkout-classic'
  const buttonRound = layout === 'modern' ? 'rounded-md' : 'rounded-full'
  const previewMode = previewModeProp ?? isPreview
  const inputBaseClass =
    'bg-store-bg text-store-text border-store-border placeholder:text-store-muted'
  const orderSummaryClass =
    layout === 'modern'
      ? 'space-y-3 border-0 bg-store-subtle'
      : layout === 'classic'
        ? 'space-y-3 border-b border-store-border pb-4'
        : 'space-y-3 rounded-2xl border border-store-border bg-store-bg p-4 shadow-sm'

  const paymentOptions = useMemo(() => {
    const enabled = getEnabledPaymentMethods(store)
    return enabled.length > 0 ? enabled : [FALLBACK_PAYMENT_METHOD]
  }, [store])

  const [step, setStep] = useState<Step>('phone')
  const [phoneInput, setPhoneInput] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [form, setForm] = useState<CheckoutFormData>(emptyForm)
  const extraFulfillment = Boolean(store.pickupEnabled || store.localDeliveryEnabled)
  const deliveryMode: 'courier' | 'local_delivery' = store.localDeliveryEnabled
    ? 'local_delivery'
    : 'courier'
  const [fulfillmentMode, setFulfillmentMode] = useState<'courier' | 'pickup' | 'local_delivery'>(
    deliveryMode,
  )
  const [landmark, setLandmark] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [pinLat, setPinLat] = useState<number | null>(null)
  const [pinLng, setPinLng] = useState<number | null>(null)
  const [errors, setErrors] = useState<FormErrors>({})
  const [savedAddresses, setSavedAddresses] = useState<ShippingAddress[]>([])
  const [selectedAddressIndex, setSelectedAddressIndex] = useState<number | null>(null)
  const [addressModalOpen, setAddressModalOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState(paymentOptions[0]?.key ?? '')
  const [loading, setLoading] = useState(false)
  const [processingLabel, setProcessingLabel] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [redirecting, setRedirecting] = useState(false)

  const isRazorpay = paymentMethod === 'razorpay'
  const upiDetails = useMemo(() => getStoreUpiDetails(store), [store])
  const [proofUrl, setProofUrl] = useState('')
  const [proofPreview, setProofPreview] = useState('')
  const [proofUploading, setProofUploading] = useState(false)
  const [proofError, setProofError] = useState('')
  const [framePhotos, setFramePhotos] = useState<Record<string, PickedFramePhoto[]>>({})
  const framePhotosRef = useRef(framePhotos)
  framePhotosRef.current = framePhotos
  const [frameNotes, setFrameNotes] = useState<Record<string, string>>({})
  const [frameError, setFrameError] = useState('')
  const proofInputRef = useRef<HTMLInputElement>(null)
  const checkoutPanelRef = useRef<HTMLDivElement>(null)
  const [portalReady, setPortalReady] = useState(false)

  const frameSignature = items
    .map((item) => `${frameLineKey(item)}:${requiredFramePhotos(item)}`)
    .join('|')

  useEffect(() => {
    setFramePhotos((prev) => {
      const next: Record<string, PickedFramePhoto[]> = {}
      for (const item of items) {
        const needed = requiredFramePhotos(item)
        if (needed <= 0) continue
        const key = frameLineKey(item)
        const current = prev[key] ?? []
        next[key] = current.slice(0, needed)
      }
      const prevKeys = Object.keys(prev)
      const nextKeys = Object.keys(next)
      const same =
        prevKeys.length === nextKeys.length &&
        nextKeys.every((key) => {
          const before = prev[key] ?? []
          const after = next[key] ?? []
          return before.length === after.length && after.every((photo, index) => photo === before[index])
        })
      if (same) return prev
      for (const key of prevKeys) {
        const before = prev[key] ?? []
        const after = next[key] ?? []
        for (const photo of before) {
          if (!after.includes(photo)) URL.revokeObjectURL(photo.previewUrl)
        }
      }
      return next
    })
  }, [frameSignature, items])

  useEffect(() => {
    return () => {
      for (const photos of Object.values(framePhotosRef.current)) {
        for (const photo of photos) URL.revokeObjectURL(photo.previewUrl)
      }
    }
  }, [])

  const framesReady = items.every((item) => {
    const needed = requiredFramePhotos(item)
    if (needed <= 0) return true
    const key = frameLineKey(item)
    const photos = framePhotos[key] ?? []
    const note = frameNotes[key] ?? ''
    return photos.length === needed && note.trim().length <= 500
  })

  const isUpi = paymentMethod === 'upi'
  const itemsTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const showDeliveryFee = fulfillmentMode === 'local_delivery'
  const deliveryFee = showDeliveryFee
    ? localDeliveryFeeAmount(store.localDeliveryFee, store.localFreeDeliveryAbove, itemsTotal)
    : 0
  const totalPrice = itemsTotal + deliveryFee
  const distanceKm =
    fulfillmentMode === 'local_delivery' &&
    pinLat != null &&
    pinLng != null &&
    store.storeLat != null &&
    store.storeLng != null
      ? haversineKm(store.storeLat, store.storeLng, pinLat, pinLng)
      : null
  const outsideRadius =
    distanceKm != null &&
    store.localDeliveryRadiusKm != null &&
    distanceKm > store.localDeliveryRadiusKm
  const setCheckoutTotals = useCheckoutTotals()?.setTotals
  const upiAppLinks = useMemo(() => {
    if (!isUpi || !upiDetails?.vpa) return []
    return buildUpiAppLinks({
      vpa: upiDetails.vpa,
      payeeName: upiDetails.displayName || store.name,
      amount: totalPrice,
      note: store.name,
    })
  }, [isUpi, store.name, totalPrice, upiDetails])

  useEffect(() => {
    setCheckoutTotals?.({
      itemsTotal,
      deliveryFee,
      payableTotal: totalPrice,
      showDeliveryFee,
    })
  }, [deliveryFee, itemsTotal, setCheckoutTotals, showDeliveryFee, totalPrice])

  useEffect(() => {
    setPortalReady(true)
  }, [])

  useEffect(() => {
    if (step !== 'details') return
    checkoutPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [step])

  useEffect(() => {
    if (!addressModalOpen) {
      document.body.style.overflow = ''
      return
    }

    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [addressModalOpen])

  // Warm the Razorpay checkout script ahead of time when the store offers it, so
  // the modal can open instantly once the order (and payment session) is created.
  useEffect(() => {
    if (paymentOptions.some((option) => option.key === 'razorpay')) {
      loadRazorpayScript().catch(() => {
        // Ignore preload failures; startRazorpayCheckout retries and surfaces errors.
      })
    }
  }, [paymentOptions])

  if (items.length === 0 && !redirecting) {
    return <>{emptyState}</>
  }

  const handlePhoneCheck = async (event: React.FormEvent) => {
    event.preventDefault()
    setPhoneError('')

    const cleaned = phoneInput.replace(/\D/g, '')
    const result = phoneSchema.safeParse({ phone_number: cleaned })
    if (!result.success) {
      setPhoneError(result.error.errors[0]?.message ?? 'Invalid phone number')
      return
    }

    setLoading(true)
    try {
      if (previewMode) {
        setSavedAddresses([])
        setForm({ ...emptyForm, phone_number: cleaned, name: 'Demo Customer' })
        setStep('details')
        return
      }

      const response = await lookupCustomerByPhone(store.slug, cleaned)
      setSavedAddresses(response.addresses)
      setSelectedAddressIndex(null)
      setForm({ ...emptyForm, phone_number: cleaned, name: response.name ?? '' })
      setStep('details')

      // If the customer has saved addresses, let them pick one in a modal;
      // otherwise they simply fill in a new address.
      if (response.addresses.length > 0) {
        setAddressModalOpen(true)
      }
    } catch {
      setPhoneError('Could not verify phone number. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectSavedAddress = (index: number) => {
    const address = savedAddresses[index]
    if (!address) return
    setSelectedAddressIndex(index)
    setForm(addressToForm(address, form.phone_number))
    setErrors({})
    setAddressModalOpen(false)
  }

  const handleUseNewAddress = () => {
    setSelectedAddressIndex(null)
    setForm({ ...emptyForm, phone_number: form.phone_number })
    setErrors({})
    setAddressModalOpen(false)
  }

  const handleProofChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setProofError('')
    setSubmitError('')

    if (!file.type.startsWith('image/')) {
      setProofError('Please select an image file.')
      return
    }

    if (file.size > MAX_PROOF_SIZE_BYTES) {
      setProofError('Image is too large. Please upload a file under 5MB.')
      return
    }

    // Reset any previous upload while the new one is in flight.
    setProofUrl('')
    setProofPreview(URL.createObjectURL(file))
    setProofUploading(true)

    try {
      const url = await uploadPaymentProof(store.slug, file)
      setProofUrl(url)
    } catch (error) {
      setProofError(
        error instanceof Error ? error.message : 'Failed to upload payment proof. Please try again.',
      )
      setProofPreview('')
    } finally {
      setProofUploading(false)
    }
  }

  const handleRemoveProof = () => {
    setProofUrl('')
    setProofPreview('')
    setProofError('')
    if (proofInputRef.current) {
      proofInputRef.current.value = ''
    }
  }

  const handleChange = (field: keyof CheckoutFormData, value: string) => {
    setSelectedAddressIndex(null)
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSubmitError('')

    let shippingAddress: ShippingAddress
    if (fulfillmentMode === 'pickup') {
      const result = pickupCheckoutSchema.safeParse(form)
      if (!result.success) {
        const fieldErrors: FormErrors = {}
        result.error.errors.forEach((err) => {
          const field = err.path[0] as keyof CheckoutFormData
          if (!fieldErrors[field]) fieldErrors[field] = err.message
        })
        setErrors(fieldErrors)
        return
      }
      shippingAddress = {
        name: result.data.name,
        phone_number: result.data.phone_number,
        address: '',
        city: '',
        district: '',
        state: '',
        postcode: '',
      }
    } else if (fulfillmentMode === 'local_delivery') {
      const result = localDeliveryCheckoutSchema.safeParse({
        name: form.name,
        phone_number: form.phone_number,
        whatsapp_number: whatsappNumber || form.phone_number,
        landmark,
        lat: pinLat ?? undefined,
        lng: pinLng ?? undefined,
      })
      if (!result.success) {
        setSubmitError(result.error.errors[0]?.message ?? 'Enter delivery details.')
        return
      }
      shippingAddress = {
        name: result.data.name,
        phone_number: result.data.phone_number,
        whatsapp_number: result.data.whatsapp_number,
        landmark: result.data.landmark,
        lat: result.data.lat,
        lng: result.data.lng,
        address: result.data.landmark,
        city: '',
        district: '',
        state: '',
        postcode: '',
      }
      if (outsideRadius) {
        setSubmitError('This location is outside the delivery area.')
        return
      }
    } else {
      const result = checkoutSchema.safeParse(form)
      if (!result.success) {
        const fieldErrors: FormErrors = {}
        result.error.errors.forEach((err) => {
          const field = err.path[0] as keyof CheckoutFormData
          if (!fieldErrors[field]) fieldErrors[field] = err.message
        })
        setErrors(fieldErrors)
        return
      }
      shippingAddress = result.data
    }

    if (!paymentMethod) {
      setSubmitError('Please select a payment method.')
      return
    }

    if (isUpi) {
      if (proofUploading) {
        setSubmitError('Please wait for the payment proof to finish uploading.')
        return
      }
      if (!proofUrl) {
        setProofError('Please upload your UPI payment screenshot to continue.')
        setSubmitError('Payment proof is required for UPI orders.')
        return
      }
    }

    if (!framesReady) {
      setFrameError('Add every required photo before placing the order.')
      setSubmitError('Photos are required for this order.')
      return
    }

    setLoading(true)
    setProcessingLabel('Creating order…')
    try {
      if (previewMode) {
        finishWithSuccess({ orderNumber: 'DEMO-001' })
        return
      }

      const orderItems = []
      for (const item of items) {
        const needed = requiredFramePhotos(item)
        const key = frameLineKey(item)
        let customerPhotoUrls: string[] | undefined
        let customerNote: string | undefined
        if (needed > 0 && !previewMode) {
          setProcessingLabel('Uploading photos…')
          const photos = framePhotos[key] ?? []
          if (photos.length !== needed) {
            throw new Error('Add every required photo before placing the order.')
          }
          customerPhotoUrls = []
          for (const photo of photos) {
            customerPhotoUrls.push(await uploadCustomerPhoto(store.slug, photo.file))
          }
          const note = (frameNotes[key] ?? '').trim()
          if (note) customerNote = note
        }
        orderItems.push({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          customerPhotoUrls,
          customerNote,
        })
      }

      const response = await createCartOrder(store.slug, {
        items: orderItems,
        shippingAddress,
        paymentMethod,
        fulfillmentType: extraFulfillment ? fulfillmentMode : undefined,
        paymentProofUrl: isUpi ? proofUrl : undefined,
        conversationId: readChatConversationId(),
      })

      if (isRazorpay) {
        // Razorpay continues asynchronously via the checkout modal callbacks.
        await startRazorpayCheckout(response)
        return
      }

      finishWithSuccess({
        orderId: response.orderId,
        orderNumber: response.orderNumber ?? response.orderId,
        checkoutToken: response.checkoutToken,
      })
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Failed to place your order. Please try again.',
      )
      setLoading(false)
      setProcessingLabel('')
    }
  }

  const finishWithSuccess = (order: {
    orderId?: string
    orderNumber: string
    checkoutToken?: string
  }) => {
    if (order.orderId && order.checkoutToken) {
      saveOrderSuccessSession(store.slug, {
        orderId: order.orderId,
        checkoutToken: order.checkoutToken,
        orderNumber: order.orderNumber,
      })
    }
    setRedirecting(true)
    onOrderPlaced?.()
    router.push(getHref(`/order/success?orderNumber=${encodeURIComponent(order.orderNumber)}`))
  }

  const startRazorpayCheckout = async (order: OrderCreateResponse) => {
    if (!order.razorpay || !order.checkoutToken) {
      // The backend returns `data.razorpay` + `data.checkout_token` only when the
      // store has Razorpay configured. If they're missing, the order was still
      // created (pending) but the payment session could not be generated.
  
      throw new Error(
        'Online payment could not be started for this store. Your order is saved as pending — please choose another payment method or contact the store.',
      )
    }

    const Razorpay = await loadRazorpayScript()

    const rzp = new Razorpay({
      key: order.razorpay.keyId,
      amount: order.razorpay.amount,
      currency: order.razorpay.currency,
      order_id: order.razorpay.orderId,
      name: store.name,
      description: order.orderNumber ? `Order ${order.orderNumber}` : 'Order payment',
      image: store.logoUrl,
      prefill: { name: form.name, contact: form.phone_number },
      theme: { color: getRazorpayThemeColor(store.themeConfig) },
      handler: (response) => {
        void confirmRazorpayPayment(order, response)
      },
      modal: {
        ondismiss: () => {
          setLoading(false)
          setProcessingLabel('')
          setSubmitError(
            'Payment was not completed. Your order is saved as pending — you can place the order again to retry payment.',
          )
        },
      },
    })

    rzp.on('payment.failed', () => {
      setLoading(false)
      setProcessingLabel('')
      setSubmitError('Payment failed. Your order is pending — please try again.')
    })

    setProcessingLabel('Waiting for payment…')
    rzp.open()
  }

  const confirmRazorpayPayment = async (
    order: OrderCreateResponse,
    response: RazorpayHandlerResponse,
  ) => {
    setLoading(true)
    setProcessingLabel('Confirming payment…')
    try {
      const result = await verifyRazorpayPayment(store.slug, order.orderId, {
        checkoutToken: order.checkoutToken ?? '',
        razorpayOrderId: response.razorpay_order_id,
        razorpayPaymentId: response.razorpay_payment_id,
        razorpaySignature: response.razorpay_signature,
      })

      if (!result.success) {
        throw new Error('We could not confirm your payment. Please contact support.')
      }

      finishWithSuccess({
        orderId: order.orderId,
        orderNumber: order.orderNumber ?? order.orderId,
        checkoutToken: order.checkoutToken,
      })
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'We could not confirm your payment. Please contact support.',
      )
      setLoading(false)
      setProcessingLabel('')
    }
  }

  const checkoutTotals = useCheckoutTotals()
  const showInlineOrderSummary =
    layout !== 'boutique' && layout !== 'modern' ? true : !checkoutTotals
  const themeStyle = getThemeStyle(store.themeConfig)
  const themeSurface = getThemeSurface(store.themeConfig)
  const themeTemplate = getTemplateId(store.themeConfig)

  return (
    <>
    <div className={shellClass}>
      {layout === 'modern' ? (
        <p className="checkout-step-label mb-3">
          Step {step === 'phone' ? '1' : '2'} — {step === 'phone' ? 'Verify phone' : 'Delivery & pay'}
        </p>
      ) : null}
    <div className="checkout-panel space-y-8" ref={checkoutPanelRef}>
      {showInlineOrderSummary ? (
      <div className={orderSummaryClass}>
        {items.map((item) => (
          <div
            key={item.variantId ? `${item.productId}:${item.variantId}` : item.productId}
            className="flex gap-4 border-b border-store-border pb-3 last:border-0 last:pb-0"
          >
            {item.imageUrl ? (
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-store-subtle">
                <Image src={item.imageUrl} alt={item.name} fill className="object-contain" sizes="64px" />
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-store-text">{item.name}</p>
              {item.variantName ? <p className="text-sm text-store-muted">{item.variantName}</p> : null}
              <p className="mt-1 text-sm text-store-muted">
                Qty {item.quantity} · {formatPrice(item.price * item.quantity)}
              </p>
            </div>
          </div>
        ))}
        <div className="border-t border-store-border pt-3">
          {showDeliveryFee ? (
            <>
              <div className="flex items-center justify-between text-sm text-store-muted">
                <span>Items</span>
                <span>{formatPrice(itemsTotal)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-sm text-store-muted">
                <span>Delivery fee</span>
                <span>{deliveryFee > 0 ? formatPrice(deliveryFee) : 'Free delivery'}</span>
              </div>
            </>
          ) : null}
          <div className={`flex items-center justify-between font-bold text-store-text ${showDeliveryFee ? 'mt-2' : ''}`}>
            <span>Total</span>
            <span className="text-store-primary">{formatPrice(totalPrice)}</span>
          </div>
        </div>
      </div>
      ) : null}

      {step === 'phone' ? (
        <form onSubmit={handlePhoneCheck} className="w-full space-y-4">
          <div>
            <h2 className="text-lg font-bold text-store-text">Enter your phone number</h2>
            <p className="mt-1 text-sm text-store-muted">
              We&apos;ll check for saved delivery addresses on your account.
            </p>
          </div>

          <div className="w-full">
            <label htmlFor="phone-check" className="block text-sm font-medium text-store-text">
              Phone Number
            </label>
            <input
              id="phone-check"
              type="tel"
              inputMode="numeric"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className={`mt-1 w-full rounded-lg border px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-store-primary/20 ${inputBaseClass} ${
                phoneError ? 'border-red-400' : 'focus:border-store-primary'
              }`}
              placeholder="10-digit mobile number"
            />
            {phoneError && <p className="mt-1 text-xs text-red-500">{phoneError}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full ${buttonRound} bg-store-primary py-3 text-sm font-semibold text-white hover:bg-store-primary-hover disabled:opacity-60`}
          >
            {loading ? 'Checking...' : 'Continue'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="w-full space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-store-text">
                {fulfillmentMode === 'pickup' ? 'Pickup details' : 'Delivery details'}
              </h2>
              <p className="mt-1 text-sm text-store-muted">Phone: {form.phone_number}</p>
            </div>
            <button
              type="button"
              onClick={() => setStep('phone')}
              className="text-sm font-medium text-store-primary hover:underline"
            >
              Change
            </button>
          </div>

          {extraFulfillment ? (
            <div className={`grid gap-2 ${store.pickupEnabled ? 'sm:grid-cols-2' : ''}`}>
              <button
                type="button"
                onClick={() => setFulfillmentMode(deliveryMode)}
                className={`rounded-xl border px-3 py-2 text-sm font-semibold ${
                  fulfillmentMode === deliveryMode
                    ? 'border-store-primary bg-store-primary text-white'
                    : 'border-store-border text-store-text'
                }`}
              >
                Delivery
              </button>
              {store.pickupEnabled ? (
                <button
                  type="button"
                  onClick={() => setFulfillmentMode('pickup')}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold ${
                    fulfillmentMode === 'pickup'
                      ? 'border-store-primary bg-store-primary text-white'
                      : 'border-store-border text-store-text'
                  }`}
                >
                  Pickup
                </button>
              ) : null}
            </div>
          ) : null}

          {fulfillmentMode === 'courier' && savedAddresses.length > 0 ? (
            <button
              type="button"
              onClick={() => setAddressModalOpen(true)}
              className="flex w-full items-center justify-between rounded-xl border border-store-border bg-store-bg px-4 py-3 text-left text-sm transition hover:border-store-primary"
            >
              {selectedAddressIndex !== null && savedAddresses[selectedAddressIndex] ? (
                <span className="min-w-0">
                  <span className="font-semibold text-store-text">
                    {savedAddresses[selectedAddressIndex].name || 'Saved address'}
                  </span>
                  <span className="mt-0.5 block truncate text-store-muted">
                    {summariseAddress(savedAddresses[selectedAddressIndex])}
                  </span>
                </span>
              ) : (
                <span className="font-medium text-store-primary">Choose a saved address</span>
              )}
              <span className="ml-3 shrink-0 text-sm font-medium text-store-primary">Change</span>
            </button>
          ) : null}

          <div className="space-y-4">
            <CheckoutField
              id="name"
              label="Full Name"
              value={form.name}
              error={errors.name}
              onChange={(v) => handleChange('name', v)}
            />
            <CheckoutField
              id="phone_number"
              label="Phone Number"
              value={form.phone_number}
              error={errors.phone_number}
              onChange={(v) => handleChange('phone_number', v.replace(/\D/g, '').slice(0, 10))}
              inputMode="numeric"
            />
            {fulfillmentMode === 'courier' ? (
              <>
                <CheckoutField
                  id="address"
                  label="Address"
                  value={form.address}
                  error={errors.address}
                  onChange={(v) => handleChange('address', v)}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <CheckoutField
                    id="city"
                    label="City"
                    value={form.city}
                    error={errors.city}
                    onChange={(v) => handleChange('city', v)}
                  />
                  <CheckoutField
                    id="district"
                    label="District"
                    value={form.district}
                    error={errors.district}
                    onChange={(v) => handleChange('district', v)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <CheckoutField
                    id="state"
                    label="State"
                    value={form.state}
                    error={errors.state}
                    onChange={(v) => handleChange('state', v)}
                  />
                  <CheckoutField
                    id="postcode"
                    label="Postcode"
                    value={form.postcode}
                    error={errors.postcode}
                    onChange={(v) => handleChange('postcode', v.replace(/\D/g, '').slice(0, 6))}
                    inputMode="numeric"
                  />
                </div>
              </>
            ) : null}

            {fulfillmentMode === 'local_delivery' ? (
              <>
                <CheckoutField
                  id="whatsapp_number"
                  label="WhatsApp number"
                  value={whatsappNumber || form.phone_number}
                  onChange={(v) => setWhatsappNumber(v.replace(/\D/g, '').slice(0, 10))}
                  inputMode="numeric"
                />
                <CheckoutField
                  id="landmark"
                  label="Landmark near house"
                  value={landmark}
                  onChange={setLandmark}
                />
                <MapPinPicker
                  lat={pinLat}
                  lng={pinLng}
                  areaLat={store.storeLat ?? null}
                  areaLng={store.storeLng ?? null}
                  radiusKm={store.localDeliveryRadiusKm ?? null}
                  onChange={(lat, lng) => {
                    setPinLat(lat)
                    setPinLng(lng)
                  }}
                />
                {distanceKm != null ? (
                  <p className={`text-sm ${outsideRadius ? 'font-medium text-red-600' : 'text-store-muted'}`}>
                    {distanceKm.toFixed(1)} km from the shop
                    {outsideRadius ? '. This location is outside the delivery area.' : ''}
                  </p>
                ) : null}
              </>
            ) : null}
          </div>

          {items.some((item) => requiredFramePhotos(item) > 0) ? (
            <div className="space-y-4">
              <p className="text-sm font-semibold text-store-text">Photos for your frame</p>
              {items.map((item) => {
                const needed = requiredFramePhotos(item)
                if (needed <= 0) return null
                const key = frameLineKey(item)
                const photos = framePhotos[key] ?? []
                return (
                  <div key={key} className="space-y-3 rounded-xl border border-store-border bg-store-bg p-4">
                    <p className="text-sm font-medium text-store-text">
                      {item.name}
                      {item.variantName ? ` — ${item.variantName}` : ''} · {needed} photo
                      {needed === 1 ? '' : 's'}
                    </p>
                    <FramePhotoTiles
                      needed={needed}
                      photos={photos}
                      onAdd={(files) => {
                        const room = Math.max(0, needed - (framePhotos[key] ?? []).length)
                        const { kept, error } = takePrintPhotos(files, room)
                        if (error) setFrameError(error)
                        else if (kept.length > 0) setFrameError('')
                        if (kept.length === 0) return
                        setFramePhotos((prev) => {
                          const current = prev[key] ?? []
                          const space = Math.max(0, needed - current.length)
                          const accepted = kept.slice(0, space)
                          for (const extra of kept.slice(space)) URL.revokeObjectURL(extra.previewUrl)
                          return { ...prev, [key]: [...current, ...accepted] }
                        })
                      }}
                      onRemove={(index) => {
                        setFramePhotos((prev) => {
                          const current = prev[key] ?? []
                          const removed = current[index]
                          if (removed) URL.revokeObjectURL(removed.previewUrl)
                          return { ...prev, [key]: current.filter((_, photoIndex) => photoIndex !== index) }
                        })
                      }}
                    />
                    <label className="block text-sm text-store-text">
                      Note for this frame
                      <textarea
                        value={frameNotes[key] ?? ''}
                        maxLength={500}
                        rows={3}
                        placeholder="Optional. For example: the photo is dark, please edit it before framing."
                        className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm ${inputBaseClass}`}
                        onChange={(event) => {
                          setFrameNotes((prev) => ({ ...prev, [key]: event.target.value }))
                        }}
                      />
                    </label>
                  </div>
                )
              })}
              {frameError ? <p className="text-xs text-red-500">{frameError}</p> : null}
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-sm font-semibold text-store-text">Payment method</p>
            <div className="space-y-2">
              {paymentOptions.map((option) => {
                const isSelected = paymentMethod === option.key
                return (
                  <label
                    key={option.key}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                      isSelected
                        ? 'border-store-primary bg-store-primary-soft'
                        : 'border-store-border bg-store-bg hover:border-store-primary'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={option.key}
                      checked={isSelected}
                      onChange={() => setPaymentMethod(option.key)}
                      className="h-4 w-4 accent-store-primary"
                    />
                    <span className="font-medium text-store-text">{option.label}</span>
                  </label>
                )
              })}
            </div>
          </div>

          {isRazorpay ? (
            <p className="rounded-xl border border-store-primary/30 bg-store-primary-soft px-4 py-3 text-xs text-store-muted">
              You&apos;ll complete a secure payment of {formatPrice(totalPrice)} via Razorpay after
              placing the order. Your order is confirmed only once payment succeeds.
            </p>
          ) : null}

          {isUpi ? (
            <div className="space-y-3 rounded-xl border border-store-primary/30 bg-store-primary-soft p-4">
              <div>
                <p className="text-sm font-semibold text-store-text">Pay via UPI</p>
                <p className="mt-1 text-xs text-store-muted">
                  Send{' '}
                  <span className="font-semibold text-store-primary">{formatPrice(totalPrice)}</span>{' '}
                  to the UPI ID below. Pay in an app or scan the QR, then upload a screenshot.
                </p>
              </div>

              {upiDetails?.vpa || upiDetails?.qrImageUrl ? (
                <div className="flex items-center gap-4 rounded-lg border border-store-border bg-store-bg p-3">
                  {upiDetails?.qrImageUrl ? (
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-md bg-store-subtle">
                      <Image
                        src={upiDetails.qrImageUrl}
                        alt="UPI QR code"
                        fill
                        className="object-contain"
                        sizes="96px"
                      />
                    </div>
                  ) : null}
                  <div className="min-w-0 text-sm">
                    {upiDetails?.displayName ? (
                      <p className="font-semibold text-store-text">{upiDetails.displayName}</p>
                    ) : null}
                    {upiDetails?.vpa ? (
                      <p className="mt-0.5 break-all font-mono text-store-text">{upiDetails.vpa}</p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <UpiAppPills apps={upiAppLinks} pillRound={buttonRound} />

              <div>
                <label className="block text-sm font-medium text-store-text">
                  Upload payment screenshot <span className="text-red-500">*</span>
                </label>

                {proofPreview ? (
                  <div className="mt-2 flex items-start gap-3">
                    <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg border border-store-border bg-store-bg">
                      {/* Local object URL / remote URL preview — plain img avoids next/image host config. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={proofPreview}
                        alt="Payment proof preview"
                        className="h-full w-full object-cover"
                      />
                      {proofUploading ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-store-bg/70">
                          <span className="text-xs font-medium text-store-text">Uploading…</span>
                        </div>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-2 text-sm">
                      {proofUrl && !proofUploading ? (
                        <span className="inline-flex items-center gap-1 font-medium text-store-primary">
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                          Uploaded
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={handleRemoveProof}
                        disabled={proofUploading}
                        className="text-left font-medium text-store-muted hover:text-red-500 disabled:opacity-50"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => proofInputRef.current?.click()}
                        disabled={proofUploading}
                        className="text-left font-medium text-store-primary hover:underline disabled:opacity-50"
                      >
                        Replace image
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => proofInputRef.current?.click()}
                    disabled={proofUploading}
                    className="mt-2 flex w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-store-border bg-store-bg px-4 py-6 text-sm text-store-muted transition hover:border-store-primary hover:text-store-primary disabled:opacity-60"
                  >
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5V18a2 2 0 002 2h14a2 2 0 002-2v-1.5M16 8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    <span className="font-medium">{proofUploading ? 'Uploading…' : 'Tap to upload screenshot'}</span>
                    <span className="text-xs text-store-muted">PNG, JPG or WebP · up to 5MB</span>
                  </button>
                )}

                <input
                  ref={proofInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleProofChange}
                />

                {proofError ? <p className="mt-2 text-xs text-red-500">{proofError}</p> : null}
              </div>
            </div>
          ) : null}

          {submitError && (
            <p className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-500">{submitError}</p>
          )}

          <button
            type="submit"
            disabled={loading || proofUploading || !framesReady || outsideRadius}
            className={`w-full ${buttonRound} bg-store-primary py-3.5 text-sm font-semibold text-white hover:bg-store-primary-hover disabled:opacity-60`}
          >
            {loading
              ? processingLabel || 'Placing Order...'
              : proofUploading
                ? 'Uploading proof...'
                : isRazorpay
                  ? 'Pay & Place Order'
                  : 'Place Order'}
          </button>
        </form>
      )}
    </div>
    </div>

    {portalReady && addressModalOpen
      ? createPortal(
          <div
            className="store-theme"
            data-surface={themeSurface}
            data-template={themeTemplate}
            style={themeStyle}
          >
            <div
              className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Choose delivery address"
              onClick={() => setAddressModalOpen(false)}
            >
            <div
              className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-2xl bg-store-bg shadow-xl sm:rounded-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-store-border px-5 py-4">
                <div>
                  <h3 className="text-lg font-bold text-store-text">Choose delivery address</h3>
                  <p className="mt-0.5 text-sm text-store-muted">
                    Select a saved address or add a new one.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(false)}
                  aria-label="Close"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-store-muted transition hover:bg-store-subtle hover:text-store-text"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto px-5 py-4">
                {savedAddresses.map((address, index) => {
                  const isSelected = selectedAddressIndex === index
                  return (
                    <button
                      key={`${address.address}-${index}`}
                      type="button"
                      onClick={() => handleSelectSavedAddress(index)}
                      className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition ${
                        isSelected
                          ? 'border-store-primary bg-store-primary-soft'
                          : 'border-store-border bg-store-bg hover:border-store-primary'
                      }`}
                    >
                      <span className="font-semibold text-store-text">{address.name || 'Saved address'}</span>
                      <span className="mt-0.5 block text-store-muted">{summariseAddress(address)}</span>
                      {address.phone_number ? (
                        <span className="mt-0.5 block text-xs text-store-muted">{address.phone_number}</span>
                      ) : null}
                    </button>
                  )
                })}
              </div>

              <div className="border-t border-store-border px-5 py-4">
                <button
                  type="button"
                  onClick={handleUseNewAddress}
                  className="w-full rounded-full border border-dashed border-store-primary px-4 py-3 text-sm font-semibold text-store-primary transition hover:bg-store-primary-soft"
                >
                  + Enter a new address
                </button>
              </div>
            </div>
          </div>
          </div>,
          document.body,
        )
      : null}
    </>
  )
}

type CheckoutFieldProps = {
  id: string
  label: string
  value: string
  error?: string
  onChange: (value: string) => void
  inputMode?: 'text' | 'numeric'
}

function CheckoutField({ id, label, value, error, onChange, inputMode = 'text' }: CheckoutFieldProps) {
  return (
    <div className="w-full">
      <label htmlFor={id} className="block text-sm font-medium text-store-text">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`mt-1 w-full rounded-lg border px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-store-primary/20 bg-store-bg text-store-text border-store-border placeholder:text-store-muted ${
          error ? 'border-red-400' : 'focus:border-store-primary'
        }`}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
