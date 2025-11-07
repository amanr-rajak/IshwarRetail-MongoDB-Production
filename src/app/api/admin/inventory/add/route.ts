import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

interface AddInventoryItem {
  itemId: string
  storeId: string
  quantity: number
  unitCost: number
  batchNo?: string
  serialNo?: string
  expiryDate?: string
  binLocation?: string
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions || !session.user.permissions.includes('inventory:adjust')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { items, notes } = body as { items: AddInventoryItem[], notes?: string }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Items array is required' }, { status: 400 })
    }

    // Validate all items
    for (const item of items) {
      if (!item.itemId || !item.storeId || item.quantity === undefined || item.unitCost === undefined) {
        return NextResponse.json(
          { error: 'Each item must have itemId, storeId, quantity, and unitCost' },
          { status: 400 }
        )
      }

      if (item.quantity <= 0) {
        return NextResponse.json({ error: 'Quantity must be positive' }, { status: 400 })
      }

      // Verify item exists
      const dbItem = await prisma.item.findUnique({ where: { id: item.itemId } })
      if (!dbItem) {
        return NextResponse.json({ error: `Item ${item.itemId} not found` }, { status: 404 })
      }

      // Verify store exists
      const store = await prisma.store.findUnique({ where: { id: item.storeId } })
      if (!store) {
        return NextResponse.json({ error: `Store ${item.storeId} not found` }, { status: 404 })
      }
    }

    // Process all items in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const createdRecords = []

      for (const item of items) {
        // Check if inventory record exists
        const existingInventory = await tx.inventory.findFirst({
          where: {
            storeId: item.storeId,
            itemId: item.itemId,
            batchNo: item.batchNo || null
          }
        })

        if (existingInventory) {
          // Update existing inventory
          const currentQty = Number(existingInventory.quantity)
          const currentAvgCost = Number(existingInventory.avgCost)
          const newQty = currentQty + item.quantity
          
          // Calculate new average cost
          const newAvgCost = (
            (currentAvgCost * currentQty) + (item.unitCost * item.quantity)
          ) / newQty

          const updated = await tx.inventory.update({
            where: { id: existingInventory.id },
            data: {
              quantity: newQty,
              avgCost: newAvgCost,
              lastCost: item.unitCost,
              binLocation: item.binLocation || existingInventory.binLocation,
              ...(item.expiryDate && { expiryDate: new Date(item.expiryDate) })
            }
          })

          createdRecords.push(updated)
        } else {
          // Create new inventory record
          const created = await tx.inventory.create({
            data: {
              storeId: item.storeId,
              itemId: item.itemId,
              quantity: item.quantity,
              reservedQty: 0,
              avgCost: item.unitCost,
              lastCost: item.unitCost,
              batchNo: item.batchNo,
              serialNo: item.serialNo,
              binLocation: item.binLocation,
              ...(item.expiryDate && { expiryDate: new Date(item.expiryDate) })
            }
          })

          createdRecords.push(created)
        }

        // Create stock movement record
        await tx.stockMovement.create({
          data: {
            type: 'IN',
            itemId: item.itemId,
            toStoreId: item.storeId,
            quantity: item.quantity,
            unitCost: item.unitCost,
            referenceType: 'ADJUSTMENT',
            reason: 'Initial Stock Entry',
            notes: notes || 'Opening stock added',
            createdBy: session.user.id
          }
        })
      }

      return createdRecords
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'INVENTORY',
        description: `Added initial stock for ${items.length} item(s)`,
        newData: JSON.parse(JSON.stringify({ items, notes }))
      }
    })

    return NextResponse.json({
      success: true,
      message: `Successfully added inventory for ${items.length} item(s)`,
      data: result
    }, { status: 201 })

  } catch (error) {
    console.error('Add inventory error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
