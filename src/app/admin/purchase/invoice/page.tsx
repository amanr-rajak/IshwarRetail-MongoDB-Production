"use client"

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Trash2, Plus, Save, FileText, Settings } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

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
  size: string
  mrp: number
  rate: number
  quantity: number
  warehouseId: string
  warehouseName: string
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
  select: boolean
  barcode: boolean
  hsn: boolean
  size: boolean
  warehouse: boolean
  brand: boolean
  mrp: boolean
  discount1: boolean
  discount2: boolean
  discount3: boolean
  discount4: boolean
  taxPercent: boolean
  taxAmount: boolean
  discountTotal: boolean
}

export default function PurchaseInvoicePageEnhanced() {
  const searchParams = useSearchParams()
  const editId = searchParams?.get('edit') || null
  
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

  // Column visibility
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibility>({
    select: true,
    barcode: true,
    hsn: true,
    size: true,
    warehouse: false, // Hidden by default
    brand: true,
    mrp: true,
    discount1: true,
    discount2: false,
    discount3: false,
    discount4: false,
    taxPercent: true,
    taxAmount: true,
    discountTotal: true
  })
  const [showColumnSettings, setShowColumnSettings] = useState(false)

  useEffect(() => {
    fetchVendors()
    fetchStores()
    fetchBrands()
    
    // Check if we're editing an existing invoice
    if (editId) {
      loadInvoiceData(editId)
    } else {
      generateMyInvoiceNo()
    }
  }, [editId])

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
      // Find Main Store or use first store
      const mainStore = data.find((store: Store) => store.code === 'MAIN') || data[0]
      if (mainStore) {
        setDefaultWarehouse(mainStore.id)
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
    // Start from PI0758 and increment
    const baseNumber = 758
    const timestamp = Date.now().toString().slice(-4)
    const newNumber = baseNumber + parseInt(timestamp.slice(-2))
    setMyInvoiceNo(`PI${newNumber.toString().padStart(4, '0')}`)
  }

  const loadInvoiceData = async (invoiceId: string) => {
    try {
      const response = await fetch(`/api/purchase/invoices/${invoiceId}`)
      if (response.ok) {
        const data = await response.json()
        
        // Set basic invoice fields
        setSelectedVendor(data.vendor.id)
        setVendorInvoiceNo(data.vendorInvoiceNo)
        setMyInvoiceNo(data.myInvoiceNo)
        setInvoiceDate(new Date(data.invoiceDate).toISOString().split('T')[0])
        setPurchaseDate(new Date(data.invoiceDate).toISOString().split('T')[0])
        
        // Convert invoice items to form items
        const formItems: InvoiceItem[] = data.items.map((item: any) => ({
          id: Math.random().toString(36).substr(2, 9),
          itemId: item.item.id,
          itemName: item.item.name,
          barcode: item.item.barcode || item.item.sku,
          hsn: '33049990', // Default HSN
          size: item.size || '',
          mrp: Number(item.mrp),
          rate: Number(item.rate),
          quantity: Number(item.quantity),
          warehouseId: item.store.id,
          warehouseName: item.store.name,
          brandId: item.brand?.id || '',
          brandName: item.brand?.name || '',
          discount1: Number(item.discount1),
          discount1Type: item.discount1Type,
          discount2: Number(item.discount2),
          discount2Type: item.discount2Type,
          discount3: Number(item.discount3),
          discount3Type: item.discount3Type,
          discount4: Number(item.discount4),
          discount4Type: item.discount4Type,
          taxPercent: Number(item.taxPercent),
          taxAmount: Number(item.taxAmount),
          total: Number(item.total),
          discountAmount: Number(item.discount1) + Number(item.discount2) + Number(item.discount3) + Number(item.discount4),
          selected: false
        }))
        
        setItems(formItems)
      } else {
        alert('Failed to load invoice data')
      }
    } catch (error) {
      console.error('Error loading invoice:', error)
      alert('Failed to load invoice data')
    }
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
      
      if (!response.ok || data.error) {
        alert(`Item not found: ${query}`)
        return
      }
      
      if (data && data.id) {
        const existingItem = items.find(item => item.itemId === data.id)
        if (existingItem) {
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
          size: data.size || '',
          mrp: Number(data.mrp) || 0,
          rate: Number(data.costPrice) || 0,
          quantity: 1,
          warehouseId: defaultWarehouse,
          warehouseName: 'Main Warehouse',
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
    
    if (item.discount1 > 0) {
      amount = item.discount1Type === 'percent' 
        ? amount - (amount * item.discount1 / 100)
        : amount - item.discount1
    }
    
    if (item.discount2 > 0) {
      amount = item.discount2Type === 'percent' 
        ? amount - (amount * item.discount2 / 100)
        : amount - item.discount2
    }
    
    if (item.discount3 > 0) {
      amount = item.discount3Type === 'percent' 
        ? amount - (amount * item.discount3 / 100)
        : amount - item.discount3
    }
    
    if (item.discount4 > 0) {
      amount = item.discount4Type === 'percent' 
        ? amount - (amount * item.discount4 / 100)
        : amount - item.discount4
    }
    
    const discountAmount = originalAmount - amount
    const taxAmount = amount * item.taxPercent / 100
    const total = amount + taxAmount
    
    return { ...item, taxAmount, total, discountAmount }
  }

  const updateItem = (id: string, field: keyof InvoiceItem, value: string | number | boolean) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value }
        
        // Update warehouse name when warehouse changes
        if (field === 'warehouseId') {
          updated.warehouseName = stores.find(s => s.id === value)?.name || ''
        }
        
        // Update brand name when brand changes
        if (field === 'brandId') {
          updated.brandName = brands.find(b => b.id === value)?.name || ''
        }
        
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
      size: '',
      mrp: 0,
      rate: 0,
      quantity: 1,
      warehouseId: defaultWarehouse,
      warehouseName: 'Main Warehouse',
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

  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked)
    setItems(items.map(item => ({ ...item, selected: checked })))
  }

  const deleteSelected = () => {
    const selectedCount = items.filter(i => i.selected).length
    if (selectedCount === 0) {
      alert('No items selected')
      return
    }
    
    if (confirm(`Delete ${selectedCount} selected items?`)) {
      setItems(items.filter(item => !item.selected))
      setSelectAll(false)
    }
  }

  const distributeDiscount = () => {
    const targetItems = selectAll || items.some(i => i.selected) 
      ? items.filter(i => i.selected) 
      : items

    if (targetItems.length === 0) {
      alert('No items to apply discount to')
      return
    }

    if (distributionMode === 'same') {
      const updatedItems = items.map(item => {
        if (!item.selected && (selectAll || items.some(i => i.selected))) return item
        
        const updated = { ...item }
        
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
      alert(`Discount applied to ${targetItems.length} items`)
    } else {
      // Proportional distribution
      if (bulkDiscountType === 'flat') {
        const totalValue = targetItems.reduce((sum, item) => sum + (item.rate * item.quantity), 0)
        
        if (totalValue === 0) {
          alert('Cannot distribute discount - total value is 0')
          return
        }
        
        const updatedItems = items.map(item => {
          if (!item.selected && (selectAll || items.some(i => i.selected))) return item
          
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
        alert(`₹${bulkDiscount} distributed proportionally across ${targetItems.length} items`)
      } else {
        // Percentage - same as 'same' mode
        const updatedItems = items.map(item => {
          if (!item.selected && (selectAll || items.some(i => i.selected))) return item
          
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
        alert(`${bulkDiscount}% discount applied to ${targetItems.length} items`)
      }
    }
  }

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => sum + (item.rate * item.quantity), 0)
    const totalDiscount = items.reduce((sum, item) => sum + item.discountAmount, 0)
    const totalTax = items.reduce((sum, item) => sum + item.taxAmount, 0)
    const grandTotal = items.reduce((sum, item) => sum + item.total, 0)
    
    return { subtotal, totalDiscount, totalTax, grandTotal }
  }

  const calculateDiscountBreakup = () => {
    // Calculate cascading discount amounts with base tracking
    let baseAfterDisc1 = 0
    let baseAfterDisc2 = 0
    let baseAfterDisc3 = 0
    
    const disc1 = items.reduce((sum, item) => {
      if (item.discount1 === 0) return sum
      const base = item.rate * item.quantity
      return sum + (item.discount1Type === 'percent' ? base * item.discount1 / 100 : item.discount1)
    }, 0)
    
    const disc2 = items.reduce((sum, item) => {
      if (item.discount2 === 0) return sum
      let base = item.rate * item.quantity
      if (item.discount1 > 0) {
        base = item.discount1Type === 'percent' ? base * (1 - item.discount1/100) : base - item.discount1
      }
      return sum + (item.discount2Type === 'percent' ? base * item.discount2 / 100 : item.discount2)
    }, 0)
    
    const disc3 = items.reduce((sum, item) => {
      if (item.discount3 === 0) return sum
      let base = item.rate * item.quantity
      if (item.discount1 > 0) base = item.discount1Type === 'percent' ? base * (1 - item.discount1/100) : base - item.discount1
      if (item.discount2 > 0) base = item.discount2Type === 'percent' ? base * (1 - item.discount2/100) : base - item.discount2
      return sum + (item.discount3Type === 'percent' ? base * item.discount3 / 100 : item.discount3)
    }, 0)
    
    const disc4 = items.reduce((sum, item) => {
      if (item.discount4 === 0) return sum
      let base = item.rate * item.quantity
      if (item.discount1 > 0) base = item.discount1Type === 'percent' ? base * (1 - item.discount1/100) : base - item.discount1
      if (item.discount2 > 0) base = item.discount2Type === 'percent' ? base * (1 - item.discount2/100) : base - item.discount2
      if (item.discount3 > 0) base = item.discount3Type === 'percent' ? base * (1 - item.discount3/100) : base - item.discount3
      return sum + (item.discount4Type === 'percent' ? base * item.discount4 / 100 : item.discount4)
    }, 0)
    
    // Calculate base amounts after each discount level
    const subtotal = items.reduce((sum, item) => sum + (item.rate * item.quantity), 0)
    baseAfterDisc1 = subtotal - disc1
    baseAfterDisc2 = baseAfterDisc1 - disc2
    baseAfterDisc3 = baseAfterDisc2 - disc3
    
    return { 
      disc1, 
      disc2, 
      disc3, 
      disc4,
      subtotal,
      baseAfterDisc1,
      baseAfterDisc2,
      baseAfterDisc3
    }
  }

  const calculateTaxBreakup = () => {
    const taxBreakup: { [key: number]: number } = {}
    items.forEach(item => {
      if (!taxBreakup[item.taxPercent]) {
        taxBreakup[item.taxPercent] = 0
      }
      taxBreakup[item.taxPercent] += item.taxAmount
    })
    return taxBreakup
  }

  // Group discounts by value for each level
  const calculateDiscountValueBreakup = () => {
    const breakupByLevel: {
      [level: number]: {
        [value: string]: { // "5%" or "100"
          amount: number
          itemCount: number
          items: string[]
        }
      }
    } = {}

    items.forEach(item => {
      // Discount 1
      if (item.discount1 > 0) {
        if (!breakupByLevel[1]) breakupByLevel[1] = {}
        const key = item.discount1Type === 'percent' ? `${item.discount1}%` : `₹${item.discount1}`
        if (!breakupByLevel[1][key]) {
          breakupByLevel[1][key] = { amount: 0, itemCount: 0, items: [] }
        }
        const base = item.rate * item.quantity
        const discAmount = item.discount1Type === 'percent' ? base * item.discount1 / 100 : item.discount1
        breakupByLevel[1][key].amount += discAmount
        breakupByLevel[1][key].itemCount++
        breakupByLevel[1][key].items.push(item.itemName)
      }

      // Discount 2
      if (item.discount2 > 0) {
        if (!breakupByLevel[2]) breakupByLevel[2] = {}
        const key = item.discount2Type === 'percent' ? `${item.discount2}%` : `₹${item.discount2}`
        if (!breakupByLevel[2][key]) {
          breakupByLevel[2][key] = { amount: 0, itemCount: 0, items: [] }
        }
        let base = item.rate * item.quantity
        if (item.discount1 > 0) {
          base = item.discount1Type === 'percent' ? base * (1 - item.discount1/100) : base - item.discount1
        }
        const discAmount = item.discount2Type === 'percent' ? base * item.discount2 / 100 : item.discount2
        breakupByLevel[2][key].amount += discAmount
        breakupByLevel[2][key].itemCount++
        breakupByLevel[2][key].items.push(item.itemName)
      }

      // Discount 3
      if (item.discount3 > 0) {
        if (!breakupByLevel[3]) breakupByLevel[3] = {}
        const key = item.discount3Type === 'percent' ? `${item.discount3}%` : `₹${item.discount3}`
        if (!breakupByLevel[3][key]) {
          breakupByLevel[3][key] = { amount: 0, itemCount: 0, items: [] }
        }
        let base = item.rate * item.quantity
        if (item.discount1 > 0) base = item.discount1Type === 'percent' ? base * (1 - item.discount1/100) : base - item.discount1
        if (item.discount2 > 0) base = item.discount2Type === 'percent' ? base * (1 - item.discount2/100) : base - item.discount2
        const discAmount = item.discount3Type === 'percent' ? base * item.discount3 / 100 : item.discount3
        breakupByLevel[3][key].amount += discAmount
        breakupByLevel[3][key].itemCount++
        breakupByLevel[3][key].items.push(item.itemName)
      }

      // Discount 4
      if (item.discount4 > 0) {
        if (!breakupByLevel[4]) breakupByLevel[4] = {}
        const key = item.discount4Type === 'percent' ? `${item.discount4}%` : `₹${item.discount4}`
        if (!breakupByLevel[4][key]) {
          breakupByLevel[4][key] = { amount: 0, itemCount: 0, items: [] }
        }
        let base = item.rate * item.quantity
        if (item.discount1 > 0) base = item.discount1Type === 'percent' ? base * (1 - item.discount1/100) : base - item.discount1
        if (item.discount2 > 0) base = item.discount2Type === 'percent' ? base * (1 - item.discount2/100) : base - item.discount2
        if (item.discount3 > 0) base = item.discount3Type === 'percent' ? base * (1 - item.discount3/100) : base - item.discount3
        const discAmount = item.discount4Type === 'percent' ? base * item.discount4 / 100 : item.discount4
        breakupByLevel[4][key].amount += discAmount
        breakupByLevel[4][key].itemCount++
        breakupByLevel[4][key].items.push(item.itemName)
      }
    })

    return breakupByLevel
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
          storeId: item.warehouseId,
          brandId: item.brandId,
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
      
      // Determine if we're creating or updating
      const url = editId ? `/api/purchase/invoices/${editId}` : '/api/purchase/invoice'
      const method = editId ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      
      if (response.ok) {
        alert(`Purchase invoice ${editId ? 'updated' : 'saved'} successfully!`)
        
        // Only reset form if creating new invoice
        if (!editId) {
          setItems([])
          setVendorInvoiceNo('')
          generateMyInvoiceNo()
          setSelectedVendor('')
        }
        
        // Redirect to list page after short delay
        setTimeout(() => {
          window.location.href = '/admin/purchase/invoices'
        }, 1500)
      } else {
        const errorData = await response.json().catch(() => ({}))
        alert(`Failed to ${editId ? 'update' : 'save'} purchase invoice: ${errorData.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error saving invoice:', error)
      alert(`Error ${editId ? 'updating' : 'saving'} purchase invoice`)
    } finally {
      setSaving(false)
    }
  }

  const totals = calculateTotals()
  const discountBreakup = calculateDiscountBreakup()
  const taxBreakup = calculateTaxBreakup()
  const discountValueBreakup = calculateDiscountValueBreakup()

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Purchase Invoice Entry (Enhanced)</h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowBreakup(!showBreakup)} variant="outline">
            <FileText className="w-4 h-4 mr-2" />
            {showBreakup ? 'Hide' : 'Show'} Breakup
          </Button>
          <Button onClick={handleSave} disabled={saving} className="bg-green-600 hover:bg-green-700">
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Invoice'}
          </Button>
        </div>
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
              <div className="relative">
                <Input
                  id="vendor"
                  value={vendors.find(v => v.id === selectedVendor)?.name || ''}
                  onChange={(e) => {
                    const searchTerm = e.target.value.toLowerCase()
                    // Real-time search - find partial matches
                    const partialMatch = vendors.find(v => 
                      v.name.toLowerCase().includes(searchTerm) ||
                      v.code.toLowerCase().includes(searchTerm)
                    )
                    // Auto-select if exact match found
                    const exactMatch = vendors.find(v => 
                      v.name.toLowerCase() === searchTerm ||
                      v.code.toLowerCase() === searchTerm
                    )
                    if (exactMatch) {
                      setSelectedVendor(exactMatch.id)
                    } else if (partialMatch && searchTerm.length >= 2) {
                      setSelectedVendor(partialMatch.id)
                    } else {
                      setSelectedVendor('')
                    }
                  }}
                  placeholder="Type vendor name or code..."
                  list="vendor-list"
                  className="pr-10"
                />
                {selectedVendor && (
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-green-600">
                    ✓
                  </div>
                )}
                <datalist id="vendor-list">
                  {vendors.map(vendor => (
                    <option key={vendor.id} value={vendor.name}>
                      {vendor.code} - {vendor.name}
                    </option>
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <Label htmlFor="defaultWarehouse">Default Warehouse</Label>
              <Input
                id="defaultWarehouse"
                value="Main Warehouse"
                readOnly
                className="bg-gray-100"
              />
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

      {/* Discount/Tax Breakup */}
      {showBreakup && (
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-orange-50">
            <CardHeader>
              <CardTitle className="text-sm">Discount Breakup</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                {discountBreakup.disc1 > 0 && (
                  <div className="flex justify-between">
                    <span>Discount 1:</span>
                    <span className="font-semibold text-red-600">₹{discountBreakup.disc1.toFixed(2)}</span>
                  </div>
                )}
                {discountBreakup.disc2 > 0 && (
                  <div className="flex justify-between">
                    <span>Discount 2:</span>
                    <span className="font-semibold text-red-600">₹{discountBreakup.disc2.toFixed(2)}</span>
                  </div>
                )}
                {discountBreakup.disc3 > 0 && (
                  <div className="flex justify-between">
                    <span>Discount 3:</span>
                    <span className="font-semibold text-red-600">₹{discountBreakup.disc3.toFixed(2)}</span>
                  </div>
                )}
                {discountBreakup.disc4 > 0 && (
                  <div className="flex justify-between">
                    <span>Discount 4:</span>
                    <span className="font-semibold text-red-600">₹{discountBreakup.disc4.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t pt-2 font-bold">
                  <span>Total:</span>
                  <span className="text-red-600">₹{totals.totalDiscount.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-blue-50">
            <CardHeader>
              <CardTitle className="text-sm">Tax Breakup</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                {Object.entries(taxBreakup).map(([rate, amount]) => (
                  <div key={rate} className="flex justify-between">
                    <span>GST @ {rate}%:</span>
                    <span className="font-semibold text-blue-600">₹{amount.toFixed(2)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t pt-2 font-bold">
                  <span>Total Tax:</span>
                  <span className="text-blue-600">₹{totals.totalTax.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bulk Discount Distribution */}
      {items.length > 0 && (
        <Card className="bg-blue-50">
          <CardHeader>
            <CardTitle className="text-sm">Bulk Discount Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex gap-3 items-center bg-white p-3 rounded-md border">
                <Label className="text-xs font-semibold min-w-[120px]">Apply to:</Label>
                <div className="flex gap-4">
                  <span className="text-sm">
                    {items.filter(i => i.selected).length > 0 
                      ? `${items.filter(i => i.selected).length} selected items` 
                      : 'All items'}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 items-center bg-white p-3 rounded-md border">
                <Label className="text-xs font-semibold min-w-[120px]">Mode:</Label>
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
                    <span className="text-sm">Same to all</span>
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
                    <span className="text-sm">Proportional</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <Label htmlFor="bulkDiscountLevel" className="text-xs">Level</Label>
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
                  <Label htmlFor="bulkDiscount" className="text-xs">Value</Label>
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
                      <SelectItem value="percent">%</SelectItem>
                      <SelectItem value="flat">₹</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <Button onClick={distributeDiscount} className="bg-blue-600 hover:bg-blue-700 h-9">
                  Apply
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Item Search & Actions */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2">
            <div className="flex-1">
              <Label htmlFor="search">Scan/Search Item</Label>
              <Input
                id="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleScan}
                placeholder="Scan barcode or search..."
                className="text-lg"
              />
            </div>
            <Button onClick={addEmptyRow} variant="outline" className="mt-auto">
              <Plus className="w-4 h-4 mr-2" />
              Add Row
            </Button>
            <Dialog open={showColumnSettings} onOpenChange={setShowColumnSettings}>
              <DialogTrigger asChild>
                <Button variant="outline" className="mt-auto">
                  <Settings className="w-4 h-4 mr-2" />
                  Columns
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Show/Hide Columns</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 p-4">
                  {Object.entries(columnVisibility).map(([key, visible]) => (
                    <div key={key} className="flex items-center space-x-2">
                      <Checkbox
                        id={key}
                        checked={visible}
                        onCheckedChange={(checked) => 
                          setColumnVisibility({...columnVisibility, [key]: checked as boolean})
                        }
                      />
                      <label htmlFor={key} className="text-sm capitalize cursor-pointer">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </label>
                    </div>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
            {items.some(i => i.selected) && (
              <Button onClick={deleteSelected} variant="destructive" className="mt-auto">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Selected
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Items Table */}
      <Card>
        <CardHeader>
          <CardTitle>Items ({items.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs table-auto">
              <thead>
                <tr className="bg-gray-100 border-b">
                  {columnVisibility.select && (
                    <th className="p-2 text-center w-12">
                      <Checkbox checked={selectAll} onCheckedChange={handleSelectAll} />
                    </th>
                  )}
                  {columnVisibility.barcode && <th className="p-2 text-center w-24">Barcode</th>}
                  <th className="p-2 text-center min-w-48">Item Name</th>
                  {columnVisibility.hsn && <th className="p-2 text-center w-24">HSN</th>}
                  {columnVisibility.size && <th className="p-2 text-center w-20">Size</th>}
                  {columnVisibility.warehouse && <th className="p-2 text-center w-32">Warehouse</th>}
                  {columnVisibility.brand && <th className="p-2 text-center w-32">Brand</th>}
                  {columnVisibility.mrp && <th className="p-2 text-center w-20">MRP</th>}
                  <th className="p-2 text-center w-20">Rate</th>
                  <th className="p-2 text-center w-16">Qty</th>
                  {columnVisibility.discount1 && (
                    <>
                      <th className="p-2 text-center w-20">Disc 1</th>
                      <th className="p-2 text-center w-16">Type</th>
                    </>
                  )}
                  {columnVisibility.discount2 && (
                    <>
                      <th className="p-2 text-center w-20">Disc 2</th>
                      <th className="p-2 text-center w-16">Type</th>
                    </>
                  )}
                  {columnVisibility.discount3 && (
                    <>
                      <th className="p-2 text-center w-20">Disc 3</th>
                      <th className="p-2 text-center w-16">Type</th>
                    </>
                  )}
                  {columnVisibility.discount4 && (
                    <>
                      <th className="p-2 text-center w-20">Disc 4</th>
                      <th className="p-2 text-center w-16">Type</th>
                    </>
                  )}
                  {columnVisibility.discountTotal && <th className="p-2 text-center w-24">Disc Total</th>}
                  {columnVisibility.taxPercent && <th className="p-2 text-center w-20">Tax %</th>}
                  {columnVisibility.taxAmount && <th className="p-2 text-center w-24">Tax Amt</th>}
                  <th className="p-2 text-center w-24">Total</th>
                  <th className="p-2 text-center w-20">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} className={`border-b hover:bg-gray-50 ${item.selected ? 'bg-blue-50' : ''}`}>
                    {columnVisibility.select && (
                      <td className="p-1 text-center">
                        <Checkbox 
                          checked={item.selected} 
                          onCheckedChange={(checked) => updateItem(item.id, 'selected', checked as boolean)} 
                        />
                      </td>
                    )}
                    {columnVisibility.barcode && (
                      <td className="p-1">
                        <Input
                          value={item.barcode}
                          readOnly
                          className="w-24 h-7 text-xs bg-gray-100 text-center"
                        />
                      </td>
                    )}
                    <td className="p-1">
                      <Input
                        value={item.itemName}
                        readOnly
                        className="w-48 h-7 text-xs bg-gray-100 text-left"
                      />
                    </td>
                    {columnVisibility.hsn && (
                      <td className="p-1">
                        <Input
                          value={item.hsn}
                          readOnly
                          className="w-24 h-7 text-xs bg-gray-100 text-center"
                        />
                      </td>
                    )}
                    {columnVisibility.size && (
                      <td className="p-1">
                        <Input
                          value={item.size}
                          readOnly
                          className="w-20 h-7 text-xs bg-gray-100 text-center"
                          placeholder="Size"
                        />
                      </td>
                    )}
                    {columnVisibility.warehouse && (
                      <td className="p-1">
                        <Input
                          value="Main Warehouse"
                          readOnly
                          className="w-32 h-7 text-xs bg-gray-100 text-center"
                        />
                      </td>
                    )}
                    {columnVisibility.brand && (
                      <td className="p-1">
                        <Input
                          value={item.brandName || 'No Brand'}
                          readOnly
                          className="w-32 h-7 text-xs bg-gray-100 text-center"
                          placeholder="Brand"
                        />
                      </td>
                    )}
                    {columnVisibility.mrp && (
                      <td className="p-1">
                        <Input
                          type="number"
                          value={item.mrp}
                          readOnly
                          className="w-20 h-7 text-xs text-center bg-gray-100"
                        />
                      </td>
                    )}
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.rate}
                        onChange={(e) => updateItem(item.id, 'rate', parseFloat(e.target.value) || 0)}
                        className="w-20 h-7 text-xs text-center"
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                        className="w-16 h-7 text-xs text-center"
                      />
                    </td>
                    {columnVisibility.discount1 && (
                      <>
                        <td className="p-1">
                          <Input
                            type="number"
                            value={item.discount1}
                            onChange={(e) => updateItem(item.id, 'discount1', parseFloat(e.target.value) || 0)}
                            className="w-16 h-7 text-xs text-center"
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
                      </>
                    )}
                    {columnVisibility.discount2 && (
                      <>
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
                      </>
                    )}
                    {columnVisibility.discount3 && (
                      <>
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
                      </>
                    )}
                    {columnVisibility.discount4 && (
                      <>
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
                      </>
                    )}
                    {columnVisibility.discountTotal && (
                      <td className="p-1 text-center text-xs text-red-600 font-semibold">
                        ₹{item.discountAmount.toFixed(2)}
                      </td>
                    )}
                    {columnVisibility.taxPercent && (
                      <td className="p-1">
                        <Input
                          type="number"
                          value={item.taxPercent}
                          onChange={(e) => updateItem(item.id, 'taxPercent', parseFloat(e.target.value) || 0)}
                          className="w-16 h-7 text-xs text-center"
                        />
                      </td>
                    )}
                    {columnVisibility.taxAmount && (
                      <td className="p-1 text-center text-xs">
                        ₹{item.taxAmount.toFixed(2)}
                      </td>
                    )}
                    <td className="p-1 text-center text-xs font-semibold">
                      ₹{item.total.toFixed(2)}
                    </td>
                    <td className="p-1 text-center">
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

          {/* Totals with Detailed Breakup */}
          <div className="mt-6 flex justify-end">
            <div className="w-[500px] border rounded-lg p-4 bg-gray-50">
              <h3 className="font-bold text-lg mb-3 border-b pb-2">Billing Summary</h3>
              
              {/* Subtotal */}
              <div className="space-y-2 mb-3">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">Subtotal (Before Discounts):</span>
                  <span className="font-semibold">₹{totals.subtotal.toFixed(2)}</span>
                </div>
                <div className="text-xs text-gray-600 ml-4">
                  {items.length} items × Rate × Quantity
                </div>
              </div>

              {/* Discount Breakup - Simplified */}
              {totals.totalDiscount > 0 && (
                <div className="space-y-2 mb-3 bg-orange-50 p-3 rounded border border-orange-200">
                  <div className="flex justify-between text-sm font-semibold text-orange-800 mb-2">
                    <span>💰 Discount Breakup:</span>
                    <span>Total: -₹{totals.totalDiscount.toFixed(2)}</span>
                  </div>
                  
                  <div className="space-y-1.5 text-xs">
                    {/* Discount levels with value breakdown */}
                    {discountBreakup.disc1 > 0 && (
                      <div className="bg-white p-2 rounded border border-orange-200">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-semibold text-orange-700">DISC-1:</span>
                          <span className="font-bold text-red-600">-₹{discountBreakup.disc1.toFixed(2)}</span>
                        </div>
                        {discountValueBreakup[1] && (
                          <div className="ml-3 space-y-0.5 text-[11px] text-gray-600">
                            {Object.entries(discountValueBreakup[1])
                              .sort(([, a], [, b]) => b.amount - a.amount)
                              .map(([discValue, details]) => (
                              <div key={discValue} className="flex justify-between">
                                <span>• {discValue} × {details.itemCount} items</span>
                                <span className="font-semibold">-₹{details.amount.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {discountBreakup.disc2 > 0 && (
                      <div className="bg-white p-2 rounded border border-orange-200">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-semibold text-orange-700">DISC-2:</span>
                          <span className="font-bold text-red-600">-₹{discountBreakup.disc2.toFixed(2)}</span>
                        </div>
                        {discountValueBreakup[2] && (
                          <div className="ml-3 space-y-0.5 text-[11px] text-gray-600">
                            {Object.entries(discountValueBreakup[2])
                              .sort(([, a], [, b]) => b.amount - a.amount)
                              .map(([discValue, details]) => (
                              <div key={discValue} className="flex justify-between">
                                <span>• {discValue} × {details.itemCount} items</span>
                                <span className="font-semibold">-₹{details.amount.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {discountBreakup.disc3 > 0 && (
                      <div className="bg-white p-2 rounded border border-orange-200">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-semibold text-orange-700">DISC-3:</span>
                          <span className="font-bold text-red-600">-₹{discountBreakup.disc3.toFixed(2)}</span>
                        </div>
                        {discountValueBreakup[3] && (
                          <div className="ml-3 space-y-0.5 text-[11px] text-gray-600">
                            {Object.entries(discountValueBreakup[3])
                              .sort(([, a], [, b]) => b.amount - a.amount)
                              .map(([discValue, details]) => (
                              <div key={discValue} className="flex justify-between">
                                <span>• {discValue} × {details.itemCount} items</span>
                                <span className="font-semibold">-₹{details.amount.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {discountBreakup.disc4 > 0 && (
                      <div className="bg-white p-2 rounded border border-orange-200">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-semibold text-orange-700">DISC-4:</span>
                          <span className="font-bold text-red-600">-₹{discountBreakup.disc4.toFixed(2)}</span>
                        </div>
                        {discountValueBreakup[4] && (
                          <div className="ml-3 space-y-0.5 text-[11px] text-gray-600">
                            {Object.entries(discountValueBreakup[4])
                              .sort(([, a], [, b]) => b.amount - a.amount)
                              .map(([discValue, details]) => (
                              <div key={discValue} className="flex justify-between">
                                <span>• {discValue} × {details.itemCount} items</span>
                                <span className="font-semibold">-₹{details.amount.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Amount After Discount */}
              <div className="flex justify-between text-sm mb-3 bg-blue-50 p-2 rounded">
                <span className="font-semibold">Amount After Discount:</span>
                <span className="font-semibold text-blue-700">₹{(totals.subtotal - totals.totalDiscount).toFixed(2)}</span>
              </div>

              {/* Tax Breakup */}
              {totals.totalTax > 0 && (
                <div className="space-y-2 mb-3 bg-green-50 p-3 rounded border border-green-200">
                  <div className="flex justify-between text-sm font-semibold text-green-800">
                    <span>📊 Tax Breakup:</span>
                    <span>+₹{totals.totalTax.toFixed(2)}</span>
                  </div>
                  <div className="space-y-1 ml-4 text-xs">
                    {Object.entries(taxBreakup)
                      .sort(([a], [b]) => parseFloat(b) - parseFloat(a))
                      .map(([rate, amount]) => (
                        <div key={rate} className="flex justify-between text-green-700">
                          <span>└─ GST @ {rate}%:</span>
                          <span className="font-semibold">₹{amount.toFixed(2)}</span>
                        </div>
                      ))}
                  </div>
                  <div className="text-xs text-gray-600 ml-4 mt-1">
                    Tax calculated on discounted amount
                  </div>
                </div>
              )}

              {/* Grand Total */}
              <div className="flex justify-between text-xl font-bold border-t-2 border-gray-300 pt-3 mt-3">
                <span>Grand Total:</span>
                <span className="text-green-600">₹{totals.grandTotal.toFixed(2)}</span>
              </div>

              {/* Summary Stats */}
              <div className="mt-4 pt-3 border-t border-gray-300 grid grid-cols-2 gap-2 text-xs text-gray-600">
                <div className="flex justify-between">
                  <span>Total Items:</span>
                  <span className="font-semibold">{items.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Quantity:</span>
                  <span className="font-semibold">{items.reduce((sum, item) => sum + item.quantity, 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Avg Discount:</span>
                  <span className="font-semibold">
                    {totals.subtotal > 0 ? ((totals.totalDiscount / totals.subtotal) * 100).toFixed(2) : '0.00'}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Avg Tax Rate:</span>
                  <span className="font-semibold">
                    {(totals.subtotal - totals.totalDiscount) > 0 
                      ? ((totals.totalTax / (totals.subtotal - totals.totalDiscount)) * 100).toFixed(2) 
                      : '0.00'}%
                  </span>
                </div>
              </div>

              {/* Savings Indicator */}
              {totals.totalDiscount > 0 && (
                <div className="mt-3 p-2 bg-yellow-50 border border-yellow-300 rounded text-center">
                  <div className="text-xs text-yellow-800">
                    💵 <span className="font-semibold">You Saved:</span> ₹{totals.totalDiscount.toFixed(2)} 
                    <span className="ml-1">
                      ({((totals.totalDiscount / totals.subtotal) * 100).toFixed(2)}%)
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
