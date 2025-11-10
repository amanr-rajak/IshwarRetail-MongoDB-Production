import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { Prisma } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('items:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const active = searchParams.get('active')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where: Prisma.ItemWhereInput = {}
    
    // Filter by active status if specified
    if (active === 'true') {
      where.isActive = true
    }

    // Add search filter if provided
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { barcode: { contains: search } },
        { description: { contains: search } }
      ]
    }

    const items = await prisma.item.findMany({
      where,
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        tax: { select: { id: true, name: true, rate: true } }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.item.count({ where })

    return NextResponse.json({
      items,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Items fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('items:create')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    // Validate required fields
    if (!data.name || data.mrp === undefined || data.sellingPrice === undefined || data.costPrice === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check if barcode already exists (if provided)
    if (data.barcode) {
      const existingItem = await prisma.item.findUnique({
        where: { barcode: data.barcode }
      })

      if (existingItem) {
        return NextResponse.json({ error: 'Barcode already exists' }, { status: 400 })
      }
    }

    const item = await prisma.item.create({
      data: {
        name: data.name,
        description: data.description,
        mrp: data.mrp,
        sellingPrice: data.sellingPrice,
        costPrice: data.costPrice,
        barcode: data.barcode,
        categoryId: data.categoryId || null,
        brandId: data.brandId || null,
        taxId: data.taxId || null,
        isActive: data.isActive ?? true,
        isOnline: data.isOnline ?? true,
        trackStock: data.trackStock ?? true,
        allowBackorder: data.allowBackorder ?? false,
        weight: data.weight,
        dimensions: data.dimensions,
        images: data.images,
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
        description: `Created item: ${item.name}${item.barcode ? ` (${item.barcode})` : ''}`,
        newData: item
      }
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    console.error('Item creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}