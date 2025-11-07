import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

interface TransferRequest {
  fromStoreId: string
  toStoreId: string
  itemId: string
  quantity: number
  reason?: string
  notes?: string
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const storeId = searchParams.get('storeId')
    
    const where: Record<string, unknown> = {}
    if (storeId) {
      where.OR = [
        { fromStoreId: storeId },
        { toStoreId: storeId }
      ]
    }

    const transfers = await prisma.stockMovement.findMany({
      where: {
        type: 'TRANSFER',
        ...where
      },
      include: {
        item: {
          select: {
            id: true,
            sku: true,
            name: true
          }
        },
        fromStore: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        toStore: {
          select: {
            id: true,
            code: true,
            name: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(transfers)
  } catch (error) {
    console.error('Transfer fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data: TransferRequest = await request.json()

    // Validate required fields
    if (!data.fromStoreId || !data.toStoreId || !data.itemId || !data.quantity) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check if source and destination are different
    if (data.fromStoreId === data.toStoreId) {
      return NextResponse.json({ error: 'Source and destination stores must be different' }, { status: 400 })
    }

    // Check source store inventory
    const sourceInventory = await prisma.inventory.findFirst({
      where: {
        storeId: data.fromStoreId,
        itemId: data.itemId,
        batchNo: null
      }
    })

    if (!sourceInventory || Number(sourceInventory.quantity) < data.quantity) {
      return NextResponse.json({ error: 'Insufficient inventory in source store' }, { status: 400 })
    }

    // Create transfer record
    const result = await prisma.$transaction(async (tx) => {
      // Create stock movement record for transfer out
      const transferOut = await tx.stockMovement.create({
        data: {
          type: 'OUT',
          itemId: data.itemId,
          fromStoreId: data.fromStoreId,
          toStoreId: data.toStoreId,
          quantity: data.quantity,
          unitCost: sourceInventory.avgCost,
          referenceType: 'TRANSFER',
          reason: data.reason || 'Store Transfer',
          notes: data.notes,
          createdBy: session.user.id
        }
      })

      // Create stock movement record for transfer in
      const transferIn = await tx.stockMovement.create({
        data: {
          type: 'IN',
          itemId: data.itemId,
          fromStoreId: data.fromStoreId,
          toStoreId: data.toStoreId,
          quantity: data.quantity,
          unitCost: sourceInventory.avgCost,
          referenceType: 'TRANSFER',
          referenceId: transferOut.id, // Link to the out movement
          reason: data.reason || 'Store Transfer',
          notes: data.notes,
          createdBy: session.user.id
        }
      })

      // Update source store inventory (reduce)
      await tx.inventory.update({
        where: { id: sourceInventory.id },
        data: {
          quantity: Number(sourceInventory.quantity) - data.quantity
        }
      })

      // Update or create destination store inventory (increase)
      const destInventory = await tx.inventory.findFirst({
        where: {
          storeId: data.toStoreId,
          itemId: data.itemId,
          batchNo: null
        }
      })

      if (destInventory) {
        await tx.inventory.update({
          where: { id: destInventory.id },
          data: {
            quantity: Number(destInventory.quantity) + data.quantity,
            // Update average cost
            avgCost: ((Number(destInventory.quantity) * Number(destInventory.avgCost)) + 
                     (data.quantity * Number(sourceInventory.avgCost))) / 
                     (Number(destInventory.quantity) + data.quantity)
          }
        })
      } else {
        await tx.inventory.create({
          data: {
            storeId: data.toStoreId,
            itemId: data.itemId,
            quantity: data.quantity,
            avgCost: sourceInventory.avgCost,
            lastCost: sourceInventory.avgCost,
            reservedQty: 0
          }
        })
      }

      return { transferOut, transferIn }
    })

    return NextResponse.json({
      success: true,
      transfer: result.transferOut
    }, { status: 201 })

  } catch (error) {
    console.error('Transfer creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}