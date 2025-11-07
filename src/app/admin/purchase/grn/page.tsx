"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Eye, Package } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency, formatDate } from "@/lib/utils"

interface GRN {
  id: string
  grnNumber: string
  purchaseOrder: {
    id: string
    poNumber: string
    vendor: {
      name: string
      code: string
    }
    total: number
  }
  receivedDate: string
  receivedBy: string
  notes?: string
  createdAt: string
  items: GRNItem[]
}

interface GRNItem {
  id: string
  item: {
    id: string
    sku: string
    name: string
  }
  orderedQty: number
  receivedQty: number
  unitPrice: number
  batchNo?: string
  expiryDate?: string
}

interface PurchaseOrder {
  id: string
  poNumber: string
  vendor: {
    name: string
    code: string
  }
  status: string
  total: number
  items: POItem[]
}

interface POItem {
  id: string
  item: {
    id: string
    sku: string
    name: string
  }
  quantity: number
  receivedQty: number
  unitPrice: number
}

export default function GRNPage() {
  const [grns, setGRNs] = useState<GRN[]>([])
  const [approvedPOs, setApprovedPOs] = useState<PurchaseOrder[]>([])
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [receivedDate, setReceivedDate] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')
  const [receivedItems, setReceivedItems] = useState<Record<string, { receivedQty: number; batchNo: string; expiryDate: string }>>({})

  useEffect(() => {
    fetchGRNs()
    fetchApprovedPOs()
  }, [])

  const fetchGRNs = async () => {
    try {
      const response = await fetch('/api/admin/purchase/grn')
      if (response.ok) {
        const data = await response.json()
        setGRNs(data.grns)
      } else {
        toast.error('Failed to fetch GRNs')
      }
    } catch {
      toast.error('Error fetching GRNs')
    } finally {
      setLoading(false)
    }
  }

  const fetchApprovedPOs = async () => {
    try {
      const response = await fetch('/api/admin/purchase/orders?status=APPROVED')
      if (response.ok) {
        const data = await response.json()
        setApprovedPOs(data.purchaseOrders || [])
      }
    } catch {
      toast.error('Error fetching approved purchase orders')
    }
  }

  const handleSelectPO = (po: PurchaseOrder) => {
    setSelectedPO(po)
    // Initialize received items with default values
    const initialItems: Record<string, { receivedQty: number; batchNo: string; expiryDate: string }> = {}
    po.items.forEach(item => {
      const remainingQty = item.quantity - item.receivedQty
      initialItems[item.id] = {
        receivedQty: remainingQty,
        batchNo: '',
        expiryDate: ''
      }
    })
    setReceivedItems(initialItems)
  }

  const handleReceivedQtyChange = (itemId: string, value: string) => {
    const qty = parseFloat(value) || 0
    setReceivedItems(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        receivedQty: qty
      }
    }))
  }

  const handleBatchChange = (itemId: string, value: string) => {
    setReceivedItems(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        batchNo: value
      }
    }))
  }

  const handleExpiryChange = (itemId: string, value: string) => {
    setReceivedItems(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        expiryDate: value
      }
    }))
  }

  const handleCreateGRN = async () => {
    if (!selectedPO) return

    try {
      const items = selectedPO.items
        .filter(item => receivedItems[item.id]?.receivedQty > 0)
        .map(item => ({
          itemId: item.item.id,
          orderedQty: item.quantity,
          receivedQty: receivedItems[item.id].receivedQty,
          unitPrice: item.unitPrice,
          batchNo: receivedItems[item.id].batchNo || undefined,
          expiryDate: receivedItems[item.id].expiryDate || undefined
        }))

      if (items.length === 0) {
        toast.error('Please specify received quantities for at least one item')
        return
      }

      const response = await fetch('/api/admin/purchase/grn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purchaseOrderId: selectedPO.id,
          receivedDate,
          notes,
          items
        })
      })

      if (response.ok) {
        const data = await response.json()
        toast.success(`GRN ${data.grnNumber} created successfully`)
        setDialogOpen(false)
        setSelectedPO(null)
        setNotes('')
        setReceivedItems({})
        fetchGRNs()
        fetchApprovedPOs()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to create GRN')
      }
    } catch {
      toast.error('Error creating GRN')
    }
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'APPROVED': return 'default'
      case 'PARTIALLY_RECEIVED': return 'secondary' 
      case 'RECEIVED': return 'outline'
      default: return 'secondary'
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Goods Receipt Notes (GRN)</h1>
          <p className="text-gray-600">Receive goods from approved purchase orders</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create GRN
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Goods Receipt Note</DialogTitle>
            </DialogHeader>
            
            {!selectedPO ? (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Select Purchase Order</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {approvedPOs.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">No approved purchase orders available</p>
                  ) : (
                    approvedPOs.map(po => (
                      <Card 
                        key={po.id} 
                        className="cursor-pointer hover:bg-gray-50 transition-colors"
                        onClick={() => handleSelectPO(po)}
                      >
                        <CardContent className="p-4">
                          <div className="flex justify-between items-center">
                            <div>
                              <div className="font-semibold">{po.poNumber}</div>
                              <div className="text-sm text-gray-600">{po.vendor.name}</div>
                            </div>
                            <div className="text-right">
                              <Badge variant={getStatusBadgeVariant(po.status)}>
                                {po.status}
                              </Badge>
                              <div className="text-sm font-medium">{formatCurrency(po.total)}</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-semibold">PO: {selectedPO.poNumber}</h3>
                    <p className="text-gray-600">Vendor: {selectedPO.vendor.name}</p>
                  </div>
                  <Button variant="outline" onClick={() => setSelectedPO(null)}>
                    Change PO
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="receivedDate">Received Date</Label>
                    <Input
                      id="receivedDate"
                      type="date"
                      value={receivedDate}
                      onChange={(e) => setReceivedDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      placeholder="Additional notes..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-3">Items to Receive</h4>
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item</TableHead>
                          <TableHead>Ordered</TableHead>
                          <TableHead>Already Received</TableHead>
                          <TableHead>Receiving Now</TableHead>
                          <TableHead>Batch No</TableHead>
                          <TableHead>Expiry Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedPO.items.map(item => {
                          const remaining = item.quantity - item.receivedQty
                          return (
                            <TableRow key={item.id}>
                              <TableCell>
                                <div>
                                  <div className="font-medium">{item.item.name}</div>
                                  <div className="text-sm text-gray-500">{item.item.sku}</div>
                                </div>
                              </TableCell>
                              <TableCell>{item.quantity}</TableCell>
                              <TableCell>{item.receivedQty}</TableCell>
                              <TableCell>
                                <Input
                                  type="number"
                                  min="0"
                                  max={remaining}
                                  value={receivedItems[item.id]?.receivedQty || ''}
                                  onChange={(e) => handleReceivedQtyChange(item.id, e.target.value)}
                                  className="w-24"
                                />
                              </TableCell>
                              <TableCell>
                                <Input
                                  placeholder="Batch"
                                  value={receivedItems[item.id]?.batchNo || ''}
                                  onChange={(e) => handleBatchChange(item.id, e.target.value)}
                                  className="w-32"
                                />
                              </TableCell>
                              <TableCell>
                                <Input
                                  type="date"
                                  value={receivedItems[item.id]?.expiryDate || ''}
                                  onChange={(e) => handleExpiryChange(item.id, e.target.value)}
                                  className="w-40"
                                />
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateGRN}>
                    Create GRN
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Goods Receipt Notes
          </CardTitle>
        </CardHeader>
        <CardContent>
          {grns.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No goods receipt notes found. Create one to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>GRN Number</TableHead>
                  <TableHead>PO Number</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Received Date</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {grns.map(grn => (
                  <TableRow key={grn.id}>
                    <TableCell className="font-medium">{grn.grnNumber}</TableCell>
                    <TableCell>{grn.purchaseOrder.poNumber}</TableCell>
                    <TableCell>{grn.purchaseOrder.vendor.name}</TableCell>
                    <TableCell>{formatDate(grn.receivedDate)}</TableCell>
                    <TableCell>{grn.items.length} items</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}