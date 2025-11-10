/**
 * Enhanced POS Sales Interface
 * 
 * Modern, responsive POS interface with modular components
 */

"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { formatCurrency } from "@/lib/utils"
import { 
  Search, Plus, Minus, Trash2, ShoppingCart, CreditCard, 
  Banknote, Smartphone, Users, Scan, Calculator, 
  Receipt, Clock, Percent, Tag, Package, X
} from "lucide-react"

// Import our enhanced components
import { ProductSearch } from "@/components/pos/product-search"
import { ShoppingCart as Cart } from "@/components/pos/shopping-cart" 
import PaymentScreen from "@/components/pos/payment-screen"
import { CustomerSelect } from "@/components/pos/customer-select"
import { QuickActions } from "@/components/pos/quick-actions"
import { POSHeader } from "@/components/pos/pos-header"
import { SalesMetrics } from "@/components/pos/sales-metrics"

// Types
interface Item {
  id: string
  sku: string
  name: string
  sellingPrice: number
  mrp: number
  barcode?: string
  category?: { name: string }
  brand?: { name: string }
  inventory?: { quantity: number }
  images?: string[]
  taxRate?: number
}

interface CartItem extends Item {
  cartId: string
  quantity: number
  unitPrice: number
  discount: number
  discountType: 'AMOUNT' | 'PERCENT'
  taxAmount: number
  lineTotal: number
}

interface Customer {
  id: string
  code: string
  name: string
  phone: string
  email?: string
  loyaltyPoints?: number
  loyaltyTier?: string
}

interface PaymentMethod {
  type: 'CASH' | 'CARD' | 'UPI' | 'WALLET' | 'LOYALTY_POINTS'
  amount: number
  reference?: string
  cardType?: string
  cardLast4?: string
}

export default function EnhancedPOSSalesPage() {
  // Core state
  const [cart, setCart] = useState<CartItem[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(false)
  
  // UI state
  const [activePanel, setActivePanel] = useState<'search' | 'payment' | 'customer'>('search')
  const [searchQuery, setSearchQuery] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)

  // Calculate cart totals
  const cartTotals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0)
    const totalDiscount = cart.reduce((sum, item) => {
      if (item.discountType === 'PERCENT') {
        return sum + ((item.unitPrice * item.quantity) * (item.discount / 100))
      }
      return sum + item.discount
    }, 0)
    const totalTax = cart.reduce((sum, item) => sum + item.taxAmount, 0)
    const total = subtotal - totalDiscount + totalTax
    
    return {
      subtotal,
      totalDiscount,
      totalTax,
      total,
      itemCount: cart.reduce((sum, item) => sum + item.quantity, 0)
    }
  }, [cart])

  // Add item to cart
  const addToCart = useCallback((item: Item, quantity = 1) => {
    const cartId = `cart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    // Check if item already exists in cart
    const existingIndex = cart.findIndex(cartItem => cartItem.id === item.id)
    
    if (existingIndex >= 0) {
      const updatedCart = [...cart]
      updatedCart[existingIndex].quantity += quantity
      updatedCart[existingIndex].lineTotal = 
        updatedCart[existingIndex].quantity * updatedCart[existingIndex].unitPrice
      setCart(updatedCart)
      toast.success(`Added ${quantity} more ${item.name} to cart`)
    } else {
      const taxAmount = (item.sellingPrice * quantity * (item.taxRate || 0)) / 100
      const cartItem: CartItem = {
        ...item,
        cartId,
        quantity,
        unitPrice: item.sellingPrice,
        discount: 0,
        discountType: 'AMOUNT',
        taxAmount,
        lineTotal: item.sellingPrice * quantity
      }
      setCart(prev => [...prev, cartItem])
      toast.success(`Added ${item.name} to cart`)
    }
  }, [cart])

  // Update cart item
  const updateCartItem = useCallback((cartId: string, updates: Partial<CartItem>) => {
    setCart(prev => prev.map(item => {
      if (item.cartId === cartId) {
        const updated = { ...item, ...updates }
        // Recalculate line total and tax
        const baseAmount = updated.quantity * updated.unitPrice
        let discountAmount = 0
        
        if (updated.discountType === 'PERCENT') {
          discountAmount = (baseAmount * updated.discount) / 100
        } else {
          discountAmount = updated.discount
        }
        
        const discountedAmount = baseAmount - discountAmount
        const taxAmount = (discountedAmount * (updated.taxRate || 0)) / 100
        
        updated.taxAmount = taxAmount
        updated.lineTotal = discountedAmount + taxAmount
        
        return updated
      }
      return item
    }))
  }, [])

  // Remove item from cart
  const removeFromCart = useCallback((cartId: string) => {
    setCart(prev => prev.filter(item => item.cartId !== cartId))
    toast.success("Item removed from cart")
  }, [])

  // Clear entire cart
  const clearCart = useCallback(() => {
    setCart([])
    setSelectedCustomer(null)
    toast.success("Cart cleared")
  }, [])

  // Process sale
  const processSale = useCallback(async (payments: PaymentMethod[]) => {
    if (cart.length === 0) {
      toast.error("Cart is empty")
      return
    }

    setIsProcessing(true)
    try {
      const saleData = {
        customer: selectedCustomer,
        items: cart,
        payments,
        totals: cartTotals
      }

      const response = await fetch('/api/pos/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saleData)
      })

      if (!response.ok) {
        throw new Error('Failed to process sale')
      }

      const result = await response.json()
      
      toast.success(`Sale completed! Total: ${formatCurrency(cartTotals.total)}`)
      
      // Clear cart and reset
      clearCart()
      setActivePanel('search')
      
      // Could trigger receipt printing here
      
    } catch (error) {
      console.error('Sale processing error:', error)
      toast.error('Failed to process sale')
    } finally {
      setIsProcessing(false)
    }
  }, [cart, selectedCustomer, cartTotals, clearCart])

  return (
    <div className="h-screen bg-gray-50 flex flex-col overflow-hidden">
      {/* Header */}
      <POSHeader
        cartTotal={cartTotals.total}
        itemCount={cartTotals.itemCount}
        selectedCustomer={selectedCustomer}
        onCustomerClick={() => setActivePanel('customer')}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Product Search & Quick Actions */}
        <div className="w-2/3 flex flex-col border-r bg-white">
          {/* Search Bar */}
          <div className="p-4 border-b bg-white">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search products by name, SKU, or barcode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12 text-lg"
              />
              <Button 
                size="sm" 
                className="absolute right-2 top-2"
                variant="outline"
              >
                <Scan className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Product Grid */}
          <div className="flex-1 overflow-auto">
            <ProductSearch
              searchQuery={searchQuery}
              onAddToCart={addToCart}
              onItemSelect={(item: Item) => addToCart(item, 1)}
            />
          </div>

          {/* Quick Actions Bar */}
          <QuickActions
            onClearCart={clearCart}
            onHoldSale={() => toast.info("Hold sale functionality coming soon")}
            onRecallSale={() => toast.info("Recall sale functionality coming soon")}
            disabled={isProcessing}
          />
        </div>

        {/* Right Panel - Cart & Actions */}
        <div className="w-1/3 flex flex-col bg-white">
          {/* Customer Selection */}
          <div className="p-4 border-b">
            <CustomerSelect
              selectedCustomer={selectedCustomer}
              onCustomerSelect={(customer: Customer) => setSelectedCustomer(customer)}
              onCustomerClear={() => setSelectedCustomer(null)}
            />
          </div>

          {/* Shopping Cart */}
          <div className="flex-1 overflow-hidden">
            <Cart
              items={cart}
              onUpdateItem={updateCartItem}
              onRemoveItem={removeFromCart}
              totals={cartTotals}
            />
          </div>

          {/* Payment Section */}
          <div className="border-t bg-gray-50">
            {cart.length > 0 ? (
              <PaymentScreen
                total={cartTotals.total}
                onPayment={processSale}
                disabled={isProcessing}
                loading={isProcessing}
              />
            ) : (
              <div className="p-6 text-center text-gray-500">
                <ShoppingCart className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">Add items to cart to proceed</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer - Sales Metrics */}
      <SalesMetrics className="border-t bg-white" />
    </div>
  )
}