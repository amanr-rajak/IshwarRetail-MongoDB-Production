"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { ShoppingCart, Search, User, Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
// Note: DropdownMenu components will be added later

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
}

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session } = useSession()
  const [searchQuery, setSearchQuery] = useState('')
  const [cartItemsCount, setCartItemsCount] = useState(0)

  // Initialize cart count from localStorage
  useEffect(() => {
    const updateCartCount = () => {
      if (typeof window !== 'undefined') {
        const savedCart = localStorage.getItem('cart')
        if (savedCart) {
          try {
            const cart: CartItem[] = JSON.parse(savedCart)
            const count = cart.reduce((sum, item) => sum + item.quantity, 0)
            setCartItemsCount(count)
          } catch (error) {
            console.error('Failed to parse saved cart:', error)
            setCartItemsCount(0)
          }
        } else {
          setCartItemsCount(0)
        }
      }
    }

    updateCartCount()
    
    // Listen for storage changes
    const handleStorageChange = () => updateCartCount()
    window.addEventListener('storage', handleStorageChange)
    
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Bar */}
      <div className="bg-gray-900 text-white text-sm">
        <div className="max-w-7xl mx-auto px-4 py-2 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <span>Free shipping on orders over ₹999</span>
            <span>•</span>
            <span>Call: +91-98765-43210</span>
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/track-order" className="hover:text-gray-300">
              Track Order
            </Link>
            <Link href="/help" className="hover:text-gray-300">
              Help
            </Link>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link href="/" className="flex items-center space-x-2">
              <div className="bg-blue-600 text-white p-2 rounded-lg font-bold text-xl">
                SR
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Sachdeva Retail</h1>
                <p className="text-xs text-gray-500">Everything You Need</p>
              </div>
            </Link>

            {/* Search Bar */}
            <div className="hidden md:flex flex-1 max-w-2xl mx-8">
              <form onSubmit={handleSearch} className="flex w-full">
                <Input
                  type="text"
                  placeholder="Search for products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="rounded-r-none border-r-0"
                />
                <Button type="submit" className="rounded-l-none">
                  <Search className="h-4 w-4" />
                </Button>
              </form>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-4">
              {/* Wishlist */}
              <Button variant="ghost" size="sm" asChild>
                <Link href="/wishlist">
                  <Heart className="h-5 w-5" />
                </Link>
              </Button>

              {/* Cart */}
              <Button variant="ghost" size="sm" asChild className="relative">
                <Link href="/cart">
                  <ShoppingCart className="h-5 w-5" />
                  {cartItemsCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center text-xs"
                    >
                      {cartItemsCount}
                    </Badge>
                  )}
                </Link>
              </Button>

              {/* User Account */}
              {session ? (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/account">
                    <User className="h-5 w-5 mr-2" />
                    Account
                  </Link>
                </Button>
              ) : (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/login">
                    <User className="h-5 w-5 mr-2" />
                    Login
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="bg-gray-50 border-t">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center space-x-8 py-3">
              <Link href="/" className="text-sm font-medium text-gray-700 hover:text-blue-600">
                Home
              </Link>
              <Link href="/products" className="text-sm font-medium text-gray-700 hover:text-blue-600">
                All Products
              </Link>
              <Link href="/categories" className="text-sm font-medium text-gray-700 hover:text-blue-600">
                Categories
              </Link>
              <Link href="/brands" className="text-sm font-medium text-gray-700 hover:text-blue-600">
                Brands
              </Link>
              <Link href="/offers" className="text-sm font-medium text-gray-700 hover:text-blue-600">
                Offers
              </Link>
            </div>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">Sachdeva Retail</h3>
              <p className="text-gray-400 mb-4">
                Your one-stop destination for all your shopping needs.
              </p>
            </div>
            <div>
              <h4 className="text-md font-semibold mb-4">Quick Links</h4>
              <div className="space-y-2">
                <Link href="/about" className="block text-gray-400 hover:text-white">
                  About Us
                </Link>
                <Link href="/contact" className="block text-gray-400 hover:text-white">
                  Contact Us
                </Link>
              </div>
            </div>
            <div>
              <h4 className="text-md font-semibold mb-4">Customer Service</h4>
              <div className="space-y-2">
                <Link href="/help" className="block text-gray-400 hover:text-white">
                  Help Center
                </Link>
                <Link href="/returns" className="block text-gray-400 hover:text-white">
                  Returns
                </Link>
              </div>
            </div>
            <div>
              <h4 className="text-md font-semibold mb-4">Newsletter</h4>
              <p className="text-gray-400 mb-4">
                Subscribe for updates and offers.
              </p>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center">
            <p className="text-gray-400 text-sm">
              © 2024 Sachdeva Retail. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}