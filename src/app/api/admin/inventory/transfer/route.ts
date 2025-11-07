import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { itemId, fromStoreId, toStoreId, quantity, reason } = body

    // Validate required fields
    if (!itemId || !fromStoreId || !toStoreId || !quantity) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check source inventory
    const sourceInventory = await prisma.inventory.findFirst({
      where: {
        storeId: fromStoreId,
        itemId: itemId
      }
    })

    if (!sourceInventory || Number(sourceInventory.quantity) < Number(quantity)) {
      return NextResponse.json({ error: 'Insufficient stock in source store' }, { status: 400 })
    }

    // Create transfer transaction
    await prisma.$transaction(async (tx) => {
      // Create stock movements
      await tx.stockMovement.create({
        data: {
          type: 'OUT',
          itemId,
          fromStoreId,
          toStoreId,
          quantity,
          unitCost: sourceInventory.avgCost,
          referenceType: 'TRANSFER',
          reason,
          createdBy: session.user.id
        }
      })

      await tx.stockMovement.create({
        data: {
          type: 'IN',
          itemId,
          fromStoreId,
          toStoreId,
          quantity,
          unitCost: sourceInventory.avgCost,
          referenceType: 'TRANSFER',
          reason,
          createdBy: session.user.id
        }
      })

      // Update source inventory
      await tx.inventory.update({
        where: { id: sourceInventory.id },
        data: {
          quantity: Number(sourceInventory.quantity) - Number(quantity)
        }
      })

      // Update or create destination inventory
      const destInventory = await tx.inventory.findFirst({
        where: {
          storeId: toStoreId,
          itemId: itemId
        }
      })

      if (destInventory) {
        await tx.inventory.update({
          where: { id: destInventory.id },
          data: {
            quantity: Number(destInventory.quantity) + Number(quantity)
          }
        })
      } else {
        await tx.inventory.create({
          data: {
            storeId: toStoreId,
            itemId,
            quantity: Number(quantity),
            avgCost: sourceInventory.avgCost,
            lastCost: sourceInventory.avgCost
          }
        })
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Transfer error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
