"use client"

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Trash2, Plus, Save, Eye, EyeOff, FileText } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'

interface Vendor {
  id: string
  code: string
  name: string
}

interface Store {
  id: string
  code: string
  name: string
}

interface Brand {
  id: string
  name: string
}

interface InvoiceItem {
  id: string
  itemId: string
  itemName: string
  barcode: string
  hsn: string
  mrp: number
  rate: number
  quantity: number
  warehouseId: string
  brandId: string
  brandName: string
  discount1: number
  discount1Type: 'percent' | 'flat'
  discount2: number
  discount2Type: 'percent' | 'flat'
  discount3: number
  discount3Type: 'percent' | 'flat'
  discount4: number
  discount4Type: 'percent' | 'flat'
  taxPercent: number
  taxAmount: number
  total: number
  discountAmount: number
  selected: boolean
}

interface ColumnVisibility {
  barcode: boolean
  hsn: boolean
  warehouse: boolean
  brand: boolean
  mrp: boolean
  discount1: boolean
  discount2: boolean
  discount3: boolean
  discount4: boolean
  taxPercent: boolean
  taxAmount: boolean
}

export default function PurchaseInvoicePage() {
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [stores, setStores] = useState<Store[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [selectedVendor, setSelectedVendor] = useState('')
  const [defaultWarehouse, setDefaultWarehouse] = useState('')
  const [vendorInvoiceNo, setVendorInvoiceNo] = useState('')
  const [myInvoiceNo, setMyInvoiceNo] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0])
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0])
  const [searchQuery, setSearchQuery] = useState('')
  const [items, setItems] = useState<InvoiceItem[]>([])
  const [saving, setSaving] = useState(false)
  const [bulkDiscount, setBulkDiscount] = useState(0)
  const [bulkDiscountType, setBulkDiscountType] = useState<'percent' | 'flat'>('percent')
  const [bulkDiscountLevel, setBulkDiscountLevel] = useState<1 | 2 | 3 | 4>(1)
  const [distributionMode, setDistributionMode] = useState<'same' | 'proportional'>('same')
  const [showBreakup, setShowBreakup] = useState(false)
  const [selectAll, setSelectAll] = useState(false)
  
  // Bulk addition states
  const [showBulkAdd, setShowBulkAdd] = useState(false)
  const [bulkItemIds, setBulkItemIds] = useState('')

  // Column visibility
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibility>({
    barcode: true,
    hsn: true,
    warehouse: true,
    brand: true,
    mrp: true,
    discount1: true,
    discount2: true,
    discount3: true,
    discount4: true,
    taxPercent: true,
    taxAmount: true
  })
  const [showColumnSettings, setShowColumnSettings] = useState(false)

  // Fetch vendors and stores on mount
  useEffect(() => {
    fetchVendors()
    fetchStores()
    fetchBrands()
    generateMyInvoiceNo()
  }, [])

  const fetchVendors = async () => {
    try {
      const response = await fetch('/api/master/vendors?simple=true')
      const data = await response.json()
      setVendors(data)
    } catch (error) {
      console.error('Error fetching vendors:', error)
    }
  }

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/master/stores?simple=true')
      const data = await response.json()
      setStores(data)
      if (data.length > 0) {
        setDefaultWarehouse(data[0].id)
      }
    } catch (error) {
      console.error('Error fetching stores:', error)
    }
  }

  const fetchBrands = async () => {
    try {
      const response = await fetch('/api/master/brands?simple=true')
      const data = await response.json()
      setBrands(data)
    } catch (error) {
      console.error('Error fetching brands:', error)
    }
  }

  const generateMyInvoiceNo = () => {
    const timestamp = Date.now().toString().slice(-6)
    setMyInvoiceNo(`PI${timestamp}`)
  }

  const handleScan = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      e.preventDefault()
      await searchAndAddItem(searchQuery.trim())
      setSearchQuery('')
    }
  }

  const searchAndAddItem = async (query: string) => {
    try {
      const response = await fetch(`/api/master/items/search?q=${encodeURIComponent(query)}`)
      const data = await response.json()
      
      // Check if response indicates error (404 or other)
      if (!response.ok || data.error) {
        alert(`Item not found: ${query}`)
        return
      }
      
      if (data && data.id) {
        // Check if item already exists in the list
        const existingItem = items.find(item => item.itemId === data.id)
        if (existingItem) {
          // Increase quantity of existing item
          setItems(items.map(item => 
            item.itemId === data.id 
              ? calculateItemTotal({ ...item, quantity: item.quantity + 1 })
              : item
          ))
          return
        }

        const newItem: InvoiceItem = {
          id: Math.random().toString(36).substr(2, 9),
          itemId: data.id,
          itemName: data.name,
          barcode: data.barcode || data.sku || '',
          hsn: data.hsn || '',
          mrp: Number(data.mrp) || 0,
          rate: Number(data.costPrice) || 0,
          quantity: 1,
          warehouseId: stores[0]?.id || '',
          brandId: data.brandId || '',
          brandName: data.brand?.name || '',
          discount1: 0,
          discount1Type: 'percent',
          discount2: 0,
          discount2Type: 'percent',
          discount3: 0,
          discount3Type: 'percent',
          discount4: 0,
          discount4Type: 'percent',
          taxPercent: 18,
          taxAmount: 0,
          total: 0,
          discountAmount: 0,
          selected: false
        }
        
        const calculated = calculateItemTotal(newItem)
        setItems([...items, calculated])
      } else {
        alert(`Item not found: ${query}`)
      }
    } catch (error) {
      console.error('Error searching item:', error)
      alert(`Error searching for item: ${query}`)
    }
  }

  const calculateItemTotal = (item: InvoiceItem): InvoiceItem => {
    let amount = item.rate * item.quantity
    const originalAmount = amount
    
    // Apply discount 1
    if (item.discount1 > 0) {
      if (item.discount1Type === 'percent') {
        amount = amount - (amount * item.discount1 / 100)
      } else {
        amount = amount - item.discount1
      }
    }
    
    // Apply discount 2
    if (item.discount2 > 0) {
      if (item.discount2Type === 'percent') {
        amount = amount - (amount * item.discount2 / 100)
      } else {
        amount = amount - item.discount2
      }
    }
    
    // Apply discount 3
    if (item.discount3 > 0) {
      if (item.discount3Type === 'percent') {
        amount = amount - (amount * item.discount3 / 100)
      } else {
        amount = amount - item.discount3
      }
    }
    
    // Apply discount 4
    if (item.discount4 > 0) {
      if (item.discount4Type === 'percent') {
        amount = amount - (amount * item.discount4 / 100)
      } else {
        amount = amount - item.discount4
      }
    }
    
    const discountAmount = originalAmount - amount
    
    // Calculate tax
    const taxAmount = amount * item.taxPercent / 100
    const total = amount + taxAmount
    
    return {
      ...item,
      taxAmount,
      total,
      discountAmount
    }
  }

  const updateItem = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value }
        return calculateItemTotal(updated)
      }
      return item
    }))
  }

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id))
  }

  const addEmptyRow = () => {
    const newItem: InvoiceItem = {
      id: Math.random().toString(36).substr(2, 9),
      itemId: '',
      itemName: '',
      barcode: '',
      hsn: '',
      mrp: 0,
      rate: 0,
      quantity: 1,
      warehouseId: stores[0]?.id || '',
      brandId: '',
      brandName: '',
      discount1: 0,
      discount1Type: 'percent',
      discount2: 0,
      discount2Type: 'percent',
      discount3: 0,
      discount3Type: 'percent',
      discount4: 0,
      discount4Type: 'percent',
      taxPercent: 18,
      taxAmount: 0,
      total: 0,
      discountAmount: 0,
      selected: false
    }
    setItems([...items, newItem])
  }

  const handleBulkAdd = async () => {
    if (!bulkItemIds.trim()) {
      alert('Please enter SKU or Item IDs')
      return
    }

    const ids = bulkItemIds.split(/[,\n\t\s]+/).filter(id => id.trim())
    let addedCount = 0
    let notFoundCount = 0

    for (const id of ids) {
      try {
        const response = await fetch(`/api/master/items/search?q=${encodeURIComponent(id.trim())}`)
        const data = await response.json()

        if (response.ok && data && data.id) {
          // Check if item already exists
          const existingItem = items.find(item => item.itemId === data.id)
          if (existingItem) {
            continue // Skip duplicates
          }

          const newItem: InvoiceItem = {
            id: Math.random().toString(36).substr(2, 9),
            itemId: data.id,
            itemName: data.name,
            barcode: data.barcode || data.sku || '',
            hsn: data.hsn || '',
            mrp: Number(data.mrp) || 0,
            rate: Number(data.costPrice) || 0,
            quantity: 1,
            warehouseId: stores[0]?.id || '',
            brandId: data.brandId || '',
            brandName: data.brand?.name || '',
            discount1: 0,
            discount1Type: 'percent',
            discount2: 0,
            discount2Type: 'percent',
            discount3: 0,
            discount3Type: 'percent',
            discount4: 0,
            discount4Type: 'percent',
            taxPercent: 18,
            taxAmount: 0,
            total: 0,
            discountAmount: 0,
            selected: false
          }

          const calculated = calculateItemTotal(newItem)
          setItems(prev => [...prev, calculated])
          addedCount++
        } else {
          notFoundCount++
        }
      } catch {
        notFoundCount++
      }
    }

    alert(`Bulk add complete:\n✓ Added: ${addedCount} items\n✗ Not found: ${notFoundCount} items`)
    setBulkItemIds('')
    setShowBulkAdd(false)
  }

  const distributeDiscount = () => {
    if (items.length === 0) {
      alert('No items to apply discount to')
      return
    }

    if (distributionMode === 'same') {
      // Apply same discount to all items
      const updatedItems = items.map(item => {
        const updated = { ...item }
        
        // Apply discount to the selected level
        if (bulkDiscountLevel === 1) {
          updated.discount1 = bulkDiscount
          updated.discount1Type = bulkDiscountType
        } else if (bulkDiscountLevel === 2) {
          updated.discount2 = bulkDiscount
          updated.discount2Type = bulkDiscountType
        } else if (bulkDiscountLevel === 3) {
          updated.discount3 = bulkDiscount
          updated.discount3Type = bulkDiscountType
        } else if (bulkDiscountLevel === 4) {
          updated.discount4 = bulkDiscount
          updated.discount4Type = bulkDiscountType
        }
        
        return calculateItemTotal(updated)
      })
      
      setItems(updatedItems)
      alert(`Discount ${bulkDiscount}${bulkDiscountType === 'percent' ? '%' : ' flat'} applied to all ${items.length} items at Discount Level ${bulkDiscountLevel}`)
    } else {
      // Proportional distribution - distribute total discount based on item value
      if (bulkDiscountType === 'percent') {
        // For percentage, apply same % to all items
        const updatedItems = items.map(item => {
          const updated = { ...item }
          
          if (bulkDiscountLevel === 1) {
            updated.discount1 = bulkDiscount
            updated.discount1Type = 'percent'
          } else if (bulkDiscountLevel === 2) {
            updated.discount2 = bulkDiscount
            updated.discount2Type = 'percent'
          } else if (bulkDiscountLevel === 3) {
            updated.discount3 = bulkDiscount
            updated.discount3Type = 'percent'
          } else if (bulkDiscountLevel === 4) {
            updated.discount4 = bulkDiscount
            updated.discount4Type = 'percent'
          }
          
          return calculateItemTotal(updated)
        })
        
        setItems(updatedItems)
        alert(`${bulkDiscount}% discount distributed proportionally to all ${items.length} items`)
      } else {
        // For flat amount, distribute proportionally based on item subtotal
        const totalValue = items.reduce((sum, item) => sum + (item.rate * item.quantity), 0)
        
        if (totalValue === 0) {
          alert('Cannot distribute discount - total value is 0')
          return
        }
        
        const updatedItems = items.map(item => {
          const updated = { ...item }
          const itemValue = item.rate * item.quantity
          const itemDiscount = (itemValue / totalValue) * bulkDiscount
          
          if (bulkDiscountLevel === 1) {
            updated.discount1 = parseFloat(itemDiscount.toFixed(2))
            updated.discount1Type = 'flat'
          } else if (bulkDiscountLevel === 2) {
            updated.discount2 = parseFloat(itemDiscount.toFixed(2))
            updated.discount2Type = 'flat'
          } else if (bulkDiscountLevel === 3) {
            updated.discount3 = parseFloat(itemDiscount.toFixed(2))
            updated.discount3Type = 'flat'
          } else if (bulkDiscountLevel === 4) {
            updated.discount4 = parseFloat(itemDiscount.toFixed(2))
            updated.discount4Type = 'flat'
          }
          
          return calculateItemTotal(updated)
        })
        
        setItems(updatedItems)
        alert(`₹${bulkDiscount} total discount distributed proportionally across ${items.length} items based on their value`)
      }
    }
  }

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => sum + (item.rate * item.quantity), 0)
    const totalDiscount = items.reduce((sum, item) => {
      const itemSubtotal = item.rate * item.quantity
      return sum + (itemSubtotal - (item.total - item.taxAmount))
    }, 0)
    const totalTax = items.reduce((sum, item) => sum + item.taxAmount, 0)
    const grandTotal = items.reduce((sum, item) => sum + item.total, 0)
    
    return { subtotal, totalDiscount, totalTax, grandTotal }
  }

  const handleSave = async () => {
    if (!selectedVendor) {
      alert('Please select a vendor')
      return
    }
    
    if (!vendorInvoiceNo) {
      alert('Please enter vendor invoice number')
      return
    }
    
    if (items.length === 0) {
      alert('Please add at least one item')
      return
    }
    
    setSaving(true)
    
    try {
      const totals = calculateTotals()
      
      const payload = {
        vendorId: selectedVendor,
        vendorInvoiceNo,
        myInvoiceNo,
        invoiceDate,
        purchaseDate,
        items: items.map(item => ({
          itemId: item.itemId,
          storeId: stores[0]?.id || '', // Use first store as default
          quantity: item.quantity,
          rate: item.rate,
          mrp: item.mrp,
          discount1: item.discount1,
          discount1Type: item.discount1Type,
          discount2: item.discount2,
          discount2Type: item.discount2Type,
          discount3: item.discount3,
          discount3Type: item.discount3Type,
          discount4: item.discount4,
          discount4Type: item.discount4Type,
          taxPercent: item.taxPercent,
          taxAmount: item.taxAmount,
          total: item.total
        })),
        subtotal: totals.subtotal,
        totalDiscount: totals.totalDiscount,
        totalTax: totals.totalTax,
        grandTotal: totals.grandTotal
      }
      
      const response = await fetch('/api/purchase/invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      
      if (response.ok) {
        alert('Purchase invoice saved successfully!')
        // Reset form
        setItems([])
        setVendorInvoiceNo('')
        generateMyInvoiceNo()
        setSelectedVendor('')
      } else {
        alert('Failed to save purchase invoice')
      }
    } catch (error) {
      console.error('Error saving invoice:', error)
      alert('Error saving purchase invoice')
    } finally {
      setSaving(false)
    }
  }

  const totals = calculateTotals()

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Purchase Invoice Entry</h1>
        <Button onClick={handleSave} disabled={saving} className="bg-green-600 hover:bg-green-700">
          <Save className="w-4 h-4 mr-2" />
          {saving ? 'Saving...' : 'Save Invoice'}
        </Button>
      </div>

      {/* Invoice Header */}
      <Card>
        <CardHeader>
          <CardTitle>Invoice Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="vendor">Vendor *</Label>
              <Select value={selectedVendor} onValueChange={setSelectedVendor}>
                <SelectTrigger id="vendor">
                  <SelectValue placeholder="Select vendor" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map(vendor => (
                    <SelectItem key={vendor.id} value={vendor.id}>
                      {vendor.code} - {vendor.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="vendorInvoiceNo">Vendor Invoice No *</Label>
              <Input
                id="vendorInvoiceNo"
                value={vendorInvoiceNo}
                onChange={(e) => setVendorInvoiceNo(e.target.value)}
                placeholder="Enter vendor's invoice number"
              />
            </div>

            <div>
              <Label htmlFor="myInvoiceNo">My Invoice No</Label>
              <Input
                id="myInvoiceNo"
                value={myInvoiceNo}
                onChange={(e) => setMyInvoiceNo(e.target.value)}
                placeholder="Auto-generated"
              />
            </div>

            <div>
              <Label htmlFor="invoiceDate">Invoice Date</Label>
              <Input
                id="invoiceDate"
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="purchaseDate">Purchase Date</Label>
              <Input
                id="purchaseDate"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Discount Distribution */}
      {items.length > 0 && (
        <Card className="bg-blue-50">
          <CardHeader>
            <CardTitle className="text-sm">Distribute Discount to All Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {/* Distribution Mode */}
              <div className="flex gap-3 items-center bg-white p-3 rounded-md border">
                <Label className="text-xs font-semibold min-w-[120px]">Distribution Mode:</Label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="distributionMode"
                      value="same"
                      checked={distributionMode === 'same'}
                      onChange={(e) => setDistributionMode(e.target.value as 'same')}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Same discount to all items</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="distributionMode"
                      value="proportional"
                      checked={distributionMode === 'proportional'}
                      onChange={(e) => setDistributionMode(e.target.value as 'proportional')}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Distribute proportionally by value</span>
                  </label>
                </div>
              </div>

              {/* Discount Input Fields */}
              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <Label htmlFor="bulkDiscountLevel" className="text-xs">Discount Level</Label>
                  <Select 
                    value={bulkDiscountLevel.toString()} 
                    onValueChange={(value) => setBulkDiscountLevel(parseInt(value) as 1 | 2 | 3 | 4)}
                  >
                    <SelectTrigger id="bulkDiscountLevel" className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Discount 1</SelectItem>
                      <SelectItem value="2">Discount 2</SelectItem>
                      <SelectItem value="3">Discount 3</SelectItem>
                      <SelectItem value="4">Discount 4</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex-1">
                  <Label htmlFor="bulkDiscount" className="text-xs">
                    {distributionMode === 'proportional' && bulkDiscountType === 'flat' 
                      ? 'Total Discount Amount' 
                      : 'Discount Value'}
                  </Label>
                  <Input
                    id="bulkDiscount"
                    type="number"
                    value={bulkDiscount}
                    onChange={(e) => setBulkDiscount(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="h-9"
                    step="0.01"
                  />
                </div>
                
                <div className="flex-1">
                  <Label htmlFor="bulkDiscountType" className="text-xs">Type</Label>
                  <Select value={bulkDiscountType} onValueChange={(value) => setBulkDiscountType(value as 'percent' | 'flat')}>
                    <SelectTrigger id="bulkDiscountType" className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">Percent (%)</SelectItem>
                      <SelectItem value="flat">
                        {distributionMode === 'proportional' ? 'Flat Total (₹)' : 'Flat Each (₹)'}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <Button 
                  onClick={distributeDiscount} 
                  className="bg-blue-600 hover:bg-blue-700 h-9"
                >
                  Apply to All ({items.length} items)
                </Button>
              </div>

              {/* Helper text */}
              <div className="text-xs text-gray-600 bg-white p-2 rounded border">
                {distributionMode === 'same' ? (
                  bulkDiscountType === 'percent' ? (
                    <span>✓ Each item will get <strong>{bulkDiscount}%</strong> discount</span>
                  ) : (
                    <span>✓ Each item will get <strong>₹{bulkDiscount}</strong> flat discount</span>
                  )
                ) : (
                  bulkDiscountType === 'percent' ? (
                    <span>✓ Each item will get <strong>{bulkDiscount}%</strong> discount (proportional effect)</span>
                  ) : (
                    <span>✓ Total discount of <strong>₹{bulkDiscount}</strong> will be distributed proportionally based on item value</span>
                  )
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Item Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2">
            <div className="flex-1">
              <Label htmlFor="search">Scan Barcode / Search Item (Press Enter)</Label>
              <Input
                id="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleScan}
                placeholder="Scan barcode or type SKU/item name..."
                className="text-lg"
                autoComplete="off"
              />
            </div>
            <Button onClick={addEmptyRow} variant="outline" className="mt-auto">
              <Plus className="w-4 h-4 mr-2" />
              Add Row
            </Button>
            <Button 
              onClick={() => setShowBulkAdd(!showBulkAdd)} 
              variant="outline" 
              className="mt-auto bg-purple-50 hover:bg-purple-100"
            >
              {showBulkAdd ? 'Close' : 'Bulk Add'}
            </Button>
          </div>

          {/* Bulk Add Section */}
          {showBulkAdd && (
            <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-md">
              <Label htmlFor="bulkItems" className="font-semibold">
                Bulk Add Items (Enter SKU or Item IDs - one per line or comma separated)
              </Label>
              <textarea
                id="bulkItems"
                value={bulkItemIds}
                onChange={(e) => setBulkItemIds(e.target.value)}
                placeholder="SKU001&#10;SKU002&#10;SKU003&#10;or: SKU001, SKU002, SKU003"
                className="w-full mt-2 p-2 border rounded-md min-h-[120px] font-mono text-sm"
              />
              <div className="flex gap-2 mt-2">
                <Button onClick={handleBulkAdd} className="bg-purple-600 hover:bg-purple-700">
                  Add All Items
                </Button>
                <Button 
                  onClick={() => { setBulkItemIds(''); setShowBulkAdd(false); }} 
                  variant="outline"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Items Table */}
      <Card>
        <CardHeader>
          <CardTitle>Items ({items.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-gray-100 border-b">
                  <th className="p-2 text-left">Barcode</th>
                  <th className="p-2 text-left">Item Name</th>
                  <th className="p-2 text-left">HSN</th>
                  <th className="p-2 text-right">MRP</th>
                  <th className="p-2 text-right">Rate</th>
                  <th className="p-2 text-right">Qty</th>
                  <th className="p-2 text-right">Disc 1</th>
                  <th className="p-2">Type</th>
                  <th className="p-2 text-right">Disc 2</th>
                  <th className="p-2">Type</th>
                  <th className="p-2 text-right">Disc 3</th>
                  <th className="p-2">Type</th>
                  <th className="p-2 text-right">Disc 4</th>
                  <th className="p-2">Type</th>
                  <th className="p-2 text-right">Tax %</th>
                  <th className="p-2 text-right">Tax Amt</th>
                  <th className="p-2 text-right">Total</th>
                  <th className="p-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} className="border-b hover:bg-gray-50">
                    <td className="p-1">
                      <Input
                        value={item.barcode}
                        onChange={(e) => updateItem(item.id, 'barcode', e.target.value)}
                        className="w-24 h-7 text-xs"
                        readOnly
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        value={item.itemName}
                        onChange={(e) => updateItem(item.id, 'itemName', e.target.value)}
                        className="w-48 h-7 text-xs"
                        readOnly
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        value={item.hsn}
                        onChange={(e) => updateItem(item.id, 'hsn', e.target.value)}
                        className="w-24 h-7 text-xs"
                        placeholder="HSN"
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.mrp}
                        onChange={(e) => updateItem(item.id, 'mrp', parseFloat(e.target.value) || 0)}
                        className="w-20 h-7 text-xs text-right"
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.rate}
                        onChange={(e) => updateItem(item.id, 'rate', parseFloat(e.target.value) || 0)}
                        className="w-20 h-7 text-xs text-right"
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                        className="w-16 h-7 text-xs text-right"
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.discount1}
                        onChange={(e) => updateItem(item.id, 'discount1', parseFloat(e.target.value) || 0)}
                        className="w-16 h-7 text-xs text-right"
                      />
                    </td>
                    <td className="p-1">
                      <Select 
                        value={item.discount1Type} 
                        onValueChange={(value: 'percent' | 'flat') => updateItem(item.id, 'discount1Type', value)}
                      >
                        <SelectTrigger className="w-14 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percent">%</SelectItem>
                          <SelectItem value="flat">₹</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.discount2}
                        onChange={(e) => updateItem(item.id, 'discount2', parseFloat(e.target.value) || 0)}
                        className="w-16 h-7 text-xs text-right"
                      />
                    </td>
                    <td className="p-1">
                      <Select 
                        value={item.discount2Type} 
                        onValueChange={(value: 'percent' | 'flat') => updateItem(item.id, 'discount2Type', value)}
                      >
                        <SelectTrigger className="w-14 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percent">%</SelectItem>
                          <SelectItem value="flat">₹</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.discount3}
                        onChange={(e) => updateItem(item.id, 'discount3', parseFloat(e.target.value) || 0)}
                        className="w-16 h-7 text-xs text-right"
                      />
                    </td>
                    <td className="p-1">
                      <Select 
                        value={item.discount3Type} 
                        onValueChange={(value: 'percent' | 'flat') => updateItem(item.id, 'discount3Type', value)}
                      >
                        <SelectTrigger className="w-14 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percent">%</SelectItem>
                          <SelectItem value="flat">₹</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.discount4}
                        onChange={(e) => updateItem(item.id, 'discount4', parseFloat(e.target.value) || 0)}
                        className="w-16 h-7 text-xs text-right"
                      />
                    </td>
                    <td className="p-1">
                      <Select 
                        value={item.discount4Type} 
                        onValueChange={(value: 'percent' | 'flat') => updateItem(item.id, 'discount4Type', value)}
                      >
                        <SelectTrigger className="w-14 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percent">%</SelectItem>
                          <SelectItem value="flat">₹</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.taxPercent}
                        onChange={(e) => updateItem(item.id, 'taxPercent', parseFloat(e.target.value) || 0)}
                        className="w-16 h-7 text-xs text-right"
                      />
                    </td>
                    <td className="p-1 text-right text-xs">
                      ₹{item.taxAmount.toFixed(2)}
                    </td>
                    <td className="p-1 text-right text-xs font-semibold">
                      ₹{item.total.toFixed(2)}
                    </td>
                    <td className="p-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(item.id)}
                        className="h-7 w-7 p-0"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="mt-6 flex justify-end">
            <div className="w-96 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span className="font-semibold">₹{totals.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Total Discount:</span>
                <span className="font-semibold text-red-600">-₹{totals.totalDiscount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Total Tax:</span>
                <span className="font-semibold">₹{totals.totalTax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold border-t pt-2">
                <span>Grand Total:</span>
                <span className="text-green-600">₹{totals.grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
