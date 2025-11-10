import { NextRequest, NextResponse } from 'next/server'
import { fastMongo } from '@/lib/fast-mongo'
import { CacheManager } from '@/lib/mongodb'

export async function GET(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const storeId = searchParams.get('storeId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const includeInventory = searchParams.get('includeInventory') === 'true'

    // Cache key for this specific request
    const cacheKey = `api:items:${search}:${storeId}:${page}:${limit}:${includeInventory}`
    
    // Try cache first
    const cached = await CacheManager.get(cacheKey)
    if (cached) {
      const responseTime = Date.now() - startTime
      console.log(`✅ Cache hit for items API (${responseTime}ms)`)
      
      return NextResponse.json({
        ...cached as Record<string, unknown>,
        _meta: {
          ...(cached as Record<string, unknown>)._meta,
          cached: true,
          responseTime
        }
      })
    }

    let results: unknown[] = []
    let total = 0

    if (search) {
      // Search items
      results = await fastMongo.searchItems(search, storeId || undefined, limit) as unknown[]
      total = Array.isArray(results) ? results.length : 0
    } else if (includeInventory && storeId) {
      // Get items with inventory for specific store
      results = await fastMongo.getItemsWithInventory(storeId, limit)
      total = results.length
    } else {
      // Get all items with pagination
      const skip = (page - 1) * limit
      results = await fastMongo.find(
        'items',
        { isActive: true },
        { 
          limit,
          skip,
          sort: { name: 1 }
        }
      )
      
      // Get total count for pagination (cached separately)
      const countCacheKey = 'items:total:active'
      total = await CacheManager.get(countCacheKey) as number
      if (!total) {
        const db = await fastMongo['getDb']()
        total = await db.collection('items').countDocuments({ isActive: true })
        await CacheManager.set(countCacheKey, total, 600) // 10 min cache for count
      }
    }

    const responseData = {
      items: results,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      },
      _meta: {
        cached: false,
        responseTime: Date.now() - startTime,
        timestamp: new Date().toISOString()
      }
    }

    // Cache the response for fast subsequent requests
    await CacheManager.set(cacheKey, responseData, 60) // 1 min cache

    console.log(`🚀 Fast MongoDB API response (${responseData._meta.responseTime}ms)`)

    return NextResponse.json(responseData, {
      headers: {
        'Cache-Control': 'public, max-age=60', // Browser cache
        'X-Response-Time': `${responseData._meta.responseTime}ms`
      }
    })

  } catch (error) {
    console.error('❌ MongoDB API Error:', error)
    const responseTime = Date.now() - startTime
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        _meta: {
          responseTime,
          timestamp: new Date().toISOString()
        }
      },
      { status: 500 }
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
      _meta: {
        responseTime,
        timestamp: new Date().toISOString()
      }
    }, { status: 201 })

  } catch (error) {
    console.error('❌ MongoDB Item Creation Error:', error)
    const responseTime = Date.now() - startTime
    
    return NextResponse.json(
      { 
        error: 'Failed to create item',
        _meta: {
          responseTime,
          timestamp: new Date().toISOString()
        }
      },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    const body = await request.json()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Item ID is required' }, { status: 400 })
    }

    // Update item
    const updatedItem = await fastMongo.updateOne(
      'items',
      { _id: id },
      body
    )

    if (!updatedItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    // Invalidate related caches
    await CacheManager.invalidatePattern('api:items:*')
    await CacheManager.invalidatePattern('items:*')

    const responseTime = Date.now() - startTime
    console.log(`✅ Item updated via MongoDB (${responseTime}ms)`)

    return NextResponse.json({
      item: updatedItem,
      _meta: {
        responseTime,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('❌ MongoDB Item Update Error:', error)
    const responseTime = Date.now() - startTime
    
    return NextResponse.json(
      { 
        error: 'Failed to update item',
        _meta: {
          responseTime,
          timestamp: new Date().toISOString()
        }
      },
      { status: 500 }
    )
  }
}