import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('reports:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const reportType = searchParams.get('type')
    const storeId = searchParams.get('storeId')
    const categoryId = searchParams.get('categoryId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    switch (reportType) {
      case 'stock-levels':
        return await getStockLevelsReport(storeId, categoryId)
      
      case 'stock-valuation':
        return await getStockValuationReport(storeId, categoryId)
      
      case 'stock-movements':
        return await getStockMovementsReport(storeId, startDate, endDate)
      
      case 'aging-analysis':
        return await getAgingAnalysisReport(storeId, categoryId)
      
      case 'low-stock':
        return await getLowStockReport(storeId, categoryId)
      
      case 'fast-slow-moving':
        return await getFastSlowMovingReport(storeId, startDate, endDate)
      
      default:
        return NextResponse.json({ error: 'Invalid report type' }, { status: 400 })
    }
  } catch (error) {
    console.error('Inventory reports error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Stock Levels Report
async function getStockLevelsReport(storeId?: string | null, categoryId?: string | null) {
  const whereClause: {
    storeId?: string
    item?: {
      categoryId?: string
    }
  } = {}
  if (storeId) whereClause.storeId = storeId
  if (categoryId) whereClause.item = { categoryId }

  const inventory = await prisma.inventory.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          id: true,
          sku: true,
          name: true,
          sellingPrice: true,
          costPrice: true,
          category: {
            select: {
              name: true
            }
          },
          brand: {
            select: {
              name: true
            }
          }
        }
      },
      store: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    },
    orderBy: [
      { store: { name: 'asc' } },
      { item: { name: 'asc' } }
    ]
  })

  // Calculate totals
  const summary = {
    totalItems: inventory.length,
    totalQuantity: inventory.reduce((sum, inv) => sum + Number(inv.quantity), 0),
    totalValue: inventory.reduce((sum, inv) => sum + (Number(inv.quantity) * Number(inv.avgCost)), 0),
    zeroStockItems: inventory.filter(inv => Number(inv.quantity) === 0).length,
    lowStockItems: inventory.filter(inv => Number(inv.quantity) > 0 && Number(inv.quantity) < 10).length // Configurable threshold
  }

  return NextResponse.json({
    summary,
    details: inventory.map(inv => ({
      itemId: inv.item.id,
      itemSku: inv.item.sku,
      itemName: inv.item.name,
      category: inv.item.category?.name,
      brand: inv.item.brand?.name,
      storeId: inv.store.id,
      storeName: inv.store.name,
      storeCode: inv.store.code,
      quantity: Number(inv.quantity),
      reservedQty: Number(inv.reservedQty),
      availableQty: Number(inv.quantity) - Number(inv.reservedQty),
      avgCost: Number(inv.avgCost),
      lastCost: Number(inv.lastCost),
      sellingPrice: Number(inv.item.sellingPrice),
      stockValue: Number(inv.quantity) * Number(inv.avgCost),
      potentialRevenue: Number(inv.quantity) * Number(inv.item.sellingPrice)
    }))
  })
}

// Stock Valuation Report
async function getStockValuationReport(storeId?: string | null, categoryId?: string | null) {
  const whereClause: any = {}
  if (storeId) whereClause.storeId = storeId
  if (categoryId) whereClause.item = { categoryId }

  const inventory = await prisma.inventory.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          id: true,
          sku: true,
          name: true,
          sellingPrice: true,
          costPrice: true,
          category: {
            select: {
              id: true,
              name: true
            }
          }
        }
      },
      store: {
        select: {
          name: true,
          code: true
        }
      }
    }
  })

  // Group by category for valuation analysis
  const categoryValuation = inventory.reduce((acc: any, inv) => {
    const categoryName = inv.item.category?.name || 'Uncategorized'
    if (!acc[categoryName]) {
      acc[categoryName] = {
        categoryId: inv.item.category?.id,
        categoryName,
        totalQuantity: 0,
        totalCostValue: 0,
        totalSellingValue: 0,
        items: []
      }
    }

    const quantity = Number(inv.quantity)
    const costValue = quantity * Number(inv.avgCost)
    const sellingValue = quantity * Number(inv.item.sellingPrice)

    acc[categoryName].totalQuantity += quantity
    acc[categoryName].totalCostValue += costValue
    acc[categoryName].totalSellingValue += sellingValue
    acc[categoryName].items.push({
      itemName: inv.item.name,
      sku: inv.item.sku,
      quantity,
      costValue,
      sellingValue,
      potentialProfit: sellingValue - costValue
    })

    return acc
  }, {})

  const totalValuation = {
    totalCostValue: Object.values(categoryValuation).reduce((sum: number, cat: any) => sum + cat.totalCostValue, 0),
    totalSellingValue: Object.values(categoryValuation).reduce((sum: number, cat: any) => sum + cat.totalSellingValue, 0),
    totalQuantity: Object.values(categoryValuation).reduce((sum: number, cat: any) => sum + cat.totalQuantity, 0),
    categoriesCount: Object.keys(categoryValuation).length
  }

  return NextResponse.json({
    totalValuation,
    categoryBreakdown: Object.values(categoryValuation)
  })
}

// Stock Movements Report
async function getStockMovementsReport(storeId?: string | null, startDate?: string | null, endDate?: string | null) {
  const whereClause: any = {}
  
  if (storeId) {
    whereClause.OR = [
      { fromStoreId: storeId },
      { toStoreId: storeId }
    ]
  }
  
  if (startDate && endDate) {
    whereClause.createdAt = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    }
  }

  const movements = await prisma.stockMovement.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          sku: true,
          name: true,
          category: {
            select: { name: true }
          }
        }
      },
      fromStore: {
        select: {
          name: true,
          code: true
        }
      },
      toStore: {
        select: {
          name: true,
          code: true
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 1000 // Limit for performance
  })

  const summary = {
    totalMovements: movements.length,
    inMovements: movements.filter(m => m.type === 'IN').length,
    outMovements: movements.filter(m => m.type === 'OUT').length,
    transferMovements: movements.filter(m => m.type === 'TRANSFER').length,
    adjustmentMovements: movements.filter(m => m.type === 'ADJUSTMENT').length,
    totalQuantityMoved: movements.reduce((sum, m) => sum + Number(m.quantity), 0),
    totalValueMoved: movements.reduce((sum, m) => sum + (Number(m.quantity) * Number(m.unitCost)), 0)
  }

  return NextResponse.json({
    summary,
    movements: movements.map(m => ({
      id: m.id,
      date: m.createdAt,
      type: m.type,
      itemSku: m.item.sku,
      itemName: m.item.name,
      category: m.item.category?.name,
      fromStore: m.fromStore?.name,
      toStore: m.toStore?.name,
      quantity: Number(m.quantity),
      unitCost: Number(m.unitCost),
      totalValue: Number(m.quantity) * Number(m.unitCost),
      referenceType: m.referenceType,
      reason: m.reason,
      notes: m.notes
    }))
  })
}

// Aging Analysis Report
async function getAgingAnalysisReport(storeId?: string | null, categoryId?: string | null) {
  // This would require additional fields in the inventory table to track last movement date
  // For now, return a simplified version based on creation dates
  
  const whereClause: any = {}
  if (storeId) whereClause.storeId = storeId
  if (categoryId) whereClause.item = { categoryId }

  const inventory = await prisma.inventory.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          sku: true,
          name: true,
          createdAt: true,
          category: { select: { name: true } }
        }
      },
      store: {
        select: { name: true, code: true }
      }
    }
  })

  const currentDate = new Date()
  const agingBuckets = {
    '0-30 days': { items: 0, quantity: 0, value: 0 },
    '31-60 days': { items: 0, quantity: 0, value: 0 },
    '61-90 days': { items: 0, quantity: 0, value: 0 },
    '91-180 days': { items: 0, quantity: 0, value: 0 },
    '180+ days': { items: 0, quantity: 0, value: 0 }
  }

  const details = inventory.map(inv => {
    const daysSinceCreated = Math.floor((currentDate.getTime() - inv.item.createdAt.getTime()) / (1000 * 60 * 60 * 24))
    let ageBucket = '180+ days'
    
    if (daysSinceCreated <= 30) ageBucket = '0-30 days'
    else if (daysSinceCreated <= 60) ageBucket = '31-60 days'
    else if (daysSinceCreated <= 90) ageBucket = '61-90 days'
    else if (daysSinceCreated <= 180) ageBucket = '91-180 days'

    const quantity = Number(inv.quantity)
    const value = quantity * Number(inv.avgCost)

    agingBuckets[ageBucket as keyof typeof agingBuckets].items += 1
    agingBuckets[ageBucket as keyof typeof agingBuckets].quantity += quantity
    agingBuckets[ageBucket as keyof typeof agingBuckets].value += value

    return {
      itemSku: inv.item.sku,
      itemName: inv.item.name,
      category: inv.item.category?.name,
      storeName: inv.store.name,
      quantity,
      value,
      daysOld: daysSinceCreated,
      ageBucket
    }
  })

  return NextResponse.json({
    agingBuckets,
    details
  })
}

// Low Stock Report
async function getLowStockReport(storeId?: string | null, categoryId?: string | null) {
  const whereClause: any = {}
  if (storeId) whereClause.storeId = storeId
  if (categoryId) whereClause.item = { categoryId }

  const inventory = await prisma.inventory.findMany({
    where: {
      ...whereClause,
      quantity: { lte: 10 } // Configurable low stock threshold
    },
    include: {
      item: {
        select: {
          sku: true,
          name: true,
          sellingPrice: true,
          category: { select: { name: true } },
          brand: { select: { name: true } }
        }
      },
      store: {
        select: { name: true, code: true }
      }
    },
    orderBy: { quantity: 'asc' }
  })

  const summary = {
    totalLowStockItems: inventory.length,
    zeroStockItems: inventory.filter(inv => Number(inv.quantity) === 0).length,
    criticalStockItems: inventory.filter(inv => Number(inv.quantity) > 0 && Number(inv.quantity) <= 5).length
  }

  return NextResponse.json({
    summary,
    items: inventory.map(inv => ({
      itemSku: inv.item.sku,
      itemName: inv.item.name,
      category: inv.item.category?.name,
      brand: inv.item.brand?.name,
      storeName: inv.store.name,
      storeCode: inv.store.code,
      currentStock: Number(inv.quantity),
      reservedStock: Number(inv.reservedQty),
      availableStock: Number(inv.quantity) - Number(inv.reservedQty),
      stockStatus: Number(inv.quantity) === 0 ? 'Out of Stock' : Number(inv.quantity) <= 5 ? 'Critical' : 'Low',
      sellingPrice: Number(inv.item.sellingPrice)
    }))
  })
}

// Fast/Slow Moving Report
async function getFastSlowMovingReport(storeId?: string | null, startDate?: string | null, endDate?: string | null) {
  // Calculate movement velocity based on stock movements in the period
  const dateFilter: any = {}
  if (startDate && endDate) {
    dateFilter.createdAt = {
      gte: new Date(startDate),
      lte: new Date(endDate)
    }
  }

  const whereClause: any = {
    ...dateFilter,
    type: { in: ['IN', 'OUT'] }
  }
  if (storeId) whereClause.toStoreId = storeId

  const movements = await prisma.stockMovement.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          id: true,
          sku: true,
          name: true,
          category: { select: { name: true } }
        }
      }
    }
  })

  // Aggregate movement by item
  const itemMovements = movements.reduce((acc: any, movement) => {
    const itemId = movement.item.id
    if (!acc[itemId]) {
      acc[itemId] = {
        itemId,
        itemSku: movement.item.sku,
        itemName: movement.item.name,
        category: movement.item.category?.name,
        totalMovements: 0,
        inMovements: 0,
        outMovements: 0,
        netMovement: 0
      }
    }

    const quantity = Number(movement.quantity)
    acc[itemId].totalMovements += quantity

    if (movement.type === 'IN') {
      acc[itemId].inMovements += quantity
      acc[itemId].netMovement += quantity
    } else {
      acc[itemId].outMovements += quantity
      acc[itemId].netMovement -= quantity
    }

    return acc
  }, {})

  const itemStats = Object.values(itemMovements) as any[]
  
  // Sort by total movements to identify fast/slow moving
  itemStats.sort((a, b) => b.totalMovements - a.totalMovements)

  const fastMoving = itemStats.slice(0, Math.ceil(itemStats.length * 0.2)) // Top 20%
  const slowMoving = itemStats.slice(-Math.ceil(itemStats.length * 0.2)) // Bottom 20%

  return NextResponse.json({
    summary: {
      totalItems: itemStats.length,
      fastMovingCount: fastMoving.length,
      slowMovingCount: slowMoving.length,
      averageMovement: itemStats.reduce((sum, item) => sum + item.totalMovements, 0) / itemStats.length
    },
    fastMoving,
    slowMoving,
    allItems: itemStats
  })
}