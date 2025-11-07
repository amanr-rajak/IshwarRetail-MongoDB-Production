import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('inventory:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get inventory statistics
    const [
      totalItemsResult,
      inventoryWithValues,
      lowStockItems,
      outOfStockItems,
      totalStores,
    ] = await Promise.all([
      prisma.inventory.count(),
      
      prisma.inventory.findMany({
        select: {
          quantity: true,
          avgCost: true
        }
      }),
      
      prisma.inventory.count({
        where: {
          quantity: { gt: 0, lte: 10 } // Placeholder for low stock logic
        }
      }),
      
      prisma.inventory.count({
        where: {
          quantity: { lte: 0 }
        }
      }),
      
      prisma.store.count({
        where: { status: 'ACTIVE' }
      })
    ])

    // Calculate total inventory value
    const totalValue = inventoryWithValues.reduce((sum, inv) => {
      return sum + (Number(inv.avgCost) * Number(inv.quantity))
    }, 0)

    // Calculate reorder items (placeholder - would need min stock configuration)
    const reorderItems = 5 // Placeholder value

    const stats = {
      totalItems: totalItemsResult,
      totalValue: totalValue,
      lowStockItems: lowStockItems,
      outOfStockItems: outOfStockItems,
      totalStores: totalStores,
      reorderItems: reorderItems
    }

    return NextResponse.json(stats)

  } catch (error) {
    console.error('Inventory stats error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}