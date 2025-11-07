import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { SaleChannel, SaleStatus, PaymentStatus } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const status = searchParams.get('status')
    const paymentStatus = searchParams.get('paymentStatus')
    const channel = searchParams.get('channel')
    const storeId = searchParams.get('storeId')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    const where: {
      status?: SaleStatus
      channel?: SaleChannel
      storeId?: string
      paymentStatus?: PaymentStatus
      saleDate?: {
        gte?: Date
        lte?: Date
      }
    } = {}
    
    if (status) where.status = status as SaleStatus
    if (channel) where.channel = channel as SaleChannel
    if (storeId) where.storeId = storeId
    if (paymentStatus) where.paymentStatus = paymentStatus as PaymentStatus
    if (dateFrom || dateTo) {
      where.saleDate = {}
      if (dateFrom) where.saleDate.gte = new Date(dateFrom)
      if (dateTo) where.saleDate.lte = new Date(dateTo + 'T23:59:59.999Z')
    }

    // Filter by user's store if not admin
    if (session.user.role?.name !== 'Administrator') {
      where.storeId = session.user.store?.id
    }

    const orders = await prisma.sale.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true
          }
        },
        store: {
          select: {
            id: true,
            name: true,
            code: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.sale.count({ where })

    return NextResponse.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Sales orders fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions || !session.user.permissions.includes('sales:create')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    // Generate sale number
    const saleCount = await prisma.sale.count()
    const saleNumber = `SO${(saleCount + 1).toString().padStart(6, '0')}`

    const order = await prisma.sale.create({
      data: {
        saleNumber,
        channel: data.channel || 'POS',
        storeId: session.user.store?.id || data.storeId,
        customerId: data.customerId,
        userId: session.user.id,
        status: 'DRAFT',
        subtotal: data.subtotal || 0,
        taxTotal: data.taxTotal || 0,
        discountTotal: data.discountTotal || 0,
        total: data.total || 0,
        pointsEarned: data.pointsEarned || 0,
        pointsRedeemed: data.pointsRedeemed || 0,
        paymentStatus: 'PENDING',
        saleDate: new Date(),
        notes: data.notes
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true
          }
        },
        store: {
          select: {
            id: true,
            name: true,
            code: true
          }
        }
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'SALES',
        description: `Created sales order: ${order.saleNumber}`,
        newData: order
      }
    })

    return NextResponse.json(order, { status: 201 })
  } catch (error) {
    console.error('Sales order creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}