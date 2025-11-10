"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReportCard, ReportChart, ReportTable, ReportFilters, ExportButton } from '@/components/reports'
import { ShoppingCart, TrendingDown, Package, Clock } from "lucide-react"
import { toast } from 'sonner'

type FilterValue = string | number | Date | { from?: string; to?: string } | null | undefined

interface PurchaseData {
  dailyPurchases: Array<{
    date: string
    orders: number
    amount: number
    items: number
  }>
  purchaseByVendor: Array<{
    id: string
    name: string
    totalOrders: number
    totalAmount: number
    avgOrderValue: number
    avgDeliveryDays: number
    onTimeDelivery: number
  }>
  purchaseByCategory: Array<{
    name: string
    amount: number
    percentage: number
    orders: number
  }>
  vendorPerformance: Array<{
    id: string
    name: string
    totalPurchases: number
    avgDeliveryTime: number
    qualityRating: number
    onTimePercentage: number
    lastOrder: string
  }>
  costTrends: Array<{
    date: string
    totalCost: number
    avgCostPerUnit: number
    inflationRate: number
  }>
}

export default function PurchaseReportsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [loading] = useState(false)
  const [filters, setFilters] = useState<Record<string, FilterValue>>(() => {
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
  const purchaseData: PurchaseData = {
    dailyPurchases: [
      { date: '2024-01-01', orders: 5, amount: 85000, items: 120 },
      { date: '2024-01-02', orders: 3, amount: 65000, items: 89 },
      { date: '2024-01-03', orders: 7, amount: 125000, items: 156 },
      { date: '2024-01-04', orders: 4, amount: 78000, items: 102 },
      { date: '2024-01-05', orders: 6, amount: 95000, items: 134 }
    ],
    purchaseByVendor: [
      {
        id: '1',
        name: 'Apple Distribution',
        totalOrders: 15,
        totalAmount: 2500000,
        avgOrderValue: 166667,
        avgDeliveryDays: 3,
        onTimeDelivery: 95
      },
      {
        id: '2', 
        name: 'Samsung Electronics',
        totalOrders: 12,
        totalAmount: 1800000,
        avgOrderValue: 150000,
        avgDeliveryDays: 5,
        onTimeDelivery: 87
      }
    ],
    purchaseByCategory: [
      { name: 'Mobile Phones', amount: 2800000, percentage: 65, orders: 18 },
      { name: 'Accessories', amount: 850000, percentage: 20, orders: 25 },
      { name: 'Electronics', amount: 650000, percentage: 15, orders: 12 }
    ],
    vendorPerformance: [
      {
        id: '1',
        name: 'Apple Distribution',
        totalPurchases: 2500000,
        avgDeliveryTime: 3.2,
        qualityRating: 4.8,
        onTimePercentage: 95,
        lastOrder: '2024-01-15'
      },
      {
        id: '2',
        name: 'Samsung Electronics', 
        totalPurchases: 1800000,
        avgDeliveryTime: 4.7,
        qualityRating: 4.5,
        onTimePercentage: 87,
        lastOrder: '2024-01-12'
      }
    ],
    costTrends: [
      { date: '2024-01-01', totalCost: 85000, avgCostPerUnit: 708, inflationRate: 2.1 },
      { date: '2024-01-02', totalCost: 65000, avgCostPerUnit: 730, inflationRate: 1.8 },
      { date: '2024-01-03', totalCost: 125000, avgCostPerUnit: 801, inflationRate: 2.5 },
      { date: '2024-01-04', totalCost: 78000, avgCostPerUnit: 765, inflationRate: 1.9 },
      { date: '2024-01-05', totalCost: 95000, avgCostPerUnit: 709, inflationRate: 2.0 }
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
      key: 'vendorId',
      label: 'Vendor',
      type: 'select' as const,
      options: [
        { label: 'All Vendors', value: '' },
        { label: 'Apple Distribution', value: '1' },
        { label: 'Samsung Electronics', value: '2' }
      ]
    },
    {
      key: 'status',
      label: 'Order Status',
      type: 'select' as const,
      options: [
        { label: 'All Statuses', value: '' },
        { label: 'Pending', value: 'PENDING' },
        { label: 'Received', value: 'RECEIVED' },
        { label: 'Cancelled', value: 'CANCELLED' }
      ]
    }
  ]

  // Table column configurations
  const vendorColumns = [
    { 
      key: 'name' as keyof PurchaseData['purchaseByVendor'][0], 
      title: 'Vendor Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'totalOrders' as keyof PurchaseData['purchaseByVendor'][0], 
      title: 'Orders', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'totalAmount' as keyof PurchaseData['purchaseByVendor'][0], 
      title: 'Total Amount', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'avgOrderValue' as keyof PurchaseData['purchaseByVendor'][0], 
      title: 'Avg Order Value', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'avgDeliveryDays' as keyof PurchaseData['purchaseByVendor'][0], 
      title: 'Avg Delivery (Days)', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'onTimeDelivery' as keyof PurchaseData['purchaseByVendor'][0], 
      title: 'On-Time %', 
      sortable: true, 
      format: 'percent' as const
    }
  ]

  const performanceColumns = [
    { 
      key: 'name' as keyof PurchaseData['vendorPerformance'][0], 
      title: 'Vendor Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'totalPurchases' as keyof PurchaseData['vendorPerformance'][0], 
      title: 'Total Purchases', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'avgDeliveryTime' as keyof PurchaseData['vendorPerformance'][0], 
      title: 'Avg Delivery (Days)', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'qualityRating' as keyof PurchaseData['vendorPerformance'][0], 
      title: 'Quality Rating', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'onTimePercentage' as keyof PurchaseData['vendorPerformance'][0], 
      title: 'On-Time %', 
      sortable: true, 
      format: 'percent' as const
    },
    { 
      key: 'lastOrder' as keyof PurchaseData['vendorPerformance'][0], 
      title: 'Last Order', 
      sortable: true, 
      format: 'date' as const
    }
  ]

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <ShoppingCart className="h-8 w-8" />
            Purchase Reports
          </h1>
          <p className="text-muted-foreground">Procurement analysis and vendor performance insights</p>
        </div>
        <ExportButton
          onExport={(format) => {
            toast.success(`Exporting purchase report as ${format.toUpperCase()}...`)
          }}
          formats={['pdf', 'excel', 'csv']}
        />
      </div>

      <ReportFilters
        filters={filterConfig}
        activeFilters={filters}
        onFiltersChange={setFilters}
        onReset={() => setFilters({})}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="vendors">Vendors</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ReportCard
              title="Total Purchases"
              value="₹4,30,000"
              trend={{
                value: 8.5,
                label: "vs last period",
                type: 'increase'
              }}
              lastUpdated={new Date()}
            />
            <ReportCard
              title="Purchase Orders"
              value="25"
              trend={{
                value: 15.2,
                label: "vs last period", 
                type: 'increase'
              }}
            />
            <ReportCard
              title="Avg Order Value"
              value="₹17,200"
              trend={{
                value: -5.1,
                label: "vs last period",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Active Vendors"
              value="12"
              trend={{
                value: 2.0,
                label: "new vendors",
                type: 'increase'
              }}
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ReportChart
              title="Purchase by Category"
              description="Spending distribution by category"
              data={purchaseData.purchaseByCategory.map(item => ({ name: item.name, value: item.amount }))}
              type="pie"
              dataKey="value"
              height={300}
            />
            <ReportChart
              title="Daily Purchase Trend"
              description="Purchase orders over time"
              data={purchaseData.dailyPurchases}
              type="line"
              dataKey="amount"
              nameKey="date"
              height={300}
            />
          </div>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-6">
          <div className="grid grid-cols-1 gap-6">
            <ReportChart
              title="Purchase Amount & Order Count"
              description="Daily purchase trends"
              data={purchaseData.dailyPurchases}
              type="line"
              dataKey="amount"
              nameKey="date"
              height={400}
            />
            <ReportChart
              title="Cost Trends Analysis"
              description="Average cost per unit over time"
              data={purchaseData.costTrends}
              type="bar"
              dataKey="avgCostPerUnit"
              nameKey="date"
              height={300}
            />
          </div>
        </TabsContent>

        {/* Vendors Tab */}
        <TabsContent value="vendors">
          <ReportTable
            title="Purchase by Vendors"
            description="Vendor-wise purchase analysis"
            data={purchaseData.purchaseByVendor}
            columns={vendorColumns}
            loading={loading}
            summary={[
              { label: 'Total Vendors', value: purchaseData.purchaseByVendor.length, format: 'number' },
              { label: 'Total Orders', value: purchaseData.purchaseByVendor.reduce((sum, vendor) => sum + vendor.totalOrders, 0), format: 'number' },
              { label: 'Total Amount', value: purchaseData.purchaseByVendor.reduce((sum, vendor) => sum + vendor.totalAmount, 0), format: 'currency' }
            ]}
          />
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance">
          <ReportTable
            title="Vendor Performance Analysis"
            description="Delivery times and quality metrics"
            data={purchaseData.vendorPerformance}
            columns={performanceColumns}
            loading={loading}
            summary={[
              { label: 'Avg Delivery Time', value: purchaseData.vendorPerformance.reduce((sum, vendor) => sum + vendor.avgDeliveryTime, 0) / purchaseData.vendorPerformance.length, format: 'number' },
              { label: 'Avg Quality Rating', value: purchaseData.vendorPerformance.reduce((sum, vendor) => sum + vendor.qualityRating, 0) / purchaseData.vendorPerformance.length, format: 'number' },
              { label: 'Overall On-Time %', value: purchaseData.vendorPerformance.reduce((sum, vendor) => sum + vendor.onTimePercentage, 0) / purchaseData.vendorPerformance.length, format: 'percent' }
            ]}
          />
        </TabsContent>

        {/* Analysis Tab */}
        <TabsContent value="analysis" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Cost Analysis</CardTitle>
                <CardDescription>Purchase cost insights and trends</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <TrendingDown className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Cost Savings</p>
                        <p className="text-sm text-muted-foreground">This quarter vs last</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">₹85,400</p>
                      <p className="text-sm text-green-600">-12.3%</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <Package className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">Avg Cost/Unit</p>
                        <p className="text-sm text-muted-foreground">Current period</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">₹743</p>
                      <p className="text-sm text-orange-600">+2.1%</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Vendor Insights</CardTitle>
                <CardDescription>Key vendor performance metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 border-l-4 border-green-500 bg-green-50">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-green-600" />
                      <p className="font-medium text-green-900">Excellent Delivery</p>
                    </div>
                    <p className="text-sm text-green-700">Apple Distribution: 95% on-time delivery rate</p>
                  </div>
                  <div className="p-3 border-l-4 border-orange-500 bg-orange-50">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-orange-600" />
                      <p className="font-medium text-orange-900">Needs Improvement</p>
                    </div>
                    <p className="text-sm text-orange-700">3 vendors with delivery delays &gt; 5 days</p>
                  </div>
                  <div className="p-3 border-l-4 border-blue-500 bg-blue-50">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-blue-600" />
                      <p className="font-medium text-blue-900">Quality Performance</p>
                    </div>
                    <p className="text-sm text-blue-700">Average quality rating: 4.6/5.0</p>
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
