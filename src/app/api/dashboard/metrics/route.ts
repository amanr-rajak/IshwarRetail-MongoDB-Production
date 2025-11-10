import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const last30Days = new Date(today);
    last30Days.setDate(last30Days.getDate() - 30);
    
    const last60Days = new Date(today);
    last60Days.setDate(last60Days.getDate() - 60);

    // Today's sales
    const todaysSales = await prisma.sale.aggregate({
      where: {
        saleDate: { gte: today }
      },
      _sum: { total: true },
      _count: true
    });

    // Yesterday's sales for comparison
    const yesterdaysSales = await prisma.sale.aggregate({
      where: {
        saleDate: { gte: yesterday, lt: today }
      },
      _sum: { total: true }
    });

    // Last 30 days sales
    const last30DaysSales = await prisma.sale.aggregate({
      where: {
        saleDate: { gte: last30Days }
      },
      _sum: { total: true },
      _count: true
    });

    // Previous 30 days for comparison
    const previous30DaysSales = await prisma.sale.aggregate({
      where: {
        saleDate: { gte: last60Days, lt: last30Days }
      },
      _sum: { total: true }
    });

    // Total customers
    const totalCustomers = await prisma.customer.count({
      where: { isActive: true }
    });

    // New customers this month
    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const newCustomersThisMonth = await prisma.customer.count({
      where: {
        isActive: true,
        createdAt: { gte: thisMonthStart }
      }
    });

    // Low stock items
    const lowStockItems = await prisma.inventory.count({
      where: {
        quantity: { lt: 10 }
      }
    });

    // Total inventory value
    const inventoryValue = await prisma.inventory.findMany({
      select: {
        quantity: true,
        avgCost: true
      }
    });
    
    const totalInventoryValue = inventoryValue.reduce(
      (sum, item) => sum + (Number(item.quantity) * Number(item.avgCost)),
      0
    );

    // Calculate changes
    const salesChange = yesterdaysSales._sum.total 
      ? ((Number(todaysSales._sum.total || 0) - Number(yesterdaysSales._sum.total)) / Number(yesterdaysSales._sum.total)) * 100
      : 0;

    const monthlyGrowth = previous30DaysSales._sum.total
      ? ((Number(last30DaysSales._sum.total || 0) - Number(previous30DaysSales._sum.total)) / Number(previous30DaysSales._sum.total)) * 100
      : 0;

    const metrics = [
      {
        label: "Today's Sales",
        value: `₹${(Number(todaysSales._sum.total || 0)).toLocaleString('en-IN')}`,
        change: Math.round(salesChange),
        trend: salesChange >= 0 ? 'up' : 'down',
        color: 'bg-green-500'
      },
      {
        label: 'Orders Today',
        value: todaysSales._count,
        change: 0,
        trend: 'up',
        color: 'bg-blue-500'
      },
      {
        label: 'Total Customers',
        value: totalCustomers,
        change: newCustomersThisMonth,
        trend: 'up',
        color: 'bg-purple-500'
      },
      {
        label: 'Low Stock Items',
        value: lowStockItems,
        change: 0,
        trend: lowStockItems > 0 ? 'down' : 'up',
        color: lowStockItems > 0 ? 'bg-orange-500' : 'bg-green-500'
      }
    ];

    // Sales chart data (last 7 days)
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const daySales = await prisma.sale.aggregate({
        where: {
          saleDate: { gte: date, lt: nextDate }
        },
        _sum: { total: true },
        _count: true
      });

      last7Days.push({
        date: date.toLocaleDateString('en-IN', { weekday: 'short' }),
        sales: Number(daySales._sum.total || 0),
        orders: daySales._count
      });
    }

    // Top selling items
    const topItems = await prisma.saleItem.groupBy({
      by: ['itemId'],
      where: {
        sale: {
          saleDate: { gte: last30Days }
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
      take: 5
    });

    const topItemsWithDetails = await Promise.all(
      topItems.map(async (item) => {
        const itemDetails = await prisma.item.findUnique({
          where: { id: item.itemId },
          select: { 
            name: true, 
            barcode: true,
            description: true,
            brand: { select: { name: true } }
          }
        });
        return {
          name: itemDetails?.name || 'Unknown',
          barcode: itemDetails?.barcode || '',
          brandName: itemDetails?.brand?.name || '',
          hsnCode: itemDetails?.description?.match(/\d{8}/)?.[0] || null,
          quantity: Number(item._sum.quantity || 0),
          revenue: Number(item._sum.total || 0)
        };
      })
    );

    // Category distribution
    const categoryStats = await prisma.saleItem.findMany({
      where: {
        sale: {
          saleDate: { gte: last30Days }
        }
      },
      include: {
        item: {
          include: {
            category: true
          }
        }
      }
    });

    const categoryMap = new Map<string, number>();
    categoryStats.forEach(saleItem => {
      const categoryName = saleItem.item.category?.name || 'Uncategorized';
      const current = categoryMap.get(categoryName) || 0;
      categoryMap.set(categoryName, current + Number(saleItem.total));
    });

    const categoryData = Array.from(categoryMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    // Recent orders
    const recentOrders = await prisma.sale.findMany({
      take: 5,
      orderBy: { saleDate: 'desc' },
      include: {
        customer: true,
        store: true
      }
    });

    const recentOrdersFormatted = recentOrders.map(sale => ({
      id: sale.id,
      saleNumber: sale.saleNumber,
      customerName: sale.customer?.name || 'Walk-in',
      storeName: sale.store.name,
      total: Number(sale.total),
      date: sale.saleDate,
      status: sale.status
    }));

    return NextResponse.json({
      metrics,
      charts: {
        salesTrend: last7Days,
        topItems: topItemsWithDetails,
        categoryDistribution: categoryData
      },
      summary: {
        todaysSales: Number(todaysSales._sum.total || 0),
        todaysOrders: todaysSales._count,
        monthlySales: Number(last30DaysSales._sum.total || 0),
        monthlyOrders: last30DaysSales._count,
        monthlyGrowth: Math.round(monthlyGrowth),
        totalCustomers,
        newCustomers: newCustomersThisMonth,
        inventoryValue: totalInventoryValue,
        lowStockItems
      },
      recentOrders: recentOrdersFormatted,
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Dashboard metrics error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
