"use client"

import { useState, useEffect } from "react"
import { DataTable } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Plus } from "lucide-react"

interface SaleOrder {
  id: string
  saleNumber: string
  channel: string
  customer?: {
    name: string
    phone: string
  }
  status: string
  subtotal: number
  taxTotal: number
  discountTotal: number
  total: number
  paymentStatus: string
  saleDate: string
  createdAt: string
}



const statusColors = {
  DRAFT: "secondary",
  CONFIRMED: "default",
  SHIPPED: "outline",
  DELIVERED: "default",
  RETURNED: "secondary", 
  CANCELLED: "destructive"
} as const

const paymentStatusColors = {
  PENDING: "secondary",
  PARTIAL: "outline", 
  PAID: "default",
  REFUNDED: "destructive"
} as const

export default function SalesOrdersPage() {
  const [orders, setOrders] = useState<SaleOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [viewOrderId, setViewOrderId] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    status: "",
    paymentStatus: "",
    channel: "",
    dateFrom: "",
    dateTo: ""
  })

  useEffect(() => {
    fetchOrders()
    fetchCustomers()
  }, [])

  const fetchOrders = async () => {
    try {
      const response = await fetch('/api/admin/sales/orders')
      if (response.ok) {
        const data = await response.json()
        setOrders(data)
      } else {
        toast.error('Failed to fetch sales orders')
      }
    } catch (error) {
      console.error('Failed to fetch sales orders:', error)
      toast.error('Failed to fetch sales orders')
    } finally {
      setLoading(false)
    }
  }

  const fetchCustomers = async () => {
    try {
      const response = await fetch('/api/admin/master/customers')
      if (response.ok) {
        await response.json()
        // TODO: Store customers data if needed
      }
    } catch (error) {
      console.error('Failed to fetch customers:', error)
    }
  }

  const handleViewOrder = (order: SaleOrder) => {
    setViewOrderId(order.id)
    setDialogOpen(true)
  }

  // const handleStatusUpdate = async (orderId: string, newStatus: string) => {
  //   try {
  //     const response = await fetch(`/api/admin/sales/orders/${orderId}`, {
  //       method: 'PATCH',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify({ status: newStatus })
  //     })

  //     if (response.ok) {
  //       toast.success('Order status updated')
  //       fetchOrders()
  //     } else {
  //       throw new Error('Failed to update status')
  //     }
  //   } catch (error) {
  //     console.error('Failed to update order status:', error)
  //     toast.error('Failed to update order status')
  //   }
  // }

  const columns = [
    { header: 'Order #', accessorKey: 'saleNumber' as keyof SaleOrder },
    {
      header: 'Customer',
      accessorKey: 'customer' as keyof SaleOrder,
      cell: (value: unknown) => {
        const customer = value as { name?: string } | null
        return customer?.name || 'Walk-in Customer'
      }
    },
    { 
      header: 'Channel', 
      accessorKey: 'channel' as keyof SaleOrder,
      cell: (value: unknown) => (
        <Badge variant="outline">{value as string}</Badge>
      )
    },
    { 
      header: 'Status', 
      accessorKey: 'status' as keyof SaleOrder,
      cell: (value: unknown) => (
        <Badge variant={statusColors[(value as string) as keyof typeof statusColors] || 'secondary'}>
          {value as string}
        </Badge>
      )
    },
    { 
      header: 'Payment', 
      accessorKey: 'paymentStatus' as keyof SaleOrder,
      cell: (value: unknown) => (
        <Badge variant={paymentStatusColors[(value as string) as keyof typeof paymentStatusColors] || 'secondary'}>
          {value as string}
        </Badge>
      )
    },
    { 
      header: 'Total', 
      accessorKey: 'total' as keyof SaleOrder,
      cell: (value: unknown) => formatCurrency(value as number)
    },
    { 
      header: 'Date', 
      accessorKey: 'saleDate' as keyof SaleOrder,
      cell: (value: unknown) => formatDate(value as string)
    }
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Sales Orders</h1>
          <p className="text-gray-600">Manage customer orders and sales</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          New Order
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orders.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Pending Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {orders.filter(o => o.status === 'CONFIRMED').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Today&apos;s Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                orders
                  .filter(o => new Date(o.saleDate).toDateString() === new Date().toDateString())
                  .reduce((sum, o) => sum + o.total, 0)
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Avg. Order Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                orders.length > 0 
                  ? orders.reduce((sum, o) => sum + o.total, 0) / orders.length
                  : 0
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div>
              <Label htmlFor="status">Status</Label>
              <Select 
                value={filters.status} 
                onValueChange={(value) => setFilters({...filters, status: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                  <SelectItem value="SHIPPED">Shipped</SelectItem>
                  <SelectItem value="DELIVERED">Delivered</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="paymentStatus">Payment</Label>
              <Select 
                value={filters.paymentStatus}
                onValueChange={(value) => setFilters({...filters, paymentStatus: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Payments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_PAYMENTS">All Payments</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="PARTIAL">Partial</SelectItem>
                  <SelectItem value="PAID">Paid</SelectItem>
                  <SelectItem value="REFUNDED">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="channel">Channel</Label>
              <Select 
                value={filters.channel}
                onValueChange={(value) => setFilters({...filters, channel: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Channels" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_CHANNELS">All Channels</SelectItem>
                  <SelectItem value="POS">POS</SelectItem>
                  <SelectItem value="ONLINE">Online</SelectItem>
                  <SelectItem value="WHOLESALE">Wholesale</SelectItem>
                  <SelectItem value="PHONE">Phone</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="dateFrom">From Date</Label>
              <Input 
                type="date" 
                value={filters.dateFrom}
                onChange={(e) => setFilters({...filters, dateFrom: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="dateTo">To Date</Label>
              <Input 
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters({...filters, dateTo: e.target.value})}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <DataTable
        data={orders}
        columns={columns}
        searchKey="saleNumber"
        onEdit={handleViewOrder}
        onDelete={() => {}} // Disable delete for orders
      />

      {/* View Order Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
          </DialogHeader>
          {viewOrderId && (
            <div className="space-y-4">
              <div className="text-center py-8 text-gray-500">
                Order details will be implemented here
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}