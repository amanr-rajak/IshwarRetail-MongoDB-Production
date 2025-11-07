import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { z } from 'zod'

// Validation schemas
const purchaseOrderItemSchema = z.object({
  itemId: z.string(),
  quantity: z.number().min(0.001),
  unitPrice: z.number().min(0),
})

const purchaseOrderCreateSchema = z.object({
  vendorId: z.string(),
  expectedDate: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(purchaseOrderItemSchema).min(1),
})



export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('purchase:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const status = searchParams.get('status')
    const vendorId = searchParams.get('vendorId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    // Build where clause
    const where: Record<string, unknown> = {}
    
    if (search) {
      where.OR = [
        { poNumber: { contains: search, mode: 'insensitive' } },
        { vendor: { name: { contains: search, mode: 'insensitive' } } },
        { notes: { contains: search, mode: 'insensitive' } }
      ]
    }

    if (status && status !== 'all') {
      where.status = status
    }

    if (vendorId && vendorId !== 'all') {
      where.vendorId = vendorId
    }

    const [purchaseOrders, total] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where,
        include: {
          vendor: {
            select: { id: true, name: true, code: true, phone: true, email: true }
          },
          items: {
            include: {
              item: {
                select: { id: true, sku: true, name: true }
              }
            }
          },
          _count: {
            select: { receipts: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.purchaseOrder.count({ where })
    ])

    return NextResponse.json({
      purchaseOrders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Purchase orders fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('purchase:create')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const data = purchaseOrderCreateSchema.parse(body)

    // Generate PO number
    const count = await prisma.purchaseOrder.count()
    const poNumber = `PO${String(count + 1).padStart(6, '0')}`

    // Calculate totals
    let subtotal = 0
    const itemsWithTotals = data.items.map(item => {
      const total = item.quantity * item.unitPrice
      subtotal += total
      return { ...item, total }
    })

    // For now, assume 18% tax (could be made configurable)
    const taxRate = 0.18
    const taxTotal = subtotal * taxRate
    const total = subtotal + taxTotal

    // Create PO with items
    const purchaseOrder = await prisma.purchaseOrder.create({
      data: {
        poNumber,
        vendorId: data.vendorId,
        storeId: session.user.store?.id || 'default-store-id',
        status: 'DRAFT',
        subtotal,
        taxTotal,
        total,
        expectedDate: data.expectedDate ? new Date(data.expectedDate) : null,
        notes: data.notes,
        createdBy: session.user.id,
        items: {
          create: itemsWithTotals.map(item => ({
            itemId: item.itemId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.total
          }))
        }
      },
      include: {
        vendor: true,
        items: {
          include: {
            item: true
          }
        }
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'PURCHASE_ORDER',
        description: `Created purchase order ${poNumber}`,
        newData: {
          poNumber,
          vendorId: data.vendorId,
          total,
          itemCount: data.items.length
        }
      }
    })

    return NextResponse.json(purchaseOrder, { status: 201 })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: error.issues }, { status: 400 })
    }
    console.error('Purchase order creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}