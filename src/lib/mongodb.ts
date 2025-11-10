import { MongoClient, Db, MongoClientOptions } from 'mongodb'
import Redis from 'ioredis'

// MongoDB Configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ishwar_retail'
const MONGODB_DB = process.env.MONGODB_DB || 'ishwar_retail'

// Redis Configuration for Caching
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379'

// MongoDB Client with Production Optimizations
const mongoOptions: MongoClientOptions = {
  maxPoolSize: 50, // Maximum number of connections in pool
  minPoolSize: 5,  // Minimum number of connections in pool
  maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
  serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
  socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
  connectTimeoutMS: 10000, // Give up initial connection after 10 seconds
}

let mongoClient: MongoClient | null = null
let database: Db | null = null
let redis: Redis | null = null

// MongoDB Connection
export async function connectMongoDB(): Promise<Db> {
  try {
    if (database) {
      return database
    }

    console.log('🔌 Connecting to MongoDB...')
    mongoClient = new MongoClient(MONGODB_URI, mongoOptions)
    await mongoClient.connect()
    database = mongoClient.db(MONGODB_DB)
    
    console.log('✅ MongoDB connected successfully')
    return database
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error)
    throw error
  }
}

// Redis Connection for Caching
export async function connectRedis(): Promise<Redis | null> {
  try {
    if (redis) {
      return redis
    }

    console.log('🔌 Connecting to Redis...')
    redis = new Redis(REDIS_URL, {
      enableReadyCheck: false,
      maxRetriesPerRequest: null,
      lazyConnect: true,
    })

    await redis.connect()
    console.log('✅ Redis connected successfully')
    return redis
  } catch (redisError) {
    console.error('❌ Redis connection failed:', redisError)
    // Continue without Redis if it fails
    return null
  }
}

// Get Database Instance
export async function getDatabase(): Promise<Db> {
  if (!database) {
    return await connectMongoDB()
  }
  return database
}

// Get Redis Instance
export async function getRedis(): Promise<Redis | null> {
  if (!redis) {
    return await connectRedis()
  }
  return redis
}

// Cache Helper Functions
export class CacheManager {
  private static redis: Redis | null = null

  static async init() {
    try {
      this.redis = await getRedis()
    } catch (cacheError) {
      console.warn('Cache unavailable, continuing without Redis:', cacheError)
    }
  }

  static async get(key: string): Promise<unknown> {
    try {
      if (!this.redis) return null
      const cached = await this.redis.get(key)
      return cached ? JSON.parse(cached) : null
    } catch (error) {
      console.warn('Cache read failed:', error)
      return null
    }
  }

  static async set(key: string, value: unknown, ttl: number = 300): Promise<void> {
    try {
      if (!this.redis) return
      await this.redis.setex(key, ttl, JSON.stringify(value))
    } catch (error) {
      console.warn('Cache write failed:', error)
    }
  }

  static async del(key: string): Promise<void> {
    try {
      if (!this.redis) return
      await this.redis.del(key)
    } catch (error) {
      console.warn('Cache delete failed:', error)
    }
  }

  static async invalidatePattern(pattern: string): Promise<void> {
    try {
      if (!this.redis) return
      const keys = await this.redis.keys(pattern)
      if (keys.length > 0) {
        await this.redis.del(...keys)
      }
    } catch (error) {
      console.warn('Cache pattern invalidation failed:', error)
    }
  }
}

// Database Collections
export const Collections = {
  USERS: 'users',
  ROLES: 'roles',
  STORES: 'stores',
  ITEMS: 'items',
  CATEGORIES: 'categories',
  BRANDS: 'brands',
  TAXES: 'taxes',
  CUSTOMERS: 'customers',
  VENDORS: 'vendors',
  INVENTORY: 'inventory',
  SALES: 'sales',
  SALE_ITEMS: 'sale_items',
  PURCHASE_ORDERS: 'purchase_orders',
  PURCHASE_ORDER_ITEMS: 'purchase_order_items',
  STOCK_MOVEMENTS: 'stock_movements',
  PAYMENTS: 'payments',
  POS_TERMINALS: 'pos_terminals',
  POS_SHIFTS: 'pos_shifts',
  AUDIT_LOGS: 'audit_logs',
} as const

// Performance Monitoring
export class PerformanceMonitor {
  static logQuery(collection: string, operation: string, duration: number) {
    if (duration > 1000) { // Log slow queries (>1s)
      console.warn(`🐌 Slow query detected: ${collection}.${operation} took ${duration}ms`)
    }
  }

  static async measureQuery<T>(
    collection: string,
    operation: string,
    queryFn: () => Promise<T>
  ): Promise<T> {
    const start = Date.now()
    try {
      const result = await queryFn()
      const duration = Date.now() - start
      this.logQuery(collection, operation, duration)
      return result
    } catch (error) {
      const duration = Date.now() - start
      console.error(`❌ Query failed: ${collection}.${operation} (${duration}ms):`, error)
      throw error
    }
  }
}

// Graceful Shutdown
export async function closeDatabaseConnections(): Promise<void> {
  try {
    if (redis) {
      await redis.disconnect()
      redis = null
      console.log('✅ Redis disconnected')
    }
    if (mongoClient) {
      await mongoClient.close()
      mongoClient = null
      database = null
      console.log('✅ MongoDB disconnected')
    }
  } catch (error) {
    console.error('❌ Error closing database connections:', error)
  }
}

// Initialize connections on startup
if (typeof window === 'undefined') {
  // Server-side only
  CacheManager.init()
}