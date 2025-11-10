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
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const storeId = searchParams.get('storeId')
    const channel = searchParams.get('channel')

    // Build filter conditions
    const whereConditions: Record<string, unknown> = {}
    
    if (dateFrom && dateTo) {
      whereConditions.saleDate = {
        gte: new Date(dateFrom),
        lte: new Date(dateTo)
      }
    }
    
    if (storeId) {
      whereConditions.storeId = storeId
    }
    
    if (channel) {
      whereConditions.channel = channel
    }

    // Get sales data with items and customer info
    const sales = await prisma.sale.findMany({
      where: whereConditions,
      include: {
        items: {
          include: {
            item: {
              select: {
                id: true,
                name: true,
                category: {
                  select: { name: true }
                }
              }
            }
          }
        },
        customer: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { saleDate: 'desc' }
    })

    // Process daily sales data
    const dailySalesMap = new Map<string, { sales: number, orders: number, customers: Set<string> }>()
    
    sales.forEach(sale => {
      const dateKey = sale.saleDate.toISOString().split('T')[0]
      
      if (!dailySalesMap.has(dateKey)) {
        dailySalesMap.set(dateKey, { 
          sales: 0, 
          orders: 0, 
          customers: new Set() 
        })
      }
      
      const dayData = dailySalesMap.get(dateKey)!
      dayData.sales += Number(sale.total)
      dayData.orders += 1
      
      if (sale.customer?.id) {
        dayData.customers.add(sale.customer.id)
      }
    })

    const dailySales = Array.from(dailySalesMap.entries()).map(([date, data]) => ({
      date,
      sales: data.sales,
      orders: data.orders,
      customers: data.customers.size
    })).sort((a, b) => a.date.localeCompare(b.date))

    // Process sales by channel
    const channelMap = new Map<string, number>()
    let totalSales = 0
    
    sales.forEach(sale => {
      const saleAmount = Number(sale.total)
      channelMap.set(sale.channel, (channelMap.get(sale.channel) || 0) + saleAmount)
      totalSales += saleAmount
    })

    const salesByChannel = Array.from(channelMap.entries()).map(([name, sales]) => ({
      name,
      sales,
      percentage: totalSales > 0 ? Math.round((sales / totalSales) * 100) : 0
    }))

    // Process sales by item
    const itemMap = new Map<string, {
      id: string,
      name: string,
      category: string,
      quantity: number,
      revenue: number,
      profit: number
    }>()

    sales.forEach(sale => {
      sale.items.forEach(saleItem => {
        const itemId = saleItem.item.id
        const quantity = Number(saleItem.quantity)
        const revenue = Number(saleItem.total)
        const cost = Number(saleItem.unitPrice) * 0.8 // Assuming 20% margin for demo
        const profit = revenue - (cost * quantity)

        if (!itemMap.has(itemId)) {
          itemMap.set(itemId, {
            id: itemId,
            name: saleItem.item.name,
            category: saleItem.item.category?.name || 'Uncategorized',
            quantity: 0,
            revenue: 0,
            profit: 0
          })
        }

        const itemData = itemMap.get(itemId)!
        itemData.quantity += quantity
        itemData.revenue += revenue
        itemData.profit += profit
      })
    })

    const salesByItem = Array.from(itemMap.values()).map(item => ({
      ...item,
      margin: item.revenue > 0 ? Math.round((item.profit / item.revenue) * 100) : 0
    })).sort((a, b) => b.revenue - a.revenue)

    // Process sales by customer
    const customerMap = new Map<string, {
      id: string,
      name: string,
      totalOrders: number,
      totalSpent: number,
      lastPurchase: Date
    }>()

    sales.forEach(sale => {
      if (sale.customer) {
        const customerId = sale.customer.id
        const saleAmount = Number(sale.total)

        if (!customerMap.has(customerId)) {
          customerMap.set(customerId, {
            id: customerId,
            name: sale.customer.name || 'Unknown Customer',
            totalOrders: 0,
            totalSpent: 0,
            lastPurchase: sale.saleDate
          })
        }

        const customerData = customerMap.get(customerId)!
        customerData.totalOrders += 1
        customerData.totalSpent += saleAmount
        
        if (sale.saleDate > customerData.lastPurchase) {
          customerData.lastPurchase = sale.saleDate
        }
      }
    })

    const salesByCustomer = Array.from(customerMap.values()).map(customer => ({
      ...customer,
      avgOrderValue: customer.totalOrders > 0 ? Math.round(customer.totalSpent / customer.totalOrders) : 0,
      lastPurchase: customer.lastPurchase.toISOString().split('T')[0]
    })).sort((a, b) => b.totalSpent - a.totalSpent)

    return NextResponse.json({
      dailySales,
      salesByChannel,
      salesByItem,
      salesByCustomer,
      summary: {
        totalSales,
        totalOrders: sales.length,
        totalCustomers: customerMap.size,
        avgOrderValue: sales.length > 0 ? Math.round(totalSales / sales.length) : 0
      }
    })

  } catch (error) {
    console.error('Sales reports error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch sales reports' },
      { status: 500 }
    )
  }
}