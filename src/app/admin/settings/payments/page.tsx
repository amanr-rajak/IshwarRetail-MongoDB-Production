"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { Loader2, Plus, TestTube, Power, PowerOff } from "lucide-react"

interface PaymentGateway {
  id: string
  name: string
  provider: string
  isActive: boolean
  isTest: boolean
  allowedChannels: string[]
  storeId?: string
  createdAt: string
  updatedAt: string
}

export default function PaymentGatewaysPage() {
  const [gateways, setGateways] = useState<PaymentGateway[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [testing, setTesting] = useState<string | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    provider: 'stripe',
    apiKey: '',
    apiSecret: '',
    webhookSecret: '',
    isActive: false,
    isTest: true,
    allowedChannels: ['POS', 'ONLINE']
  })

  useEffect(() => {
    fetchGateways()
  }, [])

  const fetchGateways = async () => {
    try {
      const response = await fetch('/api/admin/settings/payment-gateways')
      if (response.ok) {
        const data = await response.json()
        setGateways(data)
      } else {
        toast.error('Failed to fetch payment gateways')
      }
    } catch {
      toast.error('Error fetching payment gateways')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const response = await fetch('/api/admin/settings/payment-gateways', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        toast.success('Payment gateway added successfully')
        setDialogOpen(false)
        resetForm()
        fetchGateways()
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to add payment gateway')
      }
    } catch {
      toast.error('Error adding payment gateway')
    }
  }

  const handleTestConnection = async (gateway?: PaymentGateway) => {
    // If testing from form (no gateway provided), use form data
    const testData = gateway ? {
      provider: gateway.provider,
      apiKey: '', // We don't have the actual keys from GET endpoint
      apiSecret: '',
      isTest: gateway.isTest
    } : {
      provider: formData.provider,
      apiKey: formData.apiKey,
      apiSecret: formData.apiSecret,
      isTest: formData.isTest
    }

    if (!gateway && (!formData.apiKey || !formData.apiSecret)) {
      toast.error('Please enter API credentials first')
      return
    }

    setTesting(gateway?.id || 'form')

    try {
      const response = await fetch('/api/payments/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testData)
      })

      const result = await response.json()

      if (result.success) {
        toast.success(result.message || 'Connection successful')
      } else {
        toast.error(result.error || 'Connection failed')
      }
    } catch (error) {
      toast.error('Error testing connection')
    } finally {
      setTesting(null)
    }
  }

  const toggleGateway = async (gatewayId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/admin/settings/payment-gateways/${gatewayId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus })
      })

      if (response.ok) {
        toast.success(`Gateway ${!currentStatus ? 'activated' : 'deactivated'}`)
        fetchGateways()
      } else {
        toast.error('Failed to update gateway')
      }
    } catch (error) {
      toast.error('Error updating gateway')
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      provider: 'stripe',
      apiKey: '',
      apiSecret: '',
      webhookSecret: '',
      isActive: false,
      isTest: true,
      allowedChannels: ['POS', 'ONLINE']
    })
  }

  const toggleChannel = (channel: string) => {
    setFormData(prev => ({
      ...prev,
      allowedChannels: prev.allowedChannels.includes(channel)
        ? prev.allowedChannels.filter(c => c !== channel)
        : [...prev.allowedChannels, channel]
    }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Payment Gateways</h1>
          <p className="text-gray-600 mt-1">Manage payment gateway configurations</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="w-4 h-4 mr-2" />
              Add Gateway
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Payment Gateway</DialogTitle>
              <DialogDescription>
                Configure a new payment gateway for processing transactions
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Gateway Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="e.g., Stripe Production"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="provider">Provider *</Label>
                  <Select
                    value={formData.provider}
                    onValueChange={(value) => setFormData({...formData, provider: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="stripe">Stripe</SelectItem>
                      <SelectItem value="razorpay">Razorpay</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="apiKey">API Key *</Label>
                <Input
                  id="apiKey"
                  value={formData.apiKey}
                  onChange={(e) => setFormData({...formData, apiKey: e.target.value})}
                  placeholder={formData.provider === 'stripe' ? 'pk_...' : 'rzp_...'}
                  required
                />
              </div>

              <div>
                <Label htmlFor="apiSecret">API Secret *</Label>
                <Input
                  id="apiSecret"
                  type="password"
                  value={formData.apiSecret}
                  onChange={(e) => setFormData({...formData, apiSecret: e.target.value})}
                  placeholder={formData.provider === 'stripe' ? 'sk_...' : 'Secret key'}
                  required
                />
              </div>

              <div>
                <Label htmlFor="webhookSecret">Webhook Secret</Label>
                <Input
                  id="webhookSecret"
                  type="password"
                  value={formData.webhookSecret}
                  onChange={(e) => setFormData({...formData, webhookSecret: e.target.value})}
                  placeholder="whsec_..."
                />
                <p className="text-sm text-gray-500 mt-1">
                  Required for webhook signature verification
                </p>
              </div>

              <div className="space-y-3">
                <Label>Allowed Channels</Label>
                <div className="flex gap-4">
                  {['POS', 'ONLINE', 'WHOLESALE'].map(channel => (
                    <label key={channel} className="flex items-center space-x-2">
                      <Checkbox
                        checked={formData.allowedChannels.includes(channel)}
                        onCheckedChange={() => toggleChannel(channel)}
                      />
                      <span className="text-sm">{channel}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2">
                  <Checkbox
                    checked={formData.isTest}
                    onCheckedChange={(checked) => setFormData({...formData, isTest: !!checked})}
                  />
                  <span className="text-sm">Test Mode</span>
                </label>
                <label className="flex items-center space-x-2">
                  <Checkbox
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({...formData, isActive: !!checked})}
                  />
                  <span className="text-sm">Active</span>
                </label>
              </div>

              <div className="flex justify-between pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleTestConnection()}
                  disabled={testing === 'form' || !formData.apiKey || !formData.apiSecret}
                >
                  {testing === 'form' ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Testing...
                    </>
                  ) : (
                    <>
                      <TestTube className="w-4 h-4 mr-2" />
                      Test Connection
                    </>
                  )}
                </Button>
                <div className="flex space-x-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    Add Gateway
                  </Button>
                </div>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-lg border">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Channels</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mode</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {gateways.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No payment gateways configured. Add one to get started.
                  </td>
                </tr>
              ) : (
                gateways.map((gateway) => (
                  <tr key={gateway.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium">{gateway.name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className="capitalize">
                        {gateway.provider}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-1">
                        {gateway.allowedChannels.map(channel => (
                          <Badge key={channel} variant="secondary" className="text-xs">
                            {channel}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={gateway.isTest ? "outline" : "default"}>
                        {gateway.isTest ? 'Test' : 'Live'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={gateway.isActive ? "default" : "secondary"}>
                        {gateway.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleGateway(gateway.id, gateway.isActive)}
                      >
                        {gateway.isActive ? (
                          <>
                            <PowerOff className="w-4 h-4 mr-1" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <Power className="w-4 h-4 mr-1" />
                            Activate
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">Webhook Configuration</h3>
        <p className="text-sm text-blue-800 mb-2">
          Configure the following webhook URLs in your payment gateway dashboard:
        </p>
        <div className="space-y-2">
          <div className="bg-white rounded p-2 font-mono text-sm">
            <strong>Stripe:</strong> {window.location.origin}/api/payments/webhook?provider=stripe
          </div>
          <div className="bg-white rounded p-2 font-mono text-sm">
            <strong>Razorpay:</strong> {window.location.origin}/api/payments/webhook?provider=razorpay
          </div>
        </div>
      </div>
    </div>
  )
}
