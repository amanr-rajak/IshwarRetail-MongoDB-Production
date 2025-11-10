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

    const { reservationId, saleId } = await request.json()

    if (!reservationId || !saleId) {
      return NextResponse.json({ error: 'Missing reservationId or saleId' }, { status: 400 })
    }

    // Find the reservation
    const reservation = await prisma.stockReservation.findUnique({
      where: { id: reservationId }
    })

    if (!reservation) {
      return NextResponse.json({ error: 'Reservation not found' }, { status: 404 })
    }

    if (reservation.status !== 'ACTIVE') {
      return NextResponse.json({ error: 'Reservation is not active' }, { status: 400 })
    }

    // Start a transaction to consume the reservation and update inventory
    await prisma.$transaction(async (tx) => {
      // Update reservation status
      await tx.stockReservation.update({
        where: { id: reservationId },
        data: {
          status: 'CONSUMED',
          consumedAt: new Date(),
          consumedBy: session.user.id,
          saleId
        }
      })

      // Update inventory (reduce actual stock)
      await tx.inventory.updateMany({
        where: {
          itemId: reservation.itemId,
          storeId: reservation.storeId
        },
        data: {
          quantity: {
            decrement: reservation.quantity
          }
        }
      })

      // Create stock movement for the sale
      await tx.stockMovement.create({
        data: {
          type: 'OUT',
          itemId: reservation.itemId,
          fromStoreId: reservation.storeId,
          quantity: reservation.quantity,
          unitCost: reservation.unitPrice || new Decimal(0),
          referenceType: 'SALE',
          referenceId: saleId,
          reason: `Stock consumed for sale ${saleId}`,
          createdBy: session.user.id
        }
      })
    })

    return NextResponse.json({
      success: true,
      message: 'Reservation consumed successfully',
      inventoryUpdated: true
    })
  } catch (error) {
    console.error('Consume reservation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}