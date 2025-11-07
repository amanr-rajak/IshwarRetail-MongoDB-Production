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
    const storeFilter = searchParams.get('store') || 'all'

    // Build date filter (default to last 30 days)
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - 30)

    const storeCondition = storeFilter === 'all' ? {} : { storeId: storeFilter }

    // Get total sales
    const salesData = await prisma.sale.aggregate({
      where: {
        ...storeCondition,
        status: 'CONFIRMED',
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      _sum: {
        total: true
      },
      _count: {
        id: true
      }
    })

    // Get previous period for growth calculation
    const prevStartDate = new Date(startDate)
    prevStartDate.setDate(prevStartDate.getDate() - 30)
    const prevEndDate = startDate

    const prevSalesData = await prisma.sale.aggregate({
      where: {
        ...storeCondition,
        status: 'CONFIRMED',
        createdAt: {
          gte: prevStartDate,
          lte: prevEndDate
        }
      },
      _sum: {
        total: true
      }
    })

    // Calculate sales growth
    const currentSales = Number(salesData._sum.total || 0)
    const previousSales = Number(prevSalesData._sum.total || 0)
    const salesGrowth = previousSales > 0 
      ? ((currentSales - previousSales) / previousSales) * 100 
      : 0

    // Get total customers
    const customerCount = await prisma.customer.count({
      where: {
        isActive: true
      }
    })

    // Get total products
    const productCount = await prisma.item.count({
      where: {
        isActive: true
      }
    })

    // Calculate average order value
    const averageOrderValue = salesData._count.id > 0 
      ? currentSales / salesData._count.id 
      : 0

    // Get top selling products
    const topSellingProducts = await prisma.saleItem.groupBy({
      by: ['itemId'],
      where: {
        sale: {
          ...storeCondition,
          status: 'CONFIRMED',
          createdAt: {
            gte: startDate,
            lte: endDate
          }
        }
      },
      _sum: {
        quantity: true,
        total: true
      },
      orderBy: {
        _sum: {
          total: 'desc'
        }
      },
      take: 10
    })

    // Get item details for top selling products
    const topProductsWithDetails = await Promise.all(
      topSellingProducts.map(async (product) => {
        const item = await prisma.item.findUnique({
          where: { id: product.itemId },
          select: { id: true, name: true }
        })
        return {
          id: product.itemId,
          name: item?.name || 'Unknown Product',
          quantity: Number(product._sum.quantity || 0),
          revenue: Number(product._sum.total || 0)
        }
      })
    )

    // Get sales by category
    const salesByCategory = await prisma.saleItem.groupBy({
      by: ['itemId'],
      where: {
        sale: {
          ...storeCondition,
          status: 'CONFIRMED',
          createdAt: {
            gte: startDate,
            lte: endDate
          }
        }
      },
      _sum: {
        total: true,
        quantity: true
      }
    })

    // Group by category
    const categoryMap = new Map()
    
    for (const saleItem of salesByCategory) {
      const item = await prisma.item.findUnique({
        where: { id: saleItem.itemId },
        include: { category: true }
      })
      
      const categoryName = item?.category?.name || 'Uncategorized'
      const amount = Number(saleItem._sum.total || 0)
      
      if (categoryMap.has(categoryName)) {
        const existing = categoryMap.get(categoryName)
        categoryMap.set(categoryName, {
          category: categoryName,
          amount: existing.amount + amount,
          orders: existing.orders + 1
        })
      } else {
        categoryMap.set(categoryName, {
          category: categoryName,
          amount: amount,
          orders: 1
        })
      }
    }

    const salesByCategoryArray = Array.from(categoryMap.values())
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)

    // Get inventory value and low stock count
    const inventory = await prisma.inventory.findMany({
      where: storeCondition,
      include: {
        item: {
          select: {
            costPrice: true
          }
        }
      }
    })

    const inventoryValue = inventory.reduce((sum, inv) => {
      return sum + (Number(inv.quantity) * Number(inv.item.costPrice))
    }, 0)

    const lowStockItems = inventory.filter(inv => Number(inv.quantity) < 10).length

    // Prepare response data
    const reportMetrics = {
      totalSales: currentSales,
      totalOrders: salesData._count.id,
      totalCustomers: customerCount,
      totalProducts: productCount,
      averageOrderValue: Math.round(averageOrderValue),
      salesGrowth: Math.round(salesGrowth * 100) / 100,
      topSellingProducts: topProductsWithDetails,
      salesByCategory: salesByCategoryArray,
      inventoryValue: Math.round(inventoryValue),
      lowStockItems: lowStockItems
    }

    return NextResponse.json(reportMetrics)

  } catch (error) {
    console.error('Reports API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  )
}