"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"
import { 
  DollarSign, 
  Package, 
  ShoppingCart, 
  Users, 
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Eye,
  Building2,
  FileText,
  Tag,
  Layers,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Activity,
  ShoppingBag,
  Truck,
  Store,
  CreditCard,
  Percent
} from "lucide-react"
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from "recharts"

interface DashboardStats {
  todaySales: {
    amount: number
    count: number
    trend: number
    avgOrderValue: number
    discount: number
    tax: number
  }
  thisMonth: {
    sales: number
    orders: number
    avgOrderValue: number
  }
  totalItems: number
  lowStock: number
  categoriesCount: number
  brandsCount: number
  totalCustomers: number
  totalVendors: number
  totalStores: number
  pendingOrders: number
  purchaseInvoices: number
  recentSales: Array<{
    id: string
    customer: string
    customerCode: string
    store: string
    amount: number
    status: string
    paymentStatus: string
    channel: string
    time: string
    date: Date
  }>
  topItems: Array<{
    itemId: string
    name: string
    sku: string
    barcode: string
    category: string
    sold: number
    revenue: number
    price: number
  }>
  salesTrend: Array<{
    date: string
    amount: number
    count: number
  }>
  summary: {
    totalRevenue: number
    totalOrders: number
    avgOrderValue: number
    totalDiscount: number
    totalTax: number
  }
}

export default function AdminDashboard() {
  const { data: session } = useSession()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      const response = await fetch('/api/admin/dashboard')
      if (!response.ok) {
        throw new Error('Failed to fetch dashboard data')
      }
      const data = await response.json()
      setStats(data)
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error)
      // Fallback to demo data
      setStats({
        todaySales: {
          amount: 45670.50,
          count: 23,
          trend: 12.5,
          avgOrderValue: 1985.67,
          discount: 2500,
          tax: 8220.69
        },
        thisMonth: {
          sales: 456789.50,
          orders: 189,
          avgOrderValue: 2416.82
        },
        totalItems: 1247,
        lowStock: 8,
        categoriesCount: 25,
        brandsCount: 42,
        totalCustomers: 342,
        totalVendors: 18,
        totalStores: 3,
        pendingOrders: 5,
        purchaseInvoices: 12,
        recentSales: [
          { id: "INV-001", customer: "John Doe", customerCode: "CUST001", store: "Main Store", amount: 2499.99, status: "CONFIRMED", paymentStatus: "PAID", channel: "POS", time: "2 mins ago", date: new Date() },
          { id: "INV-002", customer: "Jane Smith", customerCode: "CUST002", store: "Main Store", amount: 1299.50, status: "CONFIRMED", paymentStatus: "PAID", channel: "ONLINE", time: "5 mins ago", date: new Date() },
          { id: "INV-003", customer: "Mike Johnson", customerCode: "CUST003", store: "Branch A", amount: 899.99, status: "CONFIRMED", paymentStatus: "PAID", channel: "POS", time: "12 mins ago", date: new Date() },
          { id: "INV-004", customer: "Sarah Wilson", customerCode: "CUST004", store: "Main Store", amount: 3299.99, status: "SHIPPED", paymentStatus: "PAID", channel: "ONLINE", time: "18 mins ago", date: new Date() },
          { id: "INV-005", customer: "David Brown", customerCode: "CUST005", store: "Branch A", amount: 599.99, status: "CONFIRMED", paymentStatus: "PAID", channel: "POS", time: "25 mins ago", date: new Date() }
        ],
        topItems: [
          { itemId: "1", name: "iPhone 15 128GB Black", sku: "IPH15-128-BLK", barcode: "123456789", category: "Mobile Phones", sold: 12, revenue: 910800, price: 75900 },
          { itemId: "2", name: "Samsung Galaxy S24", sku: "SAM-S24-256", barcode: "234567890", category: "Mobile Phones", sold: 8, revenue: 640000, price: 80000 },
          { itemId: "3", name: "MacBook Air M3", sku: "MAC-AIR-M3", barcode: "345678901", category: "Laptops", sold: 3, revenue: 359700, price: 119900 },
          { itemId: "4", name: "Sony WH-1000XM5", sku: "SONY-WH-1000", barcode: "456789012", category: "Headphones", sold: 15, revenue: 449850, price: 29990 },
          { itemId: "5", name: "iPad Pro 11''", sku: "IPAD-PRO-11", barcode: "567890123", category: "Tablets", sold: 6, revenue: 480000, price: 80000 }
        ],
        salesTrend: [
          { date: "Nov 1", amount: 45000, count: 18 },
          { date: "Nov 2", amount: 52000, count: 21 },
          { date: "Nov 3", amount: 38000, count: 15 },
          { date: "Nov 4", amount: 61000, count: 24 },
          { date: "Nov 5", amount: 48000, count: 19 },
          { date: "Nov 6", amount: 55000, count: 22 },
          { date: "Nov 7", amount: 45670, count: 23 }
        ],
        summary: {
          totalRevenue: 45670.50,
          totalOrders: 23,
          avgOrderValue: 1985.67,
          totalDiscount: 2500,
          totalTax: 8220.69
        }
      })
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back, {session?.user?.name}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-0 pb-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2 mt-2"></div>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {session?.user?.name} | {session?.user?.store?.name}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button onClick={() => window.open('/pos', '_blank')} className="bg-green-600 hover:bg-green-700">
            <ShoppingCart className="mr-2 h-4 w-4" />
            Open POS
          </Button>
          <Button onClick={fetchDashboardStats} variant="outline">
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today&apos;s Sales</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats?.todaySales.amount || 0)}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {(stats?.todaySales.trend || 0) >= 0 ? (
                <>
                  <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
                  <span className="text-green-500">+{stats?.todaySales.trend}%</span>
                </>
              ) : (
                <>
                  <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
                  <span className="text-red-500">{stats?.todaySales.trend}%</span>
                </>
              )}
              <span className="ml-1">from yesterday</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats?.todaySales.count} orders • Avg: {formatCurrency(stats?.todaySales.avgOrderValue || 0)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats?.thisMonth.sales || 0)}</div>
            <p className="text-xs text-muted-foreground">
              {stats?.thisMonth.orders} orders • Avg: {formatCurrency(stats?.thisMonth.avgOrderValue || 0)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Total discount: {formatCurrency(stats?.todaySales.discount || 0)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalItems?.toLocaleString()}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {(stats?.lowStock || 0) > 0 && (
                <>
                  <AlertTriangle className="h-3 w-3 mr-1 text-orange-500" />
                  <span className="text-orange-500">{stats?.lowStock} low stock</span>
                </>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              <Tag className="h-3 w-3 inline mr-1" />
              {stats?.categoriesCount} categories • {stats?.brandsCount} brands
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Business Network</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalCustomers?.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Active customers</p>
            <p className="text-xs text-muted-foreground mt-1">
              <Building2 className="h-3 w-3 inline mr-1" />
              {stats?.totalVendors} vendors • {stats?.totalStores} stores
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.pendingOrders}</div>
            <p className="text-xs text-muted-foreground">Purchase orders pending</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Purchase Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.purchaseInvoices}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tax Collected</CardTitle>
            <Layers className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats?.todaySales.tax || 0)}</div>
            <p className="text-xs text-muted-foreground">Today&apos;s tax</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sales */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Recent Sales
            </CardTitle>
            <CardDescription>Latest customer transactions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.recentSales.map((sale, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{sale.customer}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {sale.customerCode}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">{sale.id}</span>
                      <span className="text-xs text-muted-foreground">•</span>
                      <span className="text-xs text-muted-foreground">{sale.store}</span>
                      <span className="text-xs text-muted-foreground">•</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        sale.channel === 'POS' ? 'bg-green-100 text-green-700' : 
                        sale.channel === 'ONLINE' ? 'bg-blue-100 text-blue-700' : 
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {sale.channel}
                      </span>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <p className="font-medium text-sm">{formatCurrency(sale.amount)}</p>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        sale.paymentStatus === 'PAID' ? 'bg-green-100 text-green-700' : 
                        sale.paymentStatus === 'PENDING' ? 'bg-yellow-100 text-yellow-700' : 
                        'bg-red-100 text-red-700'
                      }`}>
                        {sale.paymentStatus}
                      </span>
                      <span className="text-xs text-muted-foreground">{sale.time}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4">
              <Eye className="h-4 w-4 mr-2" />
              View All Sales
            </Button>
          </CardContent>
        </Card>

        {/* Top Selling Items */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Top Selling Items
            </CardTitle>
            <CardDescription>Best performing products today</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.topItems.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">SKU: {item.sku}</span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {item.sold} units × {formatCurrency(item.price)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-sm">{formatCurrency(item.revenue)}</p>
                    <p className="text-xs text-muted-foreground mt-1">Total revenue</p>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4">
              <Eye className="h-4 w-4 mr-2" />
              View All Reports
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Frequently used tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/admin/master/items">
              <Button variant="outline" className="h-20 flex-col w-full">
                <Package className="h-6 w-6 mb-2" />
                Add Item
              </Button>
            </Link>
            <Link href="/pos">
              <Button variant="outline" className="h-20 flex-col w-full">
                <ShoppingCart className="h-6 w-6 mb-2" />
                New Order
              </Button>
            </Link>
            <Link href="/admin/master/customers">
              <Button variant="outline" className="h-20 flex-col w-full">
                <Users className="h-6 w-6 mb-2" />
                Add Customer
              </Button>
            </Link>
            <Link href="/admin/reports">
              <Button variant="outline" className="h-20 flex-col w-full">
                <FileText className="h-6 w-6 mb-2" />
                View Reports
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}