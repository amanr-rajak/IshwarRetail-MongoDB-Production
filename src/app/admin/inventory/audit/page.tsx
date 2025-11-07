'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { AlertTriangle, CheckCircle, Clock, FileText, Package, Plus, Search } from 'lucide-react'
import { toast } from 'sonner'

interface PhysicalAudit {
  id: string
  auditNumber: string
  auditType: 'FULL' | 'CYCLE' | 'SPOT' | 'PARTIAL'
  status: 'DRAFT' | 'IN_PROGRESS' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  description?: string
  store: {
    id: string
    name: string
    code: string
  }
  createdByUser: {
    name: string
    email: string
  }
  approvedByUser?: {
    name: string
    email: string
  }
  createdAt: string
  approvedAt?: string
  counts: StockCount[]
}

interface StockCount {
  id: string
  itemId: string
  batchId?: string
  systemQuantity: number
  countedQuantity?: number
  variance?: number
  varianceValue?: number
  unitCost: number
  notes?: string
  item: {
    name: string
    sku: string
    sellingPrice: number
  }
  batch?: {
    batchNo: string
    expiryDate?: string
  }
}

export default function PhysicalAuditPage() {
  const [audits, setAudits] = useState<PhysicalAudit[]>([])
  const [selectedAudit, setSelectedAudit] = useState<PhysicalAudit | null>(null)
  const [counts, setCounts] = useState<StockCount[]>([])
  const [loading, setLoading] = useState(true)
  const [stores, setStores] = useState<{id: string, name: string, code: string}[]>([])
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  const [createForm, setCreateForm] = useState({
    storeId: '',
    auditType: 'CYCLE' as 'FULL' | 'CYCLE' | 'SPOT' | 'PARTIAL',
    description: '',
    itemIds: [] as string[]
  })

  useEffect(() => {
    fetchAudits()
    fetchStores()
  }, [])

  const fetchAudits = async () => {
    try {
      const response = await fetch('/api/inventory/audit')
      if (response.ok) {
        const data = await response.json()
        setAudits(data)
      } else {
        throw new Error('Failed to fetch audits')
      }
    } catch (error) {
      console.error('Failed to fetch audits:', error)
      toast.error('Failed to fetch audits')
    } finally {
      setLoading(false)
    }
  }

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



  const fetchAuditDetails = async (auditId: string) => {
    try {
      const response = await fetch(`/api/inventory/audit?auditId=${auditId}`)
      if (response.ok) {
        const data = await response.json()
        setSelectedAudit(data)
        setCounts(data.counts || [])
      } else {
        throw new Error('Failed to fetch audit details')
      }
    } catch (error) {
      console.error('Failed to fetch audit details:', error)
      toast.error('Failed to fetch audit details')
    }
  }

  const createAudit = async () => {
    try {
      if (!createForm.storeId || !createForm.auditType) {
        toast.error('Please fill in all required fields')
        return
      }

      const response = await fetch('/api/inventory/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(createForm)
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Physical audit created successfully')
        setShowCreateDialog(false)
        setCreateForm({
          storeId: '',
          auditType: 'CYCLE',
          description: '',
          itemIds: []
        })
        fetchAudits()
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('Failed to create audit:', error)
      toast.error('Failed to create audit')
    }
  }

  const submitCounts = async () => {
    if (!selectedAudit) return

    try {
      const response = await fetch('/api/inventory/audit', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          auditId: selectedAudit.id,
          action: 'submit_counts',
          counts: counts
        })
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Counts submitted for review')
        fetchAudits()
        fetchAuditDetails(selectedAudit.id)
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('Failed to submit counts:', error)
      toast.error('Failed to submit counts')
    }
  }

  const approveAudit = async () => {
    if (!selectedAudit) return

    try {
      const response = await fetch('/api/inventory/audit', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          auditId: selectedAudit.id,
          action: 'approve'
        })
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Audit approved and adjustments applied')
        fetchAudits()
        fetchAuditDetails(selectedAudit.id)
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('Failed to approve audit:', error)
      toast.error('Failed to approve audit')
    }
  }

  const updateCount = (countId: string, field: string, value: string) => {
    setCounts(prev => prev.map(count => {
      if (count.id === countId) {
        const updated = { ...count, [field]: value }
        
        // Calculate variance when counted quantity changes
        if (field === 'countedQuantity') {
          const countedQty = parseFloat(value) || 0
          updated.variance = countedQty - (updated.systemQuantity || 0)
          updated.varianceValue = updated.variance * (updated.unitCost || 0)
        }
        
        return updated
      }
      return count
    }))
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'secondary'
      case 'IN_PROGRESS':
        return 'default'
      case 'IN_REVIEW':
        return 'default'
      case 'APPROVED':
        return 'default'
      case 'REJECTED':
        return 'destructive'
      case 'CANCELLED':
        return 'outline'
      default:
        return 'secondary'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'IN_REVIEW':
        return <Clock className="h-4 w-4 text-blue-500" />
      case 'REJECTED':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-lg">Loading physical audits...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Physical Stock Audit</h1>
          <p className="text-muted-foreground">
            Conduct physical stock counts and reconcile with system inventory
          </p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Audit
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Physical Audit</DialogTitle>
              <DialogDescription>
                Start a new physical stock count for your store
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="store">Store *</Label>
                <Select 
                  value={createForm.storeId} 
                  onValueChange={(value) => setCreateForm({...createForm, storeId: value})}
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
                <Label htmlFor="auditType">Audit Type *</Label>
                <Select 
                  value={createForm.auditType} 
                  onValueChange={(value: 'FULL' | 'CYCLE' | 'SPOT' | 'PARTIAL') => setCreateForm({...createForm, auditType: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FULL">Full Audit (All Items)</SelectItem>
                    <SelectItem value="CYCLE">Cycle Count (Sample)</SelectItem>
                    <SelectItem value="SPOT">Spot Check (Specific Items)</SelectItem>
                    <SelectItem value="PARTIAL">Partial Audit</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
                  placeholder="Enter audit description..."
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={createAudit}>
                  Create Audit
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Audits List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Recent Audits</CardTitle>
              <CardDescription>
                Physical stock audits and their status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {audits.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-lg font-medium">No audits found</p>
                    <p className="text-muted-foreground">Create your first physical audit</p>
                  </div>
                ) : (
                  audits.map((audit) => (
                    <div 
                      key={audit.id} 
                      className={`p-4 border rounded-lg cursor-pointer hover:bg-muted/50 ${
                        selectedAudit?.id === audit.id ? 'border-primary bg-muted/30' : ''
                      }`}
                      onClick={() => fetchAuditDetails(audit.id)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(audit.status)}
                          <span className="font-medium">{audit.auditNumber}</span>
                        </div>
                        <Badge variant={getStatusColor(audit.status)}>
                          {audit.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      
                      <div className="text-sm text-muted-foreground">
                        <p>Store: {audit.store.name}</p>
                        <p>Type: {audit.auditType}</p>
                        <p>Items: {audit.counts.length}</p>
                        <p>Created: {new Date(audit.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Audit Details */}
        <div className="lg:col-span-2">
          {selectedAudit ? (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center space-x-2">
                        {getStatusIcon(selectedAudit.status)}
                        <span>{selectedAudit.auditNumber}</span>
                        <Badge variant={getStatusColor(selectedAudit.status)}>
                          {selectedAudit.status.replace('_', ' ')}
                        </Badge>
                      </CardTitle>
                      <CardDescription>
                        {selectedAudit.description || `${selectedAudit.auditType} audit for ${selectedAudit.store.name}`}
                      </CardDescription>
                    </div>
                    <div className="flex space-x-2">
                      {selectedAudit.status === 'DRAFT' && (
                        <Button onClick={submitCounts}>
                          Submit for Review
                        </Button>
                      )}
                      {selectedAudit.status === 'IN_REVIEW' && (
                        <Button onClick={approveAudit}>
                          Approve & Apply
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div>
                      <p className="text-sm text-muted-foreground">Store</p>
                      <p className="font-medium">{selectedAudit.store.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Type</p>
                      <p className="font-medium">{selectedAudit.auditType}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Created By</p>
                      <p className="font-medium">{selectedAudit.createdByUser.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Created</p>
                      <p className="font-medium">{new Date(selectedAudit.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>

                  {/* Count Summary */}
                  {counts.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold mb-4">Count Summary</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-4 bg-muted rounded-lg">
                          <p className="text-2xl font-bold">{counts.length}</p>
                          <p className="text-sm text-muted-foreground">Total Items</p>
                        </div>
                        <div className="text-center p-4 bg-muted rounded-lg">
                          <p className="text-2xl font-bold text-green-600">
                            {counts.filter(c => c.countedQuantity !== null && c.variance === 0).length}
                          </p>
                          <p className="text-sm text-muted-foreground">Accurate</p>
                        </div>
                        <div className="text-center p-4 bg-muted rounded-lg">
                          <p className="text-2xl font-bold text-yellow-600">
                            {counts.filter(c => c.countedQuantity !== null && c.variance !== 0).length}
                          </p>
                          <p className="text-sm text-muted-foreground">Variances</p>
                        </div>
                        <div className="text-center p-4 bg-muted rounded-lg">
                          <p className="text-2xl font-bold text-gray-600">
                            {counts.filter(c => c.countedQuantity === null).length}
                          </p>
                          <p className="text-sm text-muted-foreground">Pending</p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Stock Counts Table */}
              {counts.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Stock Counts</CardTitle>
                    <CardDescription>
                      Enter physical count quantities for each item
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left p-2">Item</th>
                            <th className="text-left p-2">Batch</th>
                            <th className="text-right p-2">System Qty</th>
                            <th className="text-right p-2">Counted Qty</th>
                            <th className="text-right p-2">Variance</th>
                            <th className="text-right p-2">Value Impact</th>
                            <th className="text-left p-2">Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {counts.map((count) => (
                            <tr key={count.id} className="border-b hover:bg-muted/50">
                              <td className="p-2">
                                <div>
                                  <p className="font-medium">{count.item.name}</p>
                                  <p className="text-sm text-muted-foreground">{count.item.sku}</p>
                                </div>
                              </td>
                              <td className="p-2">
                                {count.batch ? (
                                  <div>
                                    <p className="font-medium">{count.batch.batchNo}</p>
                                    {count.batch.expiryDate && (
                                      <p className="text-sm text-muted-foreground">
                                        Exp: {new Date(count.batch.expiryDate).toLocaleDateString()}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground">-</span>
                                )}
                              </td>
                              <td className="p-2 text-right">{count.systemQuantity}</td>
                              <td className="p-2">
                                {selectedAudit.status === 'DRAFT' ? (
                                  <Input
                                    type="number"
                                    step="0.001"
                                    value={count.countedQuantity || ''}
                                    onChange={(e) => updateCount(count.id, 'countedQuantity', e.target.value)}
                                    className="w-20 text-right"
                                    placeholder="0"
                                  />
                                ) : (
                                  <span className="text-right">{count.countedQuantity || '-'}</span>
                                )}
                              </td>
                              <td className={`p-2 text-right ${
                                count.variance && count.variance !== 0 
                                  ? count.variance > 0 ? 'text-green-600' : 'text-red-600'
                                  : ''
                              }`}>
                                {count.variance !== null && count.variance !== undefined 
                                  ? `${count.variance > 0 ? '+' : ''}${count.variance}` 
                                  : '-'}
                              </td>
                              <td className={`p-2 text-right ${
                                count.varianceValue && count.varianceValue !== 0 
                                  ? count.varianceValue > 0 ? 'text-green-600' : 'text-red-600'
                                  : ''
                              }`}>
                                {count.varianceValue !== null && count.varianceValue !== undefined 
                                  ? `₹${count.varianceValue.toFixed(2)}` 
                                  : '-'}
                              </td>
                              <td className="p-2">
                                {selectedAudit.status === 'DRAFT' ? (
                                  <Input
                                    value={count.notes || ''}
                                    onChange={(e) => updateCount(count.id, 'notes', e.target.value)}
                                    placeholder="Add notes..."
                                    className="w-32"
                                  />
                                ) : (
                                  <span className="text-sm">{count.notes || '-'}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center min-h-96">
                <div className="text-center">
                  <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium">Select an audit</p>
                  <p className="text-muted-foreground">Choose an audit from the list to view details</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}