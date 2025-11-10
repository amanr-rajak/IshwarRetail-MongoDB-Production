import { prisma } from './prisma'
import { posInventory } from './pos-inventory'
import { Decimal } from '@prisma/client/runtime/library'

export interface CartItem {
  id: string
  itemId: string
  sku: string
  name: string
  quantity: number
  unitPrice: number
  discount: number
  discountType: 'percentage' | 'fixed'
  taxRate: number
  lineTotal: number
  reservationId?: string
}

export interface Customer {
  id: string
  name: string
  phone?: string
  email?: string
  loyaltyPoints: number
  loyaltyTier: string
}

export interface PaymentMethod {
  method: 'CASH' | 'CARD' | 'UPI' | 'WALLET' | 'LOYALTY_POINTS'
  amount: number
  reference?: string
  gatewayResponse?: Record<string, unknown>
  cashTendered?: number
  changeGiven?: number
}

export interface TransactionData {
  storeId: string
  customerId?: string
  cartItems: CartItem[]
  paymentMethods: PaymentMethod[]
  subtotal: number
  taxTotal: number
  discountTotal: number
  total: number
  loyaltyPointsEarned: number
  loyaltyPointsRedeemed: number
  notes?: string
  metadata?: Record<string, unknown>
}

export interface TransactionResult {
  success: boolean
  saleId?: string
  saleNumber?: string
  receiptData?: Record<string, unknown>
  error?: string
  validationErrors?: string[]
}

export class POSTransactionEngine {
  constructor() {
    // Use the singleton inventory manager
  }

  /**
   * Process a complete POS transaction
   */
  async processTransaction(
    transactionData: TransactionData,
    userId: string
  ): Promise<TransactionResult> {
    console.log('🛒 Processing POS Transaction:', {
      storeId: transactionData.storeId,
      itemCount: transactionData.cartItems.length,
      total: transactionData.total,
      userId
    })

    // Validate transaction data
    const validationErrors = await this.validateTransaction(transactionData)
    if (validationErrors.length > 0) {
      return {
        success: false,
        validationErrors,
        error: 'Transaction validation failed'
      }
    }

    try {
      // Use database transaction for consistency
      const result = await prisma.$transaction(async (tx) => {
        // 1. Create sale record
        const sale = await tx.sale.create({
          data: {
            saleNumber: await this.generateSaleNumber(transactionData.storeId),
            channel: 'POS',
            storeId: transactionData.storeId,
            customerId: transactionData.customerId,
            userId: userId,
            status: 'CONFIRMED',
            subtotal: new Decimal(transactionData.subtotal),
            taxTotal: new Decimal(transactionData.taxTotal),
            discountTotal: new Decimal(transactionData.discountTotal),
            total: new Decimal(transactionData.total),
            pointsEarned: transactionData.loyaltyPointsEarned,
            pointsRedeemed: transactionData.loyaltyPointsRedeemed,
            paymentStatus: 'PAID',
            notes: transactionData.notes,
            saleDate: new Date()
          }
        })

        // 2. Create sale items
        const saleItems = []
        for (const cartItem of transactionData.cartItems) {
          const saleItem = await tx.saleItem.create({
            data: {
              saleId: sale.id,
              itemId: cartItem.itemId,
              quantity: new Decimal(cartItem.quantity),
              unitPrice: new Decimal(cartItem.unitPrice),
              discountPercent: new Decimal(cartItem.discountType === 'percentage' ? cartItem.discount : 0),
              discountAmount: new Decimal(cartItem.discountType === 'fixed' ? cartItem.discount : 0),
              taxAmount: new Decimal(cartItem.lineTotal * cartItem.taxRate / 100),
              total: new Decimal(cartItem.lineTotal)
            }
          })
          saleItems.push(saleItem)
        }

        // 3. Process payments
        const payments = []
        for (const paymentMethod of transactionData.paymentMethods) {
          const payment = await tx.payment.create({
            data: {
              saleId: sale.id,
              amount: new Decimal(paymentMethod.amount),
              method: paymentMethod.method,
              transactionId: paymentMethod.reference,
              gatewayResponse: paymentMethod.gatewayResponse ? JSON.parse(JSON.stringify(paymentMethod.gatewayResponse)) : undefined,
              cashTendered: paymentMethod.cashTendered ? new Decimal(paymentMethod.cashTendered) : null,
              changeGiven: paymentMethod.changeGiven ? new Decimal(paymentMethod.changeGiven) : null,
              status: 'PAID',
              processedAt: new Date()
            }
          })
          payments.push(payment)
        }

        // 4. Update loyalty points
        if (transactionData.customerId) {
          const pointsChange = transactionData.loyaltyPointsEarned - transactionData.loyaltyPointsRedeemed
          
          if (pointsChange !== 0) {
            await tx.customer.update({
              where: { id: transactionData.customerId },
              data: {
                loyaltyPoints: {
                  increment: pointsChange
                }
              }
            })

            // Create loyalty transaction record
            await tx.loyaltyTransaction.create({
              data: {
                customerId: transactionData.customerId,
                type: pointsChange > 0 ? 'EARNED' : 'REDEEMED',
                points: Math.abs(pointsChange),
                saleId: sale.id,
                description: pointsChange > 0 
                  ? `Points earned from sale ${sale.saleNumber}`
                  : `Points redeemed in sale ${sale.saleNumber}`
              }
            })
          }
        }

        // 5. Consume stock reservations and update inventory
        for (const cartItem of transactionData.cartItems) {
          if (cartItem.reservationId) {
            // Consume the existing reservation
            await posInventory.consumeReservation(
              cartItem.reservationId,
              sale.id
            )
          } else {
            // Direct inventory deduction (for items added without reservation)
            await tx.inventory.updateMany({
              where: {
                storeId: transactionData.storeId,
                itemId: cartItem.itemId,
                batchNo: null
              },
              data: {
                quantity: {
                  decrement: cartItem.quantity
                }
              }
            })

            // Create stock movement record
            await tx.stockMovement.create({
              data: {
                type: 'OUT',
                itemId: cartItem.itemId,
                fromStoreId: transactionData.storeId,
                quantity: new Decimal(cartItem.quantity),
                unitCost: new Decimal(cartItem.unitPrice),
                referenceType: 'SALE',
                referenceId: sale.id,
                reason: `Sale: ${sale.saleNumber}`,
                createdBy: userId
              }
            })
          }
        }

        return {
          sale,
          saleItems,
          payments
        }
      })

      // 6. Generate receipt data
      const receiptData = await this.generateReceiptData(result.sale.id)

      return {
        success: true,
        saleId: result.sale.id,
        saleNumber: result.sale.saleNumber,
        receiptData
      }

    } catch (error) {
      console.error('❌ Transaction processing error:', error)
      
      // Release any reserved stock on failure
      await this.releaseCartReservations(transactionData.cartItems)
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Transaction processing failed'
      }
    }
  }

  /**
   * Validate transaction before processing
   */
  private async validateTransaction(data: TransactionData): Promise<string[]> {
    const errors: string[] = []

    // Basic validation
    if (!data.storeId) {
      errors.push('Store ID is required')
    }

    if (!data.cartItems || data.cartItems.length === 0) {
      errors.push('Cart cannot be empty')
    }

    if (!data.paymentMethods || data.paymentMethods.length === 0) {
      errors.push('At least one payment method is required')
    }

    if (data.total <= 0) {
      errors.push('Total amount must be greater than zero')
    }

    // Validate payment amounts sum up to total
    const paymentTotal = data.paymentMethods.reduce((sum, p) => sum + p.amount, 0)
    if (Math.abs(paymentTotal - data.total) > 0.01) {
      errors.push(`Payment total (${paymentTotal}) doesn't match transaction total (${data.total})`)
    }

    // Validate inventory availability
    for (const item of data.cartItems) {
      if (item.quantity <= 0) {
        errors.push(`Invalid quantity for item ${item.name}`)
      }

      // Check stock availability
      const inventory = await prisma.inventory.findFirst({
        where: {
          itemId: item.itemId,
          storeId: data.storeId,
          batchNo: null
        }
      })
      
      const availableQuantity = inventory ? Number(inventory.quantity) : 0
      if (availableQuantity < item.quantity) {
        errors.push(`Insufficient stock for item ${item.name}. Available: ${availableQuantity}, Required: ${item.quantity}`)
      }
    }

    // Validate customer if provided
    if (data.customerId) {
      const customer = await prisma.customer.findUnique({
        where: { id: data.customerId }
      })
      if (!customer || !customer.isActive) {
        errors.push('Invalid or inactive customer')
      }
    }

    return errors
  }

  /**
   * Generate unique sale number
   */
  private async generateSaleNumber(storeId: string): Promise<string> {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { code: true }
    })

    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
    
    // Get today's sale count for this store
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000)
    
    const saleCount = await prisma.sale.count({
      where: {
        storeId,
        createdAt: {
          gte: startOfDay,
          lt: endOfDay
        }
      }
    })

    const sequence = (saleCount + 1).toString().padStart(4, '0')
    return `${store?.code || 'POS'}-${dateStr}-${sequence}`
  }

  /**
   * Generate receipt data for printing
   */
  private async generateReceiptData(saleId: string) {
    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        store: {
          select: {
            name: true,
            address: true,
            phone: true,
            email: true,
            gstNo: true
          }
        },
        customer: {
          select: {
            name: true,
            phone: true,
            loyaltyPoints: true
          }
        },
        user: {
          select: {
            name: true
          }
        },
        items: {
          include: {
            item: {
              select: {
                name: true,
                sku: true
              }
            }
          }
        },
        payments: true
      }
    })

    if (!sale) {
      throw new Error('Sale not found for receipt generation')
    }

    return {
      sale,
      generatedAt: new Date(),
      receiptNumber: sale.saleNumber,
      qrCode: `POS-${sale.id}`, // For digital receipt lookup
    }
  }

  /**
   * Release all reservations in cart (cleanup on failure)
   */
  private async releaseCartReservations(cartItems: CartItem[]): Promise<void> {
    for (const item of cartItems) {
      if (item.reservationId) {
        try {
          await posInventory.releaseReservation(item.reservationId)
        } catch (error) {
          console.error(`Failed to release reservation ${item.reservationId}:`, error)
        }
      }
    }
  }

  /**
   * Calculate transaction totals from cart items
   */
  static calculateTotals(cartItems: CartItem[]): {
    subtotal: number
    taxTotal: number
    discountTotal: number
    total: number
  } {
    let subtotal = 0
    let taxTotal = 0
    let discountTotal = 0

    cartItems.forEach(item => {
      const itemSubtotal = item.quantity * item.unitPrice
      
      // Calculate discount
      const itemDiscount = item.discountType === 'percentage' 
        ? (itemSubtotal * item.discount / 100)
        : item.discount
      
      // Calculate tax on discounted amount
      const discountedAmount = itemSubtotal - itemDiscount
      const itemTax = discountedAmount * item.taxRate / 100
      
      subtotal += itemSubtotal
      discountTotal += itemDiscount
      taxTotal += itemTax
      
      // Update line total
      item.lineTotal = discountedAmount + itemTax
    })

    const total = subtotal - discountTotal + taxTotal

    return {
      subtotal,
      taxTotal,
      discountTotal,
      total
    }
  }
}

// Export singleton instance
export const transactionEngine = new POSTransactionEngine()