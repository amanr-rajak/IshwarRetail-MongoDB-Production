"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ReportCard, ReportChart } from '@/components/reports'
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Package,
  DollarSign,
  ShoppingCart,
  Truck,
  FileText,
  ArrowRight
} from 'lucide-react'

interface QuickStats {
  totalSales: number
  totalPurchases: number
  lowStockItems: number
  activeCustomers: number
  salesTrend: number
  profitMargin: number
}

interface ReportCategory {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  path: string
  color: string
  reportCount: number
}

export default function ReportsPage() {
  const [stats, setStats] = useState<QuickStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [recentSalesData, setRecentSalesData] = useState<Array<{name: string, sales: number, date: string}>>([])

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      // Fetch quick stats
      const statsResponse = await fetch('/api/reports/dashboard-stats')
      const statsData = await statsResponse.json()
      
      if (statsResponse.ok) {
        setStats(statsData.stats)
        setRecentSalesData(statsData.salesChart || [])
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }



  useEffect(() => {
    fetchDashboardData()
  }, [])

  // Report categories
  const reportCategories: ReportCategory[] = [
    {
      id: 'sales',
      title: 'Sales Reports',
      description: 'Daily sales, profit analysis, customer insights',
      icon: <DollarSign className="h-6 w-6" />,
      path: '/admin/reports/sales',
      color: 'bg-green-500',
      reportCount: 8
    },
    {
      id: 'purchase',
      title: 'Purchase Reports',
      description: 'Vendor analysis, purchase orders, cost tracking',
      icon: <ShoppingCart className="h-6 w-6" />,
      path: '/admin/reports/purchase',
      color: 'bg-blue-500',
      reportCount: 6
    },
    {
      id: 'inventory',
      title: 'Inventory Reports', 
      description: 'Stock levels, movements, aging analysis',
      icon: <Package className="h-6 w-6" />,
      path: '/admin/reports/inventory',
      color: 'bg-orange-500',
      reportCount: 10
    },
    {
      id: 'financial',
      title: 'Financial Reports',
      description: 'P&L, cash flow, tax reports, profitability',
      icon: <BarChart3 className="h-6 w-6" />,
      path: '/admin/reports/financial',
      color: 'bg-purple-500',
      reportCount: 7
    },
    {
      id: 'customer',
      title: 'Customer Analytics',
      description: 'Customer behavior, loyalty, segmentation',
      icon: <Users className="h-6 w-6" />,
      path: '/admin/reports/customer',
      color: 'bg-pink-500',
      reportCount: 5
    }
  ]

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Reports Dashboard</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-2">
                  <div className="h-4 bg-muted rounded w-1/2"></div>
                  <div className="h-8 bg-muted rounded w-3/4"></div>
                  <div className="h-3 bg-muted rounded w-1/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reports Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Comprehensive business insights and analytics
          </p>
        </div>
      </div>

      {/* Quick Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <ReportCard
            title="Total Sales"
            value={`₹${stats.totalSales.toLocaleString()}`}
            trend={{
              value: stats.salesTrend,
              label: "vs last month",
              type: stats.salesTrend > 0 ? 'increase' : 'decrease'
            }}
            lastUpdated={new Date()}
          />
          <ReportCard
            title="Total Purchases"
            value={`₹${stats.totalPurchases.toLocaleString()}`}
          />
          <ReportCard
            title="Low Stock Items"
            value={stats.lowStockItems}
            trend={{
              value: 15,
              label: "need reorder",
              type: 'neutral'
            }}
          />
          <ReportCard
            title="Active Customers"
            value={stats.activeCustomers}
            trend={{
              value: 8,
              label: "new this month",
              type: 'increase'
            }}
          />
        </div>
      )}

      {/* Sales Chart */}
      {recentSalesData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ReportChart
            title="Sales Trend (Last 7 Days)"
            description="Daily sales performance"
            data={recentSalesData}
            type="line"
            dataKey="sales"
            nameKey="name"
            height={300}
          />
          <ReportChart
            title="Sales Distribution"
            description="Sales by category"
            data={[
              { name: 'Electronics', sales: 450000 },
              { name: 'Clothing', sales: 320000 },
              { name: 'Books', sales: 180000 },
              { name: 'Home', sales: 280000 }
            ]}
            type="pie"
            dataKey="sales"
            height={300}
          />
        </div>
      )}

      {/* Report Categories */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Report Categories</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reportCategories.map((category) => (
            <Link key={category.id} href={category.path}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className={`p-3 rounded-lg ${category.color} text-white`}>
                      {category.icon}
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {category.reportCount} reports
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                        {category.title}
                      </h3>
                      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {category.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" asChild>
              <Link href="/admin/reports/sales">
                <TrendingUp className="h-4 w-4 mr-2" />
                Today&apos;s Sales Report
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/reports/inventory">
                <Package className="h-4 w-4 mr-2" />
                Low Stock Alert
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/reports/financial">
                <FileText className="h-4 w-4 mr-2" />
                Monthly P&L
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/reports/customer">
                <Users className="h-4 w-4 mr-2" />
                Customer Insights
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
