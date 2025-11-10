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
    const period = searchParams.get('period') || 'last_6_months'
    const storeId = searchParams.get('storeId')
    // Calculate date range based on period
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
        startDate.setMonth(now.getMonth() - 6)
    }

    // Build where clause for filtering
    const whereClause: Record<string, unknown> = {
      createdAt: {
        gte: startDate,
        lte: now
      }
    }

    if (storeId) {
      whereClause.storeId = storeId
    }

    // Fetch customer overview data
    const totalCustomers = await prisma.customer.count()
    
    const customersWithSales = await prisma.customer.findMany({
      include: {
        sales: {
          where: whereClause,
          include: {
            items: true
          }
        },
        loyaltyTransactions: {
          where: {
            createdAt: {
              gte: startDate,
              lte: now
            }
          }
        }
      }
    })

    // Calculate metrics
    const activeCustomers = customersWithSales.filter(c => c.sales.length > 0).length
    
    const newCustomers = await prisma.customer.count({
      where: {
        createdAt: {
          gte: startDate,
          lte: now
        }
      }
    })

    const returningCustomers = customersWithSales.filter(c => c.sales.length > 1).length

    // Calculate average order value
    const allSales = await prisma.sale.findMany({
      where: whereClause,
      select: {
        total: true,
        customerId: true
      }
    })

    const totalRevenue = allSales.reduce((sum, sale) => sum + Number(sale.total), 0)
    const averageOrderValue = allSales.length > 0 ? totalRevenue / allSales.length : 0

    // Calculate customer retention rate
    const previousPeriodStart = new Date(startDate)
    previousPeriodStart.setMonth(previousPeriodStart.getMonth() - 6)
    
    const previousCustomers = await prisma.customer.count({
      where: {
        createdAt: {
          gte: previousPeriodStart,
          lt: startDate
        }
      }
    })

    const customerRetentionRate = previousCustomers > 0 
      ? (returningCustomers / previousCustomers) * 100 
      : 0

    // RFM Analysis
    const rfmData = customersWithSales.map(customer => {
      const customerSales = customer.sales
      
      if (customerSales.length === 0) {
        return null
      }

      // Recency (days since last purchase)
      const lastPurchase = new Date(Math.max(...customerSales.map(s => new Date(s.saleDate).getTime())))
      const daysSinceLastPurchase = Math.floor((now.getTime() - lastPurchase.getTime()) / (1000 * 60 * 60 * 24))
      
      // Frequency (number of purchases)
      const frequency = customerSales.length
      
      // Monetary (total amount spent)
      const monetary = customerSales.reduce((sum, sale) => sum + Number(sale.total), 0)

      // Simple RFM scoring (1-5 scale)
      const recencyScore = daysSinceLastPurchase <= 30 ? 5 : 
                          daysSinceLastPurchase <= 60 ? 4 :
                          daysSinceLastPurchase <= 90 ? 3 :
                          daysSinceLastPurchase <= 180 ? 2 : 1

      const frequencyScore = frequency >= 10 ? 5 :
                           frequency >= 7 ? 4 :
                           frequency >= 5 ? 3 :
                           frequency >= 3 ? 2 : 1

      const monetaryScore = monetary >= 100000 ? 5 :
                          monetary >= 50000 ? 4 :
                          monetary >= 25000 ? 3 :
                          monetary >= 10000 ? 2 : 1

      // Determine RFM segment
      let rfmSegment = 'New Customers'
      
      if (recencyScore >= 4 && frequencyScore >= 4 && monetaryScore >= 4) {
        rfmSegment = 'Champions'
      } else if (recencyScore >= 3 && frequencyScore >= 3 && monetaryScore >= 3) {
        rfmSegment = 'Loyal Customers'
      } else if (recencyScore <= 2 && frequencyScore >= 3) {
        rfmSegment = 'At Risk'
      } else if (recencyScore >= 4 && frequencyScore <= 2) {
        rfmSegment = 'New Customers'
      } else if (recencyScore <= 2 && frequencyScore <= 2) {
        rfmSegment = 'Lost Customers'
      } else {
        rfmSegment = 'Potential Loyalists'
      }

      return {
        customerId: customer.id,
        customerName: customer.name,
        recencyScore,
        frequencyScore,
        monetaryScore,
        rfmSegment,
        totalSpent: monetary,
        lastPurchase: lastPurchase.toISOString().split('T')[0],
        orderCount: frequency
      }
    }).filter(Boolean)

    // Loyalty insights
    const loyaltyTransactions = await prisma.loyaltyTransaction.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: now
        }
      }
    })

    const totalPointsIssued = loyaltyTransactions
      .filter(t => t.type === 'EARNED')
      .reduce((sum, t) => sum + t.points, 0)

    const totalPointsRedeemed = loyaltyTransactions
      .filter(t => t.type === 'REDEEMED')
      .reduce((sum, t) => sum + Math.abs(t.points), 0)

    // Calculate loyalty tier distribution
    const tierDistribution = [
      {
        tier: 'Gold',
        count: customersWithSales.filter(c => c.loyaltyTier === 'GOLD').length,
        percentage: 0,
        averageSpend: 0
      },
      {
        tier: 'Silver', 
        count: customersWithSales.filter(c => c.loyaltyTier === 'SILVER').length,
        percentage: 0,
        averageSpend: 0
      },
      {
        tier: 'Bronze',
        count: customersWithSales.filter(c => c.loyaltyTier === 'BRONZE').length,
        percentage: 0,
        averageSpend: 0
      }
    ]

    // Calculate percentages and average spend
    tierDistribution.forEach(tier => {
      tier.percentage = totalCustomers > 0 ? (tier.count / totalCustomers) * 100 : 0
      
      const tierCustomers = customersWithSales.filter(c => c.loyaltyTier === tier.tier.toUpperCase())
      const tierSpend = tierCustomers.reduce((sum, customer) => {
        return sum + customer.sales.reduce((saleSum, sale) => saleSum + Number(sale.total), 0)
      }, 0)
      
      tier.averageSpend = tier.count > 0 ? tierSpend / tier.count : 0
    })

    // Customer lifetime value calculation
    const customerLifetime = customersWithSales
      .filter(c => c.sales.length > 0)
      .map(customer => {
        const totalSpent = customer.sales.reduce((sum, sale) => sum + Number(sale.total), 0)
        const orderCount = customer.sales.length
        const averageOrderValue = totalSpent / orderCount
        
        const firstPurchase = new Date(Math.min(...customer.sales.map(s => new Date(s.saleDate).getTime())))
        const lastPurchase = new Date(Math.max(...customer.sales.map(s => new Date(s.saleDate).getTime())))
        
        // Simple LTV prediction (could be more sophisticated)
        const customerLifespanDays = Math.max(1, (lastPurchase.getTime() - firstPurchase.getTime()) / (1000 * 60 * 60 * 24))
        const purchaseFrequency = orderCount / (customerLifespanDays / 30) // purchases per month
        const predictedLifetimeMonths = 24 // assume 2 year customer lifespan
        const predictedValue = averageOrderValue * purchaseFrequency * predictedLifetimeMonths

        let segment: 'HIGH_VALUE' | 'MEDIUM_VALUE' | 'LOW_VALUE' = 'LOW_VALUE'
        if (totalSpent >= 50000) segment = 'HIGH_VALUE'
        else if (totalSpent >= 20000) segment = 'MEDIUM_VALUE'

        return {
          customerId: customer.id,
          customerName: customer.name,
          lifetimeValue: totalSpent,
          totalOrders: orderCount,
          averageOrderValue,
          firstPurchase: firstPurchase.toISOString().split('T')[0],
          lastPurchase: lastPurchase.toISOString().split('T')[0],
          predictedValue: Math.max(predictedValue, totalSpent),
          segment
        }
      })
      .sort((a, b) => b.lifetimeValue - a.lifetimeValue)
      .slice(0, 50) // Top 50 customers

    // Purchase behavior analysis
    const purchasePatterns = await prisma.sale.findMany({
      where: whereClause,
      select: {
        saleDate: true,
        total: true
      }
    })

    // Group by hour
    const hourlyData: { [key: string]: { count: number; totalValue: number } } = {}
    purchasePatterns.forEach(sale => {
      const hour = new Date(sale.saleDate).getHours()
      let timeSlot = ''
      
      if (hour >= 9 && hour < 12) timeSlot = '9-12 AM'
      else if (hour >= 12 && hour < 15) timeSlot = '12-3 PM'
      else if (hour >= 15 && hour < 18) timeSlot = '3-6 PM'
      else if (hour >= 18 && hour < 21) timeSlot = '6-9 PM'
      else timeSlot = '9 PM-12 AM'

      if (!hourlyData[timeSlot]) {
        hourlyData[timeSlot] = { count: 0, totalValue: 0 }
      }
      
      hourlyData[timeSlot].count++
      hourlyData[timeSlot].totalValue += Number(sale.total)
    })

    const purchasePatternsArray = Object.entries(hourlyData).map(([timeSlot, data]) => ({
      timeSlot,
      orderCount: data.count,
      averageValue: data.count > 0 ? data.totalValue / data.count : 0
    }))

    // Category preferences (mock data for now - would need category sales analysis)
    const categoryPreferences = [
      {
        category: 'Mobile Phones',
        customerCount: Math.floor(totalCustomers * 0.6),
        totalRevenue: totalRevenue * 0.4,
        averageOrderValue: averageOrderValue * 1.2
      },
      {
        category: 'Accessories',
        customerCount: Math.floor(totalCustomers * 0.8),
        totalRevenue: totalRevenue * 0.3,
        averageOrderValue: averageOrderValue * 0.6
      },
      {
        category: 'Electronics',
        customerCount: Math.floor(totalCustomers * 0.4),
        totalRevenue: totalRevenue * 0.3,
        averageOrderValue: averageOrderValue * 1.5
      }
    ]

    // Seasonal trends (mock monthly data)
    const seasonalTrends = Array.from({ length: 6 }, (_, i) => {
      const date = new Date()
      date.setMonth(date.getMonth() - (5 - i))
      
      return {
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        newCustomers: Math.floor(Math.random() * 50) + 20,
        returningCustomers: Math.floor(Math.random() * 100) + 50,
        churnRate: Math.random() * 5 + 8
      }
    })

    // Customer segmentation analysis
    const segmentation = [
      {
        segmentName: 'VIP Champions',
        customerCount: rfmData?.filter(c => c?.rfmSegment === 'Champions').length || 0,
        percentage: 0,
        averageSpend: 45000,
        characteristics: ['High frequency purchases', 'Premium products', 'Recent activity'],
        recommendedActions: ['Exclusive offers', 'Priority support', 'Early access to new products']
      },
      {
        segmentName: 'Loyal Customers',
        customerCount: rfmData?.filter(c => c?.rfmSegment === 'Loyal Customers').length || 0,
        percentage: 0,
        averageSpend: 22000,
        characteristics: ['Regular purchases', 'Good engagement', 'Brand advocates'],
        recommendedActions: ['Loyalty rewards', 'Referral programs', 'Personalized recommendations']
      },
      {
        segmentName: 'At Risk',
        customerCount: rfmData?.filter(c => c?.rfmSegment === 'At Risk').length || 0,
        percentage: 0,
        averageSpend: 5200,
        characteristics: ['Declining frequency', 'Long time since purchase', 'Low engagement'],
        recommendedActions: ['Win-back campaigns', 'Special offers', 'Survey feedback']
      }
    ]

    // Calculate percentages for segmentation
    segmentation.forEach(segment => {
      segment.percentage = totalCustomers > 0 ? (segment.customerCount / totalCustomers) * 100 : 0
    })

    const responseData = {
      overview: {
        totalCustomers,
        activeCustomers,
        newCustomers,
        returningCustomers,
        averageOrderValue,
        customerRetentionRate
      },
      rfmAnalysis: rfmData?.slice(0, 20) || [], // Top 20 for display
      loyaltyInsights: {
        totalPointsIssued,
        totalPointsRedeemed,
        activeMembers: activeCustomers,
        tierDistribution
      },
      customerLifetime,
      segmentation,
      behaviorAnalysis: {
        purchasePatterns: purchasePatternsArray,
        categoryPreferences,
        seasonalTrends
      }
    }

    return NextResponse.json(responseData)
    
  } catch (error) {
    console.error('Customer analytics error:', error)
    return NextResponse.json({ 
      error: 'Failed to generate customer analytics' 
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { action, data } = await request.json()

    switch (action) {
      case 'updateSegment':
        // Update customer segment
        await prisma.customer.update({
          where: { id: data.customerId },
          data: { 
            // Add segment field if needed
            // segment: data.segment 
          }
        })
        break
        
      case 'updateLoyaltyTier':
        // Update customer loyalty tier
        await prisma.customer.update({
          where: { id: data.customerId },
          data: { loyaltyTier: data.tier }
        })
        break
        
      case 'addLoyaltyPoints':
        // Add loyalty points
        await prisma.loyaltyTransaction.create({
          data: {
            customerId: data.customerId,
            type: 'EARNED',
            points: data.points,
            description: data.description || 'Manual points adjustment'
          }
        })
        
        // Update customer points
        await prisma.customer.update({
          where: { id: data.customerId },
          data: {
            loyaltyPoints: {
              increment: data.points
            }
          }
        })
        break

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    return NextResponse.json({ success: true })
    
  } catch (error) {
    console.error('Customer analytics action error:', error)
    return NextResponse.json({ 
      error: 'Failed to perform customer analytics action' 
    }, { status: 500 })
  }
}