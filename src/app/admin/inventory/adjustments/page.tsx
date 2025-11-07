"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "sonner"
import { Plus, TrendingDown, TrendingUp, AlertTriangle, Package, Search, RotateCcw } from 'lucide-react'

interface Item {
  id: string
  sku: string
  name: string
  currentStock?: number
}

interface Store {
  id: string
  code: string
  name: string
}

interface Adjustment {
  id: string
  item: {
    sku: string
    name: string
  }
  toStore: {
    name: string
    code: string
  }
  type: string
  quantity: number
  reason: string
  notes?: string
  createdAt: string
}

const ADJUSTMENT_TYPES = [
  { value: 'SET', label: 'Set Quantity', icon: Package, description: 'Set exact stock quantity' },
  { value: 'INCREASE', label: 'Increase Stock', icon: TrendingUp, description: 'Add to existing stock' },
  { value: 'DECREASE', label: 'Decrease Stock', icon: TrendingDown, description: 'Remove from stock' },
  { value: 'DAMAGE', label: 'Damaged Goods', icon: AlertTriangle, description: 'Mark items as damaged' },
  { value: 'LOSS', label: 'Stock Loss', icon: AlertTriangle, description: 'Record missing inventory' },
  { value: 'FOUND', label: 'Found Stock', icon: Search, description: 'Add discovered inventory' },
  { value: 'EXPIRED', label: 'Expired Items', icon: RotateCcw, description: 'Remove expired products' },
  { value: 'RETURNED', label: 'Customer Return', icon: RotateCcw, description: 'Add returned items' }
]

export default function StockAdjustmentsPage() {
  const [adjustments, setAdjustments] = useState<Adjustment[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [stores, setStores] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  
  const [formData, setFormData] = useState({
    storeId: '',
    itemId: '',
    adjustmentType: '',
    quantity: '',
    reason: '',
    notes: '',
    costAdjustment: ''
  })
  
  const [selectedItem, setSelectedItem] = useState<Item | null>(null)

  useEffect(() => {
    fetchAdjustments()
    fetchItems()
    fetchStores()
  }, [])

  const fetchAdjustments = async () => {
    try {
      const response = await fetch('/api/inventory/adjustments')
      if (response.ok) {
        const data = await response.json()
        setAdjustments(data)
      }
    } catch (error) {
      console.error('Error fetching adjustments:', error)
      toast.error('Failed to fetch adjustments')
    }
  }

  const fetchItems = async () => {
    try {
      const response = await fetch('/api/master/items')
      if (response.ok) {
        const data = await response.json()
        setItems(data.items || [])
      }
    } catch (error) {
      console.error('Error fetching items:', error)
    }
  }

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/master/stores')
      if (response.ok) {
        const data = await response.json()
        setStores(data.stores || [])
      }
    } catch (error) {
      console.error('Error fetching stores:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchItemStock = async (itemId: string, storeId: string) => {
    if (!itemId || !storeId) return

    try {
      const response = await fetch(`/api/inventory?itemId=${itemId}&storeId=${storeId}`)
      if (response.ok) {
        const data = await response.json()
        const itemStock = data.find((inv: { itemId: string; storeId: string }) => inv.itemId === itemId && inv.storeId === storeId)
        
        if (itemStock && selectedItem) {
          setSelectedItem({
            ...selectedItem,
            currentStock: itemStock.quantity
          })
        }
      }
    } catch (error) {
      console.error('Error fetching item stock:', error)
    }
  }

  const handleItemChange = (itemId: string) => {
    const item = items.find(i => i.id === itemId)
    setSelectedItem(item || null)
    setFormData(prev => ({ ...prev, itemId }))
    
    if (itemId && formData.storeId) {
      fetchItemStock(itemId, formData.storeId)
    }
  }

  const handleStoreChange = (storeId: string) => {
    setFormData(prev => ({ ...prev, storeId }))
    
    if (formData.itemId && storeId) {
      fetchItemStock(formData.itemId, storeId)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const payload = {
        storeId: formData.storeId,
        itemId: formData.itemId,
        adjustmentType: formData.adjustmentType,
        quantity: parseFloat(formData.quantity),
        reason: formData.reason,
        notes: formData.notes || undefined,
        costAdjustment: formData.costAdjustment ? parseFloat(formData.costAdjustment) : undefined
      }

      const response = await fetch('/api/inventory/adjustments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        toast.success('Stock adjustment created successfully')
        setDialogOpen(false)
        resetForm()
        fetchAdjustments()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to create adjustment')
      }
    } catch (error) {
      console.error('Failed to submit adjustment:', error)
      toast.error('Failed to submit adjustment')
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
      storeId: '',
      itemId: '',
      adjustmentType: '',
      quantity: '',
      reason: '',
      notes: '',
      costAdjustment: ''
    })
    setSelectedItem(null)
  }

  const getAdjustmentBadge = (type: string) => {
    const adjustmentType = ADJUSTMENT_TYPES.find(t => t.value === type)
    const Icon = adjustmentType?.icon || Package
    
    const colorMap: Record<string, string> = {
      SET: 'bg-blue-100 text-blue-800',
      INCREASE: 'bg-green-100 text-green-800',
      DECREASE: 'bg-red-100 text-red-800',
      DAMAGE: 'bg-orange-100 text-orange-800',
      LOSS: 'bg-red-100 text-red-800',
      FOUND: 'bg-green-100 text-green-800',
      EXPIRED: 'bg-yellow-100 text-yellow-800',
      RETURNED: 'bg-blue-100 text-blue-800'
    }

    return (
      <Badge className={`${colorMap[type] || 'bg-gray-100 text-gray-800'} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {adjustmentType?.label || type}
      </Badge>
    )
  }

  if (loading) {
    return <div className="p-6">Loading...</div>
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Stock Adjustments</h1>
          <p className="text-gray-600 mt-1">Manage inventory adjustments and corrections</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              New Adjustment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Stock Adjustment</DialogTitle>
              <DialogDescription>
                Adjust inventory levels for damaged goods, losses, found items, or corrections
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="storeId">Store *</Label>
                  <Select value={formData.storeId} onValueChange={handleStoreChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select store" />
                    </SelectTrigger>
                    <SelectContent>
                      {stores.map((store) => (
                        <SelectItem key={store.id} value={store.id}>
                          {store.name} ({store.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="itemId">Item *</Label>
                  <Select value={formData.itemId} onValueChange={handleItemChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select item" />
                    </SelectTrigger>
                    <SelectContent>
                      {items.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name} ({item.sku})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {selectedItem && (
                <Card>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">{selectedItem.name}</p>
                        <p className="text-sm text-gray-600">SKU: {selectedItem.sku}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">Current Stock</p>
                        <p className="text-2xl font-bold">{selectedItem.currentStock || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div>
                <Label htmlFor="adjustmentType">Adjustment Type *</Label>
                <Select value={formData.adjustmentType} onValueChange={(value) => setFormData(prev => ({ ...prev, adjustmentType: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select adjustment type" />
                  </SelectTrigger>
                  <SelectContent>
                    {ADJUSTMENT_TYPES.map((type) => {
                      const Icon = type.icon
                      return (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            <div>
                              <p className="font-medium">{type.label}</p>
                              <p className="text-xs text-gray-500">{type.description}</p>
                            </div>
                          </div>
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="quantity">Quantity *</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                    required
                    placeholder={formData.adjustmentType === 'SET' ? 'New total quantity' : 'Adjustment quantity'}
                  />
                </div>
                
                <div>
                  <Label htmlFor="costAdjustment">Unit Cost (Optional)</Label>
                  <Input
                    id="costAdjustment"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.costAdjustment}
                    onChange={(e) => setFormData(prev => ({ ...prev, costAdjustment: e.target.value }))}
                    placeholder="Override item cost"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="reason">Reason *</Label>
                <Input
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
                  required
                  placeholder="Reason for adjustment"
                />
              </div>

              <div>
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional details about the adjustment"
                  rows={3}
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Adjustment'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Adjustments</CardTitle>
          <CardDescription>
            Latest inventory adjustments and corrections
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Store</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adjustments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    No adjustments found
                  </TableCell>
                </TableRow>
              ) : (
                adjustments.map((adjustment) => (
                  <TableRow key={adjustment.id}>
                    <TableCell>
                      {new Date(adjustment.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{adjustment.item.name}</p>
                        <p className="text-sm text-gray-500">{adjustment.item.sku}</p>
                      </div>
                    </TableCell>
                    <TableCell>{adjustment.toStore.name}</TableCell>
                    <TableCell>{getAdjustmentBadge(adjustment.type)}</TableCell>
                    <TableCell className="font-mono">
                      {adjustment.quantity > 0 ? '+' : ''}{adjustment.quantity}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{adjustment.reason}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}