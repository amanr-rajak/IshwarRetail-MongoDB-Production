import { NextRequest, NextResponse } from 'next/server'
import { fastMongo } from '@/lib/fast-mongo'
import { CacheManager } from '@/lib/mongodb'

export async function GET(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const storeId = searchParams.get('storeId')
    const limit = parseInt(searchParams.get('limit') || '50')
    const includeInventory = searchParams.get('includeInventory') === 'true'

    // Cache key for this specific request
    const cacheKey = `api:items:${search}:${storeId}:${limit}:${includeInventory}`
    
    // Try cache first
    const cached = await CacheManager.get(cacheKey)
    if (cached) {
      const responseTime = Date.now() - startTime
      console.log(`✅ Cache hit for items API (${responseTime}ms)`)
      
      return NextResponse.json(cached, {
        headers: {
          'X-Cache': 'HIT',
          'X-Response-Time': `${responseTime}ms`
        }
      })
    }

    let results = []
    let total = 0

    if (search) {
      // Search items
      results = await fastMongo.searchItems(search, storeId || undefined, limit)
      total = results.length
    } else if (includeInventory && storeId) {
      // Get items with inventory for specific store
      results = await fastMongo.getItemsWithInventory(storeId, limit)
      total = results.length
    } else {
      // Get all items
      results = await fastMongo.find(
        'items',
        { isActive: true },
        { 
          limit,
          sort: { name: 1 }
        }
      )
      total = results.length
    }

    const responseData = {
      items: results,
      total,
      meta: {
        cached: false,
        responseTime: Date.now() - startTime,
        timestamp: new Date().toISOString()
      }
    }

    // Cache the response for fast subsequent requests
    await CacheManager.set(cacheKey, responseData, 60) // 1 min cache

    console.log(`🚀 Fast MongoDB API response (${responseData.meta.responseTime}ms)`)

    return NextResponse.json(responseData, {
      headers: {
        'Cache-Control': 'public, max-age=60',
        'X-Cache': 'MISS',
        'X-Response-Time': `${responseData.meta.responseTime}ms`
      }
    })

  } catch (error) {
    console.error('❌ MongoDB API Error:', error)
    const responseTime = Date.now() - startTime
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        meta: {
          responseTime,
          timestamp: new Date().toISOString()
        }
      },
      { 
        status: 500,
        headers: {
          'X-Response-Time': `${responseTime}ms`
        }
      }
    )
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    const body = await request.json()
    
    // Validate required fields
    if (!body.name || !body.sellingPrice || !body.costPrice || !body.mrp) {
      return NextResponse.json(
        { error: 'Missing required fields: name, sellingPrice, costPrice, mrp' },
        { status: 400 }
      )
    }

    // Create item with MongoDB
    const item = await fastMongo.insertOne('items', {
      ...body,
      isActive: body.isActive ?? true,
      isOnline: body.isOnline ?? true,
      trackStock: body.trackStock ?? true,
      allowBackorder: body.allowBackorder ?? false
    })

    // Invalidate related caches
    await CacheManager.invalidatePattern('api:items:*')
    await CacheManager.invalidatePattern('items:*')

    const responseTime = Date.now() - startTime
    console.log(`✅ Item created via MongoDB (${responseTime}ms)`)

    return NextResponse.json({
      item,
      meta: {
        responseTime,
        timestamp: new Date().toISOString()
      }
    }, { 
      status: 201,
      headers: {
        'X-Response-Time': `${responseTime}ms`
      }
    })

  } catch (error) {
    console.error('❌ MongoDB Item Creation Error:', error)
    const responseTime = Date.now() - startTime
    
    return NextResponse.json(
      { 
        error: 'Failed to create item',
        meta: {
          responseTime,
          timestamp: new Date().toISOString()
        }
      },
      { 
        status: 500,
        headers: {
          'X-Response-Time': `${responseTime}ms`
        }
      }
    )
  }
}