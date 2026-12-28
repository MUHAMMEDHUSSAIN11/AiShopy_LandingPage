export interface ShippingAddress {
  name: string
  phone_number: string
  address: string
  city: string
  district: string
  state: string
  postcode: string
  whatsapp_number?: string
  landmark?: string
  lat?: number
  lng?: number
}

export interface CustomerByPhoneResponse {
  exists: boolean
  name?: string
  addresses: ShippingAddress[]
}

export interface CartOrderItem {
  productId: string
  variantId?: string
  quantity: number
  customerPhotoUrls?: string[]
  customerNote?: string
}

export interface OrderCreateRequest {
  storeSlug: string
  items: CartOrderItem[]
  shippingAddress: ShippingAddress
  paymentMethod: string
}

export interface OrderRazorpayDetails {
  keyId: string
  orderId: string
  amount: number
  currency: string
}

export interface OrderCreateResponse {
  success: boolean
  orderId: string
  orderNumber?: string
  checkoutToken?: string
  razorpay?: OrderRazorpayDetails
}

export interface RazorpayVerifyResult {
  success: boolean
  paymentStatus?: string
  orderStatus?: string
  orderNumber?: string
}

export interface PublicOrderItem {
  id: number
  quantity: number
  unit_price: number
  total_price: number
  product_name: string
  variant_name: string | null
  customer_note: string | null
}

export interface PublicOrderDetails {
  order_id: number
  order_number: string
  order_status: string
  payment_status: string
  payment_method: string | null
  fulfillment_type: string | null
  table_number: string | null
  promised_by: string | null
  tracking_number: string | null
  whatsapp_confirm_sent?: boolean
  customer_name: string | null
  customer_phone: string | null
  currency: string
  subtotal: number
  discount_amount: number
  shipping_fee: number
  tax_amount: number
  total: number
  items: PublicOrderItem[]
}
