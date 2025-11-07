import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const { itemId, quantity, unitPrice } = await request.json()

    // Validate that PO exists and is in DRAFT status
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id }
    })

    if (!purchaseOrder) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    if (purchaseOrder.status !== 'DRAFT') {
      return NextResponse.json({ 
        error: 'Can only add items to draft purchase orders' 
      }, { status: 400 })
    }

    // Check if item already exists in this PO
    const existingItem = await prisma.purchaseOrderItem.findFirst({
      where: {
        purchaseOrderId: id,
        itemId: itemId
      }
    })

    if (existingItem) {
      return NextResponse.json({ 
        error: 'Item already exists in this purchase order' 
      }, { status: 400 })
    }

    // Validate item exists
    const item = await prisma.item.findUnique({
      where: { id: itemId }
    })

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    const total = quantity * unitPrice

    // Create the PO item
    const poItem = await prisma.purchaseOrderItem.create({
      data: {
        purchaseOrderId: id,
        itemId,
        quantity,
        unitPrice,
        total
      },
      include: {
        item: {
          select: {
            id: true,
            name: true,
            sku: true
          }
        }
      }
    })

    // Recalculate PO totals
    const allItems = await prisma.purchaseOrderItem.findMany({
      where: { purchaseOrderId: id }
    })

    const subtotal = allItems.reduce((sum, item) => sum + Number(item.total), 0)
    const taxTotal = subtotal * 0.18 // 18% GST - should be configurable
    const totalAmount = subtotal + taxTotal

    // Update PO totals
    await prisma.purchaseOrder.update({
      where: { id },
      data: {
        subtotal,
        taxTotal,
        total: totalAmount
      }
    })

    return NextResponse.json(poItem, { status: 201 })
  } catch (error) {
    console.error('Error adding item to purchase order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}