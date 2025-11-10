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
    const cached = serverCache.get(CacheKeys.BRANDS)
    if (cached) {
      return NextResponse.json(cached, {
        headers: { 'X-Cache': 'HIT' }
      })
    }

    const brands = await prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        logo: true,
        website: true,
        isActive: true
      }
    })

    // Cache for 5 minutes
    serverCache.set(CacheKeys.BRANDS, brands, 300000)

    return NextResponse.json(brands, {
      headers: { 'X-Cache': 'MISS' }
    })

    return NextResponse.json(brands)
  } catch (error) {
    console.error('Brands fetch error:', error)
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
    if (!data.name) {
      return NextResponse.json({ error: 'Brand name is required' }, { status: 400 })
    }

    // Check if brand name already exists
    const existingBrand = await prisma.brand.findUnique({
      where: { name: data.name }
    })

    if (existingBrand) {
      return NextResponse.json({ error: 'Brand name already exists' }, { status: 400 })
    }

    const brand = await prisma.brand.create({
      data: {
        name: data.name,
        description: data.description || null,
        logo: data.logo || null,
        website: data.website || null,
        isActive: data.isActive ?? true
      }
    })

    // Invalidate brands cache
    serverCache.invalidate(CacheKeys.BRANDS)

    return NextResponse.json(brand, { status: 201 })
  } catch (error) {
    console.error('Brand creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}