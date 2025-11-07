"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  User, 
  Package, 
  MapPin,
  Star,
  CreditCard,
  Gift
} from "lucide-react"

interface CustomerProfile {
  id: string
  name: string
  phone: string
  email?: string
  loyaltyPoints: number
  loyaltyTier: string
  totalOrders: number
  totalSpent: number
  joinDate: string
  addresses: Array<{
    type: string
    line1: string
    line2?: string
    city: string
    state: string
    pincode: string
  }>
}

interface Order {
  id: string
  orderNumber: string
  date: string
  status: string
  total: number
  items: Array<{
    name: string
    quantity: number
    price: number
  }>
}

export default function CustomerAccountPage() {
  const { data: session } = useSession()
  const [profile, setProfile] = useState<CustomerProfile | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("profile")

  useEffect(() => {
    if (session?.user) {
      fetchCustomerData()
    }
  }, [session])

  const fetchCustomerData = async () => {
    try {
      setLoading(true)
      
      // Fetch customer profile
      const profileResponse = await fetch('/api/customer/profile')
      if (profileResponse.ok) {
        const profileData = await profileResponse.json()
        setProfile(profileData)
      }

      // Fetch customer orders
      const ordersResponse = await fetch('/api/customer/orders')
      if (ordersResponse.ok) {
        const ordersData = await ordersResponse.json()
        setOrders(ordersData)
      }
      
    } catch (error) {
      console.error('Failed to fetch customer data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getTierColor = (tier: string) => {
    switch (tier.toLowerCase()) {
      case 'gold': return 'bg-yellow-100 text-yellow-800'
      case 'silver': return 'bg-gray-100 text-gray-800'
      case 'platinum': return 'bg-purple-100 text-purple-800'
      default: return 'bg-blue-100 text-blue-800'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered': return 'bg-green-100 text-green-800'
      case 'shipped': return 'bg-blue-100 text-blue-800'
      case 'processing': return 'bg-yellow-100 text-yellow-800'
      case 'cancelled': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (!session) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card>
          <CardContent className="text-center py-16">
            <User className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <h2 className="text-2xl font-bold mb-4">Sign In Required</h2>
            <p className="text-gray-600 mb-6">Please sign in to view your account details</p>
            <Button onClick={() => window.location.href = '/login'}>
              Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">My Account</h1>
        <p className="text-gray-600">Manage your profile, orders, and preferences</p>
      </div>

      {profile && (
        <>
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6 text-center">
                <Gift className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                <div className="text-2xl font-bold">{profile.loyaltyPoints}</div>
                <div className="text-sm text-gray-600">Loyalty Points</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <Star className="h-8 w-8 mx-auto mb-2 text-yellow-600" />
                <Badge className={getTierColor(profile.loyaltyTier)}>
                  {profile.loyaltyTier}
                </Badge>
                <div className="text-sm text-gray-600 mt-1">Member Tier</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <Package className="h-8 w-8 mx-auto mb-2 text-green-600" />
                <div className="text-2xl font-bold">{profile.totalOrders}</div>
                <div className="text-sm text-gray-600">Total Orders</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <CreditCard className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                <div className="text-2xl font-bold">₹{profile.totalSpent.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Total Spent</div>
              </CardContent>
            </Card>
          </div>

          {/* Tab Navigation */}
          <div className="border-b mb-6">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'profile', label: 'Profile', icon: User },
                { id: 'orders', label: 'Order History', icon: Package },
                { id: 'addresses', label: 'Addresses', icon: MapPin },
                { id: 'loyalty', label: 'Loyalty Program', icon: Star }
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                      activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Tab Content */}
          {activeTab === 'profile' && (
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>Update your personal details and contact information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" defaultValue={profile.name} />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input id="phone" defaultValue={profile.phone} />
                  </div>
                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" defaultValue={profile.email || ''} />
                  </div>
                  <div>
                    <Label htmlFor="joinDate">Member Since</Label>
                    <Input id="joinDate" value={profile.joinDate} disabled />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button>Update Profile</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Order History</CardTitle>
                  <CardDescription>Track your past and current orders</CardDescription>
                </CardHeader>
              </Card>
              
              {orders.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-16">
                    <Package className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-xl font-semibold mb-2">No Orders Yet</h3>
                    <p className="text-gray-600 mb-6">You haven&apos;t placed any orders with us</p>
                    <Button>Start Shopping</Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <Card key={order.id}>
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="font-semibold">Order #{order.orderNumber}</h3>
                            <p className="text-sm text-gray-600">{order.date}</p>
                          </div>
                          <div className="text-right">
                            <Badge className={getStatusColor(order.status)}>
                              {order.status}
                            </Badge>
                            <div className="text-lg font-semibold mt-1">₹{order.total.toLocaleString()}</div>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          {order.items.map((item, index) => (
                            <div key={index} className="flex justify-between text-sm">
                              <span>{item.name} × {item.quantity}</span>
                              <span>₹{(item.price * item.quantity).toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                        
                        <div className="flex justify-end mt-4 space-x-2">
                          <Button variant="outline" size="sm">View Details</Button>
                          {order.status === 'Delivered' && (
                            <Button variant="outline" size="sm">Reorder</Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle>Saved Addresses</CardTitle>
                      <CardDescription>Manage your delivery addresses</CardDescription>
                    </div>
                    <Button>Add New Address</Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {profile.addresses?.length === 0 ? (
                    <div className="text-center py-8">
                      <MapPin className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p className="text-gray-600">No addresses saved yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {profile.addresses?.map((address, index) => (
                        <div key={index} className="p-4 border rounded-lg">
                          <div className="flex justify-between items-start">
                            <div>
                              <Badge variant="outline">{address.type}</Badge>
                              <div className="mt-2 text-sm">
                                <p>{address.line1}</p>
                                {address.line2 && <p>{address.line2}</p>}
                                <p>{address.city}, {address.state} - {address.pincode}</p>
                              </div>
                            </div>
                            <div className="space-x-2">
                              <Button variant="outline" size="sm">Edit</Button>
                              <Button variant="destructive" size="sm">Delete</Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'loyalty' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Loyalty Program</CardTitle>
                  <CardDescription>Track your rewards and benefits</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="text-center p-6 border rounded-lg">
                      <div className="text-3xl font-bold text-blue-600 mb-2">
                        {profile.loyaltyPoints}
                      </div>
                      <div className="text-sm text-gray-600">Available Points</div>
                      <div className="text-xs text-gray-500 mt-1">
                        1 point = ₹1 value
                      </div>
                    </div>
                    
                    <div className="text-center p-6 border rounded-lg">
                      <Badge className={`${getTierColor(profile.loyaltyTier)} text-lg px-4 py-1`}>
                        {profile.loyaltyTier} Member
                      </Badge>
                      <div className="text-sm text-gray-600 mt-2">Current Tier</div>
                      <div className="text-xs text-gray-500 mt-1">
                        Enjoy exclusive benefits
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-semibold text-blue-900 mb-2">How to Earn Points</h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                      <li>• Earn 1 point for every ₹10 spent</li>
                      <li>• Bonus points on special promotions</li>
                      <li>• Birthday bonus: 100 points</li>
                      <li>• Referral bonus: 50 points per successful referral</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  )
}