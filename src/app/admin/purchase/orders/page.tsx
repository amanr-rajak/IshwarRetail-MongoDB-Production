"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Search, Eye, Edit, Trash2, FileText } from "lucide-react"
import { toast } from "sonner"

interface PurchaseOrder {
  id: string
  poNumber: string
  vendor: {
    id: string
    name: string
    code: string
  }
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CLOSED' | 'CANCELLED'
  subtotal: number
  taxTotal: number
  total: number
  orderDate: string
  expectedDate?: string
  createdAt: string
}

interface Vendor {
  id: string
  code: string
  name: string
  phone?: string
  email?: string
}

interface Store {
  id: string
  code: string
  name: string
}

export default function PurchaseOrdersPage() {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [stores, setStores] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const router = useRouter()

  // Form state for new PO
  const [newPO, setNewPO] = useState({
    vendorId: "",
    storeId: "",
    expectedDate: "",
    notes: ""
  })

  useEffect(() => {
    fetchPurchaseOrders()
    fetchVendors()
    fetchStores()
  }, [])

  const fetchPurchaseOrders = async () => {
    try {
      const response = await fetch('/api/purchase/orders')
      if (response.ok) {
        const data = await response.json()
        setPurchaseOrders(data)
      } else {
        toast.error('Failed to fetch purchase orders')
      }
    } catch {
      toast.error('Error fetching purchase orders')
    } finally {
      setLoading(false)
    }
  }

  const fetchVendors = async () => {
    try {
      const response = await fetch('/api/master/vendors')
      if (response.ok) {
        const data = await response.json()
        // Ensure vendors is always an array
        setVendors(Array.isArray(data) ? data : data.vendors || [])
      }
    } catch (error) {
      console.error('Error fetching vendors:', error)
      setVendors([]) // Fallback to empty array
    }
  }

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/master/stores')
      if (response.ok) {
        const data = await response.json()
        // Ensure stores is always an array
        setStores(Array.isArray(data) ? data : data.stores || [])
      }
    } catch (error) {
      console.error('Error fetching stores:', error)
      setStores([]) // Fallback to empty array
    }
  }

  const handleCreatePO = async () => {
    if (!newPO.vendorId || !newPO.storeId) {
      toast.error('Please select vendor and store')
      return
    }

    try {
      const response = await fetch('/api/purchase/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPO)
      })

      if (response.ok) {
        const createdPO = await response.json()
        toast.success('Purchase order created successfully')
        setCreateDialogOpen(false)
        setNewPO({ vendorId: "", storeId: "", expectedDate: "", notes: "" })
        
        // Navigate to edit page to add items
        router.push(`/admin/purchase/orders/${createdPO.id}/edit`)
      } else {
        const error = await response.json()
        toast.error(error.message || 'Failed to create purchase order')
      }
    } catch {
      toast.error('Error creating purchase order')
    }
  }

  const getStatusBadgeColor = (status: string) => {
    const colors = {
      'DRAFT': 'bg-gray-100 text-gray-800',
      'SUBMITTED': 'bg-blue-100 text-blue-800',
      'APPROVED': 'bg-green-100 text-green-800',
      'PARTIALLY_RECEIVED': 'bg-yellow-100 text-yellow-800',
      'RECEIVED': 'bg-purple-100 text-purple-800',
      'CLOSED': 'bg-gray-100 text-gray-800',
      'CANCELLED': 'bg-red-100 text-red-800'
    }
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800'
  }

  const handleSubmitPO = async (poId: string) => {
    try {
      const response = await fetch(`/api/admin/purchase/orders/${poId}/submit`, {
        method: 'POST'
      })

      if (response.ok) {
        toast.success('Purchase order submitted for approval')
        fetchPurchaseOrders()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to submit purchase order')
      }
    } catch {
      toast.error('Error submitting purchase order')
    }
  }

  const handleApprovePO = async (poId: string) => {
    const approvalNotes = prompt('Approval notes (optional):')
    
    try {
      const response = await fetch(`/api/admin/purchase/orders/${poId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvalNotes })
      })

      if (response.ok) {
        toast.success('Purchase order approved successfully')
        fetchPurchaseOrders()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to approve purchase order')
      }
    } catch {
      toast.error('Error approving purchase order')
    }
  }

  const handleRejectPO = async (poId: string) => {
    const rejectionReason = prompt('Rejection reason (required):')
    if (!rejectionReason) return

    const rejectionNotes = prompt('Additional notes (optional):')
    
    try {
      const response = await fetch(`/api/admin/purchase/orders/${poId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rejectionReason, rejectionNotes })
      })

      if (response.ok) {
        toast.success('Purchase order rejected')
        fetchPurchaseOrders()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to reject purchase order')
      }
    } catch {
      toast.error('Error rejecting purchase order')
    }
  }

  const handleDeletePO = async (poId: string) => {
    if (!confirm('Are you sure you want to delete this purchase order?')) return

    try {
      const response = await fetch(`/api/admin/purchase/orders/${poId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('Purchase order deleted successfully')
        fetchPurchaseOrders()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to delete purchase order')
      }
    } catch {
      toast.error('Error deleting purchase order')
    }
  }

  const filteredOrders = purchaseOrders.filter(order => {
    const matchesSearch = 
      order.poNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.vendor.name.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter
    
    return matchesSearch && matchesStatus
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading purchase orders...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Purchase Orders</h1>
          <p className="text-muted-foreground">Manage purchase orders and procurement</p>
        </div>
        
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Purchase Order
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Purchase Order</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="vendor">Vendor *</Label>
                <Select 
                  value={newPO.vendorId} 
                  onValueChange={(value) => setNewPO({...newPO, vendorId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select vendor" />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors && Array.isArray(vendors) ? vendors.map(vendor => (
                      <SelectItem key={vendor.id} value={vendor.id}>
                        {vendor.code} - {vendor.name}
                      </SelectItem>
                    )) : (
                      <SelectItem value="" disabled>No vendors available</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="store">Store *</Label>
                <Select 
                  value={newPO.storeId} 
                  onValueChange={(value) => setNewPO({...newPO, storeId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select store" />
                  </SelectTrigger>
                  <SelectContent>
                    {stores && Array.isArray(stores) ? stores.map(store => (
                      <SelectItem key={store.id} value={store.id}>
                        {store.code} - {store.name}
                      </SelectItem>
                    )) : (
                      <SelectItem value="" disabled>No stores available</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="expectedDate">Expected Delivery Date</Label>
                <Input
                  type="date"
                  value={newPO.expectedDate}
                  onChange={(e) => setNewPO({...newPO, expectedDate: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  placeholder="Additional notes..."
                  value={newPO.notes}
                  onChange={(e) => setNewPO({...newPO, notes: e.target.value})}
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreatePO}>
                  Create & Add Items
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-4">
            <div className="flex-1">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search by PO number or vendor..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="w-48">
              <Label htmlFor="status">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="SUBMITTED">Submitted</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="PARTIALLY_RECEIVED">Partially Received</SelectItem>
                  <SelectItem value="RECEIVED">Received</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Purchase Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Purchase Orders ({filteredOrders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>PO Number</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Total Amount</TableHead>
                  <TableHead>Order Date</TableHead>
                  <TableHead>Expected Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.poNumber}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{order.vendor.name}</div>
                        <div className="text-sm text-muted-foreground">{order.vendor.code}</div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge className={getStatusBadgeColor(order.status)}>
                        {order.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>₹{order.total.toLocaleString()}</TableCell>
                    <TableCell>
                      {new Date(order.orderDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {order.expectedDate 
                        ? new Date(order.expectedDate).toLocaleDateString()
                        : '-'
                      }
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-1">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => router.push(`/admin/purchase/orders/${order.id}`)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {order.status === 'DRAFT' && (
                          <>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => router.push(`/admin/purchase/orders/${order.id}/edit`)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleSubmitPO(order.id)}
                            >
                              Submit
                            </Button>
                          </>
                        )}
                        {order.status === 'SUBMITTED' && (
                          <>
                            <Button 
                              variant="default" 
                              size="sm"
                              onClick={() => handleApprovePO(order.id)}
                            >
                              Approve
                            </Button>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleRejectPO(order.id)}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                        {order.status === 'APPROVED' && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => router.push(`/admin/purchase/grn?po=${order.id}`)}
                          >
                            Create GRN
                          </Button>
                        )}
                        {['DRAFT', 'REJECTED'].includes(order.status) && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeletePO(order.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredOrders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex flex-col items-center space-y-2">
                        <FileText className="h-8 w-8 text-muted-foreground" />
                        <div className="text-muted-foreground">No purchase orders found</div>
                        {searchTerm || statusFilter !== 'ALL' ? (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              setSearchTerm("")
                              setStatusFilter("ALL")
                            }}
                          >
                            Clear Filters
                          </Button>
                        ) : (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setCreateDialogOpen(true)}
                          >
                            Create First Purchase Order
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}