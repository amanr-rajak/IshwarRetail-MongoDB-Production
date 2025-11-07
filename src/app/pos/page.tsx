"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  ShoppingCart, 
  CreditCard,
  Banknote,
  QrCode,
  Calculator,
  User,
  Scan
} from "lucide-react"

interface CartItem {
  id: string
  itemId: string
  name: string
  price: number
  quantity: number
  total: number
  tax: number
}

interface Customer {
  id: string
  name: string
  phone: string
  email?: string
}

interface POSItem {
  id: string
  name: string
  sku: string
  price: number
  stock: number
  barcode?: string
}

export default function POSPage() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [items, setItems] = useState<POSItem[]>([])
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'upi'>('cash')
  const [amountTendered, setAmountTendered] = useState("")

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + item.total, 0)
  const totalTax = cart.reduce((sum, item) => sum + item.tax, 0)
  const grandTotal = subtotal + totalTax
  const changeAmount = amountTendered ? parseFloat(amountTendered) - grandTotal : 0

  // Fetch items based on search
  const searchItems = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setItems([])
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
  }, [])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchItems(searchQuery)
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery, searchItems])

  // Add item to cart
  const addToCart = (item: POSItem) => {
    const existingItem = cart.find(cartItem => cartItem.itemId === item.id)
    
    if (existingItem) {
      updateCartQuantity(existingItem.id, existingItem.quantity + 1)
    } else {
      const newCartItem: CartItem = {
        id: `cart-${Date.now()}-${Math.random()}`,
        itemId: item.id,
        name: item.name,
        price: item.price,
        quantity: 1,
        total: item.price,
        tax: item.price * 0.18 // 18% tax for demo
      }
      setCart(prev => [...prev, newCartItem])
    }
    
    // Clear search after adding
    setSearchQuery("")
    setItems([])
  }

  // Update cart item quantity
  const updateCartQuantity = (cartItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(cartItemId)
      return
    }

    setCart(prev => 
      prev.map(item => {
        if (item.id === cartItemId) {
          const total = item.price * newQuantity
          return {
            ...item,
            quantity: newQuantity,
            total: total,
            tax: total * 0.18
          }
        }
        return item
      })
    )
  }

  // Remove item from cart
  const removeFromCart = (cartItemId: string) => {
    setCart(prev => prev.filter(item => item.id !== cartItemId))
  }

  // Clear entire cart
  const clearCart = () => {
    setCart([])
    setCustomer(null)
    setAmountTendered("")
  }

  // Process sale
  const processSale = async () => {
    if (cart.length === 0) return

    try {
      const saleData = {
        items: cart.map(item => ({
          itemId: item.itemId,
          quantity: item.quantity,
          unitPrice: item.price,
          total: item.total
        })),
        customerId: customer?.id,
        paymentMethod,
        amountTendered: paymentMethod === 'cash' ? parseFloat(amountTendered) : grandTotal,
        subtotal,
        taxTotal: totalTax,
        total: grandTotal
      }

      const response = await fetch('/api/pos/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saleData)
      })

      if (response.ok) {
        const result = await response.json()
        alert(`Sale completed! Receipt #${result.saleNumber}`)
        clearCart()
      } else {
        throw new Error('Failed to process sale')
      }
    } catch (error) {
      console.error('Sale processing error:', error)
      alert('Failed to process sale. Please try again.')
    }
  }

  return (
    <div className="flex h-full">
      {/* Left Panel - Product Search & Cart */}
      <div className="flex-1 flex flex-col p-4 space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            className="pl-10 text-lg py-6"
            placeholder="Search products by name, SKU, or scan barcode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Button 
            className="absolute right-2 top-2" 
            size="sm"
            variant="outline"
          >
            <Scan className="h-4 w-4" />
          </Button>
        </div>

        {/* Search Results */}
        {items.length > 0 && (
          <Card className="max-h-60 overflow-y-auto">
            <CardContent className="p-2">
              {items.map(item => (
                <div
                  key={item.id}
                  className="flex justify-between items-center p-3 hover:bg-gray-50 cursor-pointer border-b last:border-0"
                  onClick={() => addToCart(item)}
                >
                  <div>
                    <div className="font-medium">{item.name}</div>
                    <div className="text-sm text-gray-600">{item.sku}</div>
                    <div className="text-xs text-gray-500">Stock: {item.stock}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">₹{item.price.toLocaleString()}</div>
                    <Button size="sm" className="mt-1">
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Shopping Cart */}
        <Card className="flex-1">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShoppingCart className="h-5 w-5" />
                <span>Cart ({cart.length} items)</span>
              </div>
              {cart.length > 0 && (
                <Button variant="outline" size="sm" onClick={clearCart}>
                  <Trash2 className="h-4 w-4 mr-1" />
                  Clear
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                Cart is empty. Search and add products.
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map(item => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium">{item.name}</div>
                      <div className="text-sm text-gray-600">₹{item.price} each</div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <div className="w-20 text-right font-semibold">
                        ₹{item.total.toLocaleString()}
                      </div>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right Panel - Totals & Payment */}
      <div className="w-80 p-4 bg-white border-l">
        <div className="space-y-4">
          {/* Customer Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <User className="h-4 w-4 mr-2" />
                Customer
              </CardTitle>
            </CardHeader>
            <CardContent>
              {customer ? (
                <div className="space-y-2">
                  <div className="font-medium">{customer.name}</div>
                  <div className="text-sm text-gray-600">{customer.phone}</div>
                  <Button variant="outline" size="sm" onClick={() => setCustomer(null)}>
                    Change Customer
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full">
                  <User className="h-4 w-4 mr-2" />
                  Select Customer
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Order Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₹{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (18%):</span>
                  <span>₹{totalTax.toLocaleString()}</span>
                </div>
                <hr />
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total:</span>
                  <span>₹{grandTotal.toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Section */}
          {cart.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Payment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant={paymentMethod === 'cash' ? 'default' : 'outline'}
                    onClick={() => setPaymentMethod('cash')}
                    className="flex flex-col items-center p-3"
                  >
                    <Banknote className="h-5 w-5 mb-1" />
                    <span className="text-xs">Cash</span>
                  </Button>
                  <Button
                    variant={paymentMethod === 'card' ? 'default' : 'outline'}
                    onClick={() => setPaymentMethod('card')}
                    className="flex flex-col items-center p-3"
                  >
                    <CreditCard className="h-5 w-5 mb-1" />
                    <span className="text-xs">Card</span>
                  </Button>
                  <Button
                    variant={paymentMethod === 'upi' ? 'default' : 'outline'}
                    onClick={() => setPaymentMethod('upi')}
                    className="flex flex-col items-center p-3"
                  >
                    <QrCode className="h-5 w-5 mb-1" />
                    <span className="text-xs">UPI</span>
                  </Button>
                </div>

                {paymentMethod === 'cash' && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Amount Tendered</label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={amountTendered}
                      onChange={(e) => setAmountTendered(e.target.value)}
                    />
                    {amountTendered && (
                      <div className="text-sm">
                        <div className="flex justify-between">
                          <span>Change:</span>
                          <span className={changeAmount >= 0 ? 'text-green-600' : 'text-red-600'}>
                            ₹{Math.abs(changeAmount).toLocaleString()}
                            {changeAmount < 0 && ' (Insufficient)'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <Button 
                  className="w-full py-6 text-lg font-semibold"
                  onClick={processSale}
                  disabled={
                    cart.length === 0 || 
                    (paymentMethod === 'cash' && changeAmount < 0)
                  }
                >
                  <Calculator className="h-5 w-5 mr-2" />
                  Complete Sale - ₹{grandTotal.toLocaleString()}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}