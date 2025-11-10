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

    const { itemIds, storeId } = await request.json()

    if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0 || !storeId) {
      return NextResponse.json({ error: 'Missing itemIds array or storeId' }, { status: 400 })
    }

    // Get inventory for all items
    const inventoryItems = await prisma.inventory.findMany({
      where: {
        itemId: { in: itemIds },
        storeId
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

    // Get active reservations for all items in one query
    const reservations = await prisma.$queryRaw<Array<{ 
      itemId: string; 
      totalReserved: number 
    }>>`
      SELECT 
        item_id as "itemId",
        COALESCE(SUM(quantity), 0) as "totalReserved"
      FROM stock_reservations 
      WHERE item_id = ANY(${itemIds})
      AND store_id = ${storeId}
      AND status = 'ACTIVE'
      AND expires_at > NOW()
      GROUP BY item_id
    `

    // Create a map of reservations
    const reservationMap = new Map<string, number>()
    reservations.forEach(res => {
      reservationMap.set(res.itemId, Number(res.totalReserved))
    })

    // Build response with stock data
    const stockData = inventoryItems.map(inventory => ({
      itemId: inventory.itemId,
      storeId: inventory.storeId,
      totalQuantity: Number(inventory.quantity),
      reservedQuantity: reservationMap.get(inventory.itemId) || 0,
      availableQuantity: Number(inventory.quantity) - (reservationMap.get(inventory.itemId) || 0),
      item: inventory.item,
      trackStock: inventory.item.trackStock,
      lastUpdated: new Date().toISOString(),
    }))

    // Add items that weren't found in inventory (zero stock)
    const foundItemIds = new Set(inventoryItems.map(inv => inv.itemId))
    const missingItems = itemIds.filter(id => !foundItemIds.has(id))
    
    for (const itemId of missingItems) {
      // Try to get item info even if not in inventory
      const item = await prisma.item.findUnique({
        where: { id: itemId },
        select: {
          name: true,
          barcode: true,
          description: true,
          sellingPrice: true,
          trackStock: true,
          brand: { select: { id: true, name: true } }
        }
      })

      if (item) {
        stockData.push({
          itemId,
          storeId,
          totalQuantity: 0,
          reservedQuantity: 0,
          availableQuantity: 0,
          item,
          trackStock: item.trackStock,
          lastUpdated: new Date().toISOString(),
        })
      }
    }

    return NextResponse.json(stockData)
  } catch (error) {
    console.error('Bulk stock check error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}