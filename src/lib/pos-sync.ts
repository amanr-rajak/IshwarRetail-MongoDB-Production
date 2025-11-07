import { offlineStorage } from './offline-storage'

interface SyncStatus {
  isOnline: boolean
  pendingSales: number
  lastSyncTime: Date | null
  isSyncing: boolean
  syncError: string | null
}

class POSSyncService {
  private syncStatus: SyncStatus = {
    isOnline: navigator.onLine,
    pendingSales: 0,
    lastSyncTime: null,
    isSyncing: false,
    syncError: null
  }

  private syncInterval: NodeJS.Timeout | null = null
  private listeners: Array<(status: SyncStatus) => void> = []

  constructor() {
    // Listen to online/offline events
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleOnline())
      window.addEventListener('offline', () => this.handleOffline())
    }
  }

  async initialize(): Promise<void> {
    await offlineStorage.init()
    await this.updatePendingCount()
    
    // Auto-sync every 30 seconds when online
    if (this.syncStatus.isOnline) {
      this.startAutoSync()
    }
  }

  subscribe(listener: (status: SyncStatus) => void): () => void {
    this.listeners.push(listener)
    // Immediately notify with current status
    listener(this.syncStatus)
    
    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener)
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.syncStatus))
  }

  private async updatePendingCount(): Promise<void> {
    const pendingSales = await offlineStorage.getPendingSales()
    this.syncStatus.pendingSales = pendingSales.length
    this.notifyListeners()
  }

  private handleOnline(): void {
    console.log('🌐 Connection restored - starting sync')
    this.syncStatus.isOnline = true
    this.syncStatus.syncError = null
    this.notifyListeners()
    
    // Start auto-sync
    this.startAutoSync()
    
    // Immediate sync
    this.syncAll()
  }

  private handleOffline(): void {
    console.log('📴 Connection lost - switching to offline mode')
    this.syncStatus.isOnline = false
    this.notifyListeners()
    
    // Stop auto-sync
    this.stopAutoSync()
  }

  private startAutoSync(): void {
    if (this.syncInterval) return
    
    this.syncInterval = setInterval(() => {
      if (this.syncStatus.isOnline && !this.syncStatus.isSyncing) {
        this.syncAll()
      }
    }, 30000) // Sync every 30 seconds
  }

  private stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
  }

  async syncAll(): Promise<void> {
    if (this.syncStatus.isSyncing) {
      console.log('⏳ Sync already in progress')
      return
    }

    if (!this.syncStatus.isOnline) {
      console.log('📴 Cannot sync while offline')
      return
    }

    this.syncStatus.isSyncing = true
    this.syncStatus.syncError = null
    this.notifyListeners()

    try {
      await this.syncSales()
      await this.syncPayments()
      await this.refreshMasterData()
      
      this.syncStatus.lastSyncTime = new Date()
      this.syncStatus.syncError = null
      console.log('✅ Sync completed successfully')
    } catch (error) {
      console.error('❌ Sync failed:', error)
      this.syncStatus.syncError = error instanceof Error ? error.message : 'Unknown error'
    } finally {
      this.syncStatus.isSyncing = false
      await this.updatePendingCount()
      this.notifyListeners()
    }
  }

  private async syncSales(): Promise<void> {
    const pendingSales = await offlineStorage.getPendingSales()
    
    if (pendingSales.length === 0) {
      return
    }

    console.log(`🔄 Syncing ${pendingSales.length} sales...`)

    for (const sale of pendingSales) {
      try {
        const response = await fetch('/api/sync/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sales: [sale]
          })
        })

        if (response.ok) {
          const result = await response.json()
          
          if (result.results[0].success) {
            // Mark as synced and update with server ID
            await offlineStorage.markSaleAsSynced(sale.localId, result.results[0].saleId)
            console.log(`✅ Sale ${sale.localId} synced successfully`)
          } else {
            // Update sync error
            await offlineStorage.markSaleAsFailed(sale.localId, result.results[0].error)
            console.error(`❌ Sale ${sale.localId} sync failed:`, result.results[0].error)
          }
        } else {
          throw new Error(`HTTP ${response.status}: ${await response.text()}`)
        }
      } catch (error) {
        console.error(`❌ Failed to sync sale ${sale.localId}:`, error)
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        await offlineStorage.markSaleAsFailed(sale.localId, errorMessage)
      }
    }
  }

  private async syncPayments(): Promise<void> {
    const pendingPayments = await offlineStorage.getPendingPayments()
    
    if (pendingPayments.length === 0) {
      return
    }

    console.log(`🔄 Syncing ${pendingPayments.length} payments...`)

    for (const payment of pendingPayments) {
      try {
        const response = await fetch('/api/sync/payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payment)
        })

        if (response.ok) {
          await offlineStorage.markPaymentAsSynced(payment.localId)
          console.log(`✅ Payment ${payment.localId} synced successfully`)
        } else {
          throw new Error(`HTTP ${response.status}`)
        }
      } catch (error) {
        console.error(`❌ Failed to sync payment ${payment.localId}:`, error)
      }
    }
  }

  private async refreshMasterData(): Promise<void> {
    try {
      // Refresh items
      const itemsResponse = await fetch('/api/pos/items/search')
      if (itemsResponse.ok) {
        const items = await itemsResponse.json()
        await offlineStorage.syncItems(items)
        console.log(`✅ Synced ${items.length} items`)
      }

      // Refresh customers
      const customersResponse = await fetch('/api/admin/master/customers?active=true')
      if (customersResponse.ok) {
        const customers = await customersResponse.json()
        await offlineStorage.syncCustomers(Array.isArray(customers) ? customers : customers.customers || [])
        console.log(`✅ Synced ${Array.isArray(customers) ? customers.length : customers.customers?.length || 0} customers`)
      }
    } catch (error) {
      console.error('❌ Failed to refresh master data:', error)
      // Don't throw - master data refresh is not critical
    }
  }

  getStatus(): SyncStatus {
    return { ...this.syncStatus }
  }

  async forceSyncNow(): Promise<void> {
    await this.syncAll()
  }
}

// Export singleton instance
export const posSyncService = new POSSyncService()

// Auto-initialize on import (client-side only)
if (typeof window !== 'undefined') {
  posSyncService.initialize().catch(console.error)
}
