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

    interface WhereClause {
      OR?: Array<{
        code?: { contains: string; mode: 'insensitive' }
        name?: { contains: string; mode: 'insensitive' }
      }>
    }

    const where: WhereClause = {}
    
    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } }
      ]
    }

    const coupons = await prisma.coupon.findMany({
      where,
      include: {
        discount: {
          select: {
            id: true,
            name: true,
            type: true,
            percentageOff: true,
            fixedAmountOff: true
          }
        },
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

    const total = await prisma.coupon.count({ where })

    return NextResponse.json({
      coupons,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Coupons fetch error:', error)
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
    if (!data.code || !data.name || !data.discountId || !data.expiryDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check if code is unique
    const existingCoupon = await prisma.coupon.findUnique({
      where: { code: data.code }
    })

    if (existingCoupon) {
      return NextResponse.json({ error: 'Coupon code already exists' }, { status: 400 })
    }

    // Verify discount exists
    const discount = await prisma.discount.findUnique({
      where: { id: data.discountId }
    })

    if (!discount) {
      return NextResponse.json({ error: 'Discount not found' }, { status: 404 })
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: data.code,
        name: data.name,
        description: data.description,
        discountId: data.discountId,
        isOneTimeUse: data.isOneTimeUse !== false,
        maxUsage: data.maxUsage || 1,
        expiryDate: new Date(data.expiryDate),
        generatedFor: data.generatedFor || null,
        campaignId: data.campaignId || null,
        isActive: data.isActive !== false,
        createdBy: session.user.id
      },
      include: {
        discount: true
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'COUPONS',
        description: `Created coupon: ${coupon.code}`,
        newData: coupon
      }
    })

    return NextResponse.json(coupon, { status: 201 })
  } catch (error) {
    console.error('Coupon creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}