"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable } from "@/components/ui/data-table"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Plus, Trash2 } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

interface Discount {
  id: string
  name: string
  description?: string
  code?: string
  type: string
  percentageOff?: number
  fixedAmountOff?: number
  buyQuantity?: number
  getQuantity?: number
  minOrderAmount?: number
  maxDiscount?: number
  maxUsageCount?: number
  usagePerCustomer?: number
  currentUsage: number
  startDate: string
  endDate: string
  isActive: boolean
  priority: number
  usageHistory: Array<{
    id: string
    discountAmount: number
    usedAt: string
    customer?: { name: string }
  }>
}

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingDiscount, setEditingDiscount] = useState<Discount | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    code: '',
    type: 'PERCENTAGE',
    percentageOff: '',
    fixedAmountOff: '',
    buyQuantity: '',
    getQuantity: '',
    minOrderAmount: '',
    maxDiscount: '',
    maxUsageCount: '',
    usagePerCustomer: '',
    startDate: new Date(),
    endDate: new Date(),
    priority: '0',
    isActive: true
  })

  useEffect(() => {
    fetchDiscounts()
  }, [])

  const fetchDiscounts = async () => {
    try {
      const response = await fetch('/api/admin/discounts')
      const data = await response.json()
      setDiscounts(data.discounts || [])
    } catch (error) {
      toast.error('Failed to fetch discounts')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const url = editingDiscount 
        ? `/api/admin/discounts/${editingDiscount.id}` 
        : '/api/admin/discounts'
      
      const method = editingDiscount ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          startDate: formData.startDate.toISOString(),
          endDate: formData.endDate.toISOString()
        })
      })

      if (response.ok) {
        toast.success(editingDiscount ? 'Discount updated' : 'Discount created')
        setDialogOpen(false)
        resetForm()
        fetchDiscounts()
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save discount')
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save discount')
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      code: '',
      type: 'PERCENTAGE',
      percentageOff: '',
      fixedAmountOff: '',
      buyQuantity: '',
      getQuantity: '',
      minOrderAmount: '',
      maxDiscount: '',
      maxUsageCount: '',
      usagePerCustomer: '',
      startDate: new Date(),
      endDate: new Date(),
      priority: '0',
      isActive: true
    })
    setEditingDiscount(null)
  }

  const handleEdit = (discount: Discount) => {
    setEditingDiscount(discount)
    setFormData({
      name: discount.name,
      description: discount.description || '',
      code: discount.code || '',
      type: discount.type,
      percentageOff: discount.percentageOff?.toString() || '',
      fixedAmountOff: discount.fixedAmountOff?.toString() || '',
      buyQuantity: discount.buyQuantity?.toString() || '',
      getQuantity: discount.getQuantity?.toString() || '',
      minOrderAmount: discount.minOrderAmount?.toString() || '',
      maxDiscount: discount.maxDiscount?.toString() || '',
      maxUsageCount: discount.maxUsageCount?.toString() || '',
      usagePerCustomer: discount.usagePerCustomer?.toString() || '',
      startDate: new Date(discount.startDate),
      endDate: new Date(discount.endDate),
      priority: discount.priority.toString(),
      isActive: discount.isActive
    })
    setDialogOpen(true)
  }

  const getDiscountTypeDisplay = (type: string) => {
    switch (type) {
      case 'PERCENTAGE': return 'Percentage Off'
      case 'FIXED_AMOUNT': return 'Fixed Amount Off'
      case 'BUY_X_GET_Y': return 'Buy X Get Y Free'
      case 'BULK_QUANTITY': return 'Bulk Discount'
      default: return type
    }
  }

  const getDiscountValue = (discount: Discount) => {
    switch (discount.type) {
      case 'PERCENTAGE':
        return `${discount.percentageOff}% off`
      case 'FIXED_AMOUNT':
        return `₹${discount.fixedAmountOff} off`
      case 'BUY_X_GET_Y':
        return `Buy ${discount.buyQuantity} Get ${discount.getQuantity} Free`
      case 'BULK_QUANTITY':
        return `${discount.percentageOff}% off on ${discount.buyQuantity}+ items`
      default:
        return 'N/A'
    }
  }

  const columns = [
    { 
      header: 'Name', 
      accessorKey: 'name' as keyof Discount
    },
    { 
      header: 'Code', 
      accessorKey: 'code' as keyof Discount,
      cell: (value: string) => value || '-'
    },
    { 
      header: 'Type', 
      accessorKey: 'type' as keyof Discount,
      cell: (value: string) => (
        <Badge variant="outline">{getDiscountTypeDisplay(value)}</Badge>
      )
    },
    { 
      header: 'Value', 
      accessorKey: 'id' as keyof Discount,
      cell: (value: string, discount: Discount) => getDiscountValue(discount)
    },
    { 
      header: 'Usage', 
      accessorKey: 'currentUsage' as keyof Discount,
      cell: (value: number, discount: Discount) => (
        <span>
          {value} / {discount.maxUsageCount || '∞'}
        </span>
      )
    },
    { 
      header: 'Status', 
      accessorKey: 'isActive' as keyof Discount,
      cell: (value: boolean, discount: Discount) => {
        const now = new Date()
        const startDate = new Date(discount.startDate)
        const endDate = new Date(discount.endDate)
        
        if (!value) {
          return <Badge variant="secondary">Inactive</Badge>
        }
        
        if (now < startDate) {
          return <Badge variant="secondary">Scheduled</Badge>
        }
        
        if (now > endDate) {
          return <Badge variant="destructive">Expired</Badge>
        }
        
        return <Badge variant="default">Active</Badge>
      }
    }
  ]

  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Discounts & Offers</h1>
          <p className="text-muted-foreground">
            Manage discount codes, promotional offers, and special deals
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Add Discount
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingDiscount ? 'Edit Discount' : 'Add New Discount'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Discount Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="code">Discount Code</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})}
                    placeholder="Optional promo code"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Discount Type *</Label>
                <Select 
                  value={formData.type} 
                  onValueChange={(value) => setFormData({...formData, type: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Percentage Off</SelectItem>
                    <SelectItem value="FIXED_AMOUNT">Fixed Amount Off</SelectItem>
                    <SelectItem value="BUY_X_GET_Y">Buy X Get Y Free (10+1 Offers)</SelectItem>
                    <SelectItem value="BULK_QUANTITY">Bulk Quantity Discount</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Conditional fields based on discount type */}
              {formData.type === 'PERCENTAGE' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="percentageOff">Percentage Off *</Label>
                    <Input
                      id="percentageOff"
                      type="number"
                      step="0.01"
                      max="100"
                      value={formData.percentageOff}
                      onChange={(e) => setFormData({...formData, percentageOff: e.target.value})}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxDiscount">Maximum Discount Amount</Label>
                    <Input
                      id="maxDiscount"
                      type="number"
                      step="0.01"
                      value={formData.maxDiscount}
                      onChange={(e) => setFormData({...formData, maxDiscount: e.target.value})}
                    />
                  </div>
                </div>
              )}

              {formData.type === 'FIXED_AMOUNT' && (
                <div className="space-y-2">
                  <Label htmlFor="fixedAmountOff">Fixed Amount Off *</Label>
                  <Input
                    id="fixedAmountOff"
                    type="number"
                    step="0.01"
                    value={formData.fixedAmountOff}
                    onChange={(e) => setFormData({...formData, fixedAmountOff: e.target.value})}
                    required
                  />
                </div>
              )}

              {formData.type === 'BUY_X_GET_Y' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="buyQuantity">Buy Quantity *</Label>
                    <Input
                      id="buyQuantity"
                      type="number"
                      min="1"
                      value={formData.buyQuantity}
                      onChange={(e) => setFormData({...formData, buyQuantity: e.target.value})}
                      required
                      placeholder="e.g., 10"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="getQuantity">Get Free Quantity *</Label>
                    <Input
                      id="getQuantity"
                      type="number"
                      min="1"
                      value={formData.getQuantity}
                      onChange={(e) => setFormData({...formData, getQuantity: e.target.value})}
                      required
                      placeholder="e.g., 1"
                    />
                  </div>
                </div>
              )}

              {formData.type === 'BULK_QUANTITY' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="buyQuantity">Minimum Quantity *</Label>
                    <Input
                      id="buyQuantity"
                      type="number"
                      min="1"
                      value={formData.buyQuantity}
                      onChange={(e) => setFormData({...formData, buyQuantity: e.target.value})}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="percentageOff">Discount Percentage *</Label>
                    <Input
                      id="percentageOff"
                      type="number"
                      step="0.01"
                      max="100"
                      value={formData.percentageOff}
                      onChange={(e) => setFormData({...formData, percentageOff: e.target.value})}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minOrderAmount">Minimum Order Amount</Label>
                  <Input
                    id="minOrderAmount"
                    type="number"
                    step="0.01"
                    value={formData.minOrderAmount}
                    onChange={(e) => setFormData({...formData, minOrderAmount: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Input
                    id="priority"
                    type="number"
                    value={formData.priority}
                    onChange={(e) => setFormData({...formData, priority: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxUsageCount">Total Usage Limit</Label>
                  <Input
                    id="maxUsageCount"
                    type="number"
                    min="1"
                    value={formData.maxUsageCount}
                    onChange={(e) => setFormData({...formData, maxUsageCount: e.target.value})}
                    placeholder="Leave empty for unlimited"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="usagePerCustomer">Usage Per Customer</Label>
                  <Input
                    id="usagePerCustomer"
                    type="number"
                    min="1"
                    value={formData.usagePerCustomer}
                    onChange={(e) => setFormData({...formData, usagePerCustomer: e.target.value})}
                    placeholder="Leave empty for unlimited"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(formData.startDate, "PPP")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={formData.startDate}
                        onSelect={(date) => date && setFormData({...formData, startDate: date})}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>End Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(formData.endDate, "PPP")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={formData.endDate}
                        onSelect={(date) => date && setFormData({...formData, endDate: date})}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingDiscount ? 'Update' : 'Create'} Discount
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Active Discounts</CardTitle>
            <CardDescription>
              Manage your promotional discounts, coupon codes, and special offers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              data={discounts}
              columns={columns}
              searchKey="name"
              onEdit={handleEdit}
              onDelete={(discount) => {
                // Handle delete
                console.log('Delete discount:', discount)
              }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}