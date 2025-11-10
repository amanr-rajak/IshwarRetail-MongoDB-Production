"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { toast } from "sonner"
import { formatCurrency } from "@/lib/utils"
import { Search, Plus, Minus, Trash2, ShoppingCart, CreditCard, Banknote, Smartphone, UserPlus, X } from "lucide-react"

interface Item {
  id: string
  sku: string
  name: string
  sellingPrice: number
  barcode?: string
  category?: { name: string }
  brand?: { name: string }
}

interface CartItem extends Item {
  quantity: number
  discount: number
  total: number
}

interface Customer {
  id: string
  name: string
  phone: string
  email?: string
}

export default function POSSalesPage() {
  const [items, setItems] = useState<Item[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(false)
  const [paymentDialog, setPaymentDialog] = useState(false)
  const [customerSearchDialog, setCustomerSearchDialog] = useState(false)
  const [customerSearch, setCustomerSearch] = useState("")
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([])
  const [paymentMethod, setPaymentMethod] = useState("CASH")
  const [cashTendered, setCashTendered] = useState("")

  useEffect(() => {
    fetchItems()
    fetchCustomers()
  }, [])

  const fetchItems = async () => {
    try {
      const response = await fetch('/api/pos/items/search')
      if (response.ok) {
        const data = await response.json()
        setItems(data)
      }
    } catch (error) {
      console.error('Failed to fetch items:', error)
    }
  }

  const fetchCustomers = async () => {
    try {
      const response = await fetch('/api/admin/master/customers')
      if (response.ok) {
        const data = await response.json()
        setCustomers(data)
      }
    } catch (error) {
      console.error('Failed to fetch customers:', error)
    }
  }

  const searchItems = async (query: string) => {
    if (query.length < 2) {
      fetchItems()
      return
    }

    try {
      const response = await fetch(`/api/pos/items/search?q=${encodeURIComponent(query)}`)
      if (response.ok) {
        const data = await response.json()
        setItems(data)
      }
    } catch (error) {
      console.error('Failed to search items:', error)
    }
  }

  const handleCustomerSearch = (query: string) => {
    setCustomerSearch(query)
    if (query.length < 2) {
      setFilteredCustomers(customers)
      return
    }

    const filtered = customers.filter(customer => 
      customer.name.toLowerCase().includes(query.toLowerCase()) ||
      customer.phone.includes(query) ||
      (customer.email && customer.email.toLowerCase().includes(query.toLowerCase()))
    )
    setFilteredCustomers(filtered)
  }

  const selectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer)
    setCustomerSearchDialog(false)
    setCustomerSearch("")
    toast.success(`Customer selected: ${customer.name}`)
  }

  const openCustomerSearch = () => {
    setFilteredCustomers(customers)
    setCustomerSearchDialog(true)
  }

  const addToCart = (item: Item) => {
    const existingItem = cart.find(cartItem => cartItem.id === item.id)
    
    if (existingItem) {
      updateQuantity(item.id, existingItem.quantity + 1)
    } else {
      const cartItem: CartItem = {
        ...item,
        quantity: 1,
        discount: 0,
        total: item.sellingPrice
      }
      setCart([...cart, cartItem])
    }
  }

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId)
      return
    }

    setCart(cart.map(item => {
      if (item.id === itemId) {
        const total = (item.sellingPrice * quantity) - item.discount
        return { ...item, quantity, total: Math.max(0, total) }
      }
      return item
    }))
  }

  const updateDiscount = (itemId: string, discount: number) => {
    setCart(cart.map(item => {
      if (item.id === itemId) {
        const total = (item.sellingPrice * item.quantity) - discount
        return { ...item, discount, total: Math.max(0, total) }
      }
      return item
    }))
  }

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(item => item.id !== itemId))
  }

  const clearCart = () => {
    setCart([])
    setSelectedCustomer(null)
  }

  const calculateTotals = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.sellingPrice * item.quantity), 0)
    const totalDiscount = cart.reduce((sum, item) => sum + item.discount, 0)
    const taxAmount = (subtotal - totalDiscount) * 0.18 // Assuming 18% tax
    const total = subtotal - totalDiscount + taxAmount
    
    return { subtotal, totalDiscount, taxAmount, total }
  }

  const handlePayment = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty')
      return
    }

    setLoading(true)
    try {
      const { subtotal, totalDiscount, taxAmount, total } = calculateTotals()
      
      const saleData = {
        customerId: selectedCustomer?.id,
        channel: 'POS',
        status: 'CONFIRMED',
        subtotal,
        discountTotal: totalDiscount,
        taxTotal: taxAmount,
        total,
        paymentStatus: 'PAID',
        items: cart.map(item => ({
          itemId: item.id,
          quantity: item.quantity,
          unitPrice: item.sellingPrice,
          discountAmount: item.discount,
          total: item.total
        })),
        payment: {
          method: paymentMethod,
          amount: total,
          cashTendered: paymentMethod === 'CASH' ? parseFloat(cashTendered) : total
        }
      }

      const response = await fetch('/api/pos/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saleData)
      })

      if (response.ok) {
        const result = await response.json()
        toast.success(`Sale completed! Invoice: ${result.saleNumber}`)
        clearCart()
        setPaymentDialog(false)
        setCashTendered("")
      } else {
        throw new Error('Failed to process sale')
      }
    } catch {
      toast.error('Failed to process payment')
    } finally {
      setLoading(false)
    }
  }

  const { subtotal, totalDiscount, taxAmount, total } = calculateTotals()
  const changeAmount = paymentMethod === 'CASH' && cashTendered 
    ? Math.max(0, parseFloat(cashTendered) - total)
    : 0

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Panel - Items */}
      <div className="flex-1 p-4">
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search items by name, SKU, or scan barcode..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                searchItems(e.target.value)
              }}
              className="pl-10"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 h-[calc(100vh-120px)] overflow-y-auto">
          {items.map((item) => (
            <Card 
              key={item.id} 
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => addToCart(item)}
            >
              <CardContent className="p-4">
                <div className="text-sm font-medium truncate">{item.name}</div>
                <div className="text-xs text-gray-500 truncate">{item.sku}</div>
                <div className="text-xs text-gray-500 truncate">
                  {item.category?.name} • {item.brand?.name}
                </div>
                <div className="text-lg font-bold text-green-600 mt-2">
                  {formatCurrency(item.sellingPrice)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Right Panel - Cart */}
      <div className="w-96 bg-white border-l flex flex-col">
        <div className="p-4 border-b">
          <h2 className="text-xl font-bold flex items-center">
            <ShoppingCart className="mr-2 h-5 w-5" />
            Cart ({cart.length})
          </h2>
        </div>

        {/* Customer Selection */}
        <div className="p-4 border-b">
          <Label htmlFor="customer" className="mb-2 block">Customer</Label>
          <div className="flex items-center space-x-2">
            <div className="flex-1">
              {selectedCustomer ? (
                <div className="flex items-center justify-between p-2 bg-green-50 border border-green-200 rounded">
                  <div>
                    <div className="font-medium text-sm">{selectedCustomer.name}</div>
                    <div className="text-xs text-gray-500">{selectedCustomer.phone}</div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedCustomer(null)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="p-2 bg-gray-50 border rounded text-sm text-gray-500">
                  Walk-in Customer
                </div>
              )}
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={openCustomerSearch}
              className="whitespace-nowrap"
            >
              <UserPlus className="h-4 w-4 mr-1" />
              Search
            </Button>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              Cart is empty. Add items to start a sale.
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {cart.map((item) => (
                <Card key={item.id} className="p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{item.name}</div>
                      <div className="text-xs text-gray-500">{formatCurrency(item.sellingPrice)} each</div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => removeFromCart(item.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="flex items-center space-x-2 mb-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="px-2 py-1 bg-gray-100 rounded text-sm min-w-[40px] text-center">
                      {item.quantity}
                    </span>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="flex items-center space-x-2 mb-2">
                    <Label htmlFor={`discount-${item.id}`} className="text-xs">Discount:</Label>
                    <Input
                      id={`discount-${item.id}`}
                      type="number"
                      value={item.discount}
                      onChange={(e) => updateDiscount(item.id, parseFloat(e.target.value) || 0)}
                      className="h-8 text-xs"
                      placeholder="0.00"
                    />
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-bold">{formatCurrency(item.total)}</div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Cart Summary */}
        {cart.length > 0 && (
          <div className="border-t p-4 space-y-3">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Discount:</span>
                <span className="text-red-600">-{formatCurrency(totalDiscount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (18%):</span>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg border-t pt-2">
                <span>Total:</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
            
            <div className="space-y-2">
              <Button 
                className="w-full" 
                onClick={() => setPaymentDialog(true)}
                disabled={cart.length === 0}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Proceed to Payment
              </Button>
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={clearCart}
              >
                Clear Cart
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Payment Dialog */}
      <Dialog open={paymentDialog} onOpenChange={setPaymentDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-center py-4 border rounded bg-gray-50">
              <div className="text-2xl font-bold">{formatCurrency(total)}</div>
              <div className="text-sm text-gray-600">Amount Due</div>
            </div>

            <div>
              <Label htmlFor="paymentMethod">Payment Method</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">
                    <div className="flex items-center">
                      <Banknote className="mr-2 h-4 w-4" />
                      Cash
                    </div>
                  </SelectItem>
                  <SelectItem value="CARD">
                    <div className="flex items-center">
                      <CreditCard className="mr-2 h-4 w-4" />
                      Card
                    </div>
                  </SelectItem>
                  <SelectItem value="UPI">
                    <div className="flex items-center">
                      <Smartphone className="mr-2 h-4 w-4" />
                      UPI
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {paymentMethod === 'CASH' && (
              <div>
                <Label htmlFor="cashTendered">Cash Received</Label>
                <Input
                  id="cashTendered"
                  type="number"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  placeholder={total.toString()}
                />
                {changeAmount > 0 && (
                  <div className="mt-2 text-sm">
                    <strong>Change: {formatCurrency(changeAmount)}</strong>
                  </div>
                )}
              </div>
            )}

            <div className="flex space-x-3">
              <Button 
                variant="outline" 
                onClick={() => setPaymentDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={handlePayment} 
                disabled={loading || (paymentMethod === 'CASH' && (!cashTendered || parseFloat(cashTendered) < total))}
                className="flex-1"
              >
                {loading ? 'Processing...' : 'Complete Sale'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Customer Search Dialog */}
      <Dialog open={customerSearchDialog} onOpenChange={setCustomerSearchDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Search Customer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, phone, or email..."
                value={customerSearch}
                onChange={(e) => handleCustomerSearch(e.target.value)}
                className="pl-10"
                autoFocus
              />
            </div>

            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredCustomers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {customerSearch ? 'No customers found' : 'No customers available'}
                </div>
              ) : (
                filteredCustomers.map((customer) => (
                  <div
                    key={customer.id}
                    onClick={() => selectCustomer(customer)}
                    className="p-3 border rounded hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{customer.name}</div>
                        <div className="text-sm text-gray-600">{customer.phone}</div>
                        {customer.email && (
                          <div className="text-xs text-gray-500">{customer.email}</div>
                        )}
                      </div>
                      <Button variant="outline" size="sm">
                        Select
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-between pt-4 border-t">
              <Button 
                variant="outline" 
                onClick={() => {
                  setCustomerSearchDialog(false)
                  setCustomerSearch("")
                }}
              >
                Cancel
              </Button>
              <Button 
                variant="outline"
                onClick={() => {
                  setSelectedCustomer(null)
                  setCustomerSearchDialog(false)
                  setCustomerSearch("")
                  toast.info('Walk-in customer selected')
                }}
              >
                Continue as Walk-in
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}