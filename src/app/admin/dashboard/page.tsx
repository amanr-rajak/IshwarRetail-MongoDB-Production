"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
  Clock,
  CheckCircle,
  Activity,
  ShoppingBag,
  Truck,
  Store,
  CreditCard,
  Building,
  Boxes,
  Receipt,
  PackageCheck,
  UserCheck,
  Repeat,
  AlertCircle,
  Settings
} from "lucide-react"
import { 
  AreaChart, 
  Area, 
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
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month' | 'year'>('week')

  useEffect(() => {
    fetchDashboardStats()
  }, [timeRange])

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
          <div className="flex items-center space-x-1 bg-muted p-1 rounded-lg">
            <Button 
              size="sm" 
              variant={timeRange === 'today' ? 'default' : 'ghost'}
              onClick={() => setTimeRange('today')}
            >
              Today
            </Button>
            <Button 
              size="sm" 
              variant={timeRange === 'week' ? 'default' : 'ghost'}
              onClick={() => setTimeRange('week')}
            >
              Week
            </Button>
            <Button 
              size="sm" 
              variant={timeRange === 'month' ? 'default' : 'ghost'}
              onClick={() => setTimeRange('month')}
            >
              Month
            </Button>
            <Button 
              size="sm" 
              variant={timeRange === 'year' ? 'default' : 'ghost'}
              onClick={() => setTimeRange('year')}
            >
              Year
            </Button>
          </div>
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

      {/* Quick Access Modules */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5" />
            Quick Access
          </CardTitle>
          <CardDescription>Navigate to key modules and workflows</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {/* Master Data */}
            <Link href="/admin/master/items">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <Package className="h-8 w-8 text-blue-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Items</h3>
                <p className="text-xs text-muted-foreground">{stats?.totalItems} products</p>
              </div>
            </Link>

            <Link href="/admin/master/categories">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <Layers className="h-8 w-8 text-purple-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Categories</h3>
                <p className="text-xs text-muted-foreground">{stats?.categoriesCount} categories</p>
              </div>
            </Link>

            <Link href="/admin/master/customers">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <Users className="h-8 w-8 text-green-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Customers</h3>
                <p className="text-xs text-muted-foreground">{stats?.totalCustomers} customers</p>
              </div>
            </Link>

            <Link href="/admin/master/vendors">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <Building className="h-8 w-8 text-orange-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Vendors</h3>
                <p className="text-xs text-muted-foreground">{stats?.totalVendors} vendors</p>
              </div>
            </Link>

            {/* Purchase */}
            <Link href="/admin/purchase/orders">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <ShoppingCart className="h-8 w-8 text-indigo-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Purchase Orders</h3>
                <p className="text-xs text-muted-foreground">{stats?.pendingOrders} pending</p>
              </div>
            </Link>

            <Link href="/admin/purchase/invoices">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <Receipt className="h-8 w-8 text-pink-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Purchase Invoices</h3>
                <p className="text-xs text-muted-foreground">{stats?.purchaseInvoices} this month</p>
              </div>
            </Link>

            <Link href="/admin/purchase/grn">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <PackageCheck className="h-8 w-8 text-teal-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Goods Receipt</h3>
                <p className="text-xs text-muted-foreground">Receive stock</p>
              </div>
            </Link>

            {/* Inventory */}
            <Link href="/admin/inventory">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <Boxes className="h-8 w-8 text-cyan-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Stock Overview</h3>
                <p className="text-xs text-muted-foreground">
                  {stats?.lowStock ? (
                    <span className="text-orange-500">{stats.lowStock} low stock</span>
                  ) : (
                    'View inventory'
                  )}
                </p>
              </div>
            </Link>

            <Link href="/admin/inventory/transfers">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <Truck className="h-8 w-8 text-yellow-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Stock Transfers</h3>
                <p className="text-xs text-muted-foreground">Inter-store</p>
              </div>
            </Link>

            <Link href="/admin/inventory/movements">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <Repeat className="h-8 w-8 text-red-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Stock Movements</h3>
                <p className="text-xs text-muted-foreground">Track changes</p>
              </div>
            </Link>

            <Link href="/admin/inventory/alerts">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <AlertCircle className="h-8 w-8 text-red-600 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Stock Alerts</h3>
                <p className="text-xs text-muted-foreground">Low stock alerts</p>
              </div>
            </Link>

            {/* Sales */}
            <Link href="/admin/sales/orders">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <ShoppingBag className="h-8 w-8 text-emerald-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Sales Orders</h3>
                <p className="text-xs text-muted-foreground">{stats?.todaySales.count} today</p>
              </div>
            </Link>

            {/* CRM */}
            <Link href="/admin/crm/loyalty">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <UserCheck className="h-8 w-8 text-violet-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Loyalty Program</h3>
                <p className="text-xs text-muted-foreground">Rewards & points</p>
              </div>
            </Link>

            {/* Reports */}
            <Link href="/admin/reports/sales">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <BarChart3 className="h-8 w-8 text-sky-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Reports</h3>
                <p className="text-xs text-muted-foreground">Sales analytics</p>
              </div>
            </Link>

            {/* Settings */}
            <Link href="/admin/settings">
              <div className="p-4 border rounded-lg hover:bg-accent hover:shadow-md transition-all cursor-pointer group">
                <Settings className="h-8 w-8 text-gray-500 mb-2 group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold">Settings</h3>
                <p className="text-xs text-muted-foreground">System config</p>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Trend Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Sales Trend
            </CardTitle>
            <CardDescription>Revenue and order count over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={stats?.salesTrend}>
                <defs>
                  <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="date" 
                  stroke="#6b7280"
                  style={{ fontSize: '12px' }}
                />
                <YAxis 
                  stroke="#6b7280"
                  style={{ fontSize: '12px' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                  formatter={(value: number, name: string) => {
                    if (name === 'amount') return [formatCurrency(value), 'Revenue']
                    return [value, 'Orders']
                  }}
                />
                <Legend />
                <Area 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="#3b82f6" 
                  fillOpacity={1} 
                  fill="url(#colorAmount)"
                  name="Revenue"
                />
                <Area 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#10b981" 
                  fillOpacity={1} 
                  fill="url(#colorCount)"
                  name="Orders"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Sales by Channel Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-5 w-5" />
              Sales by Channel
            </CardTitle>
            <CardDescription>Distribution across channels</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'POS', value: 65, color: '#10b981' },
                    { name: 'Online', value: 25, color: '#3b82f6' },
                    { name: 'Wholesale', value: 10, color: '#f59e0b' }
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry: { name?: string; percent?: number }) => `${entry.name ?? ''}: ${Math.round((entry.percent ?? 0) * 100)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {[
                    { name: 'POS', value: 65, color: '#10b981' },
                    { name: 'Online', value: 25, color: '#3b82f6' },
                    { name: 'Wholesale', value: 10, color: '#f59e0b' }
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: number) => [`${value}%`, 'Share']}
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col gap-2 mt-4">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span>POS</span>
                </div>
                <span className="font-medium">65%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span>Online</span>
                </div>
                <span className="font-medium">25%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                  <span>Wholesale</span>
                </div>
                <span className="font-medium">10%</span>
              </div>
            </div>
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

      {/* Low Stock Alerts & Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Low Stock Alerts
            </CardTitle>
            <CardDescription>Items requiring immediate attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { name: 'iPhone 15 Pro 256GB', sku: 'IPH15P-256', stock: 2, reorder: 10, category: 'Mobile' },
                { name: 'MacBook Air M3', sku: 'MAC-AIR-M3', stock: 1, reorder: 5, category: 'Laptops' },
                { name: 'AirPods Pro 2nd Gen', sku: 'APP-2GEN', stock: 3, reorder: 15, category: 'Accessories' },
              ].map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 border border-orange-200 bg-orange-50 rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">SKU: {item.sku}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                        {item.category}
                      </span>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <p className="text-lg font-bold text-orange-600">{item.stock}</p>
                    <p className="text-xs text-muted-foreground">Reorder: {item.reorder}</p>
                    <Button size="sm" variant="outline" className="mt-2 h-7 text-xs">
                      Create PO
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4">
              <AlertTriangle className="h-4 w-4 mr-2" />
              View All Alerts ({stats?.lowStock || 0})
            </Button>
          </CardContent>
        </Card>

        {/* Recent Activity Feed */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Activity
            </CardTitle>
            <CardDescription>Latest system events and updates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { type: 'sale', icon: CheckCircle, color: 'text-green-500', text: 'Sale completed for ₹2,499.99', time: '2 mins ago' },
                { type: 'order', icon: ShoppingBag, color: 'text-blue-500', text: 'New online order received', time: '5 mins ago' },
                { type: 'stock', icon: Package, color: 'text-purple-500', text: 'Stock adjusted for iPhone 15', time: '12 mins ago' },
                { type: 'transfer', icon: Truck, color: 'text-orange-500', text: 'Transfer initiated to Branch A', time: '18 mins ago' },
                { type: 'payment', icon: CreditCard, color: 'text-indigo-500', text: 'Payment received via UPI', time: '25 mins ago' },
              ].map((activity, index) => (
                <div key={index} className="flex items-start gap-3 p-3 hover:bg-accent/50 rounded-lg transition-colors">
                  <activity.icon className={`h-5 w-5 mt-0.5 ${activity.color}`} />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{activity.text}</p>
                    <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4">
              <Eye className="h-4 w-4 mr-2" />
              View All Activity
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