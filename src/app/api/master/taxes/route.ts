import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { serverCache, CacheKeys } from '@/lib/cache'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check cache first
    const cacheKey = CacheKeys.TAXES
    const cached = serverCache.get(cacheKey)
    
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          'X-Cache': 'HIT',
          'Cache-Control': 'public, max-age=300'
        }
      })
    }

    const taxes = await prisma.tax.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        rate: true,
        type: true,
        description: true,
        isActive: true
      }
    })

    // Cache for 5 minutes (taxes change infrequently)
    serverCache.set(cacheKey, taxes, 300)

    return NextResponse.json(taxes, {
      headers: {
        'X-Cache': 'MISS',
        'Cache-Control': 'public, max-age=300'
      }
    })
  } catch (error) {
    console.error('Taxes fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    // Validate required fields
    if (!data.name || data.rate === undefined || !data.type) {
      return NextResponse.json({ error: 'Name, rate, and type are required' }, { status: 400 })
    }

    const tax = await prisma.tax.create({
      data: {
        name: data.name,
        rate: parseFloat(data.rate),
        type: data.type,
        description: data.description || null,
        isActive: data.isActive ?? true
      }
    })

    // Invalidate cache
    serverCache.invalidate(CacheKeys.TAXES)

    return NextResponse.json(tax, { status: 201 })
  } catch (error) {
    console.error('Tax creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}