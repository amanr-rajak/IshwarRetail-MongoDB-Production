/**
 * POS Header Component
 * 
 * Displays POS session info, cart summary, and customer info
 */

"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { 
  ShoppingCart, Users, Clock, Store, 
  User, Settings, Power, Bell
} from "lucide-react"
import { useSession } from "next-auth/react"

interface Customer {
  id: string
  name: string
  loyaltyTier?: string
}

interface POSHeaderProps {
  cartTotal: number
  itemCount: number
  selectedCustomer: Customer | null
  onCustomerClick: () => void
}

export function POSHeader({ 
  cartTotal, 
  itemCount, 
  selectedCustomer, 
  onCustomerClick 
}: POSHeaderProps) {
  const { data: session } = useSession()
  
  return (
    <div className="bg-white border-b shadow-sm">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left Section - Store Info */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Store className="h-5 w-5 text-blue-600" />
              <div>
                <h1 className="text-lg font-semibold">POS Terminal</h1>
                <p className="text-sm text-gray-600">
                  {session?.user.store?.name || 'Main Store'}
                </p>
              </div>
            </div>
            
            {/* Current Time */}
            <div className="flex items-center gap-1 text-sm text-gray-600">
              <Clock className="h-4 w-4" />
              <span>{new Date().toLocaleTimeString()}</span>
            </div>
          </div>

          {/* Center Section - Cart Summary */}
          <div className="flex items-center gap-6">
            {/* Cart Summary */}
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-lg">
              <ShoppingCart className="h-5 w-5 text-blue-600" />
              <div className="text-center">
                <div className="text-lg font-bold text-blue-600">
                  {formatCurrency(cartTotal)}
                </div>
                <div className="text-xs text-gray-600">
                  {itemCount} item{itemCount !== 1 ? 's' : ''}
                </div>
              </div>
            </div>

            {/* Customer Info */}
            <Button
              variant={selectedCustomer ? "default" : "outline"}
              onClick={onCustomerClick}
              className={`flex items-center gap-2 ${
                selectedCustomer 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : 'border-dashed'
              }`}
            >
              <Users className="h-4 w-4" />
              {selectedCustomer ? (
                <div className="text-left">
                  <div className="text-sm font-medium">
                    {selectedCustomer.name}
                  </div>
                  {selectedCustomer.loyaltyTier && (
                    <div className="text-xs opacity-90">
                      {selectedCustomer.loyaltyTier} Member
                    </div>
                  )}
                </div>
              ) : (
                <span>Select Customer</span>
              )}
            </Button>
          </div>

          {/* Right Section - User Info & Actions */}
          <div className="flex items-center gap-3">
            {/* Notifications */}
            <Button variant="ghost" size="sm">
              <Bell className="h-4 w-4" />
            </Button>

            {/* Settings */}
            <Button variant="ghost" size="sm">
              <Settings className="h-4 w-4" />
            </Button>

            {/* User Info */}
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
              <User className="h-4 w-4 text-gray-600" />
              <div className="text-sm">
                <div className="font-medium">{session?.user.name}</div>
                <div className="text-xs text-gray-600">
                  {session?.user.role?.name}
                </div>
              </div>
            </div>

            {/* Logout */}
            <Button 
              variant="ghost" 
              size="sm"
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Power className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}