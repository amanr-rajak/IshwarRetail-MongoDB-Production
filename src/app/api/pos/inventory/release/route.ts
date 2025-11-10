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

    const { reservationId } = await request.json()

    if (!reservationId) {
      return NextResponse.json({ error: 'Missing reservationId' }, { status: 400 })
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

    // Update reservation status
    await prisma.stockReservation.update({
      where: { id: reservationId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelledBy: session.user.id
      }
    })

    // Create stock movement to release the reservation
    await prisma.stockMovement.create({
      data: {
        type: 'ADJUSTMENT',
        itemId: reservation.itemId,
        toStoreId: reservation.storeId,
        quantity: reservation.quantity, // Positive to release back
        unitCost: reservation.unitPrice || new Decimal(0),
        referenceType: 'RESERVATION_RELEASE',
        referenceId: reservationId,
        reason: 'Stock reservation released',
        createdBy: session.user.id
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Reservation released successfully'
    })
  } catch (error) {
    console.error('Release reservation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}