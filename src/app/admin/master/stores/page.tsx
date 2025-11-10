"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "sonner"
import { Search, Plus, Edit, Trash2, Building, MapPin, Phone, Mail, Users, Package, TrendingUp, Store } from "lucide-react"

interface Address {
  line1: string
  line2?: string
  city: string
  state: string
  pincode: string
  country: string
}

interface Store {
  id: string
  code: string
  name: string
  type: 'OWNED' | 'FRANCHISE' | 'CONSIGNMENT'
  address?: Address
  coordinates?: { lat: number; lng: number }
  gstNo?: string
  phone?: string
  email?: string
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
  parentStoreId?: string
  parentStore?: { name: string }
  createdAt: string
  _count?: {
    users: number
    inventory: number
    sales: number
  }
}

interface StoreFormData {
  code: string
  name: string
  type: 'OWNED' | 'FRANCHISE' | 'CONSIGNMENT'
  address: Address
  gstNo: string
  phone: string
  email: string
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
  parentStoreId: string
}

const initialFormData: StoreFormData = {
  code: '',
  name: '',
  type: 'OWNED',
  address: {
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India'
  },
  gstNo: '',
  phone: '',
  email: '',
  status: 'ACTIVE',
  parentStoreId: ''
}

export default function StoresPage() {
  const [stores, setStores] = useState<Store[]>([])
  const [parentStores, setParentStores] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingStore, setEditingStore] = useState<Store | null>(null)
  const [formData, setFormData] = useState<StoreFormData>(initialFormData)

  useEffect(() => {
    fetchStores()
    fetchParentStores()
  }, [])

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/master/stores')
      if (!response.ok) throw new Error('Failed to fetch stores')
      const data = await response.json()
      setStores(data)
    } catch {
      toast.error('Failed to fetch stores')
    } finally {
      setLoading(false)
    }
  }

  const fetchParentStores = async () => {
    try {
      const response = await fetch('/api/master/stores?parentOnly=true')
      if (response.ok) {
        const data = await response.json()
        setParentStores(data)
      }
    } catch (error) {
      console.error('Failed to fetch parent stores:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const url = editingStore 
        ? `/api/master/stores/${editingStore.id}` 
        : '/api/master/stores'
      
      const method = editingStore ? 'PUT' : 'POST'
      
      const payload = {
        ...formData,
        parentStoreId: formData.parentStoreId || null
      }
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        toast.success(editingStore ? 'Store updated successfully' : 'Store created successfully')
        setDialogOpen(false)
        resetForm()
        fetchStores()
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save store')
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save store')
    }
  }

  const handleEdit = (store: Store) => {
    setEditingStore(store)
    setFormData({
      code: store.code,
      name: store.name,
      type: store.type,
      address: store.address || initialFormData.address,
      gstNo: store.gstNo || '',
      phone: store.phone || '',
      email: store.email || '',
      status: store.status,
      parentStoreId: store.parentStoreId || ''
    })
    setDialogOpen(true)
  }

  const handleDelete = async (store: Store) => {
    if (!confirm(`Are you sure you want to delete ${store.name}?`)) return

    try {
      const response = await fetch(`/api/master/stores/${store.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast.success('Store deleted successfully')
        fetchStores()
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to delete store')
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete store')
    }
  }

  const resetForm = () => {
    setFormData(initialFormData)
    setEditingStore(null)
  }

  const filteredStores = stores.filter(store =>
    store.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    store.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    store.type.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'OWNED': return 'bg-green-100 text-green-800'
      case 'FRANCHISE': return 'bg-blue-100 text-blue-800'
      case 'CONSIGNMENT': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-800'
      case 'INACTIVE': return 'bg-red-100 text-red-800'
      case 'MAINTENANCE': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'OWNED': return <Building className="h-4 w-4" />
      case 'FRANCHISE': return <Store className="h-4 w-4" />
      case 'CONSIGNMENT': return <Package className="h-4 w-4" />
      default: return <Building className="h-4 w-4" />
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Stores</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-8 bg-gray-200 rounded mb-4"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Stores</h1>
          <p className="text-muted-foreground">
            Manage your store locations and hierarchy
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Store
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingStore ? 'Edit Store' : 'Add New Store'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="code">Store Code *</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})}
                    required
                    placeholder="MAIN, BR01, etc."
                  />
                </div>
                <div>
                  <Label htmlFor="name">Store Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                    placeholder="Main Store, Branch 1, etc."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type">Store Type</Label>
                  <Select 
                    value={formData.type} 
                    onValueChange={(value: 'OWNED' | 'FRANCHISE' | 'CONSIGNMENT') => 
                      setFormData({...formData, type: value})
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OWNED">Owned Store</SelectItem>
                      <SelectItem value="FRANCHISE">Franchise</SelectItem>
                      <SelectItem value="CONSIGNMENT">Consignment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select 
                    value={formData.status} 
                    onValueChange={(value: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE') => 
                      setFormData({...formData, status: value})
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                      <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Parent Store */}
              <div>
                <Label htmlFor="parentStore">Parent Store (Optional)</Label>
                <Select 
                  value={formData.parentStoreId} 
                  onValueChange={(value) => setFormData({...formData, parentStoreId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select parent store (if any)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NO_PARENT">No Parent</SelectItem>
                    {parentStores
                      .filter(store => store.id !== editingStore?.id)
                      .map(store => (
                        <SelectItem key={store.id} value={store.id}>
                          {store.name} ({store.code})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Contact Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    placeholder="+91-98765-43210"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="store@company.com"
                  />
                </div>
              </div>

              {/* GST Number */}
              <div>
                <Label htmlFor="gstNo">GST Number</Label>
                <Input
                  id="gstNo"
                  value={formData.gstNo}
                  onChange={(e) => setFormData({...formData, gstNo: e.target.value.toUpperCase()})}
                  placeholder="27AABCS1234E1Z5"
                />
              </div>

              {/* Address */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium">Address</h4>
                <div>
                  <Label htmlFor="line1">Address Line 1 *</Label>
                  <Input
                    id="line1"
                    value={formData.address.line1}
                    onChange={(e) => setFormData({
                      ...formData, 
                      address: {...formData.address, line1: e.target.value}
                    })}
                    required
                    placeholder="Street, Building name"
                  />
                </div>
                <div>
                  <Label htmlFor="line2">Address Line 2</Label>
                  <Input
                    id="line2"
                    value={formData.address.line2}
                    onChange={(e) => setFormData({
                      ...formData, 
                      address: {...formData.address, line2: e.target.value}
                    })}
                    placeholder="Area, Landmark"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={formData.address.city}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, city: e.target.value}
                      })}
                      required
                      placeholder="Mumbai"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State *</Label>
                    <Input
                      id="state"
                      value={formData.address.state}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, state: e.target.value}
                      })}
                      required
                      placeholder="Maharashtra"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="pincode">Pincode *</Label>
                    <Input
                      id="pincode"
                      value={formData.address.pincode}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, pincode: e.target.value}
                      })}
                      required
                      placeholder="400001"
                    />
                  </div>
                  <div>
                    <Label htmlFor="country">Country *</Label>
                    <Input
                      id="country"
                      value={formData.address.country}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, country: e.target.value}
                      })}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingStore ? 'Update Store' : 'Create Store'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Stores</p>
                <p className="text-2xl font-bold">{stores.length}</p>
              </div>
              <Building className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Stores</p>
                <p className="text-2xl font-bold">
                  {stores.filter(s => s.status === 'ACTIVE').length}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Owned Stores</p>
                <p className="text-2xl font-bold">
                  {stores.filter(s => s.type === 'OWNED').length}
                </p>
              </div>
              <Building className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Franchises</p>
                <p className="text-2xl font-bold">
                  {stores.filter(s => s.type === 'FRANCHISE').length}
                </p>
              </div>
              <Store className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search stores by name, code, or type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Stores Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Stores ({filteredStores.length})</CardTitle>
          <CardDescription>
            Manage your store locations and their details
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Store Details</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Stats</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStores.map((store) => (
                  <TableRow key={store.id}>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          {getTypeIcon(store.type)}
                          <div className="font-medium">{store.name}</div>
                        </div>
                        <div className="text-sm text-muted-foreground">{store.code}</div>
                        {store.parentStore && (
                          <div className="text-xs text-muted-foreground">
                            Parent: {store.parentStore.name}
                          </div>
                        )}
                        {store.gstNo && (
                          <div className="text-xs text-muted-foreground">
                            GST: {store.gstNo}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getTypeColor(store.type)}>
                        {store.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {store.address && (
                          <div className="flex items-start space-x-1">
                            <MapPin className="h-3 w-3 text-muted-foreground mt-0.5 flex-shrink-0" />
                            <div className="text-sm">
                              <div>{store.address.city}, {store.address.state}</div>
                              <div className="text-muted-foreground">{store.address.pincode}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {store.phone && (
                          <div className="flex items-center space-x-1">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm">{store.phone}</span>
                          </div>
                        )}
                        {store.email && (
                          <div className="flex items-center space-x-1">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm">{store.email}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1 text-sm">
                        {store._count && (
                          <>
                            <div className="flex items-center space-x-1">
                              <Users className="h-3 w-3 text-muted-foreground" />
                              <span>{store._count.users} users</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Package className="h-3 w-3 text-muted-foreground" />
                              <span>{store._count.inventory} items</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <TrendingUp className="h-3 w-3 text-muted-foreground" />
                              <span>{store._count.sales} sales</span>
                            </div>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(store.status)}>
                        {store.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(store)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(store)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredStores.length === 0 && (
            <div className="text-center py-12">
              <Building className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No stores found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm ? 'Try adjusting your search criteria' : 'Get started by adding your first store'}
              </p>
              {!searchTerm && (
                <Button onClick={() => {resetForm(); setDialogOpen(true)}}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Store
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}