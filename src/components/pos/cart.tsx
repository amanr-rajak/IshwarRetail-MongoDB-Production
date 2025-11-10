'use client'

import { Plus, Minus, Trash2, ShoppingCart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface CartItem {
  id: string
  itemId: string
  name: string
  price: number
  quantity: number
  total: number
  tax: number
}

interface CartProps {
  items: CartItem[]
  onQuantityChange: (cartItemId: string, newQuantity: number) => void
  onRemoveItem: (cartItemId: string) => void
  onClearCart: () => void
}

export function Cart({
  items,
  onQuantityChange,
  onRemoveItem,
  onClearCart,
}: CartProps) {
  const itemCount = items.length
  const subtotal = items.reduce((sum, item) => sum + item.total, 0)
  const totalTax = items.reduce((sum, item) => sum + item.tax, 0)
  const grandTotal = subtotal + totalTax

  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ShoppingCart className="h-5 w-5" />
            <span>Cart ({itemCount} items)</span>
          </div>
          {items.length > 0 && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onClearCart}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Clear
            </Button>
          )}
        </CardTitle>
      </CardHeader>

      {/* Cart Items */}
      <CardContent className="flex-1 overflow-y-auto pb-4">
        {items.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <ShoppingCart className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>Cart is empty</p>
            <p className="text-sm">Search and add products above</p>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div 
                key={item.id} 
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border hover:border-blue-200 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{item.name}</div>
                  <div className="text-xs text-gray-600">
                    ₹{item.price.toLocaleString()} × {item.quantity} = ₹{item.total.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-500">
                    Tax: ₹{item.tax.toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-1 ml-2">
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => onQuantityChange(item.id, item.quantity - 1)}
                    className="h-7 w-7 p-0"
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => onQuantityChange(item.id, item.quantity + 1)}
                    className="h-7 w-7 p-0"
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost"
                    onClick={() => onRemoveItem(item.id)}
                    className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Cart Summary Footer */}
      {items.length > 0 && (
        <div className="border-t p-4 bg-gray-50 space-y-2">
          <div className="flex justify-between text-sm">
            <span>Subtotal:</span>
            <span className="font-medium">₹{subtotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Tax (18%):</span>
            <span className="font-medium">₹{totalTax.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-lg font-bold border-t pt-2">
            <span>Grand Total:</span>
            <span className="text-green-600">₹{grandTotal.toLocaleString()}</span>
          </div>
        </div>
      )}
    </Card>
  )
}
