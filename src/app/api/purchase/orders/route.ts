import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.permissions || !session.user.permissions.includes('purchase:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const purchaseOrders = await prisma.purchaseOrder.findMany({
      include: {
        vendor: {
          select: {
            id: true,
            code: true,
            name: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(purchaseOrders)
  } catch (error) {
    console.error('Purchase orders fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.permissions || !session.user.permissions.includes('purchase:create')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const { vendorId, storeId, expectedDate, notes } = data

    // Validate required fields
    if (!vendorId || !storeId) {
      return NextResponse.json({ error: 'Vendor and Store are required' }, { status: 400 })
    }

    // Verify vendor exists
    const vendor = await prisma.vendor.findUnique({
      where: { id: vendorId }
    })

    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    // Verify store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId }
    })

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 })
    }

    // Generate PO number
    const lastPO = await prisma.purchaseOrder.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { poNumber: true }
    })

    let poNumber = 'PO-000001'
    if (lastPO?.poNumber) {
      const lastNumber = parseInt(lastPO.poNumber.replace('PO-', ''))
      poNumber = `PO-${String(lastNumber + 1).padStart(6, '0')}`
    }

    // Create purchase order
    const purchaseOrder = await prisma.purchaseOrder.create({
      data: {
        poNumber,
        vendorId,
        storeId,
        status: 'DRAFT',
        subtotal: 0,
        taxTotal: 0,
        total: 0,
        orderDate: new Date(),
        expectedDate: expectedDate ? new Date(expectedDate) : null,
        notes,
        createdBy: session.user.id
      },
      include: {
        vendor: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        store: {
          select: {
            id: true,
            code: true,
            name: true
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
        description: `Created purchase order: ${purchaseOrder.poNumber}`,
        newData: purchaseOrder
      }
    })

    return NextResponse.json(purchaseOrder, { status: 201 })
  } catch (error) {
    console.error('Purchase order creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
