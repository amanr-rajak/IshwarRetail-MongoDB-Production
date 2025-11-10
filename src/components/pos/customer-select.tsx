/**
 * Customer Select Component
 * 
 * Handles customer search, selection, and display
 */

"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { 
  Users, Search, X, Star, Phone, Mail, 
  MapPin, Gift, User, UserPlus
} from "lucide-react"
import { toast } from "sonner"

interface Customer {
  id: string
  code: string
  name: string
  phone: string
  email?: string
  loyaltyPoints?: number
  loyaltyTier?: string
  addresses?: Array<{
    type: string
    line1: string
    city: string
    state: string
    pincode: string
  }>
}

interface CustomerSelectProps {
  selectedCustomer: Customer | null
  onCustomerSelect: (customer: Customer) => void
  onCustomerClear: () => void
}

export function CustomerSelect({ selectedCustomer, onCustomerSelect, onCustomerClear }: CustomerSelectProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(false)

  // Search customers
  useEffect(() => {
    if (!searchQuery.trim()) {
      setCustomers([])
      return
    }

    const searchCustomers = async () => {
      setLoading(true)
      try {
        const response = await fetch(
          `/api/master/customers?search=${encodeURIComponent(searchQuery)}&limit=10`
        )
        if (response.ok) {
          const data = await response.json()
          setCustomers(data.customers || data || [])
        }
      } catch (error) {
        console.error('Error searching customers:', error)
        toast.error('Failed to search customers')
      } finally {
        setLoading(false)
      }
    }

    const timeoutId = setTimeout(searchCustomers, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  const handleCustomerSelect = (customer: Customer) => {
    onCustomerSelect(customer)
    setIsDialogOpen(false)
    setSearchQuery("")
    toast.success(`Customer ${customer.name} selected`)
  }

  if (selectedCustomer) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-medium">Customer</h4>
          <Button
            size="sm"
            variant="ghost"
            onClick={onCustomerClear}
            className="text-red-500 hover:text-red-700"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">{selectedCustomer.name}</div>
                  <div className="text-xs text-gray-600">{selectedCustomer.code}</div>
                </div>
                {selectedCustomer.loyaltyTier && (
                  <Badge variant="outline" className="text-xs">
                    <Star className="h-3 w-3 mr-1" />
                    {selectedCustomer.loyaltyTier}
                  </Badge>
                )}
              </div>
              
              <div className="space-y-1 text-xs text-gray-600">
                {selectedCustomer.phone && (
                  <div className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    <span>{selectedCustomer.phone}</span>
                  </div>
                )}
                {selectedCustomer.email && (
                  <div className="flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    <span>{selectedCustomer.email}</span>
                  </div>
                )}
                {selectedCustomer.loyaltyPoints !== undefined && (
                  <div className="flex items-center gap-1">
                    <Gift className="h-3 w-3" />
                    <span>{selectedCustomer.loyaltyPoints} points</span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Customer</h4>
      </div>
      
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full justify-start text-gray-500">
            <Users className="h-4 w-4 mr-2" />
            Select Customer (Optional)
          </Button>
        </DialogTrigger>
        
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Select Customer</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, phone, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                autoFocus
              />
            </div>

            {/* Quick Actions */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Handle walk-in customer
                  const walkInCustomer: Customer = {
                    id: 'walk-in',
                    code: 'WALK-IN',
                    name: 'Walk-in Customer',
                    phone: ''
                  }
                  handleCustomerSelect(walkInCustomer)
                }}
                className="flex-1"
              >
                <User className="h-4 w-4 mr-2" />
                Walk-in
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.info("Create customer functionality coming soon")}
                className="flex-1"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                New Customer
              </Button>
            </div>

            {/* Loading */}
            {loading && (
              <div className="text-center py-4 text-gray-500">
                <p>Searching customers...</p>
              </div>
            )}

            {/* Search Results */}
            {customers.length > 0 && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {customers.map((customer) => (
                  <CustomerCard
                    key={customer.id}
                    customer={customer}
                    onSelect={handleCustomerSelect}
                  />
                ))}
              </div>
            )}

            {/* No Results */}
            {searchQuery && !loading && customers.length === 0 && (
              <div className="text-center py-4 text-gray-500">
                <Users className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No customers found</p>
                <p className="text-xs">Try a different search term</p>
              </div>
            )}

            {/* Empty State */}
            {!searchQuery && (
              <div className="text-center py-8 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">Start typing to search customers</p>
                <p className="text-xs">Search by name, phone, or email</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface CustomerCardProps {
  customer: Customer
  onSelect: (customer: Customer) => void
}

function CustomerCard({ customer, onSelect }: CustomerCardProps) {
  const primaryAddress = customer.addresses?.[0]

  return (
    <Card 
      className="cursor-pointer hover:shadow-md transition-shadow hover:bg-gray-50"
      onClick={() => onSelect(customer)}
    >
      <CardContent className="p-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-sm">{customer.name}</div>
              <div className="text-xs text-gray-600">{customer.code}</div>
            </div>
            {customer.loyaltyTier && (
              <Badge 
                variant="outline" 
                className={`text-xs ${
                  customer.loyaltyTier === 'GOLD' ? 'border-yellow-500 text-yellow-700' :
                  customer.loyaltyTier === 'SILVER' ? 'border-gray-500 text-gray-700' :
                  'border-amber-600 text-amber-700'
                }`}
              >
                <Star className="h-3 w-3 mr-1" />
                {customer.loyaltyTier}
              </Badge>
            )}
          </div>
          
          <div className="space-y-1">
            {customer.phone && (
              <div className="flex items-center gap-1 text-xs text-gray-600">
                <Phone className="h-3 w-3" />
                <span>{customer.phone}</span>
              </div>
            )}
            
            {customer.email && (
              <div className="flex items-center gap-1 text-xs text-gray-600">
                <Mail className="h-3 w-3" />
                <span>{customer.email}</span>
              </div>
            )}
            
            {primaryAddress && (
              <div className="flex items-center gap-1 text-xs text-gray-600">
                <MapPin className="h-3 w-3" />
                <span>{primaryAddress.city}, {primaryAddress.state}</span>
              </div>
            )}
            
            {customer.loyaltyPoints !== undefined && customer.loyaltyPoints > 0 && (
              <div className="flex items-center gap-1 text-xs text-green-600">
                <Gift className="h-3 w-3" />
                <span>{customer.loyaltyPoints} loyalty points</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}