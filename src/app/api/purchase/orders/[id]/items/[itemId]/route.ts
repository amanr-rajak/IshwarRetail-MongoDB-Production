import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id, itemId } = await params
    // Validate that PO exists and is in DRAFT status
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id }
    })

    if (!purchaseOrder) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    if (purchaseOrder.status !== 'DRAFT') {
      return NextResponse.json({ 
        error: 'Can only remove items from draft purchase orders' 
      }, { status: 400 })
    }

    // Find and delete the item
    const poItem = await prisma.purchaseOrderItem.findUnique({
      where: { id: itemId }
    })

    if (!poItem || poItem.purchaseOrderId !== id) {
      return NextResponse.json({ error: 'Item not found in this purchase order' }, { status: 404 })
    }

    await prisma.purchaseOrderItem.delete({
      where: { id: itemId }
    })

    // Recalculate PO totals
    const remainingItems = await prisma.purchaseOrderItem.findMany({
      where: { purchaseOrderId: id }
    })

    const subtotal = remainingItems.reduce((sum, item) => sum + Number(item.total), 0)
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

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing item from purchase order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}