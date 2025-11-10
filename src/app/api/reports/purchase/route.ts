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
    const vendorId = searchParams.get('vendorId')
    const status = searchParams.get('status')

    // Build filter conditions
    const whereConditions: Record<string, unknown> = {}
    
    if (dateFrom && dateTo) {
      whereConditions.orderDate = {
        gte: new Date(dateFrom),
        lte: new Date(dateTo)
      }
    }
    
    if (vendorId) {
      whereConditions.vendorId = vendorId
    }
    
    if (status) {
      whereConditions.status = status
    }

    // Get purchase orders with items and vendor info
    const purchaseOrders = await prisma.purchaseOrder.findMany({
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
        vendor: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { orderDate: 'desc' }
    })

    // Process daily purchases data
    const dailyPurchasesMap = new Map<string, { orders: number, amount: number, items: number }>()
    
    purchaseOrders.forEach(po => {
      const dateKey = po.orderDate.toISOString().split('T')[0]
      
      if (!dailyPurchasesMap.has(dateKey)) {
        dailyPurchasesMap.set(dateKey, { orders: 0, amount: 0, items: 0 })
      }
      
      const dayData = dailyPurchasesMap.get(dateKey)!
      dayData.orders += 1
      dayData.amount += Number(po.total)
      dayData.items += po.items.length
    })

    const dailyPurchases = Array.from(dailyPurchasesMap.entries()).map(([date, data]) => ({
      date,
      orders: data.orders,
      amount: data.amount,
      items: data.items
    })).sort((a, b) => a.date.localeCompare(b.date))

    // Process purchase by vendor
    const vendorMap = new Map<string, {
      id: string,
      name: string,
      totalOrders: number,
      totalAmount: number,
      avgDeliveryDays: number,
      onTimeDeliveryCount: number,
      totalDeliveries: number
    }>()

    purchaseOrders.forEach(po => {
      const vendorId = po.vendor.id
      const poAmount = Number(po.total)

      if (!vendorMap.has(vendorId)) {
        vendorMap.set(vendorId, {
          id: vendorId,
          name: po.vendor.name || 'Unknown Vendor',
          totalOrders: 0,
          totalAmount: 0,
          avgDeliveryDays: 0,
          onTimeDeliveryCount: 0,
          totalDeliveries: 0
        })
      }

      const vendorData = vendorMap.get(vendorId)!
      vendorData.totalOrders += 1
      vendorData.totalAmount += poAmount

      // Mock delivery data (in real app, this would come from GRN records)
      const mockDeliveryDays = Math.floor(Math.random() * 7) + 1
      const isOnTime = mockDeliveryDays <= 5
      
      vendorData.avgDeliveryDays = ((vendorData.avgDeliveryDays * vendorData.totalDeliveries) + mockDeliveryDays) / (vendorData.totalDeliveries + 1)
      vendorData.totalDeliveries += 1
      
      if (isOnTime) {
        vendorData.onTimeDeliveryCount += 1
      }
    })

    const purchaseByVendor = Array.from(vendorMap.values()).map(vendor => ({
      ...vendor,
      avgOrderValue: vendor.totalOrders > 0 ? Math.round(vendor.totalAmount / vendor.totalOrders) : 0,
      onTimeDelivery: vendor.totalDeliveries > 0 ? Math.round((vendor.onTimeDeliveryCount / vendor.totalDeliveries) * 100) : 0,
      avgDeliveryDays: Math.round(vendor.avgDeliveryDays)
    })).sort((a, b) => b.totalAmount - a.totalAmount)

    // Process purchase by category
    const categoryMap = new Map<string, { amount: number, orders: number }>()
    let totalPurchaseAmount = 0

    purchaseOrders.forEach(po => {
      po.items.forEach(poItem => {
        const categoryName = poItem.item.category?.name || 'Uncategorized'
        const itemAmount = Number(poItem.total)
        
        if (!categoryMap.has(categoryName)) {
          categoryMap.set(categoryName, { amount: 0, orders: 0 })
        }
        
        const categoryData = categoryMap.get(categoryName)!
        categoryData.amount += itemAmount
        categoryData.orders += 1
        totalPurchaseAmount += itemAmount
      })
    })

    const purchaseByCategory = Array.from(categoryMap.entries()).map(([name, data]) => ({
      name,
      amount: data.amount,
      orders: data.orders,
      percentage: totalPurchaseAmount > 0 ? Math.round((data.amount / totalPurchaseAmount) * 100) : 0
    })).sort((a, b) => b.amount - a.amount)

    // Vendor performance metrics (mock data for demo)
    const vendorPerformance = Array.from(vendorMap.values()).map(vendor => ({
      id: vendor.id,
      name: vendor.name,
      totalPurchases: vendor.totalAmount,
      avgDeliveryTime: vendor.avgDeliveryDays,
      qualityRating: Math.round((Math.random() * 2 + 3) * 10) / 10, // Random rating between 3-5
      onTimePercentage: vendor.totalDeliveries > 0 ? Math.round((vendor.onTimeDeliveryCount / vendor.totalDeliveries) * 100) : 0,
      lastOrder: new Date().toISOString().split('T')[0]
    })).sort((a, b) => b.totalPurchases - a.totalPurchases)

    // Cost trends (mock data for demo)
    const costTrends = dailyPurchases.map(day => ({
      date: day.date,
      totalCost: day.amount,
      avgCostPerUnit: day.items > 0 ? Math.round(day.amount / day.items) : 0,
      inflationRate: Math.round((Math.random() * 2 + 1) * 10) / 10 // Random 1-3%
    }))

    return NextResponse.json({
      dailyPurchases,
      purchaseByVendor,
      purchaseByCategory,
      vendorPerformance,
      costTrends,
      summary: {
        totalPurchases: totalPurchaseAmount,
        totalOrders: purchaseOrders.length,
        totalVendors: vendorMap.size,
        avgOrderValue: purchaseOrders.length > 0 ? Math.round(totalPurchaseAmount / purchaseOrders.length) : 0
      }
    })

  } catch (error) {
    console.error('Purchase reports error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch purchase reports' },
      { status: 500 }
    )
  }
}