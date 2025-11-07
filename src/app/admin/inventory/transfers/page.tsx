"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ArrowRightLeft, Plus, Search, Package, AlertTriangle } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency, formatDate } from "@/lib/utils"

interface Transfer {
  id: string
  type: 'IN' | 'OUT' | 'TRANSFER'
  quantity: number
  unitCost: number
  reason?: string
  notes?: string
  createdAt: string
  item: {
    id: string
    sku: string
    name: string
  }
  fromStore?: {
    id: string
    code: string
    name: string
  }
  toStore?: {
    id: string
    code: string
    name: string
  }
}

interface Item {
  id: string
  sku: string
  name: string
  sellingPrice: number
}

interface Store {
  id: string
  code: string
  name: string
}

interface InventoryItem {
  id: string
  storeId: string
  itemId: string
  quantity: number
  avgCost: number
  item: {
    id: string
    sku: string
    name: string
  }
  store: {
    id: string
    code: string
    name: string
  }
}

export default function InventoryTransferPage() {
  const [transfers, setTransfers] = useState<Transfer[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [stores, setStores] = useState<Store[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedStore, setSelectedStore] = useState<string>("all")
  const [createDialogOpen, setCreateDialogOpen] = useState(false)

  // Form state for new transfer
  const [transferForm, setTransferForm] = useState({
    fromStoreId: "",
    toStoreId: "",
    itemId: "",
    quantity: "",
    reason: "",
    notes: ""
  })

  // fetch functions are invoked after they are declared (useCallback) below

  const fetchTransfers = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (selectedStore !== "all") {
        params.append('storeId', selectedStore)
      }
      
      const response = await fetch(`/api/inventory/transfer?${params}`)
      if (response.ok) {
        const data = await response.json()
        setTransfers(data)
      }
    } catch (error) {
      console.error('Error fetching transfers:', error)
    }
  }, [selectedStore])

  useEffect(() => {
    fetchTransfers()
    fetchItems()
    fetchStores()
    fetchInventory()
  }, [fetchTransfers])

  const fetchItems = async () => {
    try {
      const response = await fetch('/api/master/items?active=true')
      if (response.ok) {
        const data = await response.json()
        setItems(Array.isArray(data) ? data : data.items || [])
      }
    } catch (error) {
      console.error('Error fetching items:', error)
    }
  }

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/master/stores?active=true')
      if (response.ok) {
        const data = await response.json()
        setStores(Array.isArray(data) ? data : data.stores || [])
      }
    } catch (error) {
      console.error('Error fetching stores:', error)
    }
  }

  const fetchInventory = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/inventory')
      if (response.ok) {
        const data = await response.json()
        setInventory(data.inventory || [])
      }
    } catch (error) {
      console.error('Error fetching inventory:', error)
    } finally {
      setLoading(false)
    }
  }

  const getAvailableQuantity = (itemId: string, storeId: string): number => {
    const inventoryItem = inventory.find(
      inv => inv.itemId === itemId && inv.storeId === storeId
    )
    return inventoryItem ? inventoryItem.quantity : 0
  }

  const handleCreateTransfer = async () => {
    if (!transferForm.fromStoreId || !transferForm.toStoreId || !transferForm.itemId || !transferForm.quantity) {
      toast.error('Please fill all required fields')
      return
    }

    const quantity = parseFloat(transferForm.quantity)
    if (quantity <= 0) {
      toast.error('Quantity must be greater than 0')
      return
    }

    const availableQty = getAvailableQuantity(transferForm.itemId, transferForm.fromStoreId)
    if (quantity > availableQty) {
      toast.error(`Insufficient inventory. Available: ${availableQty}`)
      return
    }

    if (transferForm.fromStoreId === transferForm.toStoreId) {
      toast.error('Source and destination stores must be different')
      return
    }

    try {
      const response = await fetch('/api/inventory/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...transferForm,
          quantity
        })
      })

      if (response.ok) {
        toast.success('Inventory transfer completed successfully')
        setCreateDialogOpen(false)
        resetForm()
        fetchTransfers()
        fetchInventory()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to create transfer')
      }
    } catch (error) {
      console.error('Transfer creation error:', error)
      toast.error('Failed to create transfer')
    }
  }

  const resetForm = () => {
    setTransferForm({
      fromStoreId: "",
      toStoreId: "",
      itemId: "",
      quantity: "",
      reason: "",
      notes: ""
    })
  }

  const filteredTransfers = transfers.filter(transfer =>
    transfer.item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    transfer.item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    transfer.fromStore?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    transfer.toStore?.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const selectedItem = items.find(item => item.id === transferForm.itemId)
  const availableQuantity = selectedItem && transferForm.fromStoreId 
    ? getAvailableQuantity(selectedItem.id, transferForm.fromStoreId)
    : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Package className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p>Loading inventory transfers...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Inventory Transfers</h1>
          <p className="text-muted-foreground">
            Transfer inventory between stores
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              New Transfer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Inventory Transfer</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fromStore">From Store *</Label>
                  <Select
                    value={transferForm.fromStoreId}
                    onValueChange={(value) => setTransferForm({...transferForm, fromStoreId: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select source store" />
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
                  <Label htmlFor="toStore">To Store *</Label>
                  <Select
                    value={transferForm.toStoreId}
                    onValueChange={(value) => setTransferForm({...transferForm, toStoreId: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select destination store" />
                    </SelectTrigger>
                    <SelectContent>
                      {stores && Array.isArray(stores) ? stores.filter(store => store.id !== transferForm.fromStoreId).map(store => (
                        <SelectItem key={store.id} value={store.id}>
                          {store.code} - {store.name}
                        </SelectItem>
                      )) : (
                        <SelectItem value="" disabled>No stores available</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="item">Item *</Label>
                <Select
                  value={transferForm.itemId}
                  onValueChange={(value) => setTransferForm({...transferForm, itemId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select item to transfer" />
                  </SelectTrigger>
                  <SelectContent>
                    {items && Array.isArray(items) ? items.map(item => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.sku} - {item.name}
                      </SelectItem>
                    )) : (
                      <SelectItem value="" disabled>No items available</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {selectedItem && transferForm.fromStoreId && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Available quantity: <span className="font-medium">{availableQuantity}</span>
                    {availableQuantity === 0 && (
                      <span className="text-red-600 ml-2">
                        <AlertTriangle className="h-3 w-3 inline mr-1" />
                        Out of stock
                      </span>
                    )}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="quantity">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={availableQuantity}
                  value={transferForm.quantity}
                  onChange={(e) => setTransferForm({...transferForm, quantity: e.target.value})}
                  placeholder="Enter quantity to transfer"
                />
              </div>

              <div>
                <Label htmlFor="reason">Reason</Label>
                <Input
                  id="reason"
                  value={transferForm.reason}
                  onChange={(e) => setTransferForm({...transferForm, reason: e.target.value})}
                  placeholder="Reason for transfer (optional)"
                />
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={transferForm.notes}
                  onChange={(e) => setTransferForm({...transferForm, notes: e.target.value})}
                  placeholder="Additional notes (optional)"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateTransfer}>
                <ArrowRightLeft className="h-4 w-4 mr-2" />
                Create Transfer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search transfers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <Select value={selectedStore} onValueChange={setSelectedStore}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Stores" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stores</SelectItem>
                {stores.map(store => (
                  <SelectItem key={store.id} value={store.id}>
                    {store.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Transfers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Transfer History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>From Store</TableHead>
                <TableHead>To Store</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransfers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">
                    <Package className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-muted-foreground">No transfers found</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredTransfers.map((transfer) => (
                  <TableRow key={transfer.id}>
                    <TableCell>{formatDate(transfer.createdAt)}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{transfer.item.name}</p>
                        <p className="text-sm text-muted-foreground">{transfer.item.sku}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <p className="font-medium">{transfer.fromStore?.name || '-'}</p>
                        <p className="text-muted-foreground">{transfer.fromStore?.code || '-'}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <p className="font-medium">{transfer.toStore?.name || '-'}</p>
                        <p className="text-muted-foreground">{transfer.toStore?.code || '-'}</p>
                      </div>
                    </TableCell>
                    <TableCell>{transfer.quantity}</TableCell>
                    <TableCell>{formatCurrency(transfer.quantity * transfer.unitCost)}</TableCell>
                    <TableCell>{transfer.reason || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="default">
                        {transfer.type === 'OUT' ? 'Transferred Out' : 'Transferred In'}
                      </Badge>
                    </TableCell>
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