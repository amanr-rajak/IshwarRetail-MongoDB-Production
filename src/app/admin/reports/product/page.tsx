"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReportCard, ReportChart, ReportTable, ReportFilters, ExportButton } from '@/components/reports'
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Package, TrendingUp, AlertTriangle, Star, Calendar } from "lucide-react"
import { toast } from 'sonner'

type FilterValue = string | number | Date | { from?: string; to?: string } | null | undefined

interface ProductPerformanceData {
  overview: {
    totalProducts: number
    activeProducts: number
    totalRevenue: number
    totalUnitsSold: number
    avgSellingPrice: number
    topSellingCategory: string
  }
  bestSellers: Array<{
    itemId: string
    itemName: string
    sku: string
    category: string
    brand: string
    unitsSold: number
    revenue: number
    avgSellingPrice: number
    profitMargin: number
    rank: number
  }>
  slowMovers: Array<{
    itemId: string
    itemName: string
    sku: string
    category: string
    brand: string
    unitsSold: number
    revenue: number
    daysInStock: number
    stockValue: number
    turnoverRatio: number
    recommendation: 'DISCOUNT' | 'BUNDLE' | 'DISCONTINUE' | 'PROMOTE'
  }>
  profitAnalysis: Array<{
    itemId: string
    itemName: string
    sku: string
    costPrice: number
    sellingPrice: number
    mrp: number
    grossProfit: number
    profitMargin: number
    unitsSold: number
    totalProfit: number
    priceOptimizationPotential: number
  }>
  categoryPerformance: Array<{
    categoryId: string
    categoryName: string
    totalProducts: number
    totalRevenue: number
    totalUnitsSold: number
    avgProfitMargin: number
    marketShare: number
    growth: number
    trend: 'RISING' | 'STABLE' | 'DECLINING'
  }>
  seasonalTrends: {
    monthlyPerformance: Array<{
      month: string
      revenue: number
      unitsSold: number
      avgOrderValue: number
      topCategory: string
    }>
    seasonalProducts: Array<{
      itemId: string
      itemName: string
      peakSeason: string
      seasonalityIndex: number
      revenueVariation: number
    }>
  }
  inventoryInsights: {
    stockLevels: Array<{
      itemId: string
      itemName: string
      currentStock: number
      safetyStock: number
      reorderPoint: number
      daysOfStock: number
      status: 'CRITICAL' | 'LOW' | 'OPTIMAL' | 'OVERSTOCK'
    }>
    abc_analysis: {
      A_items: { count: number; revenue: number; percentage: number }
      B_items: { count: number; revenue: number; percentage: number }
      C_items: { count: number; revenue: number; percentage: number }
    }
    deadstock: Array<{
      itemId: string
      itemName: string
      stockValue: number
      daysInStock: number
      lastSaleDate: string
      recommendedAction: string
    }>
  }
}

export default function ProductPerformanceReportsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [loading] = useState(false)
  const [filters, setFilters] = useState<Record<string, FilterValue>>({
    period: 'last_3_months',
    category: '',
    brand: '',
    priceRange: '',
    performance: ''
  })

  // Mock product performance data - in real app this would come from API
  const productData: ProductPerformanceData = {
    overview: {
      totalProducts: 2847,
      activeProducts: 2691,
      totalRevenue: 15750000,
      totalUnitsSold: 8945,
      avgSellingPrice: 1761,
      topSellingCategory: 'Mobile Phones'
    },
    bestSellers: [
      {
        itemId: '1',
        itemName: 'iPhone 15 Pro Max 256GB',
        sku: 'IP15PM-256',
        category: 'Mobile Phones',
        brand: 'Apple',
        unitsSold: 245,
        revenue: 3185000,
        avgSellingPrice: 129900,
        profitMargin: 18.5,
        rank: 1
      },
      {
        itemId: '2',
        itemName: 'Samsung Galaxy S24 Ultra',
        sku: 'SGS24U-512',
        category: 'Mobile Phones',
        brand: 'Samsung',
        unitsSold: 198,
        revenue: 2475000,
        avgSellingPrice: 124950,
        profitMargin: 16.2,
        rank: 2
      },
      {
        itemId: '3',
        itemName: 'iPad Pro 12.9 M2',
        sku: 'IPADPM2-128',
        category: 'Tablets',
        brand: 'Apple',
        unitsSold: 156,
        revenue: 1872000,
        avgSellingPrice: 119900,
        profitMargin: 20.1,
        rank: 3
      },
      {
        itemId: '4',
        itemName: 'MacBook Air M2',
        sku: 'MBAM2-256',
        category: 'Laptops',
        brand: 'Apple',
        unitsSold: 89,
        revenue: 1068000,
        avgSellingPrice: 119900,
        profitMargin: 15.8,
        rank: 4
      },
      {
        itemId: '5',
        itemName: 'AirPods Pro 2nd Gen',
        sku: 'APP2-USB',
        category: 'Accessories',
        brand: 'Apple',
        unitsSold: 423,
        revenue: 1057500,
        avgSellingPrice: 2500,
        profitMargin: 28.5,
        rank: 5
      }
    ],
    slowMovers: [
      {
        itemId: '101',
        itemName: 'Nokia 3310 Classic',
        sku: 'NOK3310',
        category: 'Basic Phones',
        brand: 'Nokia',
        unitsSold: 3,
        revenue: 15000,
        daysInStock: 285,
        stockValue: 125000,
        turnoverRatio: 0.12,
        recommendation: 'DISCONTINUE'
      },
      {
        itemId: '102',
        itemName: 'Blackberry KeyOne',
        sku: 'BBK1-32',
        category: 'Mobile Phones',
        brand: 'Blackberry',
        unitsSold: 1,
        revenue: 25000,
        daysInStock: 320,
        stockValue: 200000,
        turnoverRatio: 0.08,
        recommendation: 'DISCONTINUE'
      },
      {
        itemId: '103',
        itemName: 'Tablet Case Generic',
        sku: 'TAB-CASE-GEN',
        category: 'Accessories',
        brand: 'Generic',
        unitsSold: 12,
        revenue: 6000,
        daysInStock: 180,
        stockValue: 45000,
        turnoverRatio: 0.25,
        recommendation: 'DISCOUNT'
      },
      {
        itemId: '104',
        itemName: 'VR Headset Basic',
        sku: 'VR-BASIC',
        category: 'Electronics',
        brand: 'Generic',
        unitsSold: 8,
        revenue: 32000,
        daysInStock: 200,
        stockValue: 80000,
        turnoverRatio: 0.18,
        recommendation: 'BUNDLE'
      }
    ],
    profitAnalysis: [
      {
        itemId: '1',
        itemName: 'iPhone 15 Pro Max 256GB',
        sku: 'IP15PM-256',
        costPrice: 105900,
        sellingPrice: 129900,
        mrp: 134900,
        grossProfit: 24000,
        profitMargin: 18.5,
        unitsSold: 245,
        totalProfit: 5880000,
        priceOptimizationPotential: 3.7
      },
      {
        itemId: '5',
        itemName: 'AirPods Pro 2nd Gen',
        sku: 'APP2-USB',
        costPrice: 1788,
        sellingPrice: 2500,
        mrp: 2900,
        grossProfit: 712,
        profitMargin: 28.5,
        unitsSold: 423,
        totalProfit: 300876,
        priceOptimizationPotential: 16.0
      },
      {
        itemId: '3',
        itemName: 'iPad Pro 12.9 M2',
        sku: 'IPADPM2-128',
        costPrice: 95900,
        sellingPrice: 119900,
        mrp: 124900,
        grossProfit: 24000,
        profitMargin: 20.1,
        unitsSold: 156,
        totalProfit: 3744000,
        priceOptimizationPotential: 4.2
      }
    ],
    categoryPerformance: [
      {
        categoryId: '1',
        categoryName: 'Mobile Phones',
        totalProducts: 245,
        totalRevenue: 8950000,
        totalUnitsSold: 1234,
        avgProfitMargin: 17.2,
        marketShare: 56.8,
        growth: 12.5,
        trend: 'RISING'
      },
      {
        categoryId: '2',
        categoryName: 'Accessories',
        totalProducts: 456,
        totalRevenue: 2150000,
        totalUnitsSold: 2890,
        avgProfitMargin: 25.6,
        marketShare: 13.6,
        growth: 8.9,
        trend: 'STABLE'
      },
      {
        categoryId: '3',
        categoryName: 'Tablets',
        totalProducts: 89,
        totalRevenue: 3200000,
        totalUnitsSold: 345,
        avgProfitMargin: 19.8,
        marketShare: 20.3,
        growth: 15.2,
        trend: 'RISING'
      },
      {
        categoryId: '4',
        categoryName: 'Laptops',
        totalProducts: 67,
        totalRevenue: 1450000,
        totalUnitsSold: 156,
        avgProfitMargin: 14.5,
        marketShare: 9.2,
        growth: -2.1,
        trend: 'DECLINING'
      }
    ],
    seasonalTrends: {
      monthlyPerformance: [
        {
          month: 'Aug 2024',
          revenue: 1250000,
          unitsSold: 856,
          avgOrderValue: 1460,
          topCategory: 'Mobile Phones'
        },
        {
          month: 'Sep 2024',
          revenue: 1580000,
          unitsSold: 1045,
          avgOrderValue: 1512,
          topCategory: 'Mobile Phones'
        },
        {
          month: 'Oct 2024',
          revenue: 2150000,
          unitsSold: 1389,
          avgOrderValue: 1548,
          topCategory: 'Mobile Phones'
        },
        {
          month: 'Nov 2024',
          revenue: 2890000,
          unitsSold: 1756,
          avgOrderValue: 1646,
          topCategory: 'Tablets'
        }
      ],
      seasonalProducts: [
        {
          itemId: '1',
          itemName: 'iPhone 15 Series',
          peakSeason: 'Sep-Nov',
          seasonalityIndex: 2.4,
          revenueVariation: 145.6
        },
        {
          itemId: '2',
          itemName: 'Gaming Consoles',
          peakSeason: 'Nov-Dec',
          seasonalityIndex: 3.1,
          revenueVariation: 210.3
        },
        {
          itemId: '3',
          itemName: 'Tablets',
          peakSeason: 'Nov-Jan',
          seasonalityIndex: 1.8,
          revenueVariation: 89.2
        }
      ]
    },
    inventoryInsights: {
      stockLevels: [
        {
          itemId: '1',
          itemName: 'iPhone 15 Pro Max 256GB',
          currentStock: 5,
          safetyStock: 10,
          reorderPoint: 15,
          daysOfStock: 8,
          status: 'CRITICAL'
        },
        {
          itemId: '2',
          itemName: 'Samsung Galaxy S24 Ultra',
          currentStock: 12,
          safetyStock: 8,
          reorderPoint: 12,
          daysOfStock: 18,
          status: 'LOW'
        },
        {
          itemId: '3',
          itemName: 'iPad Pro 12.9 M2',
          currentStock: 25,
          safetyStock: 10,
          reorderPoint: 15,
          daysOfStock: 32,
          status: 'OPTIMAL'
        },
        {
          itemId: '4',
          itemName: 'Old Phone Cases',
          currentStock: 156,
          safetyStock: 20,
          reorderPoint: 30,
          daysOfStock: 180,
          status: 'OVERSTOCK'
        }
      ],
      abc_analysis: {
        A_items: { count: 285, revenue: 11812500, percentage: 75.0 },
        B_items: { count: 568, revenue: 3150000, percentage: 20.0 },
        C_items: { count: 1994, revenue: 787500, percentage: 5.0 }
      },
      deadstock: [
        {
          itemId: '101',
          itemName: 'Nokia 3310 Classic',
          stockValue: 125000,
          daysInStock: 285,
          lastSaleDate: '2024-01-15',
          recommendedAction: 'Liquidate at 50% discount'
        },
        {
          itemId: '102',
          itemName: 'Blackberry KeyOne',
          stockValue: 200000,
          daysInStock: 320,
          lastSaleDate: '2023-12-08',
          recommendedAction: 'Return to vendor if possible'
        }
      ]
    }
  }

  // Filter configuration
  const filterConfig = [
    {
      key: 'period',
      label: 'Time Period',
      type: 'select' as const,
      options: [
        { label: 'Last 30 Days', value: 'last_30_days' },
        { label: 'Last 3 Months', value: 'last_3_months' },
        { label: 'Last 6 Months', value: 'last_6_months' },
        { label: 'Last 12 Months', value: 'last_12_months' },
        { label: 'Custom Range', value: 'custom' }
      ]
    },
    {
      key: 'category',
      label: 'Category',
      type: 'select' as const,
      options: [
        { label: 'All Categories', value: '' },
        { label: 'Mobile Phones', value: 'mobile_phones' },
        { label: 'Tablets', value: 'tablets' },
        { label: 'Laptops', value: 'laptops' },
        { label: 'Accessories', value: 'accessories' }
      ]
    },
    {
      key: 'performance',
      label: 'Performance',
      type: 'select' as const,
      options: [
        { label: 'All Products', value: '' },
        { label: 'Best Sellers', value: 'best_sellers' },
        { label: 'Slow Movers', value: 'slow_movers' },
        { label: 'High Margin', value: 'high_margin' },
        { label: 'Low Stock', value: 'low_stock' }
      ]
    }
  ]

  // Table column configurations
  const bestSellersColumns = [
    { 
      key: 'itemName' as keyof ProductPerformanceData['bestSellers'][0], 
      title: 'Product Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'sku' as keyof ProductPerformanceData['bestSellers'][0], 
      title: 'SKU', 
      sortable: true 
    },
    { 
      key: 'category' as keyof ProductPerformanceData['bestSellers'][0], 
      title: 'Category', 
      sortable: true 
    },
    { 
      key: 'unitsSold' as keyof ProductPerformanceData['bestSellers'][0], 
      title: 'Units Sold', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'revenue' as keyof ProductPerformanceData['bestSellers'][0], 
      title: 'Revenue', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'profitMargin' as keyof ProductPerformanceData['bestSellers'][0], 
      title: 'Profit Margin', 
      sortable: true, 
      format: 'percent' as const
    }
  ]

  const slowMoversColumns = [
    { 
      key: 'itemName' as keyof ProductPerformanceData['slowMovers'][0], 
      title: 'Product Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'daysInStock' as keyof ProductPerformanceData['slowMovers'][0], 
      title: 'Days in Stock', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'stockValue' as keyof ProductPerformanceData['slowMovers'][0], 
      title: 'Stock Value', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'turnoverRatio' as keyof ProductPerformanceData['slowMovers'][0], 
      title: 'Turnover Ratio', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'recommendation' as keyof ProductPerformanceData['slowMovers'][0], 
      title: 'Recommendation', 
      sortable: true 
    }
  ]

  const profitAnalysisColumns = [
    { 
      key: 'itemName' as keyof ProductPerformanceData['profitAnalysis'][0], 
      title: 'Product Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'costPrice' as keyof ProductPerformanceData['profitAnalysis'][0], 
      title: 'Cost Price', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'sellingPrice' as keyof ProductPerformanceData['profitAnalysis'][0], 
      title: 'Selling Price', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'profitMargin' as keyof ProductPerformanceData['profitAnalysis'][0], 
      title: 'Profit Margin', 
      sortable: true, 
      format: 'percent' as const
    },
    { 
      key: 'totalProfit' as keyof ProductPerformanceData['profitAnalysis'][0], 
      title: 'Total Profit', 
      sortable: true, 
      format: 'currency' as const
    }
  ]

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case 'DISCOUNT': return 'bg-yellow-100 text-yellow-800'
      case 'BUNDLE': return 'bg-blue-100 text-blue-800'
      case 'DISCONTINUE': return 'bg-red-100 text-red-800'
      case 'PROMOTE': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStockStatusColor = (status: string) => {
    switch (status) {
      case 'CRITICAL': return 'bg-red-100 text-red-800'
      case 'LOW': return 'bg-orange-100 text-orange-800'
      case 'OPTIMAL': return 'bg-green-100 text-green-800'
      case 'OVERSTOCK': return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Package className="h-8 w-8" />
            Product Performance Analytics
          </h1>
          <p className="text-muted-foreground">Comprehensive product analysis and optimization insights</p>
        </div>
        <ExportButton
          onExport={(format) => {
            toast.success(`Exporting product performance report as ${format.toUpperCase()}...`)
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
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="bestsellers">Best Sellers</TabsTrigger>
          <TabsTrigger value="slowmovers">Slow Movers</TabsTrigger>
          <TabsTrigger value="profitability">Profitability</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Key Product Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ReportCard
              title="Total Products"
              value={productData.overview.totalProducts.toLocaleString()}
              trend={{
                value: 156,
                label: "new products added",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Total Revenue"
              value={formatCurrency(productData.overview.totalRevenue)}
              trend={{
                value: 18.5,
                label: "vs last period",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Units Sold"
              value={productData.overview.totalUnitsSold.toLocaleString()}
              trend={{
                value: 12.3,
                label: "vs last period",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Avg Selling Price"
              value={formatCurrency(productData.overview.avgSellingPrice)}
              trend={{
                value: 5.2,
                label: "vs last period",
                type: 'increase'
              }}
            />
          </div>

          {/* Product Performance Dashboard */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Product Performance Distribution</CardTitle>
                <CardDescription>Classification based on sales performance</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <Star className="h-4 w-4 text-yellow-500" />
                        Best Sellers (Top 20%)
                      </span>
                      <span className="font-medium">569 products</span>
                    </div>
                    <Progress value={75} className="h-2" />
                    <p className="text-xs text-muted-foreground">75% of total revenue</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-green-500" />
                        Regular Performers (60%)
                      </span>
                      <span className="font-medium">1708 products</span>
                    </div>
                    <Progress value={20} className="h-2" />
                    <p className="text-xs text-muted-foreground">20% of total revenue</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        Slow Movers (20%)
                      </span>
                      <span className="font-medium">570 products</span>
                    </div>
                    <Progress value={5} className="h-2" />
                    <p className="text-xs text-muted-foreground">5% of total revenue</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>ABC Analysis</CardTitle>
                <CardDescription>Revenue contribution by product groups</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                    <div>
                      <p className="font-semibold text-green-900">A Items (Top Revenue)</p>
                      <p className="text-sm text-green-700">{productData.inventoryInsights.abc_analysis.A_items.count} products</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-900">{formatCurrency(productData.inventoryInsights.abc_analysis.A_items.revenue)}</p>
                      <p className="text-sm text-green-700">{productData.inventoryInsights.abc_analysis.A_items.percentage}% of revenue</p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <div>
                      <p className="font-semibold text-blue-900">B Items (Medium Revenue)</p>
                      <p className="text-sm text-blue-700">{productData.inventoryInsights.abc_analysis.B_items.count} products</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-blue-900">{formatCurrency(productData.inventoryInsights.abc_analysis.B_items.revenue)}</p>
                      <p className="text-sm text-blue-700">{productData.inventoryInsights.abc_analysis.B_items.percentage}% of revenue</p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-semibold text-gray-900">C Items (Low Revenue)</p>
                      <p className="text-sm text-gray-700">{productData.inventoryInsights.abc_analysis.C_items.count} products</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900">{formatCurrency(productData.inventoryInsights.abc_analysis.C_items.revenue)}</p>
                      <p className="text-sm text-gray-700">{productData.inventoryInsights.abc_analysis.C_items.percentage}% of revenue</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Category Performance Chart */}
          <ReportChart
            title="Category Performance Comparison"
            description="Revenue and profit margin by product category"
            data={productData.categoryPerformance.map(cat => ({
              category: cat.categoryName,
              Revenue: cat.totalRevenue / 1000,
              'Profit Margin': cat.avgProfitMargin,
              'Units Sold': cat.totalUnitsSold
            }))}
            type="bar"
            dataKey="Revenue"
            nameKey="category"
            height={350}
          />

          {/* Seasonal Trends Chart */}
          <ReportChart
            title="Monthly Sales Trends"
            description="Revenue and units sold over time"
            data={productData.seasonalTrends.monthlyPerformance.map(month => ({
              month: month.month,
              Revenue: month.revenue / 1000,
              'Units Sold': month.unitsSold,
              'Avg Order Value': month.avgOrderValue
            }))}
            type="line"
            dataKey="Revenue"
            nameKey="month"
            height={350}
          />
        </TabsContent>

        {/* Best Sellers Tab */}
        <TabsContent value="bestsellers">
          <ReportTable
            title="Best Selling Products"
            description="Top performing products by revenue and units sold"
            data={productData.bestSellers}
            columns={bestSellersColumns}
            loading={loading}
            summary={[
              { label: 'Total Revenue', value: productData.bestSellers.reduce((sum, p) => sum + p.revenue, 0), format: 'currency' },
              { label: 'Total Units', value: productData.bestSellers.reduce((sum, p) => sum + p.unitsSold, 0), format: 'number' },
              { label: 'Avg Margin', value: productData.bestSellers.reduce((sum, p) => sum + p.profitMargin, 0) / productData.bestSellers.length, format: 'percent' }
            ]}
          />
        </TabsContent>

        {/* Slow Movers Tab */}
        <TabsContent value="slowmovers" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ReportCard
              title="Slow Moving Items"
              value={productData.slowMovers.length.toString()}
              trend={{
                value: 15,
                label: "items need attention",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Dead Stock Value"
              value={formatCurrency(productData.inventoryInsights.deadstock.reduce((sum, item) => sum + item.stockValue, 0))}
              trend={{
                value: 8.2,
                label: "of inventory value",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Avg Days in Stock"
              value={Math.round(productData.slowMovers.reduce((sum, item) => sum + item.daysInStock, 0) / productData.slowMovers.length).toString()}
              trend={{
                value: 45,
                label: "days above target",
                type: 'decrease'
              }}
            />
          </div>

          <ReportTable
            title="Slow Moving Products Analysis"
            description="Products with low turnover requiring action"
            data={productData.slowMovers}
            columns={slowMoversColumns}
            loading={loading}
            summary={[
              { label: 'Total Stock Value', value: productData.slowMovers.reduce((sum, p) => sum + p.stockValue, 0), format: 'currency' },
              { label: 'Items to Discontinue', value: productData.slowMovers.filter(p => p.recommendation === 'DISCONTINUE').length, format: 'number' },
              { label: 'Avg Turnover Ratio', value: productData.slowMovers.reduce((sum, p) => sum + p.turnoverRatio, 0) / productData.slowMovers.length, format: 'number' }
            ]}
          />

          {/* Action Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle>Recommended Actions for Slow Movers</CardTitle>
              <CardDescription>Strategic recommendations to improve inventory turnover</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {['DISCOUNT', 'BUNDLE', 'DISCONTINUE', 'PROMOTE'].map((action) => {
                  const items = productData.slowMovers.filter(item => item.recommendation === action)
                  const totalValue = items.reduce((sum, item) => sum + item.stockValue, 0)
                  
                  return (
                    <div key={action} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold">{action}</h4>
                        <Badge className={getRecommendationColor(action)}>
                          {items.length} items
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Stock value: {formatCurrency(totalValue)}
                      </p>
                      <p className="text-sm">
                        {action === 'DISCOUNT' && 'Apply 20-30% discount to move inventory quickly'}
                        {action === 'BUNDLE' && 'Create bundle offers with fast-moving items'}
                        {action === 'DISCONTINUE' && 'Remove from catalog and liquidate remaining stock'}
                        {action === 'PROMOTE' && 'Increase marketing efforts and visibility'}
                      </p>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Profitability Tab */}
        <TabsContent value="profitability" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ReportCard
              title="Total Gross Profit"
              value={formatCurrency(productData.profitAnalysis.reduce((sum, p) => sum + p.totalProfit, 0))}
              trend={{
                value: 22.1,
                label: "vs last period",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Avg Profit Margin"
              value={`${(productData.profitAnalysis.reduce((sum, p) => sum + p.profitMargin, 0) / productData.profitAnalysis.length).toFixed(1)}%`}
              trend={{
                value: 3.2,
                label: "margin improvement",
                type: 'increase'
              }}
            />
            <ReportCard
              title="High Margin Products"
              value={productData.profitAnalysis.filter(p => p.profitMargin > 25).length.toString()}
              trend={{
                value: 12,
                label: "above 25% margin",
                type: 'increase'
              }}
            />
          </div>

          <ReportTable
            title="Product Profitability Analysis"
            description="Detailed profit analysis and pricing optimization"
            data={productData.profitAnalysis}
            columns={profitAnalysisColumns}
            loading={loading}
            summary={[
              { label: 'Total Profit', value: productData.profitAnalysis.reduce((sum, p) => sum + p.totalProfit, 0), format: 'currency' },
              { label: 'Best Margin', value: Math.max(...productData.profitAnalysis.map(p => p.profitMargin)), format: 'percent' },
              { label: 'Optimization Potential', value: productData.profitAnalysis.reduce((sum, p) => sum + p.priceOptimizationPotential, 0) / productData.profitAnalysis.length, format: 'percent' }
            ]}
          />

          {/* Pricing Optimization Insights */}
          <Card>
            <CardHeader>
              <CardTitle>Pricing Optimization Opportunities</CardTitle>
              <CardDescription>Products with potential for price adjustments</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {productData.profitAnalysis.filter(p => p.priceOptimizationPotential > 5).map((product, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-semibold">{product.itemName}</h4>
                      <p className="text-sm text-muted-foreground">
                        Current: {formatCurrency(product.sellingPrice)} • MRP: {formatCurrency(product.mrp)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">+{product.priceOptimizationPotential.toFixed(1)}%</p>
                      <p className="text-sm text-muted-foreground">Potential increase</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories" className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            {productData.categoryPerformance.map((category, index) => (
              <Card key={index}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        {category.categoryName}
                      </CardTitle>
                      <CardDescription>
                        {category.totalProducts} products • {category.marketShare}% market share
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={
                        category.trend === 'RISING' ? 'bg-green-100 text-green-800' :
                        category.trend === 'STABLE' ? 'bg-blue-100 text-blue-800' :
                        'bg-red-100 text-red-800'
                      }>
                        {category.trend}
                      </Badge>
                      <Badge variant="outline">
                        {category.growth > 0 ? '+' : ''}{category.growth.toFixed(1)}%
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Revenue</p>
                      <p className="font-bold">{formatCurrency(category.totalRevenue)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Units Sold</p>
                      <p className="font-bold">{category.totalUnitsSold.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Profit Margin</p>
                      <p className="font-bold">{category.avgProfitMargin.toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Market Share</p>
                      <div className="flex items-center gap-2">
                        <Progress value={category.marketShare} className="flex-1 h-2" />
                        <span className="text-sm font-medium">{category.marketShare.toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Seasonal Product Trends */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Seasonal Product Performance
              </CardTitle>
              <CardDescription>Products with seasonal demand patterns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {productData.seasonalTrends.seasonalProducts.map((product, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-semibold">{product.itemName}</h4>
                      <p className="text-sm text-muted-foreground">
                        Peak season: {product.peakSeason}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">Seasonality: {product.seasonalityIndex.toFixed(1)}x</p>
                      <p className="text-sm text-muted-foreground">
                        Revenue variation: {product.revenueVariation.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Inventory Tab */}
        <TabsContent value="inventory" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <ReportCard
              title="Critical Stock Items"
              value={productData.inventoryInsights.stockLevels.filter(item => item.status === 'CRITICAL').length.toString()}
              trend={{
                value: 5,
                label: "items need immediate reorder",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Low Stock Items"
              value={productData.inventoryInsights.stockLevels.filter(item => item.status === 'LOW').length.toString()}
              trend={{
                value: 12,
                label: "items below reorder point",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Overstock Value"
              value={formatCurrency(850000)}
              trend={{
                value: 15.2,
                label: "of inventory value",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Dead Stock Items"
              value={productData.inventoryInsights.deadstock.length.toString()}
              trend={{
                value: 285,
                label: "days average age",
                type: 'decrease'
              }}
            />
          </div>

          {/* Stock Level Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Stock Level Analysis</CardTitle>
              <CardDescription>Current stock status and reorder requirements</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {productData.inventoryInsights.stockLevels.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-semibold">{item.itemName}</h4>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex-1">
                          <div className="flex justify-between text-sm mb-1">
                            <span>Current: {item.currentStock}</span>
                            <span>Reorder: {item.reorderPoint}</span>
                          </div>
                          <Progress 
                            value={Math.min((item.currentStock / item.reorderPoint) * 100, 100)} 
                            className="h-2" 
                          />
                        </div>
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <Badge className={getStockStatusColor(item.status)}>
                        {item.status}
                      </Badge>
                      <p className="text-sm text-muted-foreground mt-1">
                        {item.daysOfStock} days left
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Dead Stock Analysis */}
          {productData.inventoryInsights.deadstock.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  Dead Stock Analysis
                </CardTitle>
                <CardDescription>Products with no sales requiring immediate action</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {productData.inventoryInsights.deadstock.map((item, index) => (
                    <div key={index} className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-semibold text-red-900">{item.itemName}</h4>
                          <p className="text-sm text-red-700">
                            Last sale: {new Date(item.lastSaleDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-red-900">{formatCurrency(item.stockValue)}</p>
                          <p className="text-sm text-red-700">{item.daysInStock} days in stock</p>
                        </div>
                      </div>
                      <div className="p-3 bg-red-100 rounded border-l-4 border-red-500">
                        <p className="text-sm text-red-800">
                          <strong>Recommended Action:</strong> {item.recommendedAction}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}