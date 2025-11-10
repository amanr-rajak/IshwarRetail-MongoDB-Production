export interface DiscountType {
  id: string
  name: string
  description?: string | null
  code?: string | null
  type: string
  percentageOff?: number | null
  fixedAmountOff?: number | null
  buyQuantity?: number | null
  getQuantity?: number | null
  minOrderAmount?: number | null
  maxDiscount?: number | null
  applicableToItems?: unknown
  applicableToCategories?: unknown
  applicableToStores?: unknown
  maxUsageCount?: number | null
  usagePerCustomer?: number | null
  currentUsage: number
  startDate: Date
  endDate: Date
  isActive: boolean
  priority: number
  createdAt: Date
  updatedAt: Date
  createdBy?: string | null
  updatedBy?: string | null
}

export interface CouponType {
  id: string
  code: string
  name: string
  description?: string | null
  discountId: string
  discount: DiscountType
  isOneTimeUse: boolean
  maxUsage: number
  currentUsage: number
  usedBy?: unknown
  expiryDate: Date
  isActive: boolean
  generatedFor?: string | null
  campaignId?: string | null
  createdAt: Date
  updatedAt: Date
  createdBy?: string | null
}

export interface DiscountCalculationResult {
  discountAmount: number
  finalAmount: number
  appliedDiscounts: AppliedDiscount[]
  freeItems: FreeItem[]
}

export interface AppliedDiscount {
  id: string
  name: string
  type: string
  discountAmount: number
}

export interface FreeItem {
  itemId: string
  quantity: number
  value?: number
}

export interface CartItem {
  itemId: string
  quantity: number
  unitPrice: number
  categoryId?: string
}

export interface CouponValidationResult {
  valid: boolean
  message?: string
  coupon?: CouponType
}