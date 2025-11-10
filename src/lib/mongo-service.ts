import { Db, Collection, ObjectId, FindOptions, Filter, Document } from 'mongodb'
import { getDatabase, CacheManager, Collections, PerformanceMonitor } from './mongodb'
import type { 
  Item, 
  Sale, 
  SaleItem, 
  Inventory,
  BaseDocument
} from '@/types/mongodb'

interface SearchQuery extends Document {
  isActive?: boolean
  $or?: Array<Document>
}

interface DashboardMetrics {
  todaySales: { totalSales: number; count: number }
  totalCustomers: number
  totalItems: number
  lowStockItems: number
}

interface ItemWithInventory extends Item {
  availableQty: number
  reservedQty: number
}

interface SearchResult extends Document {
  _collection: string
}

export class MongoService {
  private db: Db | null = null

  private async getDb(): Promise<Db> {
    if (!this.db) {
      this.db = await getDatabase()
    }
    return this.db
  }

  private getCollection<T extends BaseDocument>(name: string): Promise<Collection<T>> {
    return this.getDb().then(db => db.collection<T>(name))
  }

  // Generic CRUD Operations with Caching
  async findById<T extends BaseDocument>(
    collectionName: string, 
    id: string | ObjectId,
    useCache: boolean = true
  ): Promise<T | null> {
    const cacheKey = `${collectionName}:${id}`
    
    if (useCache) {
      const cached = await CacheManager.get(cacheKey) as T | null
      if (cached) return cached
    }

    return PerformanceMonitor.measureQuery(
      collectionName,
      'findById',
      async () => {
        const collection = await this.getCollection<T>(collectionName)
        const result = await collection.findOne({ 
          _id: typeof id === 'string' ? new ObjectId(id) : id 
        } as any)
        
        if (result && useCache) {
          await CacheManager.set(cacheKey, result, 300) // 5 min cache
        }
        
        return result
      }
    )
  }

  async find<T extends BaseDocument>(
    collectionName: string,
    query: any = {},
    options: FindOptions = {},
    useCache: boolean = false
  ): Promise<T[]> {
    const cacheKey = useCache ? `${collectionName}:find:${JSON.stringify(query)}:${JSON.stringify(options)}` : null
    
    if (useCache && cacheKey) {
      const cached = await CacheManager.get(cacheKey) as T[] | null
      if (cached) return cached
    }

    return PerformanceMonitor.measureQuery(
      collectionName,
      'find',
      async () => {
        const collection = await this.getCollection<T>(collectionName)
        const cursor = collection.find(query, options)
        const results = await cursor.toArray()
        
        if (useCache && cacheKey) {
          await CacheManager.set(cacheKey, results, 180) // 3 min cache
        }
        
        return results
      }
    )
  }

  async insertOne<T extends BaseDocument>(
    collectionName: string, 
    document: Omit<T, '_id' | 'createdAt' | 'updatedAt'>
  ): Promise<T> {
    return PerformanceMonitor.measureQuery(
      collectionName,
      'insertOne',
      async () => {
        const collection = await this.getCollection<T>(collectionName)
        const now = new Date()
        const docWithTimestamps = {
          ...document,
          createdAt: now,
          updatedAt: now
        } as any

        const result = await collection.insertOne(docWithTimestamps)
        const insertedDoc = { ...docWithTimestamps, _id: result.insertedId } as T
        
        // Invalidate relevant caches
        await CacheManager.invalidatePattern(`${collectionName}:*`)
        
        return insertedDoc
      }
    )
  }

  async updateOne<T extends BaseDocument>(
    collectionName: string,
    id: string | ObjectId,
    update: Partial<Omit<T, '_id' | 'createdAt'>>
  ): Promise<T | null> {
    return PerformanceMonitor.measureQuery(
      collectionName,
      'updateOne',
      async () => {
        const collection = await this.getCollection<T>(collectionName)
        const updateWithTimestamp = {
          ...update,
          updatedAt: new Date()
        }

        const result = await collection.findOneAndUpdate(
          { _id: typeof id === 'string' ? new ObjectId(id) : id } as any,
          { $set: updateWithTimestamp },
          { returnDocument: 'after' }
        )

        if (result) {
          // Invalidate caches
          await CacheManager.del(`${collectionName}:${id}`)
          await CacheManager.invalidatePattern(`${collectionName}:find:*`)
        }

        return result
      }
    )
  }

  async deleteOne(collectionName: string, id: string | ObjectId): Promise<boolean> {
    return PerformanceMonitor.measureQuery(
      collectionName,
      'deleteOne',
      async () => {
        const collection = await this.getCollection(collectionName)
        const result = await collection.deleteOne({ 
          _id: typeof id === 'string' ? new ObjectId(id) : id 
        } as any)

        if (result.deletedCount > 0) {
          // Invalidate caches
          await CacheManager.del(`${collectionName}:${id}`)
          await CacheManager.invalidatePattern(`${collectionName}:find:*`)
        }

        return result.deletedCount > 0
      }
    )
  }

  // Optimized Item Operations
  async searchItems(query: string, storeId?: string, limit: number = 50): Promise<Item[]> {
    const cacheKey = `items:search:${query}:${storeId || 'all'}:${limit}`
    const cached = await CacheManager.get(cacheKey) as Item[] | null
    if (cached) return cached

    return PerformanceMonitor.measureQuery(
      Collections.ITEMS,
      'searchItems',
      async () => {
        const collection = await this.getCollection<Item>(Collections.ITEMS)
        
        const searchQuery: any = {
          isActive: true,
          $or: [
            { name: { $regex: query, $options: 'i' } },
            { description: { $regex: query, $options: 'i' } },
            { barcode: { $regex: query, $options: 'i' } },
            { brandName: { $regex: query, $options: 'i' } },
            { hsnCode: { $regex: query, $options: 'i' } }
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

  async getItemsWithInventory(storeId: string, limit: number = 100): Promise<any[]> {
    const cacheKey = `items:inventory:${storeId}:${limit}`
    const cached = await CacheManager.get(cacheKey)
    if (cached) return cached as any[]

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
          { $limit: limit }
        ]

        const results = await collection.aggregate(pipeline).toArray()
        await CacheManager.set(cacheKey, results, 60) // 1 min cache
        return results
      }
    )
  }

  // High-performance sales operations
  async createSaleWithItems(
    sale: Omit<Sale, '_id' | 'createdAt' | 'updatedAt'>,
    items: Omit<SaleItem, '_id' | 'saleId' | 'createdAt' | 'updatedAt'>[]
  ): Promise<Sale> {
    return PerformanceMonitor.measureQuery(
      Collections.SALES,
      'createSaleWithItems',
      async () => {
        const db = await this.getDb()
        const session = db.client.startSession()

        try {
          let createdSale: Sale

          await session.withTransaction(async () => {
            // Create sale
            createdSale = await this.insertOne<Sale>(Collections.SALES, sale)

            // Create sale items
            const saleItems = items.map(item => ({
              ...item,
              saleId: createdSale._id!
            }))

            if (saleItems.length > 0) {
              const saleItemsCollection = await this.getCollection<SaleItem>(Collections.SALE_ITEMS)
              await saleItemsCollection.insertMany(saleItems as any)
            }

            // Update inventory (reduce quantities)
            const inventoryCollection = await this.getCollection<Inventory>(Collections.INVENTORY)
            
            for (const item of items) {
              await inventoryCollection.updateOne(
                { 
                  storeId: new ObjectId(sale.storeId),
                  itemId: new ObjectId(item.itemId)
                },
                { 
                  $inc: { 
                    quantity: -item.quantity,
                    reservedQty: -item.quantity 
                  },
                  $set: { updatedAt: new Date() }
                }
              )
            }
          })

          // Invalidate relevant caches
          await CacheManager.invalidatePattern(`sales:*`)
          await CacheManager.invalidatePattern(`inventory:*`)
          await CacheManager.invalidatePattern(`items:inventory:*`)

          return createdSale!
        } finally {
          await session.endSession()
        }
      }
    )
  }

  // Dashboard metrics with aggregation
  async getDashboardMetrics(storeId?: string): Promise<any> {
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

        const [
          todaySales,
          totalCustomers,
          totalItems,
          lowStockItems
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

          // Low stock items
          db.collection(Collections.INVENTORY).aggregate([
            {
              $match: {
                ...storeFilter,
                quantity: { $lt: 10 } // Low stock threshold
              }
            },
            {
              $lookup: {
                from: Collections.ITEMS,
                localField: 'itemId',
                foreignField: '_id',
                as: 'item'
              }
            },
            { $match: { 'item.isActive': true } },
            { $limit: 10 }
          ]).toArray()
        ])

        const metrics = {
          todaySales: todaySales[0] || { totalSales: 0, count: 0 },
          totalCustomers,
          totalItems,
          lowStockItems: lowStockItems.length
        }

        await CacheManager.set(cacheKey, metrics, 300) // 5 min cache
        return metrics
      }
    )
  }

  // Bulk operations for better performance
  async bulkUpdateInventory(updates: Array<{
    storeId: string
    itemId: string
    quantity: number
  }>): Promise<void> {
    return PerformanceMonitor.measureQuery(
      Collections.INVENTORY,
      'bulkUpdateInventory',
      async () => {
        const collection = await this.getCollection<Inventory>(Collections.INVENTORY)
        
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
          await CacheManager.invalidatePattern(`inventory:*`)
          await CacheManager.invalidatePattern(`items:inventory:*`)
        }
      }
    )
  }

  // Text search with MongoDB's full-text search
  async fullTextSearch(collections: string[], query: string, limit: number = 20): Promise<any[]> {
    const cacheKey = `search:${collections.join(',')}:${query}:${limit}`
    const cached = await CacheManager.get(cacheKey)
    if (cached) return cached as any[]

    return PerformanceMonitor.measureQuery(
      'search',
      'fullTextSearch',
      async () => {
        const db = await this.getDb()
        const results: any[] = []

        for (const collectionName of collections) {
          const collection = db.collection(collectionName)
          const searchResults = await collection
            .find({ 
              $text: { $search: query } 
            })
            .sort({ score: { $meta: 'textScore' } })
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
export const mongoService = new MongoService()