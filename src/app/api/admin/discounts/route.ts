import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search')
    const type = searchParams.get('type')

    const where: any = {}
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ]
    }

    if (type) {
      where.type = type
    }

    const discounts = await prisma.discount.findMany({
      where,
      include: {
        usageHistory: {
          select: {
            id: true,
            discountAmount: true,
            usedAt: true,
            customer: {
              select: { name: true }
            }
          },
          orderBy: { usedAt: 'desc' },
          take: 5
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.discount.count({ where })

    return NextResponse.json({
      discounts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Discounts fetch error:', error)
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
    if (!data.name || !data.type || !data.startDate || !data.endDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Validate discount type specific fields
    if (data.type === 'PERCENTAGE' && !data.percentageOff) {
      return NextResponse.json({ error: 'Percentage off required for percentage discount' }, { status: 400 })
    }

    if (data.type === 'FIXED_AMOUNT' && !data.fixedAmountOff) {
      return NextResponse.json({ error: 'Fixed amount required for fixed discount' }, { status: 400 })
    }

    if (data.type === 'BUY_X_GET_Y' && (!data.buyQuantity || !data.getQuantity)) {
      return NextResponse.json({ error: 'Buy and get quantities required for buy X get Y discount' }, { status: 400 })
    }

    // Check if code is unique (if provided)
    if (data.code) {
      const existingDiscount = await prisma.discount.findUnique({
        where: { code: data.code }
      })

      if (existingDiscount) {
        return NextResponse.json({ error: 'Discount code already exists' }, { status: 400 })
      }
    }

    const discount = await prisma.discount.create({
      data: {
        name: data.name,
        description: data.description,
        code: data.code,
        type: data.type,
        percentageOff: data.percentageOff ? parseFloat(data.percentageOff) : null,
        fixedAmountOff: data.fixedAmountOff ? parseFloat(data.fixedAmountOff) : null,
        buyQuantity: data.buyQuantity ? parseInt(data.buyQuantity) : null,
        getQuantity: data.getQuantity ? parseInt(data.getQuantity) : null,
        minOrderAmount: data.minOrderAmount ? parseFloat(data.minOrderAmount) : null,
        maxDiscount: data.maxDiscount ? parseFloat(data.maxDiscount) : null,
        applicableToItems: data.applicableToItems || null,
        applicableToCategories: data.applicableToCategories || null,
        applicableToStores: data.applicableToStores || null,
        maxUsageCount: data.maxUsageCount ? parseInt(data.maxUsageCount) : null,
        usagePerCustomer: data.usagePerCustomer ? parseInt(data.usagePerCustomer) : null,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        priority: data.priority || 0,
        isActive: data.isActive !== false,
        createdBy: session.user.id
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'DISCOUNTS',
        description: `Created discount: ${discount.name}`,
        newData: discount
      }
    })

    return NextResponse.json(discount, { status: 201 })
  } catch (error) {
    console.error('Discount creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}