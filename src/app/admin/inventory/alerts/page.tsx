'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { AlertTriangle, AlertCircle, Clock, TrendingUp, Package } from 'lucide-react'
import { toast } from 'sonner'

interface Alert {
  type: 'low-stock' | 'zero-stock' | 'expired' | 'expiring-soon' | 'overstock'
  priority: 'high' | 'medium' | 'low'
  itemId: string
  itemName: string
  itemSku: string
  storeId: string
  storeName: string
  currentStock: number
  threshold?: number
  batchNo?: string
  expiryDate?: string
  daysToExpiry?: number
  message: string
  createdAt: string
}

interface AlertSummary {
  total: number
  byType: {
    'low-stock': number
    'zero-stock': number
    'expired': number
    'expiring-soon': number
    'overstock': number
  }
  byPriority: {
    high: number
    medium: number
    low: number
  }
}



export default function InventoryAlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [alertSummary, setAlertSummary] = useState<AlertSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedStore, setSelectedStore] = useState<string>('')
  const [selectedType, setSelectedType] = useState<string>('')
  const [stores, setStores] = useState<{id: string, name: string, code: string}[]>([])
  const [items, setItems] = useState<{id: string, name: string, sku: string}[]>([])
  const [showThresholdDialog, setShowThresholdDialog] = useState(false)
  const [thresholdForm, setThresholdForm] = useState({
    itemId: '',
    storeId: '',
    minLevel: '',
    maxLevel: '',
    reorderPoint: ''
  })

  const fetchAlerts = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (selectedStore) params.append('storeId', selectedStore)
      if (selectedType) params.append('type', selectedType)

      const response = await fetch(`/api/inventory/alerts?${params.toString()}`)
      const data = await response.json()

      if (response.ok) {
        setAlerts(data.alerts)
        setAlertSummary(data.summary)
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('Failed to fetch alerts:', error)
      toast.error('Failed to fetch inventory alerts')
    } finally {
      setLoading(false)
    }
  }, [selectedStore, selectedType])

  useEffect(() => {
    fetchAlerts()
    fetchStores()
    fetchItems()
  }, [fetchAlerts])

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/stores')
      if (response.ok) {
        const data = await response.json()
        setStores(data)
      }
    } catch (error) {
      console.error('Failed to fetch stores:', error)
    }
  }

  const fetchItems = async () => {
    try {
      const response = await fetch('/api/master/items')
      if (response.ok) {
        const data = await response.json()
        setItems(Array.isArray(data) ? data : data.items || [])
      }
    } catch (error) {
      console.error('Failed to fetch items:', error)
    }
  }

  const configureThreshold = async () => {
    try {
      if (!thresholdForm.itemId || !thresholdForm.storeId || !thresholdForm.minLevel) {
        toast.error('Please fill in all required fields')
        return
      }

      const response = await fetch('/api/inventory/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          itemId: thresholdForm.itemId,
          storeId: thresholdForm.storeId,
          minLevel: parseFloat(thresholdForm.minLevel),
          maxLevel: thresholdForm.maxLevel ? parseFloat(thresholdForm.maxLevel) : null,
          reorderPoint: thresholdForm.reorderPoint ? parseFloat(thresholdForm.reorderPoint) : null
        })
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Stock threshold configured successfully')
        setShowThresholdDialog(false)
        setThresholdForm({
          itemId: '',
          storeId: '',
          minLevel: '',
          maxLevel: '',
          reorderPoint: ''
        })
        fetchAlerts() // Refresh alerts
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('Failed to configure threshold:', error)
      toast.error('Failed to configure stock threshold')
    }
  }

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'zero-stock':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      case 'low-stock':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case 'expired':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      case 'expiring-soon':
        return <Clock className="h-4 w-4 text-orange-500" />
      case 'overstock':
        return <TrendingUp className="h-4 w-4 text-blue-500" />
      default:
        return <Package className="h-4 w-4" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'destructive'
      case 'medium':
        return 'default'
      case 'low':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'zero-stock':
        return 'destructive'
      case 'expired':
        return 'destructive'
      case 'low-stock':
        return 'default'
      case 'expiring-soon':
        return 'default'
      case 'overstock':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-lg">Loading inventory alerts...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Inventory Alerts</h1>
          <p className="text-muted-foreground">
            Monitor stock levels, expiry dates, and inventory thresholds
          </p>
        </div>
        <Dialog open={showThresholdDialog} onOpenChange={setShowThresholdDialog}>
          <DialogTrigger asChild>
            <Button>Configure Threshold</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Configure Stock Threshold</DialogTitle>
              <DialogDescription>
                Set minimum and maximum stock levels for alerts
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="item">Item *</Label>
                <Select 
                  value={thresholdForm.itemId} 
                  onValueChange={(value) => setThresholdForm({...thresholdForm, itemId: value})}
                >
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

              <div>
                <Label htmlFor="store">Store *</Label>
                <Select 
                  value={thresholdForm.storeId} 
                  onValueChange={(value) => setThresholdForm({...thresholdForm, storeId: value})}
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

              <div>
                <Label htmlFor="minLevel">Minimum Level *</Label>
                <Input
                  id="minLevel"
                  type="number"
                  value={thresholdForm.minLevel}
                  onChange={(e) => setThresholdForm({...thresholdForm, minLevel: e.target.value})}
                  placeholder="Enter minimum stock level"
                />
              </div>

              <div>
                <Label htmlFor="maxLevel">Maximum Level</Label>
                <Input
                  id="maxLevel"
                  type="number"
                  value={thresholdForm.maxLevel}
                  onChange={(e) => setThresholdForm({...thresholdForm, maxLevel: e.target.value})}
                  placeholder="Enter maximum stock level"
                />
              </div>

              <div>
                <Label htmlFor="reorderPoint">Reorder Point</Label>
                <Input
                  id="reorderPoint"
                  type="number"
                  value={thresholdForm.reorderPoint}
                  onChange={(e) => setThresholdForm({...thresholdForm, reorderPoint: e.target.value})}
                  placeholder="Enter reorder point"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowThresholdDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={configureThreshold}>
                  Configure
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Alert Summary Cards */}
      {alertSummary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Alerts</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{alertSummary.total}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">High Priority</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{alertSummary.byPriority.high}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Zero Stock</CardTitle>
              <Package className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{alertSummary.byType['zero-stock']}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Expired Items</CardTitle>
              <Clock className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{alertSummary.byType.expired}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
              <AlertCircle className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{alertSummary.byType['low-stock']}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="storeFilter">Store</Label>
              <Select value={selectedStore} onValueChange={setSelectedStore}>
                <SelectTrigger>
                  <SelectValue placeholder="All stores" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_STORES">All Stores</SelectItem>
                  {stores.map((store) => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="typeFilter">Alert Type</Label>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger>
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_TYPES">All Types</SelectItem>
                  <SelectItem value="zero-stock">Zero Stock</SelectItem>
                  <SelectItem value="low-stock">Low Stock</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                  <SelectItem value="expiring-soon">Expiring Soon</SelectItem>
                  <SelectItem value="overstock">Overstock</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alerts List */}
      <Card>
        <CardHeader>
          <CardTitle>Active Alerts ({alerts.length})</CardTitle>
          <CardDescription>
            Current inventory alerts requiring attention
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {alerts.length === 0 ? (
              <div className="text-center py-8">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium">No alerts found</p>
                <p className="text-muted-foreground">All inventory levels are within acceptable ranges</p>
              </div>
            ) : (
              alerts.map((alert, index) => (
                <div key={index} className="flex items-start space-x-4 p-4 border rounded-lg">
                  <div className="flex-shrink-0">
                    {getAlertIcon(alert.type)}
                  </div>
                  
                  <div className="flex-grow">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold">{alert.itemName}</h3>
                        <Badge variant="outline">{alert.itemSku}</Badge>
                        <Badge variant={getTypeColor(alert.type)}>
                          {alert.type.replace('-', ' ').toUpperCase()}
                        </Badge>
                        <Badge variant={getPriorityColor(alert.priority)}>
                          {alert.priority.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="text-sm text-muted-foreground mb-2">
                      Store: {alert.storeName} | Current Stock: {alert.currentStock}
                      {alert.threshold !== undefined && ` | Threshold: ${alert.threshold}`}
                      {alert.batchNo && ` | Batch: ${alert.batchNo}`}
                      {alert.daysToExpiry !== undefined && ` | Days to Expiry: ${alert.daysToExpiry}`}
                    </div>
                    
                    <p className="text-sm">{alert.message}</p>
                  </div>
                  
                  <div className="flex-shrink-0 text-xs text-muted-foreground">
                    {new Date(alert.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}