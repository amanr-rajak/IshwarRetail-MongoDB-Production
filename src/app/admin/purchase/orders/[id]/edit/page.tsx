"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

interface PurchaseOrder {
  id: string
  poNumber: string
  vendor: {
    id: string
    name: string
    code: string
  }
  store: {
    id: string
    name: string
    code: string
  }
  status: string
  subtotal: number
  taxTotal: number
  total: number
  orderDate: string
  expectedDate?: string
  notes?: string
  items?: PurchaseOrderItem[]
}

interface PurchaseOrderItem {
  id: string
  item: {
    id: string
    name: string
    sku: string
  }
  quantity: number
  unitPrice: number
  total: number
}

interface Item {
  id: string
  name: string
  sku: string
  costPrice: number
}

export default function EditPurchaseOrderPage() {
  const params = useParams()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [selectedItemId, setSelectedItemId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const orderId = params?.id as string

  useEffect(() => {
    if (!orderId) return
    
    const loadData = async () => {
      await fetchPurchaseOrder()
      await fetchItems()
    }
    
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId])

  const fetchPurchaseOrder = async () => {
    try {
      const response = await fetch(`/api/purchase/orders/${orderId}`)
      if (response.ok) {
        const data = await response.json()
        setPurchaseOrder(data)
      } else {
        toast.error('Failed to fetch purchase order')
      }
    } catch (error) {
      toast.error('Error fetching purchase order')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const fetchItems = async () => {
    try {
      const response = await fetch('/api/master/items?limit=1000')
      if (response.ok) {
        const data = await response.json()
        setItems(data.items || [])
      }
    } catch (error) {
      console.error('Error fetching items:', error)
    }
  }

  const addItem = async () => {
    if (!selectedItemId || !quantity || !unitPrice) {
      toast.error('Please fill all fields')
      return
    }

    try {
      const response = await fetch(`/api/purchase/orders/${orderId}/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId: selectedItemId,
          quantity: parseFloat(quantity),
          unitPrice: parseFloat(unitPrice),
        }),
      })

      if (response.ok) {
        toast.success('Item added successfully')
        setSelectedItemId('')
        setQuantity('')
        setUnitPrice('')
        fetchPurchaseOrder() // Refresh the PO data
      } else {
        toast.error('Failed to add item')
      }
    } catch {
      toast.error('Error adding item')
    }
  }

  const removeItem = async (itemId: string) => {
    try {
      const response = await fetch(`/api/purchase/orders/${orderId}/items/${itemId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Item removed successfully')
        fetchPurchaseOrder() // Refresh the PO data
      } else {
        toast.error('Failed to remove item')
      }
    } catch {
      toast.error('Error removing item')
    }
  }

  const updateStatus = async (newStatus: string) => {
    setSaving(true)
    try {
      const response = await fetch(`/api/purchase/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      })

      if (response.ok) {
        toast.success('Status updated successfully')
        fetchPurchaseOrder()
      } else {
        toast.error('Failed to update status')
      }
    } catch {
      toast.error('Error updating status')
    } finally {
      setSaving(false)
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (!purchaseOrder) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Purchase order not found</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Edit Purchase Order</h1>
            <p className="text-gray-600">{purchaseOrder.poNumber}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge className={getStatusBadgeColor(purchaseOrder.status)}>
            {purchaseOrder.status}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Purchase Order Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>Purchase Order Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>PO Number</Label>
                  <Input value={purchaseOrder.poNumber} disabled />
                </div>
                <div>
                  <Label>Status</Label>
                  <Select 
                    value={purchaseOrder.status} 
                    onValueChange={updateStatus}
                    disabled={saving}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Vendor</Label>
                  <Input value={`${purchaseOrder.vendor.code} - ${purchaseOrder.vendor.name}`} disabled />
                </div>
                <div>
                  <Label>Store</Label>
                  <Input value={`${purchaseOrder.store.code} - ${purchaseOrder.store.name}`} disabled />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Order Date</Label>
                  <Input 
                    type="date" 
                    value={new Date(purchaseOrder.orderDate).toISOString().split('T')[0]} 
                    disabled 
                  />
                </div>
                <div>
                  <Label>Expected Date</Label>
                  <Input 
                    type="date" 
                    value={purchaseOrder.expectedDate ? new Date(purchaseOrder.expectedDate).toISOString().split('T')[0] : ''} 
                    disabled 
                  />
                </div>
              </div>

              <div>
                <Label>Notes</Label>
                <Textarea 
                  value={purchaseOrder.notes || ''} 
                  placeholder="Purchase order notes..."
                  disabled
                />
              </div>
            </CardContent>
          </Card>

          {/* Add Items */}
          <Card>
            <CardHeader>
              <CardTitle>Add Items</CardTitle>
              <CardDescription>
                Add items to this purchase order
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-4">
                <div className="col-span-2">
                  <Label>Item</Label>
                  <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select item" />
                    </SelectTrigger>
                    <SelectContent>
                      {items.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.sku} - {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Unit Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-4">
                <Button onClick={addItem}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Items List */}
          <Card>
            <CardHeader>
              <CardTitle>Items ({purchaseOrder.items?.length || 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {!purchaseOrder.items || purchaseOrder.items.length === 0 ? (
                <div className="text-center py-6 text-gray-500">
                  No items added yet
                </div>
              ) : (
                <div className="space-y-2">
                  {purchaseOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{item.item.name}</div>
                        <div className="text-sm text-gray-500">SKU: {item.item.sku}</div>
                      </div>
                      <div className="text-right mr-4">
                        <div>Qty: {item.quantity}</div>
                        <div className="text-sm text-gray-500">@ ₹{item.unitPrice.toLocaleString()}</div>
                      </div>
                      <div className="text-right mr-4">
                        <div className="font-medium">₹{item.total.toLocaleString()}</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(item.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Summary Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>₹{purchaseOrder.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax:</span>
                <span>₹{purchaseOrder.taxTotal.toLocaleString()}</span>
              </div>
              <div className="border-t pt-2">
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total:</span>
                  <span>₹{purchaseOrder.total.toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {purchaseOrder.status === 'DRAFT' && (
                <Button 
                  onClick={() => updateStatus('SUBMITTED')} 
                  className="w-full"
                  disabled={saving}
                >
                  Submit for Approval
                </Button>
              )}
              {purchaseOrder.status === 'SUBMITTED' && (
                <Button 
                  onClick={() => updateStatus('APPROVED')} 
                  className="w-full"
                  disabled={saving}
                >
                  Approve Order
                </Button>
              )}
              {purchaseOrder.status === 'APPROVED' && (
                <Button 
                  onClick={() => router.push(`/admin/purchase/orders/${purchaseOrder.id}/receive`)} 
                  className="w-full"
                >
                  Receive Goods
                </Button>
              )}
              <Button 
                variant="outline" 
                onClick={() => router.back()} 
                className="w-full"
              >
                Back to List
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}