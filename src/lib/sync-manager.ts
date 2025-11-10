import offlineStorage, { OfflineSale, OfflinePayment } from './offline-storage'

export interface SyncResult {
  success: boolean
  salesSynced: number
  paymentsSynced: number
  errors: string[]
  conflictsResolved: number
  timestamp: Date
}

export interface SyncStats {
  lastSync: Date | null
  totalSyncAttempts: number
  successfulSyncs: number
  failedSyncs: number
  totalItemsSynced: number
  pendingItems: number
}

export class SyncManager {
  private syncInProgress = false
  private lastSyncTime: Date | null = null
  private syncInterval: NodeJS.Timeout | null = null
  private retryQueue: Array<{ type: string; data: unknown; attempts: number; lastAttempt: Date }> = []
  private maxRetries = 3
  private baseRetryDelay = 1000 // 1 second
  private syncStats: SyncStats = {
    lastSync: null,
    totalSyncAttempts: 0,
    successfulSyncs: 0,
    failedSyncs: 0,
    totalItemsSynced: 0,
    pendingItems: 0
  }

  constructor() {
    // Listen for online/offline events
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleOnline())
      window.addEventListener('offline', () => this.handleOffline())
    }
  }

  async startAutoSync(intervalMs = 30000) {
    // Start periodic sync every 30 seconds when online
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
    }

    this.syncInterval = setInterval(async () => {
      if (navigator.onLine && !this.syncInProgress) {
        await this.syncPendingData()
      }
    }, intervalMs)

    console.log(`Auto-sync started with ${intervalMs}ms interval`)
  }

  stopAutoSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
  }

  private async handleOnline() {
    console.log('Device came online, starting sync...')
    await this.syncPendingData()
    await this.downloadLatestData()
  }

  private handleOffline() {
    console.log('Device went offline, stopping sync')
    this.stopAutoSync()
  }

  async syncPendingData(): Promise<SyncResult> {
    if (this.syncInProgress) {
      console.log('Sync already in progress')
      return {
        success: false,
        salesSynced: 0,
        paymentsSynced: 0,
        errors: ['Sync already in progress'],
        conflictsResolved: 0,
        timestamp: new Date()
      }
    }

    this.syncInProgress = true
    const errors: string[] = []
    let salesSynced = 0
    let paymentsSynced = 0

    try {
      // Sync pending sales first
      const pendingSales = await offlineStorage.getPendingSales()
      console.log(`Found ${pendingSales.length} pending sales to sync`)

      for (const sale of pendingSales) {
        try {
          await this.syncSale(sale)
          salesSynced++
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          errors.push(`Sale ${sale.localId}: ${errorMessage}`)
          await offlineStorage.markSaleAsFailed(sale.localId, errorMessage)
        }
      }

      // Sync pending payments
      const pendingPayments = await offlineStorage.getPendingPayments()
      console.log(`Found ${pendingPayments.length} pending payments to sync`)

      for (const payment of pendingPayments) {
        try {
          await this.syncPayment(payment)
          paymentsSynced++
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          errors.push(`Payment ${payment.localId}: ${errorMessage}`)
        }
      }

      this.lastSyncTime = new Date()
      console.log(`Sync completed: ${salesSynced} sales, ${paymentsSynced} payments`)

    } catch (error) {
      console.error('Sync failed:', error)
      errors.push('Sync process failed: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      this.syncInProgress = false
    }

    // Update stats
    this.syncStats.totalSyncAttempts++
    this.syncStats.totalItemsSynced += salesSynced + paymentsSynced
    
    const success = errors.length === 0
    if (success) {
      this.syncStats.successfulSyncs++
      this.syncStats.lastSync = new Date()
    } else {
      this.syncStats.failedSyncs++
    }

    return {
      success,
      salesSynced,
      paymentsSynced,
      errors,
      conflictsResolved: 0, // TODO: Implement conflict resolution
      timestamp: new Date()
    }
  }

  private async syncSale(sale: OfflineSale): Promise<void> {
    // Convert offline sale to API format
    const saleData = {
      channel: sale.channel,
      storeId: sale.storeId,
      customerId: sale.customerId,
      items: sale.items.map(item => ({
        itemId: item.itemId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discountPercent: item.discountPercent,
        discountAmount: item.discountAmount
      })),
      discountTotal: sale.discountTotal,
      notes: sale.notes,
      // Add metadata to identify as offline sale
      _offline: true,
      _localId: sale.localId,
      _createdAt: sale.createdAt
    }

    const response = await fetch('/api/admin/sales', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(saleData)
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.message || `HTTP ${response.status}`)
    }

    const result = await response.json()
    
    // Mark as synced with server-generated sale number
    await offlineStorage.markSaleAsSynced(sale.localId, result.saleNumber)
  }

  private async syncPayment(payment: OfflinePayment): Promise<void> {
    // Get the corresponding sale to find its server ID
    const sale = await offlineStorage.getSale(payment.saleLocalId)
    
    if (!sale || !sale.synced || !sale.saleNumber) {
      throw new Error('Cannot sync payment - sale not synced yet')
    }

    // Convert offline payment to API format
    const paymentData = {
      saleId: sale.saleNumber, // Use server sale ID
      amount: payment.amount,
      method: payment.method,
      cashTendered: payment.cashTendered,
      changeGiven: payment.changeGiven,
      cardLast4: payment.cardLast4,
      cardType: payment.cardType,
      transactionId: payment.transactionId,
      // Add metadata
      _offline: true,
      _localId: payment.localId,
      _createdAt: payment.createdAt
    }

    const response = await fetch('/api/admin/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentData)
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.message || `HTTP ${response.status}`)
    }

    // Mark as synced
    await offlineStorage.markPaymentAsSynced(payment.localId)
  }

  async downloadLatestData(): Promise<{
    itemsSynced: number
    customersSynced: number
    errors: string[]
  }> {
    const errors: string[] = []
    let itemsSynced = 0
    let customersSynced = 0

    try {
      console.log('Downloading latest master data...')

      // Download items
      try {
        const itemsResponse = await fetch('/api/pos/items')
        if (itemsResponse.ok) {
          const itemsData = await itemsResponse.json()
          await offlineStorage.syncItems(itemsData.items)
          itemsSynced = itemsData.items.length
        } else {
          errors.push('Failed to download items')
        }
      } catch (error) {
        errors.push('Items download error: ' + (error instanceof Error ? error.message : 'Unknown error'))
      }

      // Download customers
      try {
        const customersResponse = await fetch('/api/pos/customers')
        if (customersResponse.ok) {
          const customersData = await customersResponse.json()
          await offlineStorage.syncCustomers(customersData.customers)
          customersSynced = customersData.customers.length
        } else {
          errors.push('Failed to download customers')
        }
      } catch (error) {
        errors.push('Customers download error: ' + (error instanceof Error ? error.message : 'Unknown error'))
      }

      console.log(`Master data download completed: ${itemsSynced} items, ${customersSynced} customers`)

    } catch (error) {
      console.error('Master data download failed:', error)
      errors.push('Master data download failed: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }

    return { itemsSynced, customersSynced, errors }
  }

  async forceSyncAll(): Promise<void> {
    console.log('Starting force sync...')
    
    // Download latest master data
    await this.downloadLatestData()
    
    // Sync all pending transactions
    await this.syncPendingData()
    
    console.log('Force sync completed')
  }

  getLastSyncTime(): Date | null {
    return this.lastSyncTime
  }

  isSyncInProgress(): boolean {
    return this.syncInProgress
  }

  isOnline(): boolean {
    return navigator.onLine
  }

  async getSyncStatus(): Promise<{
    online: boolean
    lastSync: Date | null
    syncing: boolean
    pendingSales: number
    pendingPayments: number
  }> {
    const stats = await offlineStorage.getStorageStats()
    
    return {
      online: this.isOnline(),
      lastSync: this.lastSyncTime,
      syncing: this.syncInProgress,
      pendingSales: stats.pendingSales,
      pendingPayments: stats.pendingPayments
    }
  }
}

// Create singleton instance
export const syncManager = new SyncManager()

// Auto-start sync when module loads (in browser)
if (typeof window !== 'undefined') {
  syncManager.startAutoSync()
}

export default syncManager