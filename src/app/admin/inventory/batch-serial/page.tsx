"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { Plus, Package, Hash, AlertTriangle, CheckCircle } from 'lucide-react'

interface Item {
  id: string
  sku: string
  name: string
  trackBatch: boolean
  trackSerial: boolean
  hasExpiry: boolean
}

interface Batch {
  id: string
  batchNo: string
  itemId: string
  item: {
    sku: string
    name: string
  }
  manufacturingDate?: string
  expiryDate?: string
  supplierBatchNo?: string
  unitCost: number
  status: string
  serialCount: number
  availableSerials: number
  createdAt: string
  daysToExpiry?: number
}

interface SerialNumber {
  id: string
  serialNo: string
  itemId: string
  item: {
    sku: string
    name: string
  }
  batch?: {
    batchNo: string
  }
  store?: {
    name: string
    code: string
  }
  status: string
  soldDate?: string
  warrantyStartDate?: string
  warrantyEndDate?: string
  warrantyStatus?: string
  createdAt: string
}

export default function BatchSerialPage() {
  const [batches, setBatches] = useState<Batch[]>([])
  const [serials, setSerials] = useState<SerialNumber[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [stores, setStores] = useState<Array<{id: string, name: string, code: string}>>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('batches')
  
  const [batchDialogOpen, setBatchDialogOpen] = useState(false)
  const [serialDialogOpen, setSerialDialogOpen] = useState(false)
  
  const [batchForm, setBatchForm] = useState({
    itemId: '',
    batchNo: '',
    manufacturingDate: '',
    expiryDate: '',
    supplierBatchNo: '',
    unitCost: ''
  })
  
  const [serialForm, setSerialForm] = useState({
    itemId: '',
    batchId: '',
    serialNo: '',
    storeId: '',
    warrantyStartDate: '',
    warrantyEndDate: ''
  })

  useEffect(() => {
    fetchData()
    fetchItems()
    fetchStores()
  }, [])

  const fetchData = async () => {
    try {
      const [batchesRes, serialsRes] = await Promise.all([
        fetch('/api/inventory/batch-serial?type=batches'),
        fetch('/api/inventory/batch-serial?type=serials')
      ])
      
      if (batchesRes.ok) setBatches(await batchesRes.json())
      if (serialsRes.ok) setSerials(await serialsRes.json())
        } catch {
      console.error('Failed to refresh data')
      toast.error('Failed to fetch batch/serial data')
    } finally {
      setLoading(false)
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
    }
  }

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const response = await fetch('/api/inventory/batch-serial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'batch',
          itemId: batchForm.itemId,
          batchData: {
            batchNo: batchForm.batchNo,
            manufacturingDate: batchForm.manufacturingDate || null,
            expiryDate: batchForm.expiryDate || null,
            supplierBatchNo: batchForm.supplierBatchNo || null,
            unitCost: parseFloat(batchForm.unitCost)
          }
        })
      })

      if (response.ok) {
        toast.success('Batch created successfully')
        setBatchDialogOpen(false)
        resetBatchForm()
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to create batch')
      }
    } catch {
      toast.error('Failed to create batch')
    }
  }

  const handleCreateSerial = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const response = await fetch('/api/inventory/batch-serial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'serial',
          itemId: serialForm.itemId,
          serialData: {
            serialNo: serialForm.serialNo,
            batchId: serialForm.batchId || null,
            storeId: serialForm.storeId || null,
            warrantyStartDate: serialForm.warrantyStartDate || null,
            warrantyEndDate: serialForm.warrantyEndDate || null
          }
        })
      })

      if (response.ok) {
        toast.success('Serial number created successfully')
        setSerialDialogOpen(false)
        resetSerialForm()
        fetchData()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to create serial number')
      }
    } catch {
      toast.error('Failed to create serial number')
    }
  }

  const resetBatchForm = () => {
    setBatchForm({
      itemId: '',
      batchNo: '',
      manufacturingDate: '',
      expiryDate: '',
      supplierBatchNo: '',
      unitCost: ''
    })
  }

  const resetSerialForm = () => {
    setSerialForm({
      itemId: '',
      batchId: '',
      serialNo: '',
      storeId: '',
      warrantyStartDate: '',
      warrantyEndDate: ''
    })
  }

  const getBatchStatusBadge = (batch: Batch) => {
    if (batch.status === 'EXPIRED' || (batch.daysToExpiry !== null && batch.daysToExpiry !== undefined && batch.daysToExpiry <= 0)) {
      return <Badge variant="destructive">Expired</Badge>
    }
    if (batch.daysToExpiry !== null && batch.daysToExpiry !== undefined && batch.daysToExpiry <= 30) {
      return <Badge variant="secondary">Expiring Soon</Badge>
    }
    return <Badge variant="default">Active</Badge>
  }

  const getSerialStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline', label: string }> = {
      AVAILABLE: { variant: 'default', label: 'Available' },
      RESERVED: { variant: 'secondary', label: 'Reserved' },
      SOLD: { variant: 'destructive', label: 'Sold' },
      RETURNED: { variant: 'outline', label: 'Returned' },
      DEFECTIVE: { variant: 'destructive', label: 'Defective' },
      SERVICING: { variant: 'secondary', label: 'Servicing' }
    }
    
    const config = statusMap[status] || { variant: 'outline', label: status }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  // const trackingEnabledItems = items.filter(item => item.trackBatch || item.trackSerial)
  const batchEnabledItems = items.filter(item => item.trackBatch)
  const serialEnabledItems = items.filter(item => item.trackSerial)

  if (loading) {
    return <div className="p-6">Loading...</div>
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Batch & Serial Management</h1>
          <p className="text-gray-600 mt-1">Track batches, serial numbers, and expiry dates</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="batches" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Batches ({batches.length})
          </TabsTrigger>
          <TabsTrigger value="serials" className="flex items-center gap-2">
            <Hash className="h-4 w-4" />
            Serial Numbers ({serials.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="batches">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Batch Numbers</CardTitle>
                  <CardDescription>Manage product batches and expiry dates</CardDescription>
                </div>
                <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={resetBatchForm}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Batch
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Batch</DialogTitle>
                      <DialogDescription>
                        Add a new batch number for inventory tracking
                      </DialogDescription>
                    </DialogHeader>
                    
                    <form onSubmit={handleCreateBatch} className="space-y-4">
                      <div>
                        <Label htmlFor="itemId">Item *</Label>
                        <Select value={batchForm.itemId} onValueChange={(value) => setBatchForm({...batchForm, itemId: value})}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select batch-enabled item" />
                          </SelectTrigger>
                          <SelectContent>
                            {batchEnabledItems.map((item) => (
                              <SelectItem key={item.id} value={item.id}>
                                {item.name} ({item.sku})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="batchNo">Batch Number *</Label>
                        <Input
                          id="batchNo"
                          value={batchForm.batchNo}
                          onChange={(e) => setBatchForm({...batchForm, batchNo: e.target.value})}
                          required
                          placeholder="Enter batch number"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="manufacturingDate">Manufacturing Date</Label>
                          <Input
                            id="manufacturingDate"
                            type="date"
                            value={batchForm.manufacturingDate}
                            onChange={(e) => setBatchForm({...batchForm, manufacturingDate: e.target.value})}
                          />
                        </div>
                        <div>
                          <Label htmlFor="expiryDate">Expiry Date</Label>
                          <Input
                            id="expiryDate"
                            type="date"
                            value={batchForm.expiryDate}
                            onChange={(e) => setBatchForm({...batchForm, expiryDate: e.target.value})}
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="supplierBatchNo">Supplier Batch Number</Label>
                        <Input
                          id="supplierBatchNo"
                          value={batchForm.supplierBatchNo}
                          onChange={(e) => setBatchForm({...batchForm, supplierBatchNo: e.target.value})}
                          placeholder="Supplier's batch reference"
                        />
                      </div>

                      <div>
                        <Label htmlFor="unitCost">Unit Cost *</Label>
                        <Input
                          id="unitCost"
                          type="number"
                          step="0.01"
                          value={batchForm.unitCost}
                          onChange={(e) => setBatchForm({...batchForm, unitCost: e.target.value})}
                          required
                          placeholder="Cost per unit"
                        />
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setBatchDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit">Create Batch</Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Batch No.</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Manufacturing</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Unit Cost</TableHead>
                    <TableHead>Serials</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batches.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                        No batches found
                      </TableCell>
                    </TableRow>
                  ) : (
                    batches.map((batch) => (
                      <TableRow key={batch.id}>
                        <TableCell className="font-mono font-medium">{batch.batchNo}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{batch.item.name}</p>
                            <p className="text-sm text-gray-500">{batch.item.sku}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {batch.manufacturingDate ? 
                            new Date(batch.manufacturingDate).toLocaleDateString() : '-'
                          }
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {batch.expiryDate ? (
                              <>
                                <span>{new Date(batch.expiryDate).toLocaleDateString()}</span>
                                {batch.daysToExpiry !== null && batch.daysToExpiry !== undefined && (
                                  <span className="text-xs text-gray-500">
                                    ({batch.daysToExpiry > 0 ? `${batch.daysToExpiry}d left` : 'Expired'})
                                  </span>
                                )}
                              </>
                            ) : '-'}
                          </div>
                        </TableCell>
                        <TableCell>₹{batch.unitCost.toLocaleString()}</TableCell>
                        <TableCell>
                          {batch.serialCount > 0 ? (
                            <span>{batch.availableSerials}/{batch.serialCount}</span>
                          ) : '-'}
                        </TableCell>
                        <TableCell>{getBatchStatusBadge(batch)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="serials">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Serial Numbers</CardTitle>
                  <CardDescription>Track individual product serial numbers</CardDescription>
                </div>
                <Dialog open={serialDialogOpen} onOpenChange={setSerialDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={resetSerialForm}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Serial
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Serial Number</DialogTitle>
                      <DialogDescription>
                        Add a new serial number for item tracking
                      </DialogDescription>
                    </DialogHeader>
                    
                    <form onSubmit={handleCreateSerial} className="space-y-4">
                      <div>
                        <Label htmlFor="serialItemId">Item *</Label>
                        <Select value={serialForm.itemId} onValueChange={(value) => setSerialForm({...serialForm, itemId: value})}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select serial-enabled item" />
                          </SelectTrigger>
                          <SelectContent>
                            {serialEnabledItems.map((item) => (
                              <SelectItem key={item.id} value={item.id}>
                                {item.name} ({item.sku})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="serialNo">Serial Number *</Label>
                        <Input
                          id="serialNo"
                          value={serialForm.serialNo}
                          onChange={(e) => setSerialForm({...serialForm, serialNo: e.target.value})}
                          required
                          placeholder="Enter serial number"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="batchId">Batch (Optional)</Label>
                          <Select value={serialForm.batchId} onValueChange={(value) => setSerialForm({...serialForm, batchId: value})}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select batch" />
                            </SelectTrigger>
                            <SelectContent>
                              {batches
                                .filter(b => !serialForm.itemId || b.itemId === serialForm.itemId)
                                .map((batch) => (
                                <SelectItem key={batch.id} value={batch.id}>
                                  {batch.batchNo}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div>
                          <Label htmlFor="storeId">Current Store</Label>
                          <Select value={serialForm.storeId} onValueChange={(value) => setSerialForm({...serialForm, storeId: value})}>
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
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="warrantyStart">Warranty Start</Label>
                          <Input
                            id="warrantyStart"
                            type="date"
                            value={serialForm.warrantyStartDate}
                            onChange={(e) => setSerialForm({...serialForm, warrantyStartDate: e.target.value})}
                          />
                        </div>
                        <div>
                          <Label htmlFor="warrantyEnd">Warranty End</Label>
                          <Input
                            id="warrantyEnd"
                            type="date"
                            value={serialForm.warrantyEndDate}
                            onChange={(e) => setSerialForm({...serialForm, warrantyEndDate: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setSerialDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit">Create Serial</Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Serial No.</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead>Store</TableHead>
                    <TableHead>Warranty</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {serials.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                        No serial numbers found
                      </TableCell>
                    </TableRow>
                  ) : (
                    serials.map((serial) => (
                      <TableRow key={serial.id}>
                        <TableCell className="font-mono font-medium">{serial.serialNo}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{serial.item.name}</p>
                            <p className="text-sm text-gray-500">{serial.item.sku}</p>
                          </div>
                        </TableCell>
                        <TableCell>{serial.batch?.batchNo || '-'}</TableCell>
                        <TableCell>{serial.store?.name || '-'}</TableCell>
                        <TableCell>
                          {serial.warrantyEndDate ? (
                            <div className="flex items-center gap-1">
                              {serial.warrantyStatus === 'Active' ? (
                                <CheckCircle className="h-3 w-3 text-green-500" />
                              ) : (
                                <AlertTriangle className="h-3 w-3 text-red-500" />
                              )}
                              <span className="text-xs">{serial.warrantyStatus}</span>
                            </div>
                          ) : '-'}
                        </TableCell>
                        <TableCell>{getSerialStatusBadge(serial.status)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}