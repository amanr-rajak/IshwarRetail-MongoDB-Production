/**
 * Shopping Cart Component
 * 
 * Displays cart items with quantity controls and totals
 */

"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { formatCurrency } from "@/lib/utils"
import { 
  Minus, Plus, Trash2, ShoppingCart as ShoppingCartIcon, 
  Package, Percent, Calculator 
} from "lucide-react"
import { toast } from "sonner"
import { useState } from "react"

interface CartItem {
  cartId: string
  id: string
  sku: string
  name: string
  sellingPrice: number
  mrp: number
  quantity: number
  unitPrice: number
  discount: number
  discountType: 'AMOUNT' | 'PERCENT'
  taxAmount: number
  lineTotal: number
  category?: { name: string }
  brand?: { name: string }
  inventory?: { quantity: number }
}

interface CartTotals {
  subtotal: number
  totalDiscount: number
  totalTax: number
  total: number
  itemCount: number
}

interface ShoppingCartProps {
  items: CartItem[]
  onUpdateItem: (cartId: string, updates: Partial<CartItem>) => void
  onRemoveItem: (cartId: string) => void
  totals: CartTotals
}

export function ShoppingCart({ items, onUpdateItem, onRemoveItem, totals }: ShoppingCartProps) {
  if (items.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-gray-500">
        <ShoppingCartIcon className="h-16 w-16 text-gray-300 mb-4" />
        <h3 className="text-lg font-medium mb-2">Your cart is empty</h3>
        <p className="text-sm text-center">
          Search and add products to get started
        </p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Cart Header */}
      <div className="p-4 border-b bg-gray-50">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center">
            <ShoppingCartIcon className="h-5 w-5 mr-2" />
            Cart ({totals.itemCount} items)
          </h3>
        </div>
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-auto">
        <div className="divide-y">
          {items.map((item) => (
            <CartItemCard
              key={item.cartId}
              item={item}
              onUpdateItem={onUpdateItem}
              onRemoveItem={onRemoveItem}
            />
          ))}
        </div>
      </div>

      {/* Cart Totals */}
      <CartTotals totals={totals} />
    </div>
  )
}

interface CartItemCardProps {
  item: CartItem
  onUpdateItem: (cartId: string, updates: Partial<CartItem>) => void
  onRemoveItem: (cartId: string) => void
}

function CartItemCard({ item, onUpdateItem, onRemoveItem }: CartItemCardProps) {
  const [isEditingQuantity, setIsEditingQuantity] = useState(false)
  const [quantityInput, setQuantityInput] = useState(item.quantity.toString())

  const stockQuantity = item.inventory?.quantity || 0
  const canIncrease = item.quantity < stockQuantity
  
  const updateQuantity = (newQuantity: number) => {
    if (newQuantity <= 0) {
      onRemoveItem(item.cartId)
      return
    }
    
    if (newQuantity > stockQuantity) {
      toast.error(`Only ${stockQuantity} items available`)
      return
    }
    
    onUpdateItem(item.cartId, { quantity: newQuantity })
  }

  const handleQuantitySubmit = () => {
    const newQuantity = parseInt(quantityInput)
    if (isNaN(newQuantity) || newQuantity <= 0) {
      setQuantityInput(item.quantity.toString())
      setIsEditingQuantity(false)
      return
    }
    updateQuantity(newQuantity)
    setIsEditingQuantity(false)
  }

  const applyDiscount = (discount: number, type: 'AMOUNT' | 'PERCENT') => {
    onUpdateItem(item.cartId, { 
      discount, 
      discountType: type 
    })
  }

  return (
    <div className="p-4 hover:bg-gray-50 transition-colors">
      <div className="space-y-3">
        {/* Item Header */}
        <div className="flex justify-between items-start">
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-sm leading-tight">{item.name}</h4>
            <p className="text-xs text-gray-500">{item.sku}</p>
            {(item.category || item.brand) && (
              <div className="flex items-center gap-2 mt-1">
                {item.category && (
                  <Badge variant="outline" className="text-xs">
                    {item.category.name}
                  </Badge>
                )}
                {item.brand && (
                  <span className="text-xs text-gray-500">{item.brand.name}</span>
                )}
              </div>
            )}
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onRemoveItem(item.cartId)}
            className="text-red-500 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        {/* Quantity Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => updateQuantity(item.quantity - 1)}
              disabled={item.quantity <= 1}
            >
              <Minus className="h-3 w-3" />
            </Button>
            
            {isEditingQuantity ? (
              <Input
                type="number"
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                onBlur={handleQuantitySubmit}
                onKeyPress={(e) => e.key === 'Enter' && handleQuantitySubmit()}
                className="w-16 text-center text-sm"
                min="1"
                max={stockQuantity}
                autoFocus
              />
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsEditingQuantity(true)
                  setQuantityInput(item.quantity.toString())
                }}
                className="w-16 text-center font-medium"
              >
                {item.quantity}
              </Button>
            )}
            
            <Button
              size="sm"
              variant="outline"
              onClick={() => updateQuantity(item.quantity + 1)}
              disabled={!canIncrease}
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>

          <div className="text-right">
            <div className="font-semibold text-sm">
              {formatCurrency(item.lineTotal)}
            </div>
            <div className="text-xs text-gray-500">
              {formatCurrency(item.unitPrice)} each
            </div>
          </div>
        </div>

        {/* Pricing Breakdown */}
        <div className="text-xs space-y-1">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span>{formatCurrency(item.quantity * item.unitPrice)}</span>
          </div>
          
          {item.discount > 0 && (
            <div className="flex justify-between text-green-600">
              <span>
                Discount ({item.discountType === 'PERCENT' ? `${item.discount}%` : formatCurrency(item.discount)}):
              </span>
              <span>
                -{formatCurrency(
                  item.discountType === 'PERCENT' 
                    ? (item.quantity * item.unitPrice * item.discount) / 100
                    : item.discount
                )}
              </span>
            </div>
          )}
          
          {item.taxAmount > 0 && (
            <div className="flex justify-between text-gray-600">
              <span>Tax:</span>
              <span>{formatCurrency(item.taxAmount)}</span>
            </div>
          )}
        </div>

        {/* Quick Discount Actions */}
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => applyDiscount(5, 'PERCENT')}
            className="text-xs px-2 py-1"
          >
            <Percent className="h-3 w-3 mr-1" />
            5%
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => applyDiscount(10, 'PERCENT')}
            className="text-xs px-2 py-1"
          >
            <Percent className="h-3 w-3 mr-1" />
            10%
          </Button>
        </div>
      </div>
    </div>
  )
}

interface CartTotalsProps {
  totals: CartTotals
}

function CartTotals({ totals }: CartTotalsProps) {
  return (
    <div className="border-t bg-gray-50">
      <div className="p-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span>Subtotal:</span>
          <span>{formatCurrency(totals.subtotal)}</span>
        </div>
        
        {totals.totalDiscount > 0 && (
          <div className="flex justify-between text-sm text-green-600">
            <span>Total Discount:</span>
            <span>-{formatCurrency(totals.totalDiscount)}</span>
          </div>
        )}
        
        {totals.totalTax > 0 && (
          <div className="flex justify-between text-sm text-gray-600">
            <span>Total Tax:</span>
            <span>{formatCurrency(totals.totalTax)}</span>
          </div>
        )}
        
        <Separator />
        
        <div className="flex justify-between font-bold text-lg">
          <span>Total:</span>
          <span className="text-green-600">{formatCurrency(totals.total)}</span>
        </div>
        
        <div className="text-xs text-gray-500 text-right">
          {totals.itemCount} item{totals.itemCount !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  )
}