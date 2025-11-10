/**
 * Simple in-memory cache for server-side data
 * For production, consider Redis or similar
 */

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

class ServerCache {
  private cache: Map<string, CacheEntry<unknown>> = new Map()

  /**
   * Get data from cache
   * @param key Cache key
   * @returns Cached data or null if expired/missing
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key)
    
    if (!entry) {
      return null
    }

    const now = Date.now()
    const age = now - entry.timestamp

    // Check if expired
    if (age > entry.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data as T
  }

  /**
   * Set data in cache
   * @param key Cache key
   * @param data Data to cache
   * @param ttl Time to live in milliseconds (default: 60 seconds)
   */
  set<T>(key: string, data: T, ttl: number = 60000): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    })
  }

  /**
   * Invalidate specific cache key
   * @param key Cache key to invalidate
   */
  invalidate(key: string): void {
    this.cache.delete(key)
  }

  /**
   * Invalidate cache keys matching a pattern
   * @param pattern Regex pattern to match keys
   */
  invalidatePattern(pattern: RegExp): void {
    for (const key of this.cache.keys()) {
      if (pattern.test(key)) {
        this.cache.delete(key)
      }
    }
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * Get cache stats
   */
  stats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    }
  }
}

// Singleton instance
export const serverCache = new ServerCache()

// Cache key generators
export const CacheKeys = {
  CATEGORIES: 'categories:all',
  CATEGORY_BY_ID: (id: string) => `category:${id}`,
  BRANDS: 'brands:all',
  TAXES: 'taxes:all',
  ITEMS: (page: number = 1, limit: number = 50) => `items:page:${page}:${limit}`,
  ITEM_BY_ID: (id: string) => `item:${id}`,
  STORES: 'stores:all'
}
