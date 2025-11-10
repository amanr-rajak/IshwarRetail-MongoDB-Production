import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('inventory:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const storeId = searchParams.get('storeId')
    
    const adjustments = await prisma.stockMovement.findMany({
      where: {
        type: 'ADJUSTMENT',
        ...(storeId && { toStoreId: storeId })
      },
      include: {
        item: {
          select: {
            id: true,
            name: true,
            barcode: true,
            description: true,
            brand: { select: { id: true, name: true } }
          }
        },
        toStore: {
          select: {
            id: true,
            name: true,
            code: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    })

    return NextResponse.json(adjustments)
  } catch (error) {
    console.error('Error fetching adjustments:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('inventory:adjust')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { storeId, itemId, adjustmentType, quantity, reason, notes, costAdjustment } = await request.json()

    // Validate required fields
    if (!storeId || !itemId || !adjustmentType || quantity === undefined || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Enhanced validation for adjustment types
    const validAdjustmentTypes = ['SET', 'INCREASE', 'DECREASE', 'DAMAGE', 'LOSS', 'FOUND', 'EXPIRED', 'RETURNED']
    if (!validAdjustmentTypes.includes(adjustmentType)) {
      return NextResponse.json({ error: 'Invalid adjustment type' }, { status: 400 })
    }

    const result = await prisma.$transaction(async (tx) => {
      // Get current inventory with item details for costing
      const currentInventory = await tx.inventory.findFirst({
        where: {
          storeId,
          itemId,
          batchNo: null
        },
        include: {
          item: {
            select: {
              costPrice: true,
              name: true,
              barcode: true,
              description: true,
              brand: { select: { id: true, name: true } }
            }
          }
        }
      })

      const currentQty = currentInventory?.quantity || 0
      const itemCostPrice = currentInventory?.item?.costPrice || costAdjustment || 0
      
      // Calculate new quantity based on adjustment type
      let newQuantity: number
      let movementType: 'IN' | 'OUT' | 'ADJUSTMENT'
      let actualAdjustment: number
      const currentQtyNum = Number(currentQty)

      switch (adjustmentType) {
        case 'SET':
          newQuantity = quantity
          actualAdjustment = quantity - currentQtyNum
          movementType = 'ADJUSTMENT'
          break
        case 'INCREASE':
        case 'FOUND':
        case 'RETURNED':
          newQuantity = currentQtyNum + quantity
          actualAdjustment = quantity
          movementType = 'IN'
          break
        case 'DECREASE':
        case 'DAMAGE':
        case 'LOSS':
        case 'EXPIRED':
          newQuantity = Math.max(0, currentQtyNum - quantity)
          actualAdjustment = -(currentQtyNum - newQuantity)
          movementType = 'OUT'
          break
        default:
          throw new Error('Invalid adjustment type')
      }

      // Prevent negative inventory
      if (newQuantity < 0) {
        throw new Error('Adjustment would result in negative inventory')
      }

      // Create detailed stock movement record
      const stockMovement = await tx.stockMovement.create({
        data: {
          type: movementType,
          itemId,
          toStoreId: storeId,
          quantity: Math.abs(actualAdjustment),
          unitCost: itemCostPrice,
          referenceType: 'ADJUSTMENT',
          reason: `${adjustmentType}: ${reason}`,
          notes: notes ? `${adjustmentType} - ${notes}` : `${adjustmentType} adjustment`,
          createdBy: session.user.id
        }
      })

      // Update or create inventory record
      if (currentInventory) {
        await tx.inventory.update({
          where: { id: currentInventory.id },
          data: { quantity: newQuantity }
        })
      } else if (newQuantity > 0) {
        await tx.inventory.create({
          data: {
            storeId,
            itemId,
            quantity: newQuantity,
            avgCost: itemCostPrice,
            lastCost: itemCostPrice,
            reservedQty: 0
          }
        })
      }

      // Create audit log for significant adjustments
      if (Math.abs(actualAdjustment) > 0) {
        await tx.auditLog.create({
          data: {
            userId: session.user.id,
            action: 'INVENTORY_ADJUSTMENT',
            module: 'INVENTORY',
            description: `${adjustmentType} adjustment: ${Math.abs(actualAdjustment)} units of ${currentInventory?.item?.name || itemId} (${reason})`,
            oldData: { quantity: currentQty },
            newData: { 
              quantity: newQuantity, 
              adjustment: actualAdjustment, 
              type: adjustmentType,
              reason,
              notes
            }
          }
        })
      }

      return {
        stockMovement,
        previousQuantity: currentQty,
        newQuantity,
        adjustment: actualAdjustment
      }
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Adjustment error:', error)
    if (error instanceof Error && error.message === 'Adjustment would result in negative inventory') {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}