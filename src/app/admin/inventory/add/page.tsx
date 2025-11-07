"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "sonner"
import { Plus, Trash2, Package, Save, ArrowLeft } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

interface Item {
  id: string
  sku: string
  name: string
  sellingPrice: number
  costPrice: number
  barcode?: string
}

interface Store {
  id: string
  code: string
  name: string
}

interface InventoryLineItem {
  tempId: string
  itemId: string
  item?: Item
  storeId: string
  quantity: number
  unitCost: number
  batchNo?: string
  expiryDate?: string
  binLocation?: string
}

export default function AddInventoryPage() {
  const router = useRouter()
  const [items, setItems] = useState<Item[]>([])
  const [stores, setStores] = useState<Store[]>([])
  const [loading, setLoading] = useState(false)
  const [notes, setNotes] = useState("")
  
  const [inventoryItems, setInventoryItems] = useState<InventoryLineItem[]>([
    {
      tempId: `temp-${Date.now()}`,
      itemId: "",
      storeId: "",
      quantity: 0,
      unitCost: 0
    }
  ])

  useEffect(() => {
    fetchItems()
    fetchStores()
  }, [])

  const fetchItems = async () => {
    try {
      const response = await fetch('/api/master/items?active=true')
      if (response.ok) {
        const data = await response.json()
        setItems(Array.isArray(data) ? data : data.items || [])
      }
    } catch (error) {
      console.error('Failed to fetch items:', error)
      toast.error('Failed to load items')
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
      console.error('Failed to fetch stores:', error)
      toast.error('Failed to load stores')
    }
  }

  const addNewLine = () => {
    setInventoryItems([
      ...inventoryItems,
      {
        tempId: `temp-${Date.now()}`,
        itemId: "",
        storeId: "",
        quantity: 0,
        unitCost: 0
      }
    ])
  }

  const removeLine = (tempId: string) => {
    if (inventoryItems.length === 1) {
      toast.error('At least one item is required')
      return
    }
    setInventoryItems(inventoryItems.filter(item => item.tempId !== tempId))
  }

  const updateLine = (tempId: string, field: keyof InventoryLineItem, value: string | number) => {
    setInventoryItems(inventoryItems.map(item => {
      if (item.tempId === tempId) {
        const updated = { ...item, [field]: value }
        
        // If item is selected, populate cost from item data
        if (field === 'itemId' && value) {
          const selectedItem = items.find(i => i.id === value)
          if (selectedItem) {
            updated.item = selectedItem
            updated.unitCost = Number(selectedItem.costPrice || 0)
          }
        }
        
        return updated
      }
      return item
    }))
  }

  const validateForm = (): boolean => {
    for (const item of inventoryItems) {
      if (!item.itemId) {
        toast.error('Please select an item for all lines')
        return false
      }
      if (!item.storeId) {
        toast.error('Please select a store for all lines')
        return false
      }
      if (item.quantity <= 0) {
        toast.error('Quantity must be greater than 0')
        return false
      }
      if (item.unitCost < 0) {
        toast.error('Unit cost cannot be negative')
        return false
      }
    }
    return true
  }

  const handleSubmit = async () => {
    if (!validateForm()) return

    setLoading(true)
    try {
      const payload = {
        items: inventoryItems.map(item => ({
          itemId: item.itemId,
          storeId: item.storeId,
          quantity: item.quantity,
          unitCost: item.unitCost,
          batchNo: item.batchNo,
          expiryDate: item.expiryDate,
          binLocation: item.binLocation
        })),
        notes
      }

      const response = await fetch('/api/admin/inventory/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        const result = await response.json()
        toast.success(result.message || 'Inventory added successfully')
        router.push('/admin/inventory')
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to add inventory')
      }
    } catch (error) {
      console.error('Submit error:', error)
      toast.error('Failed to add inventory')
    } finally {
      setLoading(false)
    }
  }

  const calculateTotal = () => {
    return inventoryItems.reduce((sum, item) => sum + (item.quantity * item.unitCost), 0)
  }

  const getItemDetails = (itemId: string) => {
    return items.find(i => i.id === itemId)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Add Initial Inventory</h1>
            <p className="text-gray-600">Add opening stock for items</p>
          </div>
        </div>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            onClick={() => router.back()}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
          >
            <Save className="h-4 w-4 mr-2" />
            {loading ? 'Saving...' : 'Save Inventory'}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Package className="h-5 w-5 mr-2" />
            Inventory Items
          </CardTitle>
          <CardDescription>
            Add items and their initial stock quantities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Table */}
            <div className="border rounded-lg overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[250px]">Item *</TableHead>
                    <TableHead className="w-[200px]">Store *</TableHead>
                    <TableHead className="w-[100px]">Quantity *</TableHead>
                    <TableHead className="w-[120px]">Unit Cost *</TableHead>
                    <TableHead className="w-[120px]">Batch No</TableHead>
                    <TableHead className="w-[150px]">Expiry Date</TableHead>
                    <TableHead className="w-[120px]">Bin Location</TableHead>
                    <TableHead className="w-[120px]">Total</TableHead>
                    <TableHead className="w-[80px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryItems.map((item) => {
                    const itemDetails = getItemDetails(item.itemId)
                    const lineTotal = item.quantity * item.unitCost
                    
                    return (
                      <TableRow key={item.tempId}>
                        <TableCell>
                          <Select
                            value={item.itemId}
                            onValueChange={(value) => updateLine(item.tempId, 'itemId', value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select item" />
                            </SelectTrigger>
                            <SelectContent>
                              {items.map((i) => (
                                <SelectItem key={i.id} value={i.id}>
                                  {i.sku} - {i.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {itemDetails && (
                            <div className="text-xs text-gray-500 mt-1">
                              Price: {formatCurrency(itemDetails.sellingPrice)}
                            </div>
                          )}
                        </TableCell>
                        
                        <TableCell>
                          <Select
                            value={item.storeId}
                            onValueChange={(value) => updateLine(item.tempId, 'storeId', value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select store" />
                            </SelectTrigger>
                            <SelectContent>
                              {stores.map((store) => (
                                <SelectItem key={store.id} value={store.id}>
                                  {store.code} - {store.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>

                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="1"
                            value={item.quantity || ''}
                            onChange={(e) => updateLine(item.tempId, 'quantity', parseFloat(e.target.value) || 0)}
                            placeholder="0"
                          />
                        </TableCell>

                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitCost || ''}
                            onChange={(e) => updateLine(item.tempId, 'unitCost', parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                          />
                        </TableCell>

                        <TableCell>
                          <Input
                            type="text"
                            value={item.batchNo || ''}
                            onChange={(e) => updateLine(item.tempId, 'batchNo', e.target.value)}
                            placeholder="Optional"
                          />
                        </TableCell>

                        <TableCell>
                          <Input
                            type="date"
                            value={item.expiryDate || ''}
                            onChange={(e) => updateLine(item.tempId, 'expiryDate', e.target.value)}
                          />
                        </TableCell>

                        <TableCell>
                          <Input
                            type="text"
                            value={item.binLocation || ''}
                            onChange={(e) => updateLine(item.tempId, 'binLocation', e.target.value)}
                            placeholder="A1-B2"
                          />
                        </TableCell>

                        <TableCell className="font-medium">
                          {formatCurrency(lineTotal)}
                        </TableCell>

                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeLine(item.tempId)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Add Line Button */}
            <Button
              variant="outline"
              onClick={addNewLine}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Another Item
            </Button>

            {/* Total */}
            <div className="flex justify-end p-4 bg-gray-50 rounded-lg">
              <div className="text-right">
                <div className="text-sm text-gray-600">Total Inventory Value</div>
                <div className="text-2xl font-bold">{formatCurrency(calculateTotal())}</div>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional notes about this inventory entry..."
                rows={3}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
