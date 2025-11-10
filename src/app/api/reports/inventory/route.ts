import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Stock by Store - Mock data (in real app, calculate from actual inventory)
    const stockByStore = [
      {
        storeId: '1',
        storeName: 'Main Store',
        totalValue: 2850000,
        totalItems: 1250,
        lowStockItems: 23
      },
      {
        storeId: '2', 
        storeName: 'Branch Store',
        totalValue: 1650000,
        totalItems: 890,
        lowStockItems: 15
      }
    ]

    // Mock category data (in real app, calculate from actual inventory)
    const stockByCategory = [
      {
        categoryId: '1',
        categoryName: 'Mobile Phones',
        totalValue: 2800000,
        totalQuantity: 145,
        percentage: 62
      },
      {
        categoryId: '2',
        categoryName: 'Accessories', 
        totalValue: 850000,
        totalQuantity: 580,
        percentage: 19
      },
      {
        categoryId: '3',
        categoryName: 'Electronics',
        totalValue: 850000,
        totalQuantity: 285,
        percentage: 19
      }
    ]

    // Stock Movements (from actual database)
    const stockMovements = await prisma.stockMovement.findMany({
      take: 100,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        item: {
          select: {
            name: true,
          }
        },
        fromStore: {
          select: {
            name: true,
          }
        },
        toStore: {
          select: {
            name: true,
          }
        }
      }
    })

    const formattedMovements = stockMovements.map(movement => ({
      id: movement.id,
      date: movement.createdAt.toISOString().split('T')[0],
      itemName: movement.item.name,
      type: movement.type,
      quantity: Number(movement.quantity),
      fromStore: movement.fromStore?.name,
      toStore: movement.toStore?.name,
      reason: movement.reason || 'Stock Movement'
    }))

    // Low Stock Items (from actual inventory with mock reorder levels)
    const lowStockQuery = await prisma.inventory.findMany({
      where: {
        quantity: {
          lt: 20 // Mock reorder threshold
        }
      },
      include: {
        item: {
          include: {
            category: {
              select: {
                name: true
              }
            }
          }
        },
        store: {
          select: {
            name: true
          }
        }
      },
      take: 50,
      orderBy: {
        quantity: 'asc'
      }
    })

    const lowStockItems = lowStockQuery.map(inv => ({
      id: inv.id,
      name: inv.item.name,
      currentStock: Number(inv.quantity),
      reorderLevel: 10, // Mock reorder level
      category: inv.item.category?.name || 'Uncategorized',
      store: inv.store.name,
      lastSale: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: Number(inv.quantity) < 5 ? 'CRITICAL' : Number(inv.quantity) < 10 ? 'LOW' : 'REORDER'
    }))

    // Aging Analysis (mock data based on creation dates)
    const itemsForAging = await prisma.item.findMany({
      include: {
        category: {
          select: {
            name: true
          }
        },
        inventory: {
          select: {
            quantity: true
          }
        }
      },
      take: 20
    })

    const agingAnalysis = itemsForAging.map(item => {
      const daysSinceCreation = Math.floor((Date.now() - item.createdAt.getTime()) / (1000 * 60 * 60 * 24))
      const totalStock = item.inventory.reduce((sum, inv) => sum + Number(inv.quantity), 0)
      
      return {
        itemId: item.id,
        itemName: item.name,
        category: item.category?.name || 'Uncategorized',
        daysSinceLastMovement: Math.min(daysSinceCreation + Math.floor(Math.random() * 30), 150),
        currentStock: totalStock,
        stockValue: totalStock * Number(item.sellingPrice),
        ageCategory: daysSinceCreation < 30 ? 'FAST_MOVING' : daysSinceCreation < 90 ? 'SLOW_MOVING' : 'DEAD_STOCK'
      }
    })

    // ABC Analysis (mock classification based on selling price)
    const abcAnalysis = itemsForAging.map(item => {
      const totalValue = Number(item.sellingPrice) * item.inventory.reduce((sum, inv) => sum + Number(inv.quantity), 0)
      return {
        itemId: item.id,
        itemName: item.name,
        category: item.category?.name || 'Uncategorized',
        totalValue: totalValue,
        salesFrequency: Math.floor(Math.random() * 50) + 1,
        classification: totalValue > 100000 ? 'A' : totalValue > 50000 ? 'B' : 'C',
        contribution: Math.round((totalValue / 4500000) * 100 * 100) / 100
      }
    }).sort((a, b) => b.totalValue - a.totalValue)

    // Valuation Summary
    const valuationSummary = {
      totalStockValue: 4500000,
      fastMovingValue: 3200000,
      slowMovingValue: 980000,
      deadStockValue: 320000
    }

    const inventoryData = {
      stockByStore,
      stockByCategory,
      stockMovements: formattedMovements,
      lowStockItems,
      agingAnalysis,
      abcAnalysis,
      valuationSummary
    }

    return NextResponse.json(inventoryData)

  } catch (error) {
    console.error('Inventory reports error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch inventory reports' }, 
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action, data } = body

    switch (action) {
      case 'stock_adjustment':
        // Handle stock adjustment
        const { itemId, storeId, quantity, reason } = data
        
        await prisma.stockMovement.create({
          data: {
            type: 'ADJUSTMENT',
            itemId,
            toStoreId: storeId,
            quantity: quantity,
            unitCost: 0,
            referenceType: 'ADJUSTMENT',
            reason: reason || 'Stock Adjustment',
            createdBy: session.user.id
          }
        })

        // Update inventory
        const existingInventory = await prisma.inventory.findFirst({
          where: {
            storeId,
            itemId
          }
        })

        if (existingInventory) {
          await prisma.inventory.update({
            where: { id: existingInventory.id },
            data: {
              quantity: {
                increment: quantity
              }
            }
          })
        }

        return NextResponse.json({ success: true })

      case 'transfer_stock':
        // Handle inter-store transfer
        const { fromStoreId, toStoreId, itemId: transferItemId, quantity: transferQty } = data
        
        await prisma.stockMovement.create({
          data: {
            type: 'TRANSFER',
            itemId: transferItemId,
            fromStoreId,
            toStoreId,
            quantity: transferQty,
            unitCost: 0,
            referenceType: 'TRANSFER',
            reason: 'Inter-store Transfer',
            createdBy: session.user.id
          }
        })

        return NextResponse.json({ success: true })

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

  } catch (error) {
    console.error('Inventory action error:', error)
    return NextResponse.json(
      { error: 'Failed to process inventory action' }, 
      { status: 500 }
    )
  }
}