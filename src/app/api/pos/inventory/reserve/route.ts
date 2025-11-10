import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { Decimal } from '@prisma/client/runtime/library'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id, itemId, storeId, quantity, reservedBy, reservedAt, expiresAt } = await request.json()

    // Validate input
    if (!itemId || !storeId || !quantity || quantity <= 0) {
      return NextResponse.json({ error: 'Invalid reservation data' }, { status: 400 })
    }

    // Check if item exists and has sufficient stock
    const inventory = await prisma.inventory.findFirst({
      where: { itemId, storeId }
    })

    if (!inventory) {
      return NextResponse.json({ error: 'Item not found in inventory' }, { status: 404 })
    }

    // Get current active reservations
    const activeReservations = await prisma.$queryRaw<Array<{ totalReserved: number }>>`
      SELECT COALESCE(SUM(quantity), 0) as totalReserved
      FROM stock_reservations 
      WHERE item_id = ${itemId} 
      AND store_id = ${storeId}
      AND status = 'ACTIVE'
      AND expires_at > NOW()
    `

    const totalReserved = Number(activeReservations[0]?.totalReserved || 0)
    const availableQuantity = Number(inventory.quantity) - totalReserved

    if (availableQuantity < quantity) {
      return NextResponse.json({ 
        error: 'Insufficient stock',
        availableQuantity,
        requestedQuantity: quantity
      }, { status: 400 })
    }

    // Create stock reservation
    const reservation = await prisma.stockReservation.create({
      data: {
        id,
        itemId,
        storeId,
        quantity,
        reservedBy: reservedBy || session.user.id,
        reservedAt: new Date(reservedAt),
        expiresAt: new Date(expiresAt),
        status: 'ACTIVE'
      }
    })

    // Create stock movement record
    await prisma.stockMovement.create({
      data: {
        type: 'ADJUSTMENT',
        itemId,
        toStoreId: storeId,
        quantity: -quantity, // Negative for reservation
        unitCost: inventory.avgCost || new Decimal(0),
        referenceType: 'RESERVATION',
        referenceId: id,
        reason: 'Stock reserved for POS cart',
        createdBy: session.user.id
      }
    })

    return NextResponse.json({
      success: true,
      reservationId: id,
      reservation
    })
  } catch (error) {
    console.error('Stock reservation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}