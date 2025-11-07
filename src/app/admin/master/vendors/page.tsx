"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "sonner"
import { Building, Phone, Mail, Globe, MapPin, FileText, Banknote } from "lucide-react"

interface Address {
  line1: string
  line2?: string
  city: string
  state: string
  pincode: string
  country: string
}

interface BankDetails {
  bankName: string
  accountName: string
  accountNumber: string
  ifscCode: string
  branch: string
}

interface Vendor {
  id: string
  code: string
  name: string
  phone?: string
  email?: string
  website?: string
  gstNo?: string
  panNo?: string
  address?: Address
  paymentTerms?: number
  creditLimit?: number
  bankDetails?: BankDetails
  isActive: boolean
  createdAt: string
  _count?: {
    purchaseOrders: number
  }
}

export default function VendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  // Form state
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    phone: '',
    email: '',
    website: '',
    gstNo: '',
    panNo: '',
    paymentTerms: '',
    creditLimit: '',
    address: {
      line1: '',
      line2: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India'
    },
    bankDetails: {
      bankName: '',
      accountName: '',
      accountNumber: '',
      ifscCode: '',
      branch: ''
    },
    isActive: true
  })

  useEffect(() => {
    fetchVendors()
  }, [])

  const fetchVendors = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/master/vendors')
      
      if (response.ok) {
        const data = await response.json()
        setVendors(Array.isArray(data) ? data : data.vendors || [])
      } else {
        throw new Error('Failed to fetch vendors')
      }
    } catch (error) {
      console.error('Failed to fetch vendors:', error)
      toast.error('Failed to fetch vendors')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const url = editingVendor 
        ? `/api/master/vendors/${editingVendor.id}` 
        : '/api/master/vendors'
      
      const method = editingVendor ? 'PUT' : 'POST'
      
      const submitData = {
        ...formData,
        address: formData.address.line1 ? formData.address : null,
        bankDetails: formData.bankDetails.bankName ? formData.bankDetails : null,
        paymentTerms: formData.paymentTerms ? parseInt(formData.paymentTerms) : null,
        creditLimit: formData.creditLimit ? parseFloat(formData.creditLimit) : null
      }
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData)
      })

      if (response.ok) {
        toast.success(editingVendor ? 'Vendor updated successfully' : 'Vendor created successfully')
        setDialogOpen(false)
        resetForm()
        fetchVendors()
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save vendor')
      }
    } catch (error) {
      console.error('Failed to save vendor:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to save vendor')
    }
  }

  const resetForm = () => {
    setFormData({
      code: '',
      name: '',
      phone: '',
      email: '',
      website: '',
      gstNo: '',
      panNo: '',
      paymentTerms: '',
      creditLimit: '',
      address: {
        line1: '',
        line2: '',
        city: '',
        state: '',
        pincode: '',
        country: 'India'
      },
      bankDetails: {
        bankName: '',
        accountName: '',
        accountNumber: '',
        ifscCode: '',
        branch: ''
      },
      isActive: true
    })
    setEditingVendor(null)
  }

  const handleEdit = (vendor: Vendor) => {
    setEditingVendor(vendor)
    const address = (vendor.address as Address) || {
      line1: '',
      line2: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India'
    }
    const bankDetails = (vendor.bankDetails as BankDetails) || {
      bankName: '',
      accountName: '',
      accountNumber: '',
      ifscCode: '',
      branch: ''
    }
    setFormData({
      code: vendor.code,
      name: vendor.name,
      phone: vendor.phone || '',
      email: vendor.email || '',
      website: vendor.website || '',
      gstNo: vendor.gstNo || '',
      panNo: vendor.panNo || '',
      paymentTerms: vendor.paymentTerms?.toString() || '',
      creditLimit: vendor.creditLimit?.toString() || '',
      address: {
        line1: address.line1 || '',
        line2: address.line2 || '',
        city: address.city || '',
        state: address.state || '',
        pincode: address.pincode || '',
        country: address.country || 'India'
      },
      bankDetails: {
        bankName: bankDetails.bankName || '',
        accountName: bankDetails.accountName || '',
        accountNumber: bankDetails.accountNumber || '',
        ifscCode: bankDetails.ifscCode || '',
        branch: bankDetails.branch || ''
      },
      isActive: vendor.isActive
    })
    setDialogOpen(true)
  }

  const handleDelete = async (vendor: Vendor) => {
    if (!confirm(`Are you sure you want to delete "${vendor.name}"?`)) {
      return
    }

    try {
      const response = await fetch(`/api/master/vendors/${vendor.id}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to delete vendor')
      }

      fetchVendors()
    } catch (error) {
      console.error('Failed to delete vendor:', error)
      alert(error instanceof Error ? error.message : 'Failed to delete vendor')
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    fetchVendors()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading vendors...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Vendor Management</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>Add Vendor</Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingVendor ? 'Edit Vendor' : 'Add New Vendor'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <Building className="h-5 w-5 mr-2" />
                  Basic Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="code">Vendor Code</Label>
                    <Input
                      id="code"
                      value={formData.code}
                      onChange={(e) => setFormData({...formData, code: e.target.value})}
                      placeholder="Auto-generated if empty"
                    />
                  </div>
                  <div>
                    <Label htmlFor="name">Company Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      required
                      placeholder="ABC Suppliers Pvt Ltd"
                    />
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <Phone className="h-5 w-5 mr-2" />
                  Contact Information
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      placeholder="info@vendor.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="website">Website</Label>
                    <Input
                      id="website"
                      type="url"
                      value={formData.website}
                      onChange={(e) => setFormData({...formData, website: e.target.value})}
                      placeholder="https://vendor.com"
                    />
                  </div>
                </div>
              </div>

              {/* Address Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <MapPin className="h-5 w-5 mr-2" />
                  Address Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="addressLine1">Address Line 1</Label>
                    <Input
                      id="addressLine1"
                      value={formData.address.line1}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, line1: e.target.value}
                      })}
                      placeholder="Building number, Street"
                    />
                  </div>
                  <div>
                    <Label htmlFor="addressLine2">Address Line 2</Label>
                    <Input
                      id="addressLine2"
                      value={formData.address.line2}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, line2: e.target.value}
                      })}
                      placeholder="Area, Locality"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.address.city}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, city: e.target.value}
                      })}
                      placeholder="Mumbai"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      value={formData.address.state}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, state: e.target.value}
                      })}
                      placeholder="Maharashtra"
                    />
                  </div>
                  <div>
                    <Label htmlFor="pincode">Pincode</Label>
                    <Input
                      id="pincode"
                      value={formData.address.pincode}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, pincode: e.target.value}
                      })}
                      placeholder="400001"
                    />
                  </div>
                  <div>
                    <Label htmlFor="country">Country</Label>
                    <Input
                      id="country"
                      value={formData.address.country}
                      onChange={(e) => setFormData({
                        ...formData, 
                        address: {...formData.address, country: e.target.value}
                      })}
                      placeholder="India"
                    />
                  </div>
                </div>
              </div>

              {/* Business Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Business Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="gstNo">GST Number</Label>
                    <Input
                      id="gstNo"
                      value={formData.gstNo}
                      onChange={(e) => setFormData({...formData, gstNo: e.target.value})}
                      placeholder="27AABCS1234E1Z5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="panNo">PAN Number</Label>
                    <Input
                      id="panNo"
                      value={formData.panNo}
                      onChange={(e) => setFormData({...formData, panNo: e.target.value})}
                      placeholder="AABCS1234E"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="paymentTerms">Payment Terms (Days)</Label>
                    <Input
                      id="paymentTerms"
                      type="number"
                      value={formData.paymentTerms}
                      onChange={(e) => setFormData({...formData, paymentTerms: e.target.value})}
                      placeholder="30"
                    />
                  </div>
                  <div>
                    <Label htmlFor="creditLimit">Credit Limit (₹)</Label>
                    <Input
                      id="creditLimit"
                      type="number"
                      step="0.01"
                      value={formData.creditLimit}
                      onChange={(e) => setFormData({...formData, creditLimit: e.target.value})}
                      placeholder="500000"
                    />
                  </div>
                </div>
              </div>

              {/* Banking Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <Banknote className="h-5 w-5 mr-2" />
                  Banking Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="bankName">Bank Name</Label>
                    <Input
                      id="bankName"
                      value={formData.bankDetails.bankName}
                      onChange={(e) => setFormData({
                        ...formData, 
                        bankDetails: {...formData.bankDetails, bankName: e.target.value}
                      })}
                      placeholder="HDFC Bank"
                    />
                  </div>
                  <div>
                    <Label htmlFor="branch">Branch</Label>
                    <Input
                      id="branch"
                      value={formData.bankDetails.branch}
                      onChange={(e) => setFormData({
                        ...formData, 
                        bankDetails: {...formData.bankDetails, branch: e.target.value}
                      })}
                      placeholder="Andheri West"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="accountName">Account Name</Label>
                    <Input
                      id="accountName"
                      value={formData.bankDetails.accountName}
                      onChange={(e) => setFormData({
                        ...formData, 
                        bankDetails: {...formData.bankDetails, accountName: e.target.value}
                      })}
                      placeholder="ABC Suppliers Pvt Ltd"
                    />
                  </div>
                  <div>
                    <Label htmlFor="accountNumber">Account Number</Label>
                    <Input
                      id="accountNumber"
                      value={formData.bankDetails.accountNumber}
                      onChange={(e) => setFormData({
                        ...formData, 
                        bankDetails: {...formData.bankDetails, accountNumber: e.target.value}
                      })}
                      placeholder="1234567890"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ifscCode">IFSC Code</Label>
                    <Input
                      id="ifscCode"
                      value={formData.bankDetails.ifscCode}
                      onChange={(e) => setFormData({
                        ...formData, 
                        bankDetails: {...formData.bankDetails, ifscCode: e.target.value}
                      })}
                      placeholder="HDFC0001234"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingVendor ? 'Update' : 'Create'} Vendor
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-4">
        <Input
          placeholder="Search vendors by name, code, phone, email, or GST number..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="max-w-lg"
        />
        <Button type="submit" variant="outline">Search</Button>
        {searchQuery && (
          <Button 
            type="button" 
            variant="ghost" 
            onClick={() => {
              setSearchQuery("")
              fetchVendors()
            }}
          >
            Clear
          </Button>
        )}
      </form>

      {/* Vendors Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vendor</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Business Info</TableHead>
              <TableHead>Terms</TableHead>
              <TableHead>Orders</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vendors.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  No vendors found. {searchQuery ? 'Try adjusting your search.' : 'Create your first vendor to get started.'}
                </TableCell>
              </TableRow>
            ) : (
              vendors.map((vendor) => (
                <TableRow key={vendor.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{vendor.name}</div>
                      <div className="text-sm text-muted-foreground">{vendor.code}</div>
                      {vendor.website && (
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Globe className="h-3 w-3 mr-1" />
                          <a 
                            href={vendor.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="hover:underline"
                          >
                            Website
                          </a>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {vendor.phone && (
                        <div className="flex items-center text-sm">
                          <Phone className="h-3 w-3 mr-1" />
                          {vendor.phone}
                        </div>
                      )}
                      {vendor.email && (
                        <div className="flex items-center text-sm">
                          <Mail className="h-3 w-3 mr-1" />
                          {vendor.email}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {vendor.gstNo && (
                        <div>GST: {vendor.gstNo}</div>
                      )}
                      {vendor.panNo && (
                        <div className="text-muted-foreground">PAN: {vendor.panNo}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {vendor.paymentTerms ? (
                        <div>Payment: {vendor.paymentTerms} days</div>
                      ) : null}
                      {vendor.creditLimit ? (
                        <div className="text-muted-foreground">
                          Credit: ₹{vendor.creditLimit.toLocaleString()}
                        </div>
                      ) : null}
                      {!vendor.paymentTerms && !vendor.creditLimit && (
                        <span className="text-muted-foreground">No terms set</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-center">
                      <Badge variant="outline">
                        {vendor._count?.purchaseOrders || 0}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={vendor.isActive ? 'default' : 'secondary'}>
                      {vendor.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(vendor)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(vendor)}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="text-sm text-muted-foreground">
        {vendors.length === 0 ? 'No vendors' : `${vendors.length} vendor${vendors.length === 1 ? '' : 's'}`}
      </div>
    </div>
  )
}