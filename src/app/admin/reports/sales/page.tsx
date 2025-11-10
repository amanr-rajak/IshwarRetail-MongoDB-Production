"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReportCard, ReportChart, ReportTable, ReportFilters, ExportButton } from '@/components/reports'
import { TrendingUp } from "lucide-react"
import { toast } from 'sonner'

type FilterValue = string | number | Date | { from?: string; to?: string } | null | undefined

interface SalesData {
  dailySales: Array<{
    date: string
    sales: number
    orders: number
    customers: number
  }>
  salesByChannel: Array<{
    name: string
    sales: number
    percentage: number
  }>
  salesByItem: Array<{
    id: string
    name: string
    category: string
    quantity: number
    revenue: number
    profit: number
    margin: number
  }>
  salesByCustomer: Array<{
    id: string
    name: string
    totalOrders: number
    totalSpent: number
    avgOrderValue: number
    lastPurchase: string
  }>
}

export default function SalesReportsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [loading] = useState(false)
  const [filters, setFilters] = useState<Record<string, string | { from: string; to: string }>>(() => {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    return {
      dateRange: {
        from: thirtyDaysAgo.toISOString(),
        to: new Date().toISOString()
      }
    }
  })

  // Mock data - in real app this would come from API
  const salesData: SalesData = {
    dailySales: [
      { date: '2024-01-01', sales: 12000, orders: 24, customers: 18 },
      { date: '2024-01-02', sales: 15000, orders: 30, customers: 22 },
      { date: '2024-01-03', sales: 18000, orders: 36, customers: 28 },
      { date: '2024-01-04', sales: 14000, orders: 28, customers: 20 },
      { date: '2024-01-05', sales: 20000, orders: 40, customers: 32 }
    ],
    salesByChannel: [
      { name: 'POS', sales: 145000, percentage: 59 },
      { name: 'Online', sales: 78500, percentage: 32 },
      { name: 'Wholesale', sales: 22390, percentage: 9 }
    ],
    salesByItem: [
      {
        id: '1',
        name: 'iPhone 15 Pro',
        category: 'Mobile Phones',
        quantity: 45,
        revenue: 675000,
        profit: 67500,
        margin: 10
      },
      {
        id: '2',
        name: 'Samsung Galaxy S24',
        category: 'Mobile Phones',
        quantity: 32,
        revenue: 480000,
        profit: 48000,
        margin: 10
      }
    ],
    salesByCustomer: [
      {
        id: '1',
        name: 'John Smith',
        totalOrders: 8,
        totalSpent: 125400,
        avgOrderValue: 15675,
        lastPurchase: '2024-01-15'
      },
      {
        id: '2',
        name: 'Sarah Johnson',
        totalOrders: 5,
        totalSpent: 78900,
        avgOrderValue: 15780,
        lastPurchase: '2024-01-12'
      }
    ]
  }

  // Filter configuration
  const filterConfig = [
    {
      key: 'dateRange',
      label: 'Date Range',
      type: 'daterange' as const,
      placeholder: 'Select date range'
    },
    {
      key: 'storeId',
      label: 'Store',
      type: 'select' as const,
      options: [
        { label: 'All Stores', value: '' },
        { label: 'Main Store', value: 'main' },
        { label: 'Branch Store', value: 'branch' }
      ]
    },
    {
      key: 'channel',
      label: 'Sales Channel',
      type: 'select' as const,
      options: [
        { label: 'All Channels', value: '' },
        { label: 'POS', value: 'POS' },
        { label: 'Online', value: 'ONLINE' },
        { label: 'Wholesale', value: 'WHOLESALE' }
      ]
    }
  ]

  // Table column configurations
  const itemColumns = [
    { 
      key: 'name' as keyof SalesData['salesByItem'][0], 
      title: 'Item Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'category' as keyof SalesData['salesByItem'][0], 
      title: 'Category', 
      sortable: true 
    },
    { 
      key: 'quantity' as keyof SalesData['salesByItem'][0], 
      title: 'Qty Sold', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'revenue' as keyof SalesData['salesByItem'][0], 
      title: 'Revenue', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'profit' as keyof SalesData['salesByItem'][0], 
      title: 'Profit', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'margin' as keyof SalesData['salesByItem'][0], 
      title: 'Margin %', 
      sortable: true, 
      format: 'percent' as const
    }
  ]

  const customerColumns = [
    { 
      key: 'name' as keyof SalesData['salesByCustomer'][0], 
      title: 'Customer Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'totalOrders' as keyof SalesData['salesByCustomer'][0], 
      title: 'Orders', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'totalSpent' as keyof SalesData['salesByCustomer'][0], 
      title: 'Total Spent', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'avgOrderValue' as keyof SalesData['salesByCustomer'][0], 
      title: 'Avg Order Value', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'lastPurchase' as keyof SalesData['salesByCustomer'][0], 
      title: 'Last Purchase', 
      sortable: true, 
      format: 'date' as const
    }
  ]

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <TrendingUp className="h-8 w-8" />
            Sales Reports
          </h1>
          <p className="text-muted-foreground">Comprehensive sales analysis and insights</p>
        </div>
        <ExportButton
          onExport={(format) => {
            toast.success(`Exporting sales report as ${format.toUpperCase()}...`)
          }}
          formats={['pdf', 'excel', 'csv']}
        />
      </div>

      <ReportFilters
        filters={filterConfig}
        activeFilters={filters as Record<string, FilterValue>}
        onFiltersChange={(newFilters: Record<string, FilterValue>) => setFilters(newFilters as Record<string, string | { from: string; to: string }>)}
        onReset={() => setFilters({})}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="items">By Items</TabsTrigger>
          <TabsTrigger value="customers">By Customers</TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ReportCard
              title="Total Sales"
              value="₹2,45,890"
              trend={{
                value: 12.5,
                label: "vs last period",
                type: 'increase'
              }}
              lastUpdated={new Date()}
            />
            <ReportCard
              title="Total Orders"
              value="156"
              trend={{
                value: 8.2,
                label: "vs last period", 
                type: 'increase'
              }}
            />
            <ReportCard
              title="Avg Order Value"
              value="₹1,576"
              trend={{
                value: -2.1,
                label: "vs last period",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Unique Customers"
              value="89"
              trend={{
                value: 15.3,
                label: "new customers",
                type: 'increase'
              }}
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ReportChart
              title="Sales by Channel"
              description="Revenue distribution across channels"
              data={salesData.salesByChannel.map(item => ({ name: item.name, value: item.sales }))}
              type="pie"
              dataKey="value"
              height={300}
            />
            <ReportChart
              title="Daily Sales Trend"
              description="Sales performance over time"
              data={salesData.dailySales}
              type="line"
              dataKey="sales"
              nameKey="date"
              height={300}
            />
          </div>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-6">
          <div className="grid grid-cols-1 gap-6">
            <ReportChart
              title="Sales Trend"
              description="Daily sales performance"
              data={salesData.dailySales}
              type="line"
              dataKey="sales"
              nameKey="date"
              height={400}
            />
            <ReportChart
              title="Customer Activity"
              description="Daily unique customers"
              data={salesData.dailySales}
              type="bar"
              dataKey="customers"
              nameKey="date"
              height={300}
            />
          </div>
        </TabsContent>

        {/* By Items Tab */}
        <TabsContent value="items">
          <ReportTable
            title="Sales by Items"
            description="Product performance analysis"
            data={salesData.salesByItem}
            columns={itemColumns}
            loading={loading}
            summary={[
              { label: 'Total Items Sold', value: salesData.salesByItem.reduce((sum, item) => sum + item.quantity, 0), format: 'number' },
              { label: 'Total Revenue', value: salesData.salesByItem.reduce((sum, item) => sum + item.revenue, 0), format: 'currency' },
              { label: 'Avg Margin', value: salesData.salesByItem.reduce((sum, item) => sum + item.margin, 0) / salesData.salesByItem.length, format: 'percent' }
            ]}
          />
        </TabsContent>

        {/* By Customers Tab */}
        <TabsContent value="customers">
          <ReportTable
            title="Sales by Customers"
            description="Customer performance and behavior"
            data={salesData.salesByCustomer}
            columns={customerColumns}
            loading={loading}
            summary={[
              { label: 'Total Customers', value: salesData.salesByCustomer.length, format: 'number' },
              { label: 'Total Orders', value: salesData.salesByCustomer.reduce((sum, cust) => sum + cust.totalOrders, 0), format: 'number' },
              { label: 'Total Revenue', value: salesData.salesByCustomer.reduce((sum, cust) => sum + cust.totalSpent, 0), format: 'currency' }
            ]}
          />
        </TabsContent>

        {/* Analysis Tab */}
        <TabsContent value="analysis" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Performers</CardTitle>
                <CardDescription>Best performing metrics this period</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">Best Selling Item</p>
                      <p className="text-sm text-muted-foreground">iPhone 15 Pro</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">45 units</p>
                      <p className="text-sm text-green-600">+15%</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">Top Customer</p>
                      <p className="text-sm text-muted-foreground">John Smith</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">₹25,400</p>
                      <p className="text-sm text-green-600">8 orders</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Performance Insights</CardTitle>
                <CardDescription>Key insights and recommendations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 border-l-4 border-blue-500 bg-blue-50">
                    <p className="font-medium text-blue-900">Growth Opportunity</p>
                    <p className="text-sm text-blue-700">Online sales up 25% - consider expanding digital marketing</p>
                  </div>
                  <div className="p-3 border-l-4 border-orange-500 bg-orange-50">
                    <p className="font-medium text-orange-900">Attention Needed</p>
                    <p className="text-sm text-orange-700">Weekend sales down 12% - review store hours</p>
                  </div>
                  <div className="p-3 border-l-4 border-green-500 bg-green-50">
                    <p className="font-medium text-green-900">Strong Performance</p>
                    <p className="text-sm text-green-700">Customer retention rate at 85% - excellent!</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
