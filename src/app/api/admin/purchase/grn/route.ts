import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

interface GRNItemData {
  itemId: string
  orderedQty: number
  receivedQty: number
  unitPrice: number
  batchNo?: string
  expiryDate?: string
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { 
      purchaseOrderId, 
      receivedDate, 
      notes,
      items 
    }: {
      purchaseOrderId: string
      receivedDate: string
      notes?: string
      items: GRNItemData[]
    } = await request.json()

    if (!purchaseOrderId || !items || items.length === 0) {
      return NextResponse.json(
        { error: 'Purchase order ID and items are required' },
        { status: 400 }
      )
    }

    // Get the purchase order
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: {
        items: {
          include: {
            item: true
          }
        },
        vendor: true
      }
    })

    if (!purchaseOrder) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    if (purchaseOrder.status !== 'APPROVED') {
      return NextResponse.json(
        { error: 'Can only receive from approved purchase orders' },
        { status: 400 }
      )
    }

    // Generate GRN number
    const grnCount = await prisma.goodsReceipt.count()
    const grnNumber = `GRN${String(grnCount + 1).padStart(6, '0')}`

    // Create GRN with items in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create GRN
      const grn = await tx.goodsReceipt.create({
        data: {
          grnNumber,
          purchaseOrderId,
          receivedDate: new Date(receivedDate),
          receivedBy: session.user.id!,
          notes
        }
      })

      // Create GRN items and update inventory
      for (const item of items) {
        // Create GRN item
        await tx.goodsReceiptItem.create({
          data: {
            goodsReceiptId: grn.id,
            itemId: item.itemId,
            orderedQty: item.orderedQty,
            receivedQty: item.receivedQty,
            unitPrice: item.unitPrice,
            batchNo: item.batchNo,
            expiryDate: item.expiryDate ? new Date(item.expiryDate) : null
          }
        })

        // Update inventory - check if item exists in store
        const existingInventory = await tx.inventory.findFirst({
          where: {
            storeId: purchaseOrder.storeId,
            itemId: item.itemId
          }
        })

        if (existingInventory) {
          // Update existing inventory - convert Decimal to number for arithmetic
          const currentQty = Number(existingInventory.quantity)
          const currentAvgCost = Number(existingInventory.avgCost)
          const newQty = currentQty + item.receivedQty
          
          await tx.inventory.update({
            where: { id: existingInventory.id },
            data: {
              quantity: newQty,
              lastCost: item.unitPrice,
              // Calculate new average cost
              avgCost: (
                (currentAvgCost * currentQty) +
                (item.unitPrice * item.receivedQty)
              ) / newQty
            }
          })
        } else {
          // Create new inventory record
          await tx.inventory.create({
            data: {
              storeId: purchaseOrder.storeId,
              itemId: item.itemId,
              quantity: item.receivedQty,
              reservedQty: 0,
              avgCost: item.unitPrice,
              lastCost: item.unitPrice,
              batchNo: item.batchNo
            }
          })
        }

        // Create stock movement record
        await tx.stockMovement.create({
          data: {
            type: 'IN',
            itemId: item.itemId,
            toStoreId: purchaseOrder.storeId,
            quantity: item.receivedQty,
            unitCost: item.unitPrice,
            referenceType: 'GRN',
            referenceId: grn.id,
            reason: `Goods received from ${purchaseOrder.vendor.name}`,
            createdBy: session.user.id
          }
        })

        // Update PO item received quantity
        const poItem = purchaseOrder.items.find(po => po.itemId === item.itemId)
        if (poItem) {
          await tx.purchaseOrderItem.update({
            where: { id: poItem.id },
            data: {
              receivedQty: Number(poItem.receivedQty) + item.receivedQty
            }
          })
        }
      }

      // Check if PO is fully received
      const updatedPO = await tx.purchaseOrder.findUnique({
        where: { id: purchaseOrderId },
        include: { items: true }
      })

      if (updatedPO) {
        const allItemsReceived = updatedPO.items.every(
          item => item.receivedQty >= item.quantity
        )
        const someItemsReceived = updatedPO.items.some(
          item => Number(item.receivedQty) > 0
        )

        let newStatus = updatedPO.status
        if (allItemsReceived) {
          newStatus = 'RECEIVED'
        } else if (someItemsReceived) {
          newStatus = 'PARTIALLY_RECEIVED'
        }

        if (newStatus !== updatedPO.status) {
          await tx.purchaseOrder.update({
            where: { id: purchaseOrderId },
            data: { status: newStatus }
          })
        }
      }

      return grn
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id!,
        action: 'CREATE',
        module: 'GRN',
        description: `Created GRN ${grnNumber} for PO ${purchaseOrder.poNumber}`,
        newData: { grnNumber, purchaseOrderId, itemCount: items.length }
      }
    })

    return NextResponse.json({
      message: 'Goods receipt created successfully',
      grn: result,
      grnNumber
    }, { status: 201 })

  } catch (error) {
    console.error('Error creating GRN:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const purchaseOrderId = searchParams.get('purchaseOrderId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where = purchaseOrderId ? { purchaseOrderId } : {}

    const grns = await prisma.goodsReceipt.findMany({
      where,
      include: {
        purchaseOrder: {
          include: {
            vendor: true
          }
        },
        items: {
          include: {
            item: {
              select: {
                id: true,
                sku: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.goodsReceipt.count({ where })

    return NextResponse.json({
      grns,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Error fetching GRNs:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}