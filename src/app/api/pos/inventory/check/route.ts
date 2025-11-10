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

    const { itemId, storeId } = await request.json()

    if (!itemId || !storeId) {
      return NextResponse.json({ error: 'Missing itemId or storeId' }, { status: 400 })
    }

    // Get current inventory
    const inventory = await prisma.inventory.findFirst({
      where: {
        itemId,
        storeId,
      },
      include: {
        item: {
          select: {
            name: true,
            barcode: true,
            description: true,
            sellingPrice: true,
            trackStock: true,
            brand: { select: { id: true, name: true } }
          }
        }
      }
    })

    if (!inventory) {
      return NextResponse.json({ error: 'Item not found in inventory' }, { status: 404 })
    }

    // Get active reservations for this item
    const activeReservations = await prisma.$queryRaw<Array<{ totalReserved: number }>>`
      SELECT COALESCE(SUM(quantity), 0) as totalReserved
      FROM stock_reservations 
      WHERE item_id = ${itemId} 
      AND store_id = ${storeId}
      AND status = 'ACTIVE'
      AND expires_at > NOW()
    `

    const totalReserved = activeReservations[0]?.totalReserved || 0

    const stockData = {
      itemId,
      storeId,
      totalQuantity: Number(inventory.quantity),
      reservedQuantity: Number(totalReserved),
      availableQuantity: Number(inventory.quantity) - Number(totalReserved),
      item: inventory.item,
      trackStock: inventory.item.trackStock,
      lastUpdated: new Date().toISOString(),
    }

    return NextResponse.json(stockData)
  } catch (error) {
    console.error('Stock check error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}