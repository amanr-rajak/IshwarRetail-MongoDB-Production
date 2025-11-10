import { prisma } from '@/lib/prisma'
import type { 
  DiscountCalculationResult, 
  CartItem
} from '@/types/discount'

interface AppliedDiscount {
  id: string
  name: string
  type: string
  discountAmount: number
}

interface FreeItem {
  itemId: string
  quantity: number
  value?: number
}

interface DiscountRecord {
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
}

export class DiscountEngine {
  
  /**
   * Calculate best discount for given cart items
   */
  static async calculateBestDiscount(
    cartItems: CartItem[],
    customerId?: string,
    storeId?: string,
    couponCode?: string
  ): Promise<DiscountCalculationResult> {
    
    const result: DiscountCalculationResult = {
      discountAmount: 0,
      finalAmount: 0,
      appliedDiscounts: [],
      freeItems: []
    }

    // Calculate original total
    const originalAmount = cartItems.reduce((total, item) => 
      total + (item.quantity * item.unitPrice), 0
    )

    // Get all applicable discounts
    const applicableDiscounts = await this.getApplicableDiscounts(
      cartItems, customerId, storeId, couponCode
    )

    // Sort by priority (higher priority first)
    applicableDiscounts.sort((a, b) => (b.priority || 0) - (a.priority || 0))

    let bestDiscount = 0
    const bestDiscountDetails: AppliedDiscount[] = []
    const bestFreeItems: FreeItem[] = []

    // Try each discount combination
    for (const discount of applicableDiscounts) {
      const discountResult = await this.applyDiscount(discount, cartItems, customerId)
      
      if (discountResult.discountAmount > bestDiscount) {
        bestDiscount = discountResult.discountAmount
        bestDiscountDetails = [{
          id: discount.id,
          name: discount.name,
          type: discount.type,
          discountAmount: discountResult.discountAmount
        }]
        bestFreeItems = discountResult.freeItems || []
      }
    }

    result.discountAmount = bestDiscount
    result.finalAmount = originalAmount - bestDiscount
    result.appliedDiscounts = bestDiscountDetails
    result.freeItems = bestFreeItems

    return result
  }

  /**
   * Get all applicable discounts for the cart
   */
  private static async getApplicableDiscounts(
    cartItems: CartItem[],
    customerId?: string,
    storeId?: string,
    couponCode?: string
  ) {
    const now = new Date()
    
    // Base query for active discounts
    let discounts = await prisma.discount.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        endDate: { gte: now },
        OR: [
          { maxUsageCount: null },
          { maxUsageCount: { gt: prisma.discount.fields.currentUsage } }
        ]
      }
    })

    // Filter by coupon code if provided
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: couponCode },
        include: { discount: true }
      })

      if (coupon && coupon.isActive && coupon.expiryDate > now) {
        // Check if coupon is still usable
        if (coupon.isOneTimeUse && coupon.currentUsage >= coupon.maxUsage) {
          return [] // Coupon already used
        }

        if (coupon.generatedFor && coupon.generatedFor !== customerId) {
          return [] // Personal coupon for different customer
        }

        discounts = [coupon.discount].filter(Boolean)
      } else {
        return [] // Invalid coupon
      }
    }

    // Filter by store applicability
    if (storeId) {
      discounts = discounts.filter(discount => {
        if (!discount.applicableToStores) return true
        const storeIds = discount.applicableToStores as string[]
        return storeIds.includes(storeId)
      })
    }

    // Filter by item/category applicability
    const itemIds = cartItems.map(item => item.itemId)
    const categoryIds = cartItems.map(item => item.categoryId).filter(Boolean)

    discounts = discounts.filter(discount => {
      // If no specific items/categories, applies to all
      if (!discount.applicableToItems && !discount.applicableToCategories) {
        return true
      }

      // Check item applicability
      if (discount.applicableToItems) {
        const applicableItems = discount.applicableToItems as string[]
        if (applicableItems.some(id => itemIds.includes(id))) {
          return true
        }
      }

      // Check category applicability
      if (discount.applicableToCategories) {
        const applicableCategories = discount.applicableToCategories as string[]
        if (applicableCategories.some(id => categoryIds.includes(id))) {
          return true
        }
      }

      return false
    })

    return discounts
  }

  /**
   * Apply a specific discount to the cart
   */
  private static async applyDiscount(
    discount: any,
    cartItems: CartItem[],
    customerId?: string
  ): Promise<{ discountAmount: number; freeItems?: any[] }> {
    
    const originalAmount = cartItems.reduce((total, item) => 
      total + (item.quantity * item.unitPrice), 0
    )

    // Check minimum order amount
    if (discount.minOrderAmount && originalAmount < discount.minOrderAmount) {
      return { discountAmount: 0 }
    }

    // Check usage per customer limit
    if (customerId && discount.usagePerCustomer) {
      const customerUsage = await prisma.discountUsage.count({
        where: {
          discountId: discount.id,
          customerId: customerId
        }
      })

      if (customerUsage >= discount.usagePerCustomer) {
        return { discountAmount: 0 }
      }
    }

    let discountAmount = 0
    let freeItems: any[] = []

    switch (discount.type) {
      case 'PERCENTAGE':
        discountAmount = (originalAmount * (discount.percentageOff || 0)) / 100
        break

      case 'FIXED_AMOUNT':
        discountAmount = Math.min(discount.fixedAmountOff || 0, originalAmount)
        break

      case 'BUY_X_GET_Y':
        const buyXGetYResult = this.calculateBuyXGetY(discount, cartItems)
        discountAmount = buyXGetYResult.discountAmount
        freeItems = buyXGetYResult.freeItems
        break

      case 'BULK_QUANTITY':
        discountAmount = this.calculateBulkDiscount(discount, cartItems, originalAmount)
        break

      default:
        discountAmount = 0
    }

    // Apply maximum discount limit
    if (discount.maxDiscount) {
      discountAmount = Math.min(discountAmount, discount.maxDiscount)
    }

    return { discountAmount, freeItems }
  }

  /**
   * Calculate Buy X Get Y discount (10+1 offers)
   */
  private static calculateBuyXGetY(discount: any, cartItems: CartItem[]) {
    if (!discount.buyQuantity || !discount.getQuantity) {
      return { discountAmount: 0, freeItems: [] }
    }

    let totalDiscountAmount = 0
    let freeItems: any[] = []

    // Apply to applicable items only
    const applicableItems = this.getApplicableItems(discount, cartItems)

    for (const item of applicableItems) {
      const setsOffers = Math.floor(item.quantity / discount.buyQuantity)
      const freeQuantity = setsOffers * discount.getQuantity

      if (freeQuantity > 0) {
        const freeValue = freeQuantity * item.unitPrice
        totalDiscountAmount += freeValue

        freeItems.push({
          itemId: item.itemId,
          quantity: freeQuantity,
          value: freeValue
        })
      }
    }

    return { discountAmount: totalDiscountAmount, freeItems }
  }

  /**
   * Calculate bulk quantity discount
   */
  private static calculateBulkDiscount(discount: any, cartItems: CartItem[], originalAmount: number) {
    if (!discount.buyQuantity || !discount.percentageOff) {
      return 0
    }

    const totalQuantity = cartItems.reduce((total, item) => total + item.quantity, 0)
    
    if (totalQuantity >= discount.buyQuantity) {
      return (originalAmount * discount.percentageOff) / 100
    }

    return 0
  }

  /**
   * Get items applicable for the discount
   */
  private static getApplicableItems(discount: any, cartItems: CartItem[]) {
    if (!discount.applicableToItems && !discount.applicableToCategories) {
      return cartItems
    }

    return cartItems.filter(item => {
      if (discount.applicableToItems) {
        const applicableItems = discount.applicableToItems as string[]
        if (applicableItems.includes(item.itemId)) return true
      }

      if (discount.applicableToCategories && item.categoryId) {
        const applicableCategories = discount.applicableToCategories as string[]
        if (applicableCategories.includes(item.categoryId)) return true
      }

      return false
    })
  }

  /**
   * Record discount usage
   */
  static async recordDiscountUsage(
    discountId: string,
    saleId: string,
    customerId: string | null,
    storeId: string | null,
    discountAmount: number,
    originalAmount: number,
    channel: string = 'POS'
  ) {
    await prisma.discountUsage.create({
      data: {
        discountId,
        saleId,
        customerId,
        storeId,
        discountAmount,
        originalAmount,
        finalAmount: originalAmount - discountAmount,
        channel
      }
    })

    // Update discount usage count
    await prisma.discount.update({
      where: { id: discountId },
      data: {
        currentUsage: { increment: 1 }
      }
    })
  }

  /**
   * Record coupon usage
   */
  static async recordCouponUsage(
    couponCode: string,
    saleId: string,
    customerId: string | null,
    storeId: string | null,
    discountAmount: number
  ) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: couponCode }
    })

    if (coupon) {
      await prisma.couponUsage.create({
        data: {
          couponId: coupon.id,
          saleId,
          customerId,
          storeId,
          discountAmount
        }
      })

      // Update coupon usage count
      await prisma.coupon.update({
        where: { id: coupon.id },
        data: {
          currentUsage: { increment: 1 }
        }
      })
    }
  }

  /**
   * Validate coupon code
   */
  static async validateCoupon(couponCode: string, customerId?: string): Promise<{
    valid: boolean
    message?: string
    coupon?: any
  }> {
    const coupon = await prisma.coupon.findUnique({
      where: { code: couponCode },
      include: { discount: true }
    })

    if (!coupon) {
      return { valid: false, message: 'Invalid coupon code' }
    }

    if (!coupon.isActive) {
      return { valid: false, message: 'Coupon is inactive' }
    }

    if (coupon.expiryDate < new Date()) {
      return { valid: false, message: 'Coupon has expired' }
    }

    if (coupon.isOneTimeUse && coupon.currentUsage >= coupon.maxUsage) {
      return { valid: false, message: 'Coupon has already been used' }
    }

    if (coupon.generatedFor && coupon.generatedFor !== customerId) {
      return { valid: false, message: 'This coupon is not valid for your account' }
    }

    return { valid: true, coupon }
  }
}