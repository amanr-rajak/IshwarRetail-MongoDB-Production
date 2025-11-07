import { openDB, IDBPDatabase } from 'idb'

const DB_NAME = 'IshwarRetailPOS'
const DB_VERSION = 1

export interface OfflineItem {
  id: string
  sku: string
  name: string
  sellingPrice: number
  barcode?: string
  category?: { name: string }
  brand?: { name: string }
  inventory?: {
    quantity: number
    reservedQty: number
  }
}

export interface OfflineCustomer {
  id: string
  code: string
  name: string
  phone?: string
  email?: string
  loyaltyPoints: number
  loyaltyTier: string
}

export interface OfflineSale {
  localId: string
  saleNumber?: string
  channel: 'POS'
  storeId: string
  customerId?: string
  customer?: OfflineCustomer
  items: Array<{
    itemId: string
    sku: string
    name: string
    quantity: number
    unitPrice: number
    discountPercent: number
    discountAmount: number
    taxAmount: number
    total: number
  }>
  subtotal: number
  taxTotal: number
  discountTotal: number
  total: number
  paymentMethod?: string
  paymentStatus: 'PENDING' | 'PAID'
  notes?: string
  createdAt: string
  synced: boolean
  syncError?: string
}

export interface OfflinePayment {
  localId: string
  saleLocalId: string
  amount: number
  method: 'CASH' | 'CARD' | 'UPI' | 'WALLET'
  cashTendered?: number
  changeGiven?: number
  cardLast4?: string
  cardType?: string
  transactionId?: string
  status: 'PENDING' | 'COMPLETED' | 'FAILED'
  createdAt: string
  synced: boolean
}

class OfflineStorage {
  private db: IDBPDatabase | null = null

  async init(): Promise<void> {
    this.db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Items store
        if (!db.objectStoreNames.contains('items')) {
          const itemsStore = db.createObjectStore('items', { keyPath: 'id' })
          itemsStore.createIndex('sku', 'sku')
          itemsStore.createIndex('barcode', 'barcode')
          itemsStore.createIndex('name', 'name')
        }

        // Customers store
        if (!db.objectStoreNames.contains('customers')) {
          const customersStore = db.createObjectStore('customers', { keyPath: 'id' })
          customersStore.createIndex('phone', 'phone')
          customersStore.createIndex('code', 'code')
        }

        // Offline sales store
        if (!db.objectStoreNames.contains('sales')) {
          const salesStore = db.createObjectStore('sales', { keyPath: 'localId' })
          salesStore.createIndex('synced', 'synced')
          salesStore.createIndex('createdAt', 'createdAt')
        }

        // Offline payments store
        if (!db.objectStoreNames.contains('payments')) {
          const paymentsStore = db.createObjectStore('payments', { keyPath: 'localId' })
          paymentsStore.createIndex('saleLocalId', 'saleLocalId')
          paymentsStore.createIndex('synced', 'synced')
        }

        // Settings/configuration store
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' })
        }
      },
    })
  }

  // Items management
  async syncItems(items: OfflineItem[]): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    
    const tx = this.db.transaction('items', 'readwrite')
    await tx.store.clear()
    
    for (const item of items) {
      await tx.store.put(item)
    }
    
    await tx.done
    console.log(`Synced ${items.length} items to offline storage`)
  }

  async getItems(limit = 1000): Promise<OfflineItem[]> {
    if (!this.db) throw new Error('Database not initialized')
    return this.db.getAll('items', undefined, limit)
  }

  async searchItems(query: string): Promise<OfflineItem[]> {
    if (!this.db) throw new Error('Database not initialized')
    
    const items = await this.db.getAll('items')
    const searchTerm = query.toLowerCase()
    
    return items.filter(item => 
      item.name.toLowerCase().includes(searchTerm) ||
      item.sku.toLowerCase().includes(searchTerm) ||
      (item.barcode && item.barcode.includes(query))
    )
  }

  async getItemByBarcode(barcode: string): Promise<OfflineItem | undefined> {
    if (!this.db) throw new Error('Database not initialized')
    return this.db.getFromIndex('items', 'barcode', barcode)
  }

  // Customers management
  async syncCustomers(customers: OfflineCustomer[]): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    
    const tx = this.db.transaction('customers', 'readwrite')
    await tx.store.clear()
    
    for (const customer of customers) {
      await tx.store.put(customer)
    }
    
    await tx.done
    console.log(`Synced ${customers.length} customers to offline storage`)
  }

  async getCustomers(): Promise<OfflineCustomer[]> {
    if (!this.db) throw new Error('Database not initialized')
    return this.db.getAll('customers')
  }

  async searchCustomers(query: string): Promise<OfflineCustomer[]> {
    if (!this.db) throw new Error('Database not initialized')
    
    const customers = await this.db.getAll('customers')
    const searchTerm = query.toLowerCase()
    
    return customers.filter(customer =>
      customer.name.toLowerCase().includes(searchTerm) ||
      customer.code.toLowerCase().includes(searchTerm) ||
      (customer.phone && customer.phone.includes(query))
    )
  }

  async getCustomerByPhone(phone: string): Promise<OfflineCustomer | undefined> {
    if (!this.db) throw new Error('Database not initialized')
    return this.db.getFromIndex('customers', 'phone', phone)
  }

  // Sales management
  async saveSale(sale: OfflineSale): Promise<string> {
    if (!this.db) throw new Error('Database not initialized')
    
    // Generate local ID if not provided
    if (!sale.localId) {
      sale.localId = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }
    
    sale.createdAt = new Date().toISOString()
    sale.synced = false
    
    await this.db.put('sales', sale)
    console.log(`Saved sale ${sale.localId} to offline storage`)
    
    return sale.localId
  }

  async getPendingSales(): Promise<OfflineSale[]> {
    if (!this.db) throw new Error('Database not initialized')
    const tx = this.db.transaction('sales', 'readonly')
    const index = tx.store.index('synced')
    return index.getAll(IDBKeyRange.only(false))
  }

  async getSale(localId: string): Promise<OfflineSale | undefined> {
    if (!this.db) throw new Error('Database not initialized')
    return this.db.get('sales', localId)
  }

  async markSaleAsSynced(localId: string, saleNumber?: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    
    const sale = await this.db.get('sales', localId)
    if (sale) {
      sale.synced = true
      if (saleNumber) {
        sale.saleNumber = saleNumber
      }
      sale.syncError = undefined
      await this.db.put('sales', sale)
    }
  }

  async markSaleAsFailed(localId: string, error: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    
    const sale = await this.db.get('sales', localId)
    if (sale) {
      sale.syncError = error
      await this.db.put('sales', sale)
    }
  }

  // Payments management
  async savePayment(payment: OfflinePayment): Promise<string> {
    if (!this.db) throw new Error('Database not initialized')
    
    // Generate local ID if not provided
    if (!payment.localId) {
      payment.localId = `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }
    
    payment.createdAt = new Date().toISOString()
    payment.synced = false
    
    await this.db.put('payments', payment)
    console.log(`Saved payment ${payment.localId} to offline storage`)
    
    return payment.localId
  }

  async getPendingPayments(): Promise<OfflinePayment[]> {
    if (!this.db) throw new Error('Database not initialized')
    const tx = this.db.transaction('payments', 'readonly')
    const index = tx.store.index('synced')
    return index.getAll(IDBKeyRange.only(false))
  }

  async getPaymentsBySale(saleLocalId: string): Promise<OfflinePayment[]> {
    if (!this.db) throw new Error('Database not initialized')
    return this.db.getAllFromIndex('payments', 'saleLocalId', saleLocalId)
  }

  async markPaymentAsSynced(localId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    
    const payment = await this.db.get('payments', localId)
    if (payment) {
      payment.synced = true
      await this.db.put('payments', payment)
    }
  }

  // Settings management
  async saveSetting(key: string, value: unknown): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    await this.db.put('settings', { key, value })
  }

  async getSetting(key: string): Promise<unknown> {
    if (!this.db) throw new Error('Database not initialized')
    const setting = await this.db.get('settings', key)
    return setting?.value
  }

  // Utility methods
  async clearAllData(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    
    const tx = this.db.transaction(['items', 'customers', 'sales', 'payments'], 'readwrite')
    await Promise.all([
      tx.objectStore('items').clear(),
      tx.objectStore('customers').clear(),
      tx.objectStore('sales').clear(),
      tx.objectStore('payments').clear()
    ])
    await tx.done
    
    console.log('Cleared all offline data')
  }

  async getStorageStats(): Promise<{
    items: number
    customers: number
    pendingSales: number
    pendingPayments: number
  }> {
    if (!this.db) throw new Error('Database not initialized')
    
    const [items, customers] = await Promise.all([
      this.db.count('items'),
      this.db.count('customers')
    ])

    // Count pending sales and payments manually
    const allSales = await this.db.getAll('sales')
    const allPayments = await this.db.getAll('payments')
    const pendingSales = allSales.filter(sale => !sale.synced).length
    const pendingPayments = allPayments.filter(payment => !payment.synced).length
    
    return {
      items,
      customers,
      pendingSales,
      pendingPayments
    }
  }
}

// Create singleton instance
export const offlineStorage = new OfflineStorage()

// Initialize on module load
if (typeof window !== 'undefined') {
  offlineStorage.init().catch(console.error)
}

export default offlineStorage