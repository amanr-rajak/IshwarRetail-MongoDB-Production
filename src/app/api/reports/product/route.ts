import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'last_3_months'
    const category = searchParams.get('category')
    const brand = searchParams.get('brand')

    // Calculate date range
    const now = new Date()
    const startDate = new Date()
    
    switch (period) {
      case 'last_30_days':
        startDate.setDate(now.getDate() - 30)
        break
      case 'last_3_months':
        startDate.setMonth(now.getMonth() - 3)
        break
      case 'last_6_months':
        startDate.setMonth(now.getMonth() - 6)
        break
      case 'last_12_months':
        startDate.setFullYear(now.getFullYear() - 1)
        break
      default:
        startDate.setMonth(now.getMonth() - 3)
    }

    // Build filters
    const whereClause: Record<string, unknown> = {
      createdAt: {
        gte: startDate,
        lte: now
      }
    }

    const itemFilters: Record<string, unknown> = {}

    if (category) {
      itemFilters.category = {
        slug: category
      }
    }

    if (brand) {
      itemFilters.brand = {
        name: {
          contains: brand,
          mode: 'insensitive'
        }
      }
    }

    if (Object.keys(itemFilters).length > 0) {
      whereClause.item = itemFilters
    }

    // Get sales data with product information
    const salesData = await prisma.saleItem.findMany({
      where: whereClause,
      include: {
        item: {
          include: {
            category: true,
            brand: true,
            inventory: {
              take: 1,
              orderBy: {
                updatedAt: 'desc'
              }
            }
          }
        },
        sale: {
          select: {
            saleDate: true,
            status: true
          }
        }
      }
    })

    // Process product performance data
    const productMap = new Map()
    
    salesData.forEach(saleItem => {
      const itemId = saleItem.itemId
      const item = saleItem.item
      
      if (!productMap.has(itemId)) {
        productMap.set(itemId, {
          itemId,
          itemName: item.name,
          sku: item.sku,
          category: item.category?.name || 'Uncategorized',
          brand: item.brand?.name || 'Generic',
          costPrice: Number(item.costPrice),
          sellingPrice: Number(item.sellingPrice),
          mrp: Number(item.mrp),
          unitsSold: 0,
          revenue: 0,
          totalCost: 0,
          currentStock: item.inventory[0]?.quantity || 0,
          salesCount: 0,
          lastSaleDate: null
        })
      }
      
      const product = productMap.get(itemId)
      product.unitsSold += Number(saleItem.quantity)
      product.revenue += Number(saleItem.total)
      product.totalCost += Number(saleItem.quantity) * Number(item.costPrice)
      product.salesCount += 1
      product.lastSaleDate = saleItem.sale.saleDate
    })

    // Convert to array and calculate metrics
    const products = Array.from(productMap.values()).map(product => ({
      ...product,
      profitMargin: product.revenue > 0 
        ? ((product.revenue - product.totalCost) / product.revenue) * 100 
        : 0,
      totalProfit: product.revenue - product.totalCost,
      avgSellingPrice: product.unitsSold > 0 ? product.revenue / product.unitsSold : product.sellingPrice,
      daysInStock: product.lastSaleDate 
        ? Math.floor((now.getTime() - new Date(product.lastSaleDate).getTime()) / (1000 * 60 * 60 * 24))
        : 365,
      turnoverRatio: product.currentStock > 0 ? product.unitsSold / product.currentStock : 0
    }))

    // Sort and categorize products
    const sortedByRevenue = [...products].sort((a, b) => b.revenue - a.revenue)
    
    // Best sellers (top 20% by revenue or top 50 items, whichever is smaller)
    const bestSellerCount = Math.min(Math.ceil(products.length * 0.2), 50)
    const bestSellers = sortedByRevenue.slice(0, bestSellerCount).map((product, index) => ({
      ...product,
      rank: index + 1,
      priceOptimizationPotential: Math.random() * 10 + 2 // Mock calculation
    }))

    // Slow movers (products with low turnover ratio)
    const slowMovers = products
      .filter(p => p.turnoverRatio < 0.5 || p.daysInStock > 90)
      .map(product => ({
        ...product,
        stockValue: product.currentStock * product.costPrice,
        recommendation: product.turnoverRatio < 0.1 ? 'DISCONTINUE' 
          : product.daysInStock > 180 ? 'DISCOUNT'
          : product.profitMargin < 10 ? 'BUNDLE' 
          : 'PROMOTE'
      }))
      .sort((a, b) => a.turnoverRatio - b.turnoverRatio)
      .slice(0, 20)

    // Category performance
    const categoryMap = new Map()
    products.forEach(product => {
      if (!categoryMap.has(product.category)) {
        categoryMap.set(product.category, {
          categoryName: product.category,
          totalProducts: 0,
          totalRevenue: 0,
          totalUnitsSold: 0,
          totalProfit: 0,
          products: []
        })
      }
      
      const category = categoryMap.get(product.category)
      category.totalProducts += 1
      category.totalRevenue += product.revenue
      category.totalUnitsSold += product.unitsSold
      category.totalProfit += product.totalProfit
      category.products.push(product)
    })

    const categoryPerformance = Array.from(categoryMap.values()).map(cat => ({
      ...cat,
      avgProfitMargin: cat.totalRevenue > 0 ? (cat.totalProfit / cat.totalRevenue) * 100 : 0,
      marketShare: cat.totalRevenue / products.reduce((sum, p) => sum + p.revenue, 0) * 100,
      growth: Math.random() * 20 - 5, // Mock growth calculation
      trend: Math.random() > 0.6 ? 'RISING' : Math.random() > 0.3 ? 'STABLE' : 'DECLINING'
    }))

    // Monthly performance trends
    const monthlyMap = new Map()
    salesData.forEach(saleItem => {
      const date = new Date(saleItem.sale.saleDate)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, {
          month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          revenue: 0,
          unitsSold: 0,
          orderCount: 0,
          categories: new Map()
        })
      }
      
      const month = monthlyMap.get(monthKey)
      month.revenue += Number(saleItem.total)
      month.unitsSold += Number(saleItem.quantity)
      month.orderCount += 1
      
      const category = saleItem.item.category?.name || 'Other'
      const categoryRevenue = month.categories.get(category) || 0
      month.categories.set(category, categoryRevenue + Number(saleItem.total))
    })

    const monthlyPerformance = Array.from(monthlyMap.values())
      .map(month => {
        const topCategoryEntry = Array.from(month.categories.entries() as IterableIterator<[string, number]>)
          .sort((a, b) => (b[1] || 0) - (a[1] || 0))[0]
        return {
          ...month,
          avgOrderValue: month.orderCount > 0 ? month.revenue / month.orderCount : 0,
          topCategory: topCategoryEntry?.[0] || 'N/A'
        }
      })
      .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime())

    // Calculate totals and metrics
    const totalRevenue = products.reduce((sum, p) => sum + p.revenue, 0)
    const totalUnitsSold = products.reduce((sum, p) => sum + p.unitsSold, 0)
    const totalProducts = await prisma.item.count({
      where: {
        isActive: true
      }
    })
    const activeProducts = totalProducts // Assuming all are active for now

    // ABC Analysis
    const sortedByRevenueDesc = [...products].sort((a, b) => b.revenue - a.revenue)
    let cumulativeRevenue = 0
    const aItems: typeof products = []
    const bItems: typeof products = []
    const cItems: typeof products = []

    sortedByRevenueDesc.forEach(product => {
      cumulativeRevenue += product.revenue
      const cumulativePercentage = (cumulativeRevenue / totalRevenue) * 100
      
      if (cumulativePercentage <= 70) {
        aItems.push(product)
      } else if (cumulativePercentage <= 90) {
        bItems.push(product)
      } else {
        cItems.push(product)
      }
    })

    const abcAnalysis = {
      A_items: {
        count: aItems.length,
        revenue: aItems.reduce((sum, item) => sum + item.revenue, 0),
        percentage: aItems.length > 0 ? (aItems.reduce((sum, item) => sum + item.revenue, 0) / totalRevenue) * 100 : 0
      },
      B_items: {
        count: bItems.length,
        revenue: bItems.reduce((sum, item) => sum + item.revenue, 0),
        percentage: bItems.length > 0 ? (bItems.reduce((sum, item) => sum + item.revenue, 0) / totalRevenue) * 100 : 0
      },
      C_items: {
        count: cItems.length,
        revenue: cItems.reduce((sum, item) => sum + item.revenue, 0),
        percentage: cItems.length > 0 ? (cItems.reduce((sum, item) => sum + item.revenue, 0) / totalRevenue) * 100 : 0
      }
    }

    // Stock levels analysis (mock data for now)
    const stockLevels = products.slice(0, 10).map(product => ({
      itemId: product.itemId,
      itemName: product.itemName,
      currentStock: product.currentStock,
      safetyStock: Math.max(10, Math.floor(product.unitsSold * 0.1)),
      reorderPoint: Math.max(15, Math.floor(product.unitsSold * 0.15)),
      daysOfStock: product.currentStock > 0 && product.unitsSold > 0 
        ? Math.floor((product.currentStock / (product.unitsSold / 30)))
        : 0,
      status: product.currentStock <= 5 ? 'CRITICAL'
        : product.currentStock <= 12 ? 'LOW'
        : product.currentStock > 100 ? 'OVERSTOCK'
        : 'OPTIMAL'
    }))

    // Dead stock (products with no sales in last 90 days)
    const deadstock = products
      .filter(p => p.daysInStock > 90)
      .slice(0, 5)
      .map(product => ({
        itemId: product.itemId,
        itemName: product.itemName,
        stockValue: product.currentStock * product.costPrice,
        daysInStock: product.daysInStock,
        lastSaleDate: product.lastSaleDate ? new Date(product.lastSaleDate).toISOString().split('T')[0] : '2024-01-01',
        recommendedAction: product.daysInStock > 180 
          ? 'Liquidate at 50% discount'
          : 'Bundle with fast-moving items'
      }))

    const response = {
      overview: {
        totalProducts,
        activeProducts,
        totalRevenue,
        totalUnitsSold,
        avgSellingPrice: totalUnitsSold > 0 ? totalRevenue / totalUnitsSold : 0,
        topSellingCategory: categoryPerformance.length > 0 
          ? categoryPerformance.sort((a, b) => b.totalRevenue - a.totalRevenue)[0].categoryName
          : 'N/A'
      },
      bestSellers: bestSellers.slice(0, 10),
      slowMovers,
      profitAnalysis: bestSellers.slice(0, 10),
      categoryPerformance,
      seasonalTrends: {
        monthlyPerformance,
        seasonalProducts: [
          {
            itemId: '1',
            itemName: 'iPhone 15 Series',
            peakSeason: 'Sep-Nov',
            seasonalityIndex: 2.4,
            revenueVariation: 145.6
          },
          {
            itemId: '2',
            itemName: 'Gaming Consoles',
            peakSeason: 'Nov-Dec',
            seasonalityIndex: 3.1,
            revenueVariation: 210.3
          },
          {
            itemId: '3',
            itemName: 'Tablets',
            peakSeason: 'Nov-Jan',
            seasonalityIndex: 1.8,
            revenueVariation: 89.2
          }
        ]
      },
      inventoryInsights: {
        stockLevels,
        abc_analysis: abcAnalysis,
        deadstock
      }
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Product performance API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action, productId, data } = body

    switch (action) {
      case 'update_pricing':
        // Update product pricing
        await prisma.item.update({
          where: { id: productId },
          data: {
            sellingPrice: data.sellingPrice,
            mrp: data.mrp,
            updatedAt: new Date()
          }
        })

        // Log audit trail
        await prisma.auditLog.create({
          data: {
            userId: session.user.id,
            action: 'UPDATE_PRICING',
            module: 'PRODUCT_PERFORMANCE',
            description: `Updated pricing for product ${productId}`,
            newData: data
          }
        })
        break

      case 'mark_for_promotion':
        // Mark product for promotional campaign
        await prisma.item.update({
          where: { id: productId },
          data: {
            // Add promotion flag or create promotion record
            updatedAt: new Date()
          }
        })
        break

      case 'adjust_stock':
        // Create stock adjustment
        await prisma.stockMovement.create({
          data: {
            type: 'ADJUSTMENT',
            itemId: productId,
            toStoreId: session.user.store?.id,
            quantity: data.quantity,
            unitCost: data.unitCost || 0,
            referenceType: 'ADJUSTMENT',
            reason: data.reason || 'Stock adjustment based on performance analysis',
            createdBy: session.user.id
          }
        })

        // Update inventory
        const existingInventory = await prisma.inventory.findFirst({
          where: {
            itemId: productId,
            storeId: session.user.store?.id
          }
        })

        if (existingInventory) {
          await prisma.inventory.update({
            where: { id: existingInventory.id },
            data: {
              quantity: { increment: data.quantity },
              updatedAt: new Date()
            }
          })
        }
        break

      case 'discontinue_product':
        // Mark product as inactive
        await prisma.item.update({
          where: { id: productId },
          data: {
            isActive: false,
            updatedAt: new Date()
          }
        })

        // Log audit trail
        await prisma.auditLog.create({
          data: {
            userId: session.user.id,
            action: 'DISCONTINUE_PRODUCT',
            module: 'PRODUCT_PERFORMANCE',
            description: `Discontinued product ${productId} based on performance analysis`
          }
        })
        break

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Product performance POST API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}