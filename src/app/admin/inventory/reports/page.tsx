"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Package, 
  AlertTriangle, 
  DollarSign, 

  Download,
  RefreshCw,
  Clock
} from 'lucide-react'

interface Store {
  id: string
  name: string
  code: string
}

interface Category {
  id: string
  name: string
}

interface ReportFilters {
  storeId: string
  categoryId: string
  startDate: string
  endDate: string
}

interface StockLevelSummary {
  totalItems: number
  totalQuantity: number
  totalValue: number
  zeroStockItems: number
  lowStockItems: number
}

interface StockLevelDetail {
  itemSku: string
  itemName: string
  category?: string
  brand?: string
  storeName: string
  quantity: number
  availableQty: number
  stockValue: number
  potentialRevenue: number
}

interface MovementSummary {
  totalMovements: number
  inMovements: number
  outMovements: number
  transferMovements: number
  adjustmentMovements: number
  totalQuantityMoved: number
  totalValueMoved: number
}

interface ReportData {
  summary?: StockLevelSummary | MovementSummary
  details?: StockLevelDetail[]
  movements?: Array<{ 
    date: string
    type: string
    itemSku: string
    itemName: string
    quantity: number
    value: number
    reason?: string
    fromStore?: string
    toStore?: string
  }>
  [key: string]: unknown
}

const REPORT_TYPES = [
  { value: 'stock-levels', label: 'Stock Levels', icon: Package, description: 'Current inventory levels across stores' },
  { value: 'stock-valuation', label: 'Stock Valuation', icon: DollarSign, description: 'Inventory valuation by category' },
  { value: 'stock-movements', label: 'Stock Movements', icon: TrendingUp, description: 'Inventory movement history' },
  { value: 'aging-analysis', label: 'Aging Analysis', icon: Clock, description: 'Stock age analysis and slow-moving items' },
  { value: 'low-stock', label: 'Low Stock Alert', icon: AlertTriangle, description: 'Items running low or out of stock' },
  { value: 'fast-slow-moving', label: 'Movement Analysis', icon: BarChart3, description: 'Fast and slow moving item analysis' }
]

export default function InventoryReportsPage() {
  const [stores, setStores] = useState<Store[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [activeReport, setActiveReport] = useState('stock-levels')
  
  const [filters, setFilters] = useState<ReportFilters>({
    storeId: '',
    categoryId: '',
    startDate: '',
    endDate: ''
  })

  useEffect(() => {
    fetchStores()
    fetchCategories()
    
    // Set default date range (last 30 days)
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - 30)
    
    setFilters(prev => ({
      ...prev,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    }))
  }, [])

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/master/stores')
      if (response.ok) {
        const data = await response.json()
        setStores(data.stores || [])
      }
    } catch (error) {
      console.error('Error fetching stores:', error)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/master/categories')
      if (response.ok) {
        const data = await response.json()
        setCategories(data.categories || [])
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const generateReport = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        type: activeReport,
        ...(filters.storeId && { storeId: filters.storeId }),
        ...(filters.categoryId && { categoryId: filters.categoryId }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate })
      })

      const response = await fetch(`/api/inventory/reports?${params}`)
      
      if (response.ok) {
        const data = await response.json()
        setReportData(data)
        toast.success('Report generated successfully')
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to generate report')
      }
    } catch {
      toast.error('Failed to generate report')
    } finally {
      setLoading(false)
    }
  }

  const exportReport = () => {
    if (!reportData) return

    // Convert report data to CSV format
    const reportType = REPORT_TYPES.find(r => r.value === activeReport)
    let csvContent = `${reportType?.label} Report\n`
    csvContent += `Generated on: ${new Date().toLocaleString()}\n\n`

    // Add filters info
    csvContent += `Filters:\n`
    if (filters.storeId) {
      const store = stores.find(s => s.id === filters.storeId)
      csvContent += `Store: ${store?.name}\n`
    }
    if (filters.categoryId) {
      const category = categories.find(c => c.id === filters.categoryId)
      csvContent += `Category: ${category?.name}\n`
    }
    if (filters.startDate && filters.endDate) {
      csvContent += `Date Range: ${filters.startDate} to ${filters.endDate}\n`
    }
    csvContent += `\n`

    // Add summary if available
    if (reportData.summary) {
      csvContent += `Summary:\n`
      Object.entries(reportData.summary).forEach(([key, value]) => {
        csvContent += `${key}: ${value}\n`
      })
      csvContent += `\n`
    }

    // Create and download CSV file
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `inventory-${activeReport}-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    window.URL.revokeObjectURL(url)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const renderStockLevelsReport = () => {
    if (!reportData?.details) return null

    const summary = reportData.summary as StockLevelSummary
    const details = reportData.details as StockLevelDetail[]

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Items</p>
                  <p className="text-2xl font-bold">{summary.totalItems}</p>
                </div>
                <Package className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Quantity</p>
                  <p className="text-2xl font-bold">{summary.totalQuantity.toLocaleString()}</p>
                </div>
                <BarChart3 className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Stock Value</p>
                  <p className="text-2xl font-bold">{formatCurrency(summary.totalValue)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Zero Stock</p>
                  <p className="text-2xl font-bold text-red-600">{summary.zeroStockItems}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Low Stock</p>
                  <p className="text-2xl font-bold text-orange-600">{summary.lowStockItems}</p>
                </div>
                <TrendingDown className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Details Table */}
        <Card>
          <CardHeader>
            <CardTitle>Stock Details</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Store</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead>Stock Value</TableHead>
                  <TableHead>Potential Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {details.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{item.itemName}</p>
                        <p className="text-sm text-gray-500">{item.itemSku}</p>
                      </div>
                    </TableCell>
                    <TableCell>{item.category || '-'}</TableCell>
                    <TableCell>{item.storeName}</TableCell>
                    <TableCell className="font-mono">
                      <Badge variant={item.quantity === 0 ? 'destructive' : item.quantity < 10 ? 'secondary' : 'default'}>
                        {item.quantity}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono">{item.availableQty}</TableCell>
                    <TableCell className="font-mono">{formatCurrency(item.stockValue)}</TableCell>
                    <TableCell className="font-mono">{formatCurrency(item.potentialRevenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderMovementsReport = () => {
    if (!reportData?.movements) return null

    const summary = reportData.summary as MovementSummary
    const movements = reportData.movements || []

    return (
      <div className="space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Movements</p>
                  <p className="text-2xl font-bold">{summary.totalMovements}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">In Movements</p>
                  <p className="text-2xl font-bold text-green-600">{summary.inMovements}</p>
                </div>
                <Package className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Out Movements</p>
                  <p className="text-2xl font-bold text-red-600">{summary.outMovements}</p>
                </div>
                <TrendingDown className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Value Moved</p>
                  <p className="text-2xl font-bold">{formatCurrency(summary.totalValueMoved)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Movements Table */}
        <Card>
          <CardHeader>
            <CardTitle>Movement History</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.slice(0, 100).map((movement, index: number) => (
                  <TableRow key={index}>
                    <TableCell>{new Date(movement.date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={
                        movement.type === 'IN' ? 'default' : 
                        movement.type === 'OUT' ? 'destructive' : 
                        'secondary'
                      }>
                        {movement.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{movement.itemName}</p>
                        <p className="text-sm text-gray-500">{movement.itemSku}</p>
                      </div>
                    </TableCell>
                    <TableCell>{movement.fromStore || '-'}</TableCell>
                    <TableCell>{movement.toStore || '-'}</TableCell>
                    <TableCell className="font-mono">{movement.quantity}</TableCell>
                    <TableCell className="font-mono">{formatCurrency(movement.value)}</TableCell>
                    <TableCell className="max-w-xs truncate">{movement.reason || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderGenericReport = () => {
    if (!reportData) return null

    return (
      <Card>
        <CardHeader>
          <CardTitle>Report Data</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-auto max-h-96">
            {JSON.stringify(reportData, null, 2)}
          </pre>
        </CardContent>
      </Card>
    )
  }

  const renderReportContent = () => {
    if (!reportData) return null

    switch (activeReport) {
      case 'stock-levels':
        return renderStockLevelsReport()
      case 'stock-movements':
        return renderMovementsReport()
      default:
        return renderGenericReport()
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Inventory Reports</h1>
          <p className="text-gray-600 mt-1">Comprehensive inventory analysis and insights</p>
        </div>
        {reportData && (
          <Button onClick={exportReport} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        )}
      </div>

      {/* Report Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Report Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Report Type Selection */}
          <div>
            <Label>Report Type</Label>
            <Tabs value={activeReport} onValueChange={setActiveReport} className="mt-2">
              <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6">
                {REPORT_TYPES.map((report) => (
                  <TabsTrigger 
                    key={report.value} 
                    value={report.value}
                    className="text-xs"
                  >
                    <report.icon className="h-4 w-4 mr-1" />
                    {report.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="store">Store Filter</Label>
              <Select value={filters.storeId} onValueChange={(value) => setFilters(prev => ({ ...prev, storeId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All Stores" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_STORES">All Stores</SelectItem>
                  {stores.map((store) => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name} ({store.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="category">Category Filter</Label>
              <Select value={filters.categoryId} onValueChange={(value) => setFilters(prev => ({ ...prev, categoryId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_CATEGORIES">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="endDate">End Date</Label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600">
              {REPORT_TYPES.find(r => r.value === activeReport)?.description}
            </div>
            <Button onClick={generateReport} disabled={loading}>
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Generate Report
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Report Results */}
      {renderReportContent()}
    </div>
  )
}