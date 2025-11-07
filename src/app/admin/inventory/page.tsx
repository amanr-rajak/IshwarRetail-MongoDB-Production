"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { 
  Boxes,
  Search,
  Filter,
  ArrowRightLeft,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Package,
  Warehouse,
  RefreshCw,
  Download,
  Edit,
  Plus,
  Wifi,
  WifiOff
} from "lucide-react"
import { useInventoryUpdates } from "@/hooks/use-socket"
import { toast } from "sonner"
import { InventoryUpdateEvent } from "@/types/socket"

interface InventoryItem {
  id: string
  itemId?: string  // Add itemId for direct reference
  storeId?: string // Add storeId for direct reference
  item: {
    id: string
    sku: string
    name: string
    sellingPrice: number
    category?: { name: string }
    brand?: { name: string }
  }
  store: {
    id: string
    name: string
    code: string
  }
  quantity: number
  reservedQty: number
  avgCost: number
  lastCost: number
  updatedAt: string
  totalQuantity?: number // Total across all stores
}

interface Store {
  id: string
  name: string
  code: string
}



export default function InventoryPage() {
  const router = useRouter()
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [stores, setStores] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedStore, setSelectedStore] = useState<string>("all")
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [adjustmentDialog, setAdjustmentDialog] = useState(false)
  const [transferDialog, setTransferDialog] = useState(false)
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [itemsPerPage, setItemsPerPage] = useState(100)

  // Statistics
  const [stats, setStats] = useState({
    totalItems: 0,
    totalValue: 0,
    lowStockCount: 0,
    outOfStockCount: 0
  })

  const fetchInventory = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (selectedStore !== 'all') {
        params.append('storeId', selectedStore)
      }
      params.append('page', page.toString())
      params.append('limit', itemsPerPage.toString())
      
      const response = await fetch(`/api/admin/inventory?${params}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch inventory')
      }
      
      const data = await response.json()
      setInventory(data.data || [])
      calculateStats(data.data || [])
      
      // Update pagination info
      if (data.pagination) {
        setTotalPages(data.pagination.pages)
        setTotalItems(data.pagination.total)
      }
    } catch (error) {
      console.error('Failed to fetch inventory:', error)
      // Fallback demo data
      const demoInventory: InventoryItem[] = [
        {
          id: "1",
          item: {
            id: "1",
            sku: "IPHONE15-128-BLK",
            name: "iPhone 15 128GB Black",
            sellingPrice: 75900,
            category: { name: "Mobile Phones" },
            brand: { name: "Apple" }
          },
          store: {
            id: "1",
            name: "Main Store",
            code: "MAIN"
          },
          quantity: 25,
          reservedQty: 3,
          avgCost: 65000,
          lastCost: 65000,
          updatedAt: new Date().toISOString()
        },
        {
          id: "2",
          item: {
            id: "2",
            sku: "SAMSUNG-S24-256-WHT",
            name: "Samsung Galaxy S24 256GB White",
            sellingPrice: 84900,
            category: { name: "Mobile Phones" },
            brand: { name: "Samsung" }
          },
          store: {
            id: "1",
            name: "Main Store",
            code: "MAIN"
          },
          quantity: 8,
          reservedQty: 1,
          avgCost: 72000,
          lastCost: 72000,
          updatedAt: new Date().toISOString()
        }
      ]
      setInventory(demoInventory)
      calculateStats(demoInventory)
    } finally {
      setLoading(false)
    }
  }, [selectedStore, page, itemsPerPage])

  useEffect(() => {
    fetchInventory()
    fetchStores()
  }, [fetchInventory])

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/admin/master/stores')
      if (response.ok) {
        const data = await response.json()
        setStores(data || [])
      } else {
        // Fallback demo stores
        setStores([
          { id: "1", name: "Main Store", code: "MAIN" },
          { id: "2", name: "Branch Store", code: "BRANCH" }
        ])
      }
    } catch (error) {
      console.error('Failed to fetch stores:', error)
      setStores([
        { id: "1", name: "Main Store", code: "MAIN" },
        { id: "2", name: "Branch Store", code: "BRANCH" }
      ])
    }
  }

  const calculateStats = (inventoryData: InventoryItem[]) => {
    const totalItems = inventoryData.length
    const totalValue = inventoryData.reduce((sum, item) => 
      sum + (item.quantity * item.avgCost), 0
    )
    const lowStockCount = inventoryData.filter(item => 
      item.quantity <= 10 && item.quantity > 0
    ).length
    const outOfStockCount = inventoryData.filter(item => 
      item.quantity === 0
    ).length

    setStats({ totalItems, totalValue, lowStockCount, outOfStockCount })
  }

  // Adjustment form state
  const [adjustmentForm, setAdjustmentForm] = useState({
    adjustmentQty: '',
    reason: 'Physical Count',
    notes: ''
  })

  // Transfer form state
  const [transferForm, setTransferForm] = useState({
    fromStoreId: '',
    toStoreId: '',
    quantity: '',
    notes: ''
  })

  // Real-time connection status
  const handleInventoryUpdate = useCallback((data: InventoryUpdateEvent) => {
    // Handle real-time inventory updates
    console.log('📦 Inventory update received:', data)
    
    // Show toast notification
    toast.success(`Inventory ${data.action}: ${data.inventory.item?.name || 'Item'}`, {
      description: `Quantity: ${data.inventory.quantity}`
    })
    
    // Refresh the inventory to get latest data
    setTimeout(() => {
      fetchInventory()
    }, 500)
  }, [fetchInventory])

  const { isConnected } = useInventoryUpdates(
    handleInventoryUpdate,
    selectedStore !== 'all' ? selectedStore : undefined
  )

  const handleStockAdjustment = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedItem) return

    try {
      const response = await fetch('/api/admin/inventory/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: selectedItem.item.id,
          storeId: selectedItem.store.id,
          adjustmentQty: parseFloat(adjustmentForm.adjustmentQty),
          reason: adjustmentForm.reason,
          notes: adjustmentForm.notes
        })
      })

      if (response.ok) {
        alert('Stock adjustment completed successfully')
        setAdjustmentDialog(false)
        resetAdjustmentForm()
        fetchInventory()
      } else {
        const error = await response.json()
        alert(error.message || 'Failed to adjust stock')
      }
    } catch (error) {
      console.error('Failed to adjust stock:', error)
      alert('Failed to adjust stock')
    }
  }

  const handleStockTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedItem) return

    try {
      const response = await fetch('/api/admin/inventory/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: selectedItem.item.id,
          fromStoreId: transferForm.fromStoreId,
          toStoreId: transferForm.toStoreId,
          quantity: parseFloat(transferForm.quantity),
          notes: transferForm.notes
        })
      })

      if (response.ok) {
        alert('Stock transfer completed successfully')
        setTransferDialog(false)
        resetTransferForm()
        fetchInventory()
      } else {
        const error = await response.json()
        alert(error.message || 'Failed to transfer stock')
      }
    } catch (error) {
      console.error('Failed to transfer stock:', error)
      alert('Failed to transfer stock')
    }
  }

  const resetAdjustmentForm = () => {
    setAdjustmentForm({
      adjustmentQty: '',
      reason: 'Physical Count',
      notes: ''
    })
    setSelectedItem(null)
  }

  const resetTransferForm = () => {
    setTransferForm({
      fromStoreId: '',
      toStoreId: '',
      quantity: '',
      notes: ''
    })
    setSelectedItem(null)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) return { label: 'Out of Stock', color: 'destructive' as const }
    if (quantity <= 10) return { label: 'Low Stock', color: 'secondary' as const }
    return { label: 'In Stock', color: 'default' as const }
  }

  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.item.sku.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesLowStock = !lowStockOnly || item.quantity <= 10
    
    return matchesSearch && matchesLowStock
  })

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Boxes className="h-8 w-8" />
            Inventory Management
            {isConnected ? (
              <Badge variant="default" className="ml-2">
                <Wifi className="h-3 w-3 mr-1" />
                Live
              </Badge>
            ) : (
              <Badge variant="secondary" className="ml-2">
                <WifiOff className="h-3 w-3 mr-1" />
                Offline
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground">
            Monitor stock levels, manage transfers, and track inventory movements
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="default" 
            size="sm"
            onClick={() => router.push('/admin/inventory/add')}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Inventory
          </Button>
          <Button variant="outline" size="sm" onClick={fetchInventory}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalItems}</div>
            <p className="text-xs text-muted-foreground">
              Unique SKUs tracked
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalValue)}</div>
            <p className="text-xs text-muted-foreground">
              At average cost
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.lowStockCount}</div>
            <p className="text-xs text-muted-foreground">
              Items ≤ 10 units
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.outOfStockCount}</div>
            <p className="text-xs text-muted-foreground">
              Items with 0 stock
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by item name or SKU..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            
            <Select value={selectedStore} onValueChange={setSelectedStore}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select store" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stores</SelectItem>
                {stores.map((store) => (
                  <SelectItem key={store.id} value={store.id}>
                    {store.name} ({store.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant={lowStockOnly ? "default" : "outline"}
              onClick={() => setLowStockOnly(!lowStockOnly)}
            >
              <Filter className="h-4 w-4 mr-2" />
              Low Stock Only
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle>Stock Overview ({filteredInventory.length} items)</CardTitle>
          <CardDescription>
            Current inventory levels across all stores
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredInventory.length === 0 ? (
            <div className="text-center py-8">
              <Warehouse className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium">No inventory found</h3>
              <p className="text-muted-foreground">
                {searchTerm || lowStockOnly 
                  ? 'Try adjusting your filters'
                  : 'Inventory will appear here once items are added'
                }
              </p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item Details</TableHead>
                    <TableHead>Store</TableHead>
                    <TableHead>Store Stock</TableHead>
                    <TableHead>Total Stock</TableHead>
                    <TableHead>Costing</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInventory.map((item) => {
                    const stockStatus = getStockStatus(item.quantity)
                    const availableQty = item.quantity - item.reservedQty
                    
                    return (
                      <TableRow key={`${item.store.id}-${item.item.id}`}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{item.item.name}</div>
                            <div className="text-sm text-muted-foreground">
                              SKU: {item.item.sku}
                            </div>
                            {item.item.category && (
                              <Badge variant="outline" className="text-xs mt-1">
                                {item.item.category.name}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div>
                            <div className="font-medium">{item.store.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {item.store.code}
                            </div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-medium">
                              {item.quantity} units
                            </div>
                            {item.reservedQty > 0 && (
                              <div className="text-sm text-orange-600">
                                {item.reservedQty} reserved
                              </div>
                            )}
                            <div className="text-sm text-muted-foreground">
                              {availableQty} available
                            </div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-bold text-primary">
                              {item.totalQuantity || 0} units
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Across all stores
                            </div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="space-y-1">
                            <div className="text-sm">
                              Avg: {formatCurrency(item.avgCost)}
                            </div>
                            <div className="text-sm">
                              Last: {formatCurrency(item.lastCost)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Value: {formatCurrency(item.quantity * item.avgCost)}
                            </div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <Badge variant={stockStatus.color}>
                            {stockStatus.label}
                          </Badge>
                          <div className="text-xs text-muted-foreground mt-1">
                            Updated {new Date(item.updatedAt).toLocaleDateString()}
                          </div>
                        </TableCell>
                        
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedItem(item)
                                setAdjustmentDialog(true)
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedItem(item)
                                setTransferForm({
                                  fromStoreId: item.store.id,
                                  toStoreId: '',
                                  quantity: '',
                                  notes: ''
                                })
                                setTransferDialog(true)
                              }}
                            >
                              <ArrowRightLeft className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
        
        {/* Pagination Controls */}
        <div className="px-6 py-4 border-t flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground">
              Showing {inventory.length} of {totalItems} items
            </div>
            <Select value={itemsPerPage.toString()} onValueChange={(value) => {
              setItemsPerPage(Number(value))
              setPage(1)
            }}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="50">50 per page</SelectItem>
                <SelectItem value="100">100 per page</SelectItem>
                <SelectItem value="500">500 per page</SelectItem>
                <SelectItem value="1000">1000 per page</SelectItem>
                <SelectItem value="10000">Show All</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <div className="text-sm">
              Page {page} of {totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {/* Stock Adjustment Dialog */}
      <Dialog open={adjustmentDialog} onOpenChange={setAdjustmentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Stock Adjustment
            </DialogTitle>
          </DialogHeader>
          
          {selectedItem && (
            <form onSubmit={handleStockAdjustment} className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <div className="font-medium">{selectedItem.item.name}</div>
                <div className="text-sm text-muted-foreground">
                  SKU: {selectedItem.item.sku} | Store: {selectedItem.store.name}
                </div>
                <div className="text-sm font-medium mt-1">
                  Current Stock: {selectedItem.quantity} units
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adjustmentQty">Adjustment Quantity *</Label>
                <Input
                  id="adjustmentQty"
                  type="number"
                  step="0.01"
                  value={adjustmentForm.adjustmentQty}
                  onChange={(e) => setAdjustmentForm({
                    ...adjustmentForm, 
                    adjustmentQty: e.target.value
                  })}
                  placeholder="Enter +/- quantity"
                  required
                />
                <div className="text-xs text-muted-foreground">
                  Use positive numbers to increase stock, negative to decrease
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Reason *</Label>
                <Select 
                  value={adjustmentForm.reason} 
                  onValueChange={(value) => setAdjustmentForm({
                    ...adjustmentForm, 
                    reason: value
                  })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Physical Count">Physical Count</SelectItem>
                    <SelectItem value="Damaged Goods">Damaged Goods</SelectItem>
                    <SelectItem value="Lost Items">Lost Items</SelectItem>
                    <SelectItem value="Expired Items">Expired Items</SelectItem>
                    <SelectItem value="System Error">System Error</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  value={adjustmentForm.notes}
                  onChange={(e) => setAdjustmentForm({
                    ...adjustmentForm, 
                    notes: e.target.value
                  })}
                  placeholder="Additional details..."
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setAdjustmentDialog(false)
                    resetAdjustmentForm()
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Adjust Stock
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Stock Transfer Dialog */}
      <Dialog open={transferDialog} onOpenChange={setTransferDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5" />
              Stock Transfer
            </DialogTitle>
          </DialogHeader>
          
          {selectedItem && (
            <form onSubmit={handleStockTransfer} className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <div className="font-medium">{selectedItem.item.name}</div>
                <div className="text-sm text-muted-foreground">
                  SKU: {selectedItem.item.sku}
                </div>
                <div className="text-sm font-medium mt-1">
                  Available: {selectedItem.quantity - selectedItem.reservedQty} units
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fromStoreId">From Store</Label>
                  <Select 
                    value={transferForm.fromStoreId} 
                    onValueChange={(value) => setTransferForm({
                      ...transferForm, 
                      fromStoreId: value
                    })}
                  >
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

                <div className="space-y-2">
                  <Label htmlFor="toStoreId">To Store</Label>
                  <Select 
                    value={transferForm.toStoreId} 
                    onValueChange={(value) => setTransferForm({
                      ...transferForm, 
                      toStoreId: value
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select store" />
                    </SelectTrigger>
                    <SelectContent>
                      {stores
                        .filter(store => store.id !== transferForm.fromStoreId)
                        .map((store) => (
                          <SelectItem key={store.id} value={store.id}>
                            {store.name} ({store.code})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="transferQty">Transfer Quantity *</Label>
                <Input
                  id="transferQty"
                  type="number"
                  step="0.01"
                  min="0"
                  max={selectedItem.quantity - selectedItem.reservedQty}
                  value={transferForm.quantity}
                  onChange={(e) => setTransferForm({
                    ...transferForm, 
                    quantity: e.target.value
                  })}
                  placeholder="Enter quantity to transfer"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="transferNotes">Notes</Label>
                <Input
                  id="transferNotes"
                  value={transferForm.notes}
                  onChange={(e) => setTransferForm({
                    ...transferForm, 
                    notes: e.target.value
                  })}
                  placeholder="Transfer reason or notes..."
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setTransferDialog(false)
                    resetTransferForm()
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Transfer Stock
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}