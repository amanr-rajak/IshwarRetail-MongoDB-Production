// POS Inventory Management System
// Handles real-time stock checking, reservation, and allocation for POS operations

interface StockItem {
  itemId: string
  storeId: string
  availableQuantity: number
  reservedQuantity: number
  totalQuantity: number
  lastUpdated: Date
}

interface StockReservation {
  id: string
  itemId: string
  storeId: string
  quantity: number
  reservedBy: string // Cart ID or user ID
  reservedAt: Date
  expiresAt: Date
  status: 'ACTIVE' | 'EXPIRED' | 'CONSUMED' | 'CANCELLED'
}

interface StockMovement {
  id: string
  itemId: string
  storeId: string
  type: 'IN' | 'OUT' | 'TRANSFER' | 'ADJUSTMENT' | 'RESERVATION' | 'RELEASE'
  quantity: number
  reference: string // Sale ID, PO ID, etc.
  reason?: string
  createdAt: Date
  createdBy: string
}

class POSInventoryManager {
  private stockCache = new Map<string, StockItem>()
  private reservations = new Map<string, StockReservation>()
  private reservationTimeout = 15 * 60 * 1000 // 15 minutes

  constructor(private storeId: string) {}

  // Check real-time stock availability
  async checkStock(itemId: string): Promise<StockItem | null> {
    const cacheKey = `${this.storeId}-${itemId}`
    
    // Check cache first
    if (this.stockCache.has(cacheKey)) {
      const cached = this.stockCache.get(cacheKey)!
      const cacheAge = Date.now() - cached.lastUpdated.getTime()
      
      // Use cache if less than 30 seconds old
      if (cacheAge < 30000) {
        return cached
      }
    }

    try {
      // Fetch from server
      const response = await fetch(`/api/pos/inventory/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, storeId: this.storeId })
      })

      if (!response.ok) {
        throw new Error('Failed to check stock')
      }

      const stockData = await response.json()
      const stockItem: StockItem = {
        itemId,
        storeId: this.storeId,
        availableQuantity: stockData.availableQuantity,
        reservedQuantity: stockData.reservedQuantity,
        totalQuantity: stockData.totalQuantity,
        lastUpdated: new Date()
      }

      // Update cache
      this.stockCache.set(cacheKey, stockItem)
      
      return stockItem
    } catch (error) {
      console.error('Stock check failed:', error)
      
      // Return cached data if available during offline
      if (this.stockCache.has(cacheKey)) {
        return this.stockCache.get(cacheKey)!
      }
      
      return null
    }
  }

  // Reserve stock for cart items
  async reserveStock(itemId: string, quantity: number, reservedBy: string): Promise<string | null> {
    const stockItem = await this.checkStock(itemId)
    
    if (!stockItem) {
      throw new Error('Unable to check stock availability')
    }

    if (stockItem.availableQuantity < quantity) {
      throw new Error(`Insufficient stock. Available: ${stockItem.availableQuantity}, Requested: ${quantity}`)
    }

    const reservationId = `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const reservation: StockReservation = {
      id: reservationId,
      itemId,
      storeId: this.storeId,
      quantity,
      reservedBy,
      reservedAt: new Date(),
      expiresAt: new Date(Date.now() + this.reservationTimeout),
      status: 'ACTIVE'
    }

    try {
      // Create reservation on server
      const response = await fetch('/api/pos/inventory/reserve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reservation)
      })

      if (!response.ok) {
        throw new Error('Failed to reserve stock')
      }

      // Store locally
      this.reservations.set(reservationId, reservation)

      // Update local cache
      const cacheKey = `${this.storeId}-${itemId}`
      if (this.stockCache.has(cacheKey)) {
        const cached = this.stockCache.get(cacheKey)!
        cached.availableQuantity -= quantity
        cached.reservedQuantity += quantity
        cached.lastUpdated = new Date()
      }

      // Set auto-expiry
      setTimeout(() => {
        this.expireReservation(reservationId)
      }, this.reservationTimeout)

      return reservationId
    } catch (error) {
      console.error('Stock reservation failed:', error)
      
      // For offline mode, create local reservation
      if (!navigator.onLine) {
        this.reservations.set(reservationId, reservation)
        return reservationId
      }
      
      throw error
    }
  }

  // Release reserved stock (when item removed from cart)
  async releaseReservation(reservationId: string): Promise<boolean> {
    const reservation = this.reservations.get(reservationId)
    
    if (!reservation || reservation.status !== 'ACTIVE') {
      return false
    }

    try {
      // Release on server
      const response = await fetch('/api/pos/inventory/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservationId })
      })

      if (!response.ok) {
        console.warn('Failed to release reservation on server')
      }

      // Update local state
      reservation.status = 'CANCELLED'
      
      // Update cache
      const cacheKey = `${this.storeId}-${reservation.itemId}`
      if (this.stockCache.has(cacheKey)) {
        const cached = this.stockCache.get(cacheKey)!
        cached.availableQuantity += reservation.quantity
        cached.reservedQuantity -= reservation.quantity
        cached.lastUpdated = new Date()
      }

      return true
    } catch (error) {
      console.error('Failed to release reservation:', error)
      return false
    }
  }

  // Consume reserved stock (when sale is completed)
  async consumeReservation(reservationId: string, saleId: string): Promise<boolean> {
    const reservation = this.reservations.get(reservationId)
    
    if (!reservation || reservation.status !== 'ACTIVE') {
      throw new Error('Invalid or expired reservation')
    }

    try {
      // Consume on server
      const response = await fetch('/api/pos/inventory/consume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservationId, saleId })
      })

      if (!response.ok) {
        throw new Error('Failed to consume stock reservation')
      }

      // Update local state
      reservation.status = 'CONSUMED'

      // Update cache
      const cacheKey = `${this.storeId}-${reservation.itemId}`
      if (this.stockCache.has(cacheKey)) {
        const cached = this.stockCache.get(cacheKey)!
        cached.reservedQuantity -= reservation.quantity
        cached.totalQuantity -= reservation.quantity
        cached.lastUpdated = new Date()
      }

      return true
    } catch (error) {
      console.error('Failed to consume reservation:', error)
      throw error
    }
  }

  // Auto-expire reservations
  private expireReservation(reservationId: string): void {
    const reservation = this.reservations.get(reservationId)
    
    if (reservation && reservation.status === 'ACTIVE') {
      reservation.status = 'EXPIRED'
      
      // Release stock back to available
      const cacheKey = `${this.storeId}-${reservation.itemId}`
      if (this.stockCache.has(cacheKey)) {
        const cached = this.stockCache.get(cacheKey)!
        cached.availableQuantity += reservation.quantity
        cached.reservedQuantity -= reservation.quantity
        cached.lastUpdated = new Date()
      }

      console.log(`Reservation ${reservationId} expired and stock released`)
    }
  }

  // Get all active reservations for a user/cart
  getActiveReservations(reservedBy: string): StockReservation[] {
    return Array.from(this.reservations.values()).filter(
      r => r.reservedBy === reservedBy && r.status === 'ACTIVE'
    )
  }

  // Bulk stock check for multiple items
  async bulkCheckStock(itemIds: string[]): Promise<Map<string, StockItem | null>> {
    const results = new Map<string, StockItem | null>()
    
    // Check cached items first
    const uncachedIds: string[] = []
    
    for (const itemId of itemIds) {
      const cacheKey = `${this.storeId}-${itemId}`
      if (this.stockCache.has(cacheKey)) {
        const cached = this.stockCache.get(cacheKey)!
        const cacheAge = Date.now() - cached.lastUpdated.getTime()
        
        if (cacheAge < 30000) {
          results.set(itemId, cached)
          continue
        }
      }
      uncachedIds.push(itemId)
    }

    // Fetch uncached items from server
    if (uncachedIds.length > 0) {
      try {
        const response = await fetch('/api/pos/inventory/bulk-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ itemIds: uncachedIds, storeId: this.storeId })
        })

        if (response.ok) {
          const stockData = await response.json()
          
          for (const item of stockData) {
            const stockItem: StockItem = {
              itemId: item.itemId,
              storeId: this.storeId,
              availableQuantity: item.availableQuantity,
              reservedQuantity: item.reservedQuantity,
              totalQuantity: item.totalQuantity,
              lastUpdated: new Date()
            }
            
            results.set(item.itemId, stockItem)
            this.stockCache.set(`${this.storeId}-${item.itemId}`, stockItem)
          }
        }
      } catch (error) {
        console.error('Bulk stock check failed:', error)
        
        // Set null for failed items
        for (const itemId of uncachedIds) {
          if (!results.has(itemId)) {
            results.set(itemId, null)
          }
        }
      }
    }

    return results
  }

  // Clear cache (useful for forced refresh)
  clearCache(): void {
    this.stockCache.clear()
  }

  // Get cache statistics
  getCacheStats(): { items: number; reservations: number } {
    return {
      items: this.stockCache.size,
      reservations: this.reservations.size
    }
  }
}

// Export singleton instance
export const posInventory = new POSInventoryManager(
  typeof window !== 'undefined' && localStorage.getItem('pos_store_id') || 'default-store'
)

// Helper functions for React components
export const useStockCheck = () => {
  const checkStock = async (itemId: string) => {
    return await posInventory.checkStock(itemId)
  }

  const reserveStock = async (itemId: string, quantity: number, cartId: string) => {
    return await posInventory.reserveStock(itemId, quantity, cartId)
  }

  const releaseReservation = async (reservationId: string) => {
    return await posInventory.releaseReservation(reservationId)
  }

  const consumeReservation = async (reservationId: string, saleId: string) => {
    return await posInventory.consumeReservation(reservationId, saleId)
  }

  return {
    checkStock,
    reserveStock,
    releaseReservation,
    consumeReservation,
    getActiveReservations: (cartId: string) => posInventory.getActiveReservations(cartId),
    bulkCheckStock: (itemIds: string[]) => posInventory.bulkCheckStock(itemIds)
  }
}

export type { StockItem, StockReservation, StockMovement }