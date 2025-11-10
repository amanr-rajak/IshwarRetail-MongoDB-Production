import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions || !session.user.permissions.includes('reports:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get current date ranges
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0)
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    // Get total sales for current month
    const totalSalesResult = await prisma.sale.aggregate({
      _sum: { total: true },
      _count: true,
      where: {
        createdAt: {
          gte: startOfMonth
        },
        status: {
          in: ['CONFIRMED', 'DELIVERED']
        }
      }
    })

    // Get last month sales for trend calculation
    const lastMonthSalesResult = await prisma.sale.aggregate({
      _sum: { total: true },
      where: {
        createdAt: {
          gte: startOfLastMonth,
          lte: endOfLastMonth
        },
        status: {
          in: ['CONFIRMED', 'DELIVERED']
        }
      }
    })

    // Get total purchases for current month
    const totalPurchasesResult = await prisma.purchaseInvoice.aggregate({
      _sum: { total: true },
      where: {
        createdAt: {
          gte: startOfMonth
        },
        status: 'APPROVED'
      }
    })

    // Get low stock items count
    const lowStockItems = await prisma.inventory.count({
      where: {
        quantity: {
          lt: 10 // Consider items with less than 10 units as low stock
        }
      }
    })

    // Get active customers (customers who made purchases in last 30 days)
    const activeCustomers = await prisma.customer.count({
      where: {
        sales: {
          some: {
            createdAt: {
              gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
            }
          }
        }
      }
    })

    // Calculate sales trend percentage
    const currentSales = Number(totalSalesResult._sum.total) || 0
    const lastMonthSales = Number(lastMonthSalesResult._sum.total) || 0
    const salesTrend = lastMonthSales > 0 
      ? ((currentSales - lastMonthSales) / lastMonthSales) * 100 
      : 0

    // Get daily sales data for chart (last 7 days)
    const dailySales = await prisma.sale.groupBy({
      by: ['createdAt'],
      _sum: { total: true },
      where: {
        createdAt: {
          gte: last7Days
        },
        status: {
          in: ['CONFIRMED', 'DELIVERED']
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    })

    // Transform daily sales data for chart
    const salesChart = dailySales.map((sale, index) => ({
      name: `Day ${index + 1}`,
      sales: Number(sale._sum.total) || 0,
      date: sale.createdAt.toISOString().split('T')[0]
    }))

    // Calculate profit margin (simplified - would need more complex calculation in real scenario)
    const profitMargin = currentSales > 0 ? 25 : 0 // Placeholder percentage

    const stats = {
      totalSales: currentSales,
      totalPurchases: Number(totalPurchasesResult._sum.total) || 0,
      lowStockItems,
      activeCustomers,
      salesTrend: Math.round(salesTrend * 100) / 100,
      profitMargin
    }

    return NextResponse.json({
      success: true,
      stats,
      salesChart
    })

  } catch (error) {
    console.error('Dashboard stats error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}