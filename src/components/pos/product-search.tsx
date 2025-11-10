/**
 * Product Search Component
 * 
 * Handles product search, display and selection for POS
 */

"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { Plus, Package, Tag, Barcode, AlertTriangle } from "lucide-react"
import { toast } from "sonner"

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

export interface ProductSearchProps {
  searchQuery: string
  onAddToCart: (item: Item, quantity?: number) => void
  onItemSelect: (item: Item) => void
}

export function ProductSearch({ searchQuery, onAddToCart, onItemSelect }: ProductSearchProps) {
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch items based on search query
  useEffect(() => {
    const fetchItems = async () => {
      if (!searchQuery.trim() && searchQuery !== "") return

      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/master/items?search=${encodeURIComponent(searchQuery)}&limit=20`
        )
        
        if (!response.ok) {
          throw new Error('Failed to fetch items')
        }
        
        const data = await response.json()
        setItems(data.items || data || [])
      } catch (error) {
        console.error('Error fetching items:', error)
        setError('Failed to load products')
        toast.error('Failed to load products')
      } finally {
        setLoading(false)
      }
    }

    // Debounce search
    const timeoutId = setTimeout(fetchItems, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  // Load initial popular/featured items when no search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      const fetchPopularItems = async () => {
        setLoading(true)
        try {
          const response = await fetch('/api/master/items?limit=20&popular=true')
          if (response.ok) {
            const data = await response.json()
            setItems(data.items || data || [])
          }
        } catch (error) {
          console.error('Error fetching popular items:', error)
        } finally {
          setLoading(false)
        }
      }
      fetchPopularItems()
    }
  }, [searchQuery])

  if (loading) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded mb-2 w-3/4"></div>
                <div className="h-6 bg-gray-200 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-2" />
        <p className="text-red-600">{error}</p>
        <Button 
          variant="outline" 
          onClick={() => window.location.reload()}
          className="mt-2"
        >
          Retry
        </Button>
      </div>
    )
  }

  if (!loading && items.length === 0 && searchQuery.trim()) {
    return (
      <div className="p-6 text-center text-gray-500">
        <Package className="h-12 w-12 mx-auto mb-2 text-gray-300" />
        <p>No products found for "{searchQuery}"</p>
        <p className="text-sm mt-1">Try a different search term</p>
      </div>
    )
  }

  return (
    <div className="p-4">
      {!searchQuery.trim() && (
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">
            Featured Products
          </h3>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <ProductCard
            key={item.id}
            item={item}
            onAddToCart={onAddToCart}
            onSelect={onItemSelect}
          />
        ))}
      </div>
    </div>
  )
}

interface ProductCardProps {
  item: Item
  onAddToCart: (item: Item, quantity?: number) => void
  onSelect: (item: Item) => void
}

function ProductCard({ item, onAddToCart, onSelect }: ProductCardProps) {
  const stockQuantity = item.inventory?.quantity || 0
  const isOutOfStock = stockQuantity <= 0
  const isLowStock = stockQuantity <= 5 && stockQuantity > 0

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (isOutOfStock) {
      toast.error("Product is out of stock")
      return
    }
    onAddToCart(item, 1)
  }

  const handleQuickAdd = (e: React.MouseEvent, quantity: number) => {
    e.stopPropagation()
    if (isOutOfStock) {
      toast.error("Product is out of stock")
      return
    }
    if (quantity > stockQuantity) {
      toast.error(`Only ${stockQuantity} items available`)
      return
    }
    onAddToCart(item, quantity)
  }

  return (
    <Card 
      className={`cursor-pointer hover:shadow-md transition-shadow ${
        isOutOfStock ? 'opacity-60' : ''
      }`}
      onClick={() => onSelect(item)}
    >
      <CardContent className="p-4">
        {/* Product Image */}
        <div className="aspect-square bg-gray-100 rounded-md mb-3 relative overflow-hidden">
          {item.images && item.images.length > 0 ? (
            <img
              src={item.images[0]}
              alt={item.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className="h-12 w-12 text-gray-400" />
            </div>
          )}
          
          {/* Stock badge */}
          <div className="absolute top-2 right-2">
            {isOutOfStock ? (
              <Badge variant="destructive" className="text-xs">
                Out of Stock
              </Badge>
            ) : isLowStock ? (
              <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-800">
                Low Stock
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-xs">
                {stockQuantity} in stock
              </Badge>
            )}
          </div>
        </div>

        {/* Product Info */}
        <div className="space-y-2">
          <div>
            <h4 className="font-semibold text-sm leading-tight">{item.name}</h4>
            <p className="text-xs text-gray-500">{item.sku}</p>
          </div>

          {/* Category & Brand */}
          <div className="flex items-center gap-2 text-xs">
            {item.category && (
              <Badge variant="outline" className="text-xs">
                <Tag className="h-3 w-3 mr-1" />
                {item.category.name}
              </Badge>
            )}
            {item.brand && (
              <span className="text-gray-500">{item.brand.name}</span>
            )}
          </div>

          {/* Barcode */}
          {item.barcode && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Barcode className="h-3 w-3" />
              <span>{item.barcode}</span>
            </div>
          )}

          {/* Pricing */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-green-600">
                {formatCurrency(item.sellingPrice)}
              </span>
              {item.mrp > item.sellingPrice && (
                <span className="text-xs text-gray-500 line-through">
                  {formatCurrency(item.mrp)}
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 mt-3">
            <Button
              size="sm"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className="flex-1"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add
            </Button>
            
            {/* Quick add buttons for common quantities */}
            {!isOutOfStock && (
              <div className="flex gap-1">
                {[2, 5].map((qty) => (
                  <Button
                    key={qty}
                    size="sm"
                    variant="outline"
                    onClick={(e) => handleQuickAdd(e, qty)}
                    disabled={qty > stockQuantity}
                    className="px-2"
                  >
                    +{qty}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}