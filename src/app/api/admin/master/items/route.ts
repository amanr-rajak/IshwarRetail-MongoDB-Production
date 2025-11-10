import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { serverCache, CacheKeys } from '@/lib/cache'

const itemSchema = z.object({
  sku: z.string().min(1, 'SKU is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  barcode: z.string().optional(),
  mrp: z.number().min(0, 'MRP must be positive'),
  sellingPrice: z.number().min(0, 'Selling price must be positive'),
  costPrice: z.number().min(0, 'Cost price must be positive'),
  categoryId: z.string().optional(),
  brandId: z.string().optional(),
  taxId: z.string().optional(),
  isActive: z.boolean().default(true),
  isOnline: z.boolean().default(true),
  trackStock: z.boolean().default(true)
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const search = searchParams.get('search')
    const categoryId = searchParams.get('categoryId')
    const status = searchParams.get('status')

    interface WhereClause {
      OR?: Array<{
        name?: { contains: string; mode: 'insensitive' }
        sku?: { contains: string; mode: 'insensitive' }
        barcode?: { contains: string }
      }>
      categoryId?: string
      isActive?: boolean
    }

    const where: WhereClause = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { barcode: { contains: search } }
      ]
    }

    if (categoryId) {
      where.categoryId = categoryId
    }

    if (status === 'active') {
      where.isActive = true
    } else if (status === 'inactive') {
      where.isActive = false
    }

    // Try cache first for common queries
    const cacheKey = `items:${page}:${limit}:${search || ''}:${categoryId || ''}:${status || ''}`
    const cached = serverCache.get<{ items: unknown[]; pagination: unknown }>(cacheKey)
    
    if (cached) {
      return NextResponse.json(cached, {
        headers: { 'X-Cache': 'HIT' }
      })
    }

    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        select: {
          id: true,
          sku: true,
          name: true,
          description: true,
          barcode: true,
          mrp: true,
          sellingPrice: true,
          costPrice: true,
          isActive: true,
          isOnline: true,
          trackStock: true,
          createdAt: true,
          updatedAt: true,
          categoryId: true,
          brandId: true,
          taxId: true,
          category: { select: { id: true, name: true } },
          brand: { select: { id: true, name: true } },
          tax: { select: { id: true, name: true, rate: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.item.count({ where })
    ])

    const result = {
      items,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }

    // Cache for 1 minute
    serverCache.set(cacheKey, result, 60000)

    return NextResponse.json(result, {
      headers: { 'X-Cache': 'MISS' }
    })
  } catch (error) {
    console.error('Items fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = itemSchema.parse(body)

    // Check if SKU already exists
    const existingItem = await prisma.item.findUnique({
      where: { sku: validatedData.sku }
    })

    if (existingItem) {
      return NextResponse.json({ error: 'SKU already exists' }, { status: 400 })
    }

    // Check if barcode already exists (if provided)
    if (validatedData.barcode) {
      const existingBarcode = await prisma.item.findUnique({
        where: { barcode: validatedData.barcode }
      })

      if (existingBarcode) {
        return NextResponse.json({ error: 'Barcode already exists' }, { status: 400 })
      }
    }

    const item = await prisma.item.create({
      data: {
        ...validatedData,
        createdBy: session.user.id
      },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        tax: { select: { id: true, name: true, rate: true } }
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'ITEMS',
        description: `Created item: ${item.name}`,
        newData: item
      }
    })

    // Invalidate items cache
    serverCache.invalidatePattern(/^items:/)

    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Item creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}