"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReportCard, ReportChart, ReportTable, ReportFilters, ExportButton } from '@/components/reports'
import { Badge } from "@/components/ui/badge"
import { Boxes, AlertTriangle, TrendingUp, RotateCcw, Package2 } from "lucide-react"
import { toast } from 'sonner'

type FilterValue = string | number | Date | { from?: string; to?: string } | null | undefined

interface InventoryData {
  stockByStore: Array<{
    storeId: string
    storeName: string
    totalValue: number
    totalItems: number
    lowStockItems: number
  }>
  stockByCategory: Array<{
    categoryId: string
    categoryName: string
    totalValue: number
    totalQuantity: number
    percentage: number
  }>
  stockMovements: Array<{
    id: string
    date: string
    itemName: string
    type: 'IN' | 'OUT' | 'TRANSFER' | 'ADJUSTMENT'
    quantity: number
    fromStore?: string
    toStore?: string
    reason?: string
  }>
  lowStockItems: Array<{
    id: string
    name: string
    currentStock: number
    reorderLevel: number
    category: string
    store: string
    lastSale: string
    status: 'CRITICAL' | 'LOW' | 'REORDER'
  }>
  agingAnalysis: Array<{
    itemId: string
    itemName: string
    category: string
    daysSinceLastMovement: number
    currentStock: number
    stockValue: number
    ageCategory: 'FAST_MOVING' | 'SLOW_MOVING' | 'DEAD_STOCK'
  }>
  abcAnalysis: Array<{
    itemId: string
    itemName: string
    category: string
    totalValue: number
    salesFrequency: number
    classification: 'A' | 'B' | 'C'
    contribution: number
  }>
  valuationSummary: {
    totalStockValue: number
    fastMovingValue: number
    slowMovingValue: number
    deadStockValue: number
  }
}

export default function InventoryReportsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [loading] = useState(false)
  const [filters, setFilters] = useState<Record<string, FilterValue>>(() => {
    return {
      storeId: '',
      category: '',
      ageFilter: ''
    }
  })

  // Mock data - in real app this would come from API
  const inventoryData: InventoryData = {
    stockByStore: [
      {
        storeId: '1',
        storeName: 'Main Store',
        totalValue: 2850000,
        totalItems: 1250,
        lowStockItems: 23
      },
      {
        storeId: '2',
        storeName: 'Branch Store',
        totalValue: 1650000,
        totalItems: 890,
        lowStockItems: 15
      }
    ],
    stockByCategory: [
      {
        categoryId: '1',
        categoryName: 'Mobile Phones',
        totalValue: 2800000,
        totalQuantity: 145,
        percentage: 62
      },
      {
        categoryId: '2',
        categoryName: 'Accessories',
        totalValue: 850000,
        totalQuantity: 580,
        percentage: 19
      },
      {
        categoryId: '3',
        categoryName: 'Electronics',
        totalValue: 850000,
        totalQuantity: 285,
        percentage: 19
      }
    ],
    stockMovements: [
      {
        id: '1',
        date: '2024-01-15',
        itemName: 'iPhone 15 Pro',
        type: 'IN',
        quantity: 25,
        toStore: 'Main Store',
        reason: 'Purchase Receipt'
      },
      {
        id: '2',
        date: '2024-01-14',
        itemName: 'Samsung Galaxy S24',
        type: 'OUT',
        quantity: 3,
        fromStore: 'Main Store',
        reason: 'Sale'
      },
      {
        id: '3',
        date: '2024-01-13',
        itemName: 'AirPods Pro',
        type: 'TRANSFER',
        quantity: 10,
        fromStore: 'Main Store',
        toStore: 'Branch Store'
      }
    ],
    lowStockItems: [
      {
        id: '1',
        name: 'iPhone 15 Pro Max 256GB',
        currentStock: 2,
        reorderLevel: 10,
        category: 'Mobile Phones',
        store: 'Main Store',
        lastSale: '2024-01-14',
        status: 'CRITICAL'
      },
      {
        id: '2',
        name: 'Samsung Galaxy Watch',
        currentStock: 5,
        reorderLevel: 15,
        category: 'Wearables',
        store: 'Branch Store',
        lastSale: '2024-01-12',
        status: 'LOW'
      }
    ],
    agingAnalysis: [
      {
        itemId: '1',
        itemName: 'iPhone 14 128GB',
        category: 'Mobile Phones',
        daysSinceLastMovement: 45,
        currentStock: 8,
        stockValue: 480000,
        ageCategory: 'SLOW_MOVING'
      },
      {
        itemId: '2',
        itemName: 'Old Nokia Phone',
        category: 'Mobile Phones',
        daysSinceLastMovement: 120,
        currentStock: 3,
        stockValue: 15000,
        ageCategory: 'DEAD_STOCK'
      }
    ],
    abcAnalysis: [
      {
        itemId: '1',
        itemName: 'iPhone 15 Pro',
        category: 'Mobile Phones',
        totalValue: 1200000,
        salesFrequency: 45,
        classification: 'A',
        contribution: 35.5
      },
      {
        itemId: '2',
        itemName: 'Samsung Galaxy S24',
        category: 'Mobile Phones',
        totalValue: 800000,
        salesFrequency: 32,
        classification: 'A',
        contribution: 23.7
      },
      {
        itemId: '3',
        itemName: 'AirPods Pro',
        category: 'Accessories',
        totalValue: 450000,
        salesFrequency: 28,
        classification: 'B',
        contribution: 13.3
      }
    ],
    valuationSummary: {
      totalStockValue: 4500000,
      fastMovingValue: 3200000,
      slowMovingValue: 980000,
      deadStockValue: 320000
    }
  }

  // Filter configuration
  const filterConfig = [
    {
      key: 'storeId',
      label: 'Store',
      type: 'select' as const,
      options: [
        { label: 'All Stores', value: '' },
        { label: 'Main Store', value: '1' },
        { label: 'Branch Store', value: '2' }
      ]
    },
    {
      key: 'category',
      label: 'Category',
      type: 'select' as const,
      options: [
        { label: 'All Categories', value: '' },
        { label: 'Mobile Phones', value: 'mobile' },
        { label: 'Accessories', value: 'accessories' },
        { label: 'Electronics', value: 'electronics' }
      ]
    },
    {
      key: 'ageFilter',
      label: 'Stock Age',
      type: 'select' as const,
      options: [
        { label: 'All Items', value: '' },
        { label: 'Fast Moving', value: 'fast' },
        { label: 'Slow Moving', value: 'slow' },
        { label: 'Dead Stock', value: 'dead' }
      ]
    }
  ]

  // Table column configurations
  const movementColumns = [
    { 
      key: 'date' as keyof InventoryData['stockMovements'][0], 
      title: 'Date', 
      sortable: true, 
      format: 'date' as const
    },
    { 
      key: 'itemName' as keyof InventoryData['stockMovements'][0], 
      title: 'Item', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'type' as keyof InventoryData['stockMovements'][0], 
      title: 'Type', 
      sortable: true 
    },
    { 
      key: 'quantity' as keyof InventoryData['stockMovements'][0], 
      title: 'Quantity', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'reason' as keyof InventoryData['stockMovements'][0], 
      title: 'Reason', 
      sortable: true 
    }
  ]

  const lowStockColumns = [
    { 
      key: 'name' as keyof InventoryData['lowStockItems'][0], 
      title: 'Item Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'category' as keyof InventoryData['lowStockItems'][0], 
      title: 'Category', 
      sortable: true 
    },
    { 
      key: 'currentStock' as keyof InventoryData['lowStockItems'][0], 
      title: 'Current Stock', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'reorderLevel' as keyof InventoryData['lowStockItems'][0], 
      title: 'Reorder Level', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'store' as keyof InventoryData['lowStockItems'][0], 
      title: 'Store', 
      sortable: true 
    },
    { 
      key: 'status' as keyof InventoryData['lowStockItems'][0], 
      title: 'Status', 
      sortable: true 
    }
  ]

  const abcColumns = [
    { 
      key: 'itemName' as keyof InventoryData['abcAnalysis'][0], 
      title: 'Item Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'category' as keyof InventoryData['abcAnalysis'][0], 
      title: 'Category', 
      sortable: true 
    },
    { 
      key: 'totalValue' as keyof InventoryData['abcAnalysis'][0], 
      title: 'Total Value', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'salesFrequency' as keyof InventoryData['abcAnalysis'][0], 
      title: 'Sales Frequency', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'classification' as keyof InventoryData['abcAnalysis'][0], 
      title: 'Classification', 
      sortable: true 
    },
    { 
      key: 'contribution' as keyof InventoryData['abcAnalysis'][0], 
      title: 'Contribution %', 
      sortable: true, 
      format: 'percent' as const
    }
  ]



  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Boxes className="h-8 w-8" />
            Inventory Reports
          </h1>
          <p className="text-muted-foreground">Comprehensive stock analysis and optimization insights</p>
        </div>
        <ExportButton
          onExport={(format) => {
            toast.success(`Exporting inventory report as ${format.toUpperCase()}...`)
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
          <TabsTrigger value="movements">Movements</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
          <TabsTrigger value="aging">Aging</TabsTrigger>
          <TabsTrigger value="abc">ABC Analysis</TabsTrigger>
          <TabsTrigger value="valuation">Valuation</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ReportCard
              title="Total Stock Value"
              value="₹45,00,000"
              trend={{
                value: 5.2,
                label: "vs last month",
                type: 'increase'
              }}
              lastUpdated={new Date()}
            />
            <ReportCard
              title="Total Items"
              value="2,140"
              trend={{
                value: 12.3,
                label: "active items", 
                type: 'increase'
              }}
            />
            <ReportCard
              title="Low Stock Items"
              value="38"
              trend={{
                value: 8.1,
                label: "need reorder",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Stock Turnover"
              value="4.2x"
              trend={{
                value: 0.8,
                label: "annual rate",
                type: 'increase'
              }}
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ReportChart
              title="Stock by Category"
              description="Inventory distribution by category"
              data={inventoryData.stockByCategory.map(item => ({ 
                name: item.categoryName, 
                value: item.totalValue 
              }))}
              type="pie"
              dataKey="value"
              height={300}
            />
            <ReportChart
              title="Stock by Store"
              description="Inventory value per store"
              data={inventoryData.stockByStore.map(item => ({
                name: item.storeName,
                value: item.totalValue,
                items: item.totalItems
              }))}
              type="bar"
              dataKey="value"
              nameKey="name"
              height={300}
            />
          </div>
        </TabsContent>

        {/* Movements Tab */}
        <TabsContent value="movements">
          <ReportTable
            title="Stock Movements"
            description="All inventory transactions and transfers"
            data={inventoryData.stockMovements}
            columns={movementColumns}
            loading={loading}
            summary={[
              { label: 'Total Movements', value: inventoryData.stockMovements.length, format: 'number' },
              { label: 'Inbound Items', value: inventoryData.stockMovements.filter(m => m.type === 'IN').length, format: 'number' },
              { label: 'Outbound Items', value: inventoryData.stockMovements.filter(m => m.type === 'OUT').length, format: 'number' }
            ]}
          />
        </TabsContent>

        {/* Alerts Tab */}
        <TabsContent value="alerts">
          <ReportTable
            title="Low Stock Alerts"
            description="Items requiring immediate attention"
            data={inventoryData.lowStockItems}
            columns={lowStockColumns}
            loading={loading}
            summary={[
              { label: 'Critical Items', value: inventoryData.lowStockItems.filter(item => item.status === 'CRITICAL').length, format: 'number' },
              { label: 'Low Stock Items', value: inventoryData.lowStockItems.filter(item => item.status === 'LOW').length, format: 'number' },
              { label: 'Reorder Required', value: inventoryData.lowStockItems.filter(item => item.status === 'REORDER').length, format: 'number' }
            ]}
          />
        </TabsContent>

        {/* Aging Tab */}
        <TabsContent value="aging" className="space-y-6">
          <div className="grid grid-cols-1 gap-6">
            <ReportChart
              title="Stock Aging Distribution"
              description="Distribution of stock by age categories"
              data={[
                { name: 'Fast Moving', value: inventoryData.valuationSummary.fastMovingValue },
                { name: 'Slow Moving', value: inventoryData.valuationSummary.slowMovingValue },
                { name: 'Dead Stock', value: inventoryData.valuationSummary.deadStockValue }
              ]}
              type="pie"
              dataKey="value"
              height={300}
            />
            
            <Card>
              <CardHeader>
                <CardTitle>Aging Analysis Details</CardTitle>
                <CardDescription>Items categorized by movement frequency</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {inventoryData.agingAnalysis.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${
                          item.ageCategory === 'FAST_MOVING' ? 'bg-green-100 text-green-600' :
                          item.ageCategory === 'SLOW_MOVING' ? 'bg-orange-100 text-orange-600' :
                          'bg-red-100 text-red-600'
                        }`}>
                          <Package2 className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium">{item.itemName}</p>
                          <p className="text-sm text-muted-foreground">
                            {item.daysSinceLastMovement} days since last movement
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">₹{item.stockValue.toLocaleString()}</p>
                        <Badge variant={
                          item.ageCategory === 'FAST_MOVING' ? 'default' :
                          item.ageCategory === 'SLOW_MOVING' ? 'secondary' : 'destructive'
                        }>
                          {item.ageCategory.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ABC Analysis Tab */}
        <TabsContent value="abc">
          <ReportTable
            title="ABC Classification Analysis"
            description="Items classified by value and frequency"
            data={inventoryData.abcAnalysis}
            columns={abcColumns}
            loading={loading}
            summary={[
              { label: 'Category A Items', value: inventoryData.abcAnalysis.filter(item => item.classification === 'A').length, format: 'number' },
              { label: 'Category B Items', value: inventoryData.abcAnalysis.filter(item => item.classification === 'B').length, format: 'number' },
              { label: 'Category C Items', value: inventoryData.abcAnalysis.filter(item => item.classification === 'C').length, format: 'number' }
            ]}
          />
        </TabsContent>

        {/* Valuation Tab */}
        <TabsContent value="valuation" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Stock Valuation Summary</CardTitle>
                <CardDescription>Current inventory valuation breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <TrendingUp className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Fast Moving Stock</p>
                        <p className="text-sm text-muted-foreground">High turnover items</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">₹32,00,000</p>
                      <p className="text-sm text-green-600">71%</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <RotateCcw className="h-5 w-5 text-orange-600" />
                      <div>
                        <p className="font-medium">Slow Moving Stock</p>
                        <p className="text-sm text-muted-foreground">Needs attention</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-orange-600">₹9,80,000</p>
                      <p className="text-sm text-orange-600">22%</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                      <div>
                        <p className="font-medium">Dead Stock</p>
                        <p className="text-sm text-muted-foreground">No movement 90+ days</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-red-600">₹3,20,000</p>
                      <p className="text-sm text-red-600">7%</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Optimization Recommendations</CardTitle>
                <CardDescription>AI-powered inventory insights</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 border-l-4 border-green-500 bg-green-50">
                    <p className="font-medium text-green-900">Reorder Recommendation</p>
                    <p className="text-sm text-green-700">38 items below reorder level - estimated ₹8.5L investment needed</p>
                  </div>
                  <div className="p-3 border-l-4 border-orange-500 bg-orange-50">
                    <p className="font-medium text-orange-900">Slow Moving Alert</p>
                    <p className="text-sm text-orange-700">₹9.8L in slow-moving stock - consider promotions or transfers</p>
                  </div>
                  <div className="p-3 border-l-4 border-blue-500 bg-blue-50">
                    <p className="font-medium text-blue-900">Optimization Opportunity</p>
                    <p className="text-sm text-blue-700">Transfer excess iPhone 14 stock from Main to Branch store</p>
                  </div>
                  <div className="p-3 border-l-4 border-red-500 bg-red-50">
                    <p className="font-medium text-red-900">Dead Stock Action</p>
                    <p className="text-sm text-red-700">₹3.2L in dead stock - liquidation recommended</p>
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
