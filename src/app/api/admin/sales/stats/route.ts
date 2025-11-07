import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('sales:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get current date boundaries for today's sales
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Get this month boundaries
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1)

    // Get sales statistics
    const [
      totalSales,
      totalSalesValue,
      todaySales,
      todaySalesValue,
      thisMonthSales,
      thisMonthSalesValue,
      pendingSales,
      refundedSales
    ] = await Promise.all([
      // Total sales count
      prisma.sale.count(),
      
      // Total sales value
      prisma.sale.aggregate({
        _sum: { total: true }
      }),
      
      // Today's sales count
      prisma.sale.count({
        where: {
          saleDate: {
            gte: today,
            lt: tomorrow
          }
        }
      }),
      
      // Today's sales value
      prisma.sale.aggregate({
        _sum: { total: true },
        where: {
          saleDate: {
            gte: today,
            lt: tomorrow
          }
        }
      }),
      
      // This month's sales count
      prisma.sale.count({
        where: {
          saleDate: {
            gte: thisMonth,
            lt: nextMonth
          }
        }
      }),
      
      // This month's sales value
      prisma.sale.aggregate({
        _sum: { total: true },
        where: {
          saleDate: {
            gte: thisMonth,
            lt: nextMonth
          }
        }
      }),
      
      // Pending payment sales
      prisma.sale.count({
        where: {
          paymentStatus: 'PENDING'
        }
      }),
      
      // Refunded sales count
      prisma.sale.count({
        where: {
          paymentStatus: 'REFUNDED'
        }
      })
    ])

    // Get top-selling items for today
    const topItems = await prisma.saleItem.groupBy({
      by: ['itemId'],
      where: {
        sale: {
          saleDate: {
            gte: today,
            lt: tomorrow
          }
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
    })

    // Get item details for top items
    const topItemsWithDetails = await Promise.all(
      topItems.map(async (item) => {
        const itemDetails = await prisma.item.findUnique({
          where: { id: item.itemId },
          select: { id: true, sku: true, name: true }
        })
        return {
          ...itemDetails,
          quantitySold: Number(item._sum.quantity),
          totalValue: Number(item._sum.total)
        }
      })
    )

    // Get sales by channel for today
    const salesByChannel = await prisma.sale.groupBy({
      by: ['channel'],
      where: {
        saleDate: {
          gte: today,
          lt: tomorrow
        }
      },
      _count: {
        id: true
      },
      _sum: {
        total: true
      }
    })

    // Calculate growth percentages (simplified - you'd want to compare to previous period)
    const stats = {
      totalSales: {
        count: totalSales,
        value: Number(totalSalesValue._sum.total) || 0,
        growth: 0 // Placeholder - would need previous period data
      },
      todaySales: {
        count: todaySales,
        value: Number(todaySalesValue._sum.total) || 0,
        growth: 0 // Placeholder
      },
      thisMonthSales: {
        count: thisMonthSales,
        value: Number(thisMonthSalesValue._sum.total) || 0,
        growth: 0 // Placeholder
      },
      pendingSales,
      refundedSales,
      topItems: topItemsWithDetails,
      salesByChannel: salesByChannel.map(channel => ({
        channel: channel.channel,
        count: channel._count.id,
        value: Number(channel._sum.total) || 0
      }))
    }

    return NextResponse.json(stats)

  } catch (error) {
    console.error('Sales stats error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}