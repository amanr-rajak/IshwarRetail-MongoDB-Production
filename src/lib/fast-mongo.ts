import { Db, Collection, ObjectId, FindOptions } from 'mongodb'
import { getDatabase, CacheManager, Collections, PerformanceMonitor } from './mongodb'

export class FastMongoService {
  private db: Db | null = null

  private async getDb(): Promise<Db> {
    if (!this.db) {
      this.db = await getDatabase()
    }
    return this.db
  }

  private async getCollection(name: string): Promise<Collection> {
    const db = await this.getDb()
    return db.collection(name)
  }

  // Fast item search with caching
  async searchItems(query: string, storeId?: string, limit: number = 50) {
    const cacheKey = `items:search:${query}:${storeId || 'all'}:${limit}`
    const cached = await CacheManager.get(cacheKey)
    if (cached) return cached

    return PerformanceMonitor.measureQuery(
      Collections.ITEMS,
      'searchItems',
      async () => {
        const collection = await this.getCollection(Collections.ITEMS)
        
        const searchQuery = {
          isActive: true,
          $or: [
            { name: { $regex: query, $options: 'i' } },
            { description: { $regex: query, $options: 'i' } },
            { barcode: { $regex: query, $options: 'i' } },
            { brandName: { $regex: query, $options: 'i' } }
          ]
        }

        const results = await collection
          .find(searchQuery)
          .sort({ name: 1 })
          .limit(limit)
          .toArray()

        await CacheManager.set(cacheKey, results, 120) // 2 min cache
        return results
      }
    )
  }

  // Fast inventory lookup with aggregation
  async getItemsWithInventory(storeId: string, limit: number = 100) {
    const cacheKey = `items:inventory:${storeId}:${limit}`
    const cached = await CacheManager.get(cacheKey)
    if (cached) return cached

    return PerformanceMonitor.measureQuery(
      Collections.ITEMS,
      'getItemsWithInventory',
      async () => {
        const collection = await this.getCollection(Collections.ITEMS)
        
        const pipeline = [
          { $match: { isActive: true } },
          {
            $lookup: {
              from: Collections.INVENTORY,
              let: { itemId: '$_id' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ['$itemId', '$$itemId'] },
                        { $eq: ['$storeId', new ObjectId(storeId)] }
                      ]
                    }
                  }
                }
              ],
              as: 'inventory'
            }
          },
          {
            $addFields: {
              availableQty: {
                $ifNull: [{ $arrayElemAt: ['$inventory.quantity', 0] }, 0]
              },
              reservedQty: {
                $ifNull: [{ $arrayElemAt: ['$inventory.reservedQty', 0] }, 0]
              }
            }
          },
          {
            $project: {
              inventory: 0 // Remove the inventory array to reduce size
            }
          },
          { $sort: { name: 1 } },
          { $limit: limit }
        ]

        const results = await collection.aggregate(pipeline).toArray()
        await CacheManager.set(cacheKey, results, 60) // 1 min cache
        return results
      }
    )
  }

  // High-performance sales creation with transaction
  async createSaleWithItems(saleData: Record<string, unknown>, items: Array<Record<string, unknown>>) {
    return PerformanceMonitor.measureQuery(
      Collections.SALES,
      'createSaleWithItems',
      async () => {
        const db = await this.getDb()
        const session = db.client.startSession()

        try {
          let saleResult

          await session.withTransaction(async () => {
            // Create sale
            const salesCollection = await this.getCollection(Collections.SALES)
            const saleWithTimestamp = {
              ...saleData,
              createdAt: new Date(),
              updatedAt: new Date()
            }
            
            const saleInsertResult = await salesCollection.insertOne(saleWithTimestamp)
            saleResult = { ...saleWithTimestamp, _id: saleInsertResult.insertedId }

            // Create sale items
            if (items.length > 0) {
              const saleItems = items.map(item => ({
                ...item,
                saleId: saleInsertResult.insertedId,
                createdAt: new Date(),
                updatedAt: new Date()
              }))

              const saleItemsCollection = await this.getCollection(Collections.SALE_ITEMS)
              await saleItemsCollection.insertMany(saleItems)
            }

            // Update inventory (reduce quantities)
            const inventoryCollection = await this.getCollection(Collections.INVENTORY)
            
            for (const item of items) {
              await inventoryCollection.updateOne(
                { 
                  storeId: new ObjectId(saleData.storeId as string),
                  itemId: new ObjectId(item.itemId as string)
                },
                { 
                  $inc: { 
                    quantity: -(item.quantity as number),
                    reservedQty: -(item.quantity as number)
                  },
                  $set: { updatedAt: new Date() }
                }
              )
            }
          })

          // Invalidate relevant caches
          await CacheManager.invalidatePattern('sales:*')
          await CacheManager.invalidatePattern('inventory:*')
          await CacheManager.invalidatePattern('items:inventory:*')

          return saleResult
        } finally {
          await session.endSession()
        }
      }
    )
  }

  // Fast dashboard metrics with parallel aggregations
  async getDashboardMetrics(storeId?: string) {
    const cacheKey = `dashboard:metrics:${storeId || 'all'}`
    const cached = await CacheManager.get(cacheKey)
    if (cached) return cached

    return PerformanceMonitor.measureQuery(
      'dashboard',
      'getMetrics',
      async () => {
        const db = await this.getDb()
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const storeFilter = storeId ? { storeId: new ObjectId(storeId) } : {}

        // Use Promise.all for parallel execution
        const [
          todaySales,
          totalCustomers,
          totalItems,
          lowStockCount
        ] = await Promise.all([
          // Today's sales
          db.collection(Collections.SALES).aggregate([
            {
              $match: {
                ...storeFilter,
                saleDate: { $gte: today },
                status: { $ne: 'CANCELLED' }
              }
            },
            {
              $group: {
                _id: null,
                totalSales: { $sum: '$total' },
                count: { $sum: 1 }
              }
            }
          ]).toArray(),

          // Total customers
          db.collection(Collections.CUSTOMERS).countDocuments({ isActive: true }),

          // Total active items
          db.collection(Collections.ITEMS).countDocuments({ isActive: true }),

          // Low stock items count
          db.collection(Collections.INVENTORY).countDocuments({
            ...storeFilter,
            quantity: { $lt: 10 } // Low stock threshold
          })
        ])

        const metrics = {
          todaySales: todaySales[0] || { totalSales: 0, count: 0 },
          totalCustomers,
          totalItems,
          lowStockItems: lowStockCount
        }

        await CacheManager.set(cacheKey, metrics, 300) // 5 min cache
        return metrics
      }
    )
  }

  // Bulk inventory updates for better performance
  async bulkUpdateInventory(updates: Array<{
    storeId: string
    itemId: string
    quantity: number
  }>) {
    return PerformanceMonitor.measureQuery(
      Collections.INVENTORY,
      'bulkUpdateInventory',
      async () => {
        const collection = await this.getCollection(Collections.INVENTORY)
        
        const bulkOps = updates.map(update => ({
          updateOne: {
            filter: {
              storeId: new ObjectId(update.storeId),
              itemId: new ObjectId(update.itemId)
            },
            update: {
              $set: {
                quantity: update.quantity,
                updatedAt: new Date()
              }
            },
            upsert: true
          }
        }))

        if (bulkOps.length > 0) {
          await collection.bulkWrite(bulkOps)
          await CacheManager.invalidatePattern('inventory:*')
          await CacheManager.invalidatePattern('items:inventory:*')
        }
      }
    )
  }

  // Generic find operations with caching
  async find(collectionName: string, query = {}, options: FindOptions = {}, useCache = false) {
    const cacheKey = useCache ? `${collectionName}:find:${JSON.stringify(query)}` : null
    
    if (useCache && cacheKey) {
      const cached = await CacheManager.get(cacheKey)
      if (cached) return cached
    }

    return PerformanceMonitor.measureQuery(
      collectionName,
      'find',
      async () => {
        const collection = await this.getCollection(collectionName)
        const results = await collection.find(query, options).toArray()
        
        if (useCache && cacheKey) {
          await CacheManager.set(cacheKey, results, 180) // 3 min cache
        }
        
        return results
      }
    )
  }

  // Generic insert with cache invalidation
  async insertOne(collectionName: string, document: Record<string, unknown>) {
    return PerformanceMonitor.measureQuery(
      collectionName,
      'insertOne',
      async () => {
        const collection = await this.getCollection(collectionName)
        const docWithTimestamps = {
          ...document,
          createdAt: new Date(),
          updatedAt: new Date()
        }

        const result = await collection.insertOne(docWithTimestamps)
        
        // Invalidate relevant caches
        await CacheManager.invalidatePattern(`${collectionName}:*`)
        
        return { ...docWithTimestamps, _id: result.insertedId }
      }
    )
  }

  // Generic update with cache invalidation
  async updateOne(collectionName: string, filter: Record<string, unknown>, update: Record<string, unknown>) {
    return PerformanceMonitor.measureQuery(
      collectionName,
      'updateOne',
      async () => {
        const collection = await this.getCollection(collectionName)
        const updateWithTimestamp = {
          $set: {
            ...update,
            updatedAt: new Date()
          }
        }

        const result = await collection.findOneAndUpdate(
          filter,
          updateWithTimestamp,
          { returnDocument: 'after' }
        )

        if (result) {
          // Invalidate caches
          await CacheManager.invalidatePattern(`${collectionName}:*`)
        }

        return result
      }
    )
  }

  // Fast text search across multiple collections
  async fullTextSearch(collections: string[], query: string, limit = 20) {
    const cacheKey = `search:${collections.join(',')}:${query}:${limit}`
    const cached = await CacheManager.get(cacheKey)
    if (cached) return cached

    return PerformanceMonitor.measureQuery(
      'search',
      'fullTextSearch',
      async () => {
        const db = await this.getDb()
        const results: unknown[] = []

        for (const collectionName of collections) {
          const collection = db.collection(collectionName)
          
          // Use regex search since text indexes might not be set up yet
          const searchResults = await collection
            .find({
              $or: [
                { name: { $regex: query, $options: 'i' } },
                { description: { $regex: query, $options: 'i' } }
              ]
            })
            .limit(Math.floor(limit / collections.length))
            .toArray()

          results.push(...searchResults.map(doc => ({
            ...doc,
            _collection: collectionName
          })))
        }

        await CacheManager.set(cacheKey, results, 120) // 2 min cache
        return results
      }
    )
  }
}

// Singleton instance
export const fastMongo = new FastMongoService()