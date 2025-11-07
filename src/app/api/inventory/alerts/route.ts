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
    const type = searchParams.get('type')
    const storeId = searchParams.get('storeId')

    switch (type) {
      case 'low-stock':
        return await getLowStockAlerts(storeId)
      
      case 'zero-stock':
        return await getZeroStockAlerts(storeId)
      
      case 'expired':
        return await getExpiredItemsAlerts(storeId)
      
      case 'expiring-soon':
        return await getExpiringSoonAlerts(storeId)
      
      case 'overstock':
        return await getOverstockAlerts(storeId)
      
      case 'all':
      default:
        return await getAllAlerts(storeId)
    }
  } catch (error) {
    console.error('Stock alerts error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('inventory:manage')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { itemId, storeId, thresholds } = await request.json()

    // Create or update stock thresholds for an item in a store
    const result = await prisma.stockThreshold.upsert({
      where: {
        itemId_storeId: {
          itemId,
          storeId
        }
      },
      update: {
        minLevel: thresholds.minLevel,
        maxLevel: thresholds.maxLevel,
        reorderLevel: thresholds.reorderLevel,
        reorderQuantity: thresholds.reorderQuantity,
        updatedBy: session.user.id
      },
      create: {
        itemId,
        storeId,
        minLevel: thresholds.minLevel,
        maxLevel: thresholds.maxLevel,
        reorderLevel: thresholds.reorderLevel,
        reorderQuantity: thresholds.reorderQuantity,
        isActive: true,
        createdBy: session.user.id
      }
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Stock threshold error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function getLowStockAlerts(storeId?: string | null) {
  const whereClause: Record<string, unknown> = {
    quantity: { gt: 0 } // Not zero stock, but low
  }
  
  if (storeId) whereClause.storeId = storeId

  const inventory = await prisma.inventory.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          id: true,
          sku: true,
          name: true,
          category: { select: { name: true } },
          brand: { select: { name: true } }
        }
      },
      store: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    }
  })

  // Check against stock thresholds
  const lowStockItems = []
  
  for (const inv of inventory) {
    const currentQty = Number(inv.quantity)
    
    // Try to get configured threshold
    const threshold = await prisma.stockThreshold.findUnique({
      where: {
        itemId_storeId: {
          itemId: inv.itemId,
          storeId: inv.storeId
        }
      }
    })

    const minLevel = Number(threshold?.minLevel || 10) // Default threshold
    const reorderLevel = Number(threshold?.reorderLevel || 5)
    const currentQtyNum = Number(currentQty)
    
    if (currentQtyNum <= minLevel && currentQtyNum > 0) {
      lowStockItems.push({
        id: inv.id,
        item: inv.item,
        store: inv.store,
        currentStock: currentQtyNum,
        availableStock: currentQtyNum - Number(inv.reservedQty),
        reservedStock: Number(inv.reservedQty),
        thresholdLevel: minLevel,
        reorderLevel,
        reorderQuantity: Number(threshold?.reorderQuantity || 50),
        alertLevel: currentQtyNum <= reorderLevel ? 'critical' : 'warning',
        daysOfStock: null // Could be calculated based on sales velocity
      })
    }
  }

  return NextResponse.json({
    alertType: 'low-stock',
    count: lowStockItems.length,
    items: lowStockItems.sort((a, b) => a.currentStock - b.currentStock)
  })
}

async function getZeroStockAlerts(storeId?: string | null) {
  const whereClause: Record<string, unknown> = {
    quantity: { lte: 0 }
  }
  
  if (storeId) whereClause.storeId = storeId

  const zeroStockItems = await prisma.inventory.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          id: true,
          sku: true,
          name: true,
          isActive: true,
          category: { select: { name: true } },
          brand: { select: { name: true } }
        }
      },
      store: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    }
  })

  return NextResponse.json({
    alertType: 'zero-stock',
    count: zeroStockItems.length,
    items: zeroStockItems.map(inv => ({
      id: inv.id,
      item: inv.item,
      store: inv.store,
      currentStock: Number(inv.quantity),
      reservedStock: Number(inv.reservedQty),
      alertLevel: 'critical'
    }))
  })
}

async function getExpiredItemsAlerts(storeId?: string | null) {
  const currentDate = new Date()
  
  // Get all batches that have expired
  const expiredBatches = await prisma.itemBatch.findMany({
    where: {
      expiryDate: { lt: currentDate },
      status: { not: 'EXPIRED' }
    },
    include: {
      item: {
        select: {
          id: true,
          sku: true,
          name: true
        }
      }
    }
  })

  // Get inventory for expired batches
  const expiredItems = []
  
  for (const batch of expiredBatches) {
    const inventoryWithBatch = await prisma.inventory.findMany({
      where: {
        itemId: batch.itemId,
        batchNo: batch.batchNo,
        quantity: { gt: 0 },
        ...(storeId && { storeId })
      },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            code: true
          }
        }
      }
    })

    for (const inv of inventoryWithBatch) {
      expiredItems.push({
        id: inv.id,
        item: batch.item,
        store: inv.store,
        batchNo: batch.batchNo,
        currentStock: Number(inv.quantity),
        expiryDate: batch.expiryDate,
        daysExpired: Math.floor((currentDate.getTime() - batch.expiryDate!.getTime()) / (1000 * 60 * 60 * 24)),
        alertLevel: 'critical'
      })
    }
  }

  return NextResponse.json({
    alertType: 'expired',
    count: expiredItems.length,
    items: expiredItems
  })
}

async function getExpiringSoonAlerts(storeId?: string | null) {
  const currentDate = new Date()
  const alertThreshold = new Date()
  alertThreshold.setDate(currentDate.getDate() + 30) // 30 days threshold
  
  // Get batches expiring in next 30 days
  const expiringSoonBatches = await prisma.itemBatch.findMany({
    where: {
      expiryDate: {
        gt: currentDate,
        lt: alertThreshold
      },
      status: 'ACTIVE'
    },
    include: {
      item: {
        select: {
          id: true,
          sku: true,
          name: true
        }
      }
    }
  })

  const expiringSoonItems = []
  
  for (const batch of expiringSoonBatches) {
    const inventoryWithBatch = await prisma.inventory.findMany({
      where: {
        itemId: batch.itemId,
        batchNo: batch.batchNo,
        quantity: { gt: 0 },
        ...(storeId && { storeId })
      },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            code: true
          }
        }
      }
    })

    for (const inv of inventoryWithBatch) {
      const daysToExpiry = Math.floor((batch.expiryDate!.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24))
      
      expiringSoonItems.push({
        id: inv.id,
        item: batch.item,
        store: inv.store,
        batchNo: batch.batchNo,
        currentStock: Number(inv.quantity),
        expiryDate: batch.expiryDate,
        daysToExpiry,
        alertLevel: daysToExpiry <= 7 ? 'critical' : daysToExpiry <= 15 ? 'warning' : 'info'
      })
    }
  }

  return NextResponse.json({
    alertType: 'expiring-soon',
    count: expiringSoonItems.length,
    items: expiringSoonItems.sort((a, b) => a.daysToExpiry - b.daysToExpiry)
  })
}

async function getOverstockAlerts(storeId?: string | null) {
  const whereClause: Record<string, unknown> = {}
  if (storeId) whereClause.storeId = storeId

  const inventory = await prisma.inventory.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          id: true,
          sku: true,
          name: true,
          category: { select: { name: true } },
          brand: { select: { name: true } }
        }
      },
      store: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    }
  })

  const overstockItems = []
  
  for (const inv of inventory) {
    const currentQty = Number(inv.quantity)
    
    // Try to get configured threshold
    const threshold = await prisma.stockThreshold.findUnique({
      where: {
        itemId_storeId: {
          itemId: inv.itemId,
          storeId: inv.storeId
        }
      }
    })

    const maxLevel = threshold?.maxLevel ? Number(threshold.maxLevel) : null
    const currentQtyNum = Number(currentQty)
    
    if (maxLevel && currentQtyNum > maxLevel) {
      overstockItems.push({
        id: inv.id,
        item: inv.item,
        store: inv.store,
        currentStock: currentQtyNum,
        maxLevel,
        excessStock: currentQtyNum - maxLevel,
        alertLevel: 'warning'
      })
    }
  }

  return NextResponse.json({
    alertType: 'overstock',
    count: overstockItems.length,
    items: overstockItems.sort((a, b) => b.excessStock - a.excessStock)
  })
}

async function getAllAlerts(storeId?: string | null) {
  const [lowStock, zeroStock, expired, expiringSoon, overstock] = await Promise.all([
    getLowStockAlerts(storeId).then(res => res.json()),
    getZeroStockAlerts(storeId).then(res => res.json()),
    getExpiredItemsAlerts(storeId).then(res => res.json()),
    getExpiringSoonAlerts(storeId).then(res => res.json()),
    getOverstockAlerts(storeId).then(res => res.json())
  ])

  const totalAlerts = lowStock.count + zeroStock.count + expired.count + expiringSoon.count + overstock.count

  return NextResponse.json({
    summary: {
      totalAlerts,
      lowStock: lowStock.count,
      zeroStock: zeroStock.count,
      expired: expired.count,
      expiringSoon: expiringSoon.count,
      overstock: overstock.count
    },
    alerts: {
      lowStock: lowStock.items.slice(0, 10), // Top 10 for dashboard
      zeroStock: zeroStock.items.slice(0, 10),
      expired: expired.items.slice(0, 10),
      expiringSoon: expiringSoon.items.slice(0, 10),
      overstock: overstock.items.slice(0, 10)
    }
  })
}