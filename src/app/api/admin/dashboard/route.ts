import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get date ranges
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    
    const last7Days = new Date(today)
    last7Days.setDate(last7Days.getDate() - 7)
    
    const last30Days = new Date(today)
    last30Days.setDate(last30Days.getDate() - 30)
    
    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1)

    // Parallel queries for better performance
    const [
      todaySalesData,
      yesterdaySalesData,
      thisMonthSales,
      totalItems,
      lowStockItems,
      totalCustomers,
      totalVendors,
      recentSales,
      topSellingItems,
      purchaseInvoicesCount,
      categoriesCount,
      brandsCount,
      last7DaysSales,
      pendingPurchaseOrders,
      totalStores
    ] = await Promise.all([
      // Today's sales
      prisma.sale.aggregate({
        where: {
          saleDate: { gte: today, lt: tomorrow },
          status: { not: 'CANCELLED' }
        },
        _sum: { total: true, discountTotal: true, taxTotal: true },
        _count: true
      }),
      
      // Yesterday's sales for comparison
      prisma.sale.aggregate({
        where: {
          saleDate: { gte: yesterday, lt: today },
          status: { not: 'CANCELLED' }
        },
        _sum: { total: true }
      }),

      // This month's sales
      prisma.sale.aggregate({
        where: {
          saleDate: { gte: thisMonthStart },
          status: { not: 'CANCELLED' }
        },
        _sum: { total: true },
        _count: true
      }),
      
      // Total active items
      prisma.item.count({
        where: { isActive: true }
      }),
      
      // Low stock items (quantity less than 10)
      prisma.inventory.count({
        where: {
          quantity: { lt: 10 }
        }
      }),
      
      // Total active customers
      prisma.customer.count({
        where: { isActive: true }
      }),
      
      // Total active vendors
      prisma.vendor.count({
        where: { isActive: true }
      }),
      
      // Recent sales (last 10)
      prisma.sale.findMany({
        take: 10,
        where: {
          status: { not: 'CANCELLED' }
        },
        orderBy: { saleDate: 'desc' },
        include: {
          customer: {
            select: {
              name: true,
              code: true
            }
          },
          store: {
            select: {
              name: true,
              code: true
            }
          }
        }
      }),
      
      // Top selling items (by quantity in last 30 days)
      prisma.saleItem.groupBy({
        by: ['itemId'],
        where: {
          sale: {
            saleDate: { gte: last30Days },
            status: { not: 'CANCELLED' }
          }
        },
        _sum: {
          quantity: true,
          total: true
        },
        orderBy: {
          _sum: {
            quantity: 'desc'
          }
        },
        take: 5
      }),
      
      // Recent purchase invoices count
      prisma.purchaseInvoice.count({
        where: {
          invoiceDate: { gte: thisMonthStart }
        }
      }),
      
      // Categories count
      prisma.category.count({
        where: { isActive: true }
      }),
      
      // Brands count
      prisma.brand.count({
        where: { isActive: true }
      }),
      
      // Last 7 days sales for trend
      prisma.sale.groupBy({
        by: ['saleDate'],
        where: {
          saleDate: { gte: last7Days },
          status: { not: 'CANCELLED' }
        },
        _sum: {
          total: true
        },
        _count: true,
        orderBy: {
          saleDate: 'asc'
        }
      }),
      
      // Pending purchase orders
      prisma.purchaseOrder.count({
        where: {
          status: { in: ['DRAFT', 'SUBMITTED', 'APPROVED'] }
        }
      }),

      // Total stores
      prisma.store.count({
        where: { status: 'ACTIVE' }
      })
    ])

    // Get item details for top selling items
    const itemIds = topSellingItems.map(item => item.itemId)
    const itemDetails = await prisma.item.findMany({
      where: { id: { in: itemIds } },
      select: {
        id: true,
        name: true,
        sku: true,
        barcode: true,
        sellingPrice: true,
        category: {
          select: {
            name: true
          }
        }
      }
    })

    // Map item details to top selling
    const topItemsWithDetails = topSellingItems.map(item => {
      const detail = itemDetails.find(d => d.id === item.itemId)
      return {
        itemId: item.itemId,
        name: detail?.name || 'Unknown Item',
        sku: detail?.sku || '',
        barcode: detail?.barcode || '',
        category: detail?.category?.name || '',
        sold: Number(item._sum.quantity || 0),
        revenue: Number(item._sum.total || 0),
        price: Number(detail?.sellingPrice || 0)
      }
    })

    // Calculate trend
    const todayTotal = Number(todaySalesData._sum.total || 0)
    const yesterdayTotal = Number(yesterdaySalesData._sum.total || 0)
    const trend = yesterdayTotal > 0 
      ? ((todayTotal - yesterdayTotal) / yesterdayTotal) * 100 
      : todayTotal > 0 ? 100 : 0

    // Format recent sales
    const formattedRecentSales = recentSales.map(sale => ({
      id: sale.saleNumber,
      customer: sale.customer?.name || 'Walk-in Customer',
      customerCode: sale.customer?.code || '',
      store: sale.store?.name || '',
      amount: Number(sale.total),
      status: sale.status,
      paymentStatus: sale.paymentStatus,
      channel: sale.channel,
      time: formatTimeAgo(sale.saleDate),
      date: sale.saleDate
    }))

    // Calculate sales trend data for chart
    const salesTrend = last7DaysSales.map(day => ({
      date: formatDate(day.saleDate),
      amount: Number(day._sum.total || 0),
      count: day._count
    }))

    // Response data
    const dashboardData = {
      // Key metrics
      todaySales: {
        amount: todayTotal,
        count: todaySalesData._count,
        trend: Math.round(trend * 10) / 10,
        avgOrderValue: todaySalesData._count > 0 ? todayTotal / todaySalesData._count : 0,
        discount: Number(todaySalesData._sum.discountTotal || 0),
        tax: Number(todaySalesData._sum.taxTotal || 0)
      },
      
      // Month summary
      thisMonth: {
        sales: Number(thisMonthSales._sum.total || 0),
        orders: thisMonthSales._count,
        avgOrderValue: thisMonthSales._count > 0 ? Number(thisMonthSales._sum.total || 0) / thisMonthSales._count : 0
      },

      // Inventory
      totalItems,
      lowStock: lowStockItems,
      categoriesCount,
      brandsCount,
      
      // Relationships
      totalCustomers,
      totalVendors,
      totalStores,
      
      // Operations
      pendingOrders: pendingPurchaseOrders,
      purchaseInvoices: purchaseInvoicesCount,
      
      // Lists
      recentSales: formattedRecentSales,
      topItems: topItemsWithDetails,
      salesTrend,
      
      // Additional stats
      summary: {
        totalRevenue: todayTotal,
        totalOrders: todaySalesData._count,
        avgOrderValue: todaySalesData._count > 0 ? todayTotal / todaySalesData._count : 0,
        totalDiscount: Number(todaySalesData._sum.discountTotal || 0),
        totalTax: Number(todaySalesData._sum.taxTotal || 0)
      }
    }

    return NextResponse.json(dashboardData)
  } catch (error) {
    console.error('Dashboard API Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

function formatTimeAgo(date: Date): string {
  const now = new Date()
  const diffInMs = now.getTime() - new Date(date).getTime()
  const diffInMins = Math.floor(diffInMs / (1000 * 60))
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60))
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))

  if (diffInMins < 1) return 'Just now'
  if (diffInMins < 60) return `${diffInMins} min${diffInMins > 1 ? 's' : ''} ago`
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`
  return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`
}

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric'
  })
}