"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { 
  Building, 
  CreditCard, 
  Users, 
  Shield, 
  Bell, 
  Database,
  Globe
} from "lucide-react"

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">
          Manage your system configuration and preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Company Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              Company Information
            </CardTitle>
            <CardDescription>
              Basic company details and business information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="companyName">Company Name</Label>
              <Input id="companyName" defaultValue="Sachdeva Retail" />
            </div>
            <div>
              <Label htmlFor="gstNo">GST Number</Label>
              <Input id="gstNo" defaultValue="27AABCS1234E1Z5" />
            </div>
            <div>
              <Label htmlFor="address">Address</Label>
              <Input id="address" defaultValue="123 Main Street, Mumbai" />
            </div>
            <Button>Save Changes</Button>
          </CardContent>
        </Card>

        {/* Payment Gateways */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Payment Gateways
            </CardTitle>
            <CardDescription>
              Configure payment methods and gateways
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Stripe</p>
                <p className="text-sm text-muted-foreground">Credit/Debit Cards</p>
              </div>
              <Badge variant="default">Active</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Razorpay</p>
                <p className="text-sm text-muted-foreground">UPI, Wallets, Cards</p>
              </div>
              <Badge variant="secondary">Inactive</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">PayPal</p>
                <p className="text-sm text-muted-foreground">International Payments</p>
              </div>
              <Badge variant="secondary">Inactive</Badge>
            </div>
            <Button variant="outline" className="w-full">Configure Gateways</Button>
          </CardContent>
        </Card>

        {/* User Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              User Management
            </CardTitle>
            <CardDescription>
              Manage users, roles, and permissions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Total Users</p>
                <p className="text-sm text-muted-foreground">Active system users</p>
              </div>
              <Badge>5 Users</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Roles Defined</p>
                <p className="text-sm text-muted-foreground">Administrator, Manager, POS</p>
              </div>
              <Badge>3 Roles</Badge>
            </div>
            <Button variant="outline" className="w-full">Manage Users & Roles</Button>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Security & Audit
            </CardTitle>
            <CardDescription>
              Security configurations and audit settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="audit-logs">Enable Audit Logging</Label>
              <input type="checkbox" id="audit-logs" defaultChecked className="rounded" />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="session-timeout">Auto Logout (8 hours)</Label>
              <input type="checkbox" id="session-timeout" defaultChecked className="rounded" />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="password-policy">Strong Password Policy</Label>
              <input type="checkbox" id="password-policy" defaultChecked className="rounded" />
            </div>
            <Button variant="outline" className="w-full">View Audit Logs</Button>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
            </CardTitle>
            <CardDescription>
              Configure system notifications and alerts
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="low-stock">Low Stock Alerts</Label>
              <input type="checkbox" id="low-stock" defaultChecked className="rounded" />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="order-notifications">New Order Notifications</Label>
              <input type="checkbox" id="order-notifications" defaultChecked className="rounded" />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="email-reports">Daily Email Reports</Label>
              <input type="checkbox" id="email-reports" className="rounded" />
            </div>
            <Button variant="outline" className="w-full">Configure Email</Button>
          </CardContent>
        </Card>

        {/* System Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              System Information
            </CardTitle>
            <CardDescription>
              System status and database information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between">
              <span className="text-sm">Version</span>
              <Badge variant="outline">v1.0.0</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Database</span>
              <Badge variant="default">Connected</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Storage Used</span>
              <Badge variant="outline">45 MB</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Last Backup</span>
              <Badge variant="outline">Today, 3:00 AM</Badge>
            </div>
            <Button variant="outline" className="w-full">System Diagnostics</Button>
          </CardContent>
        </Card>
      </div>

      <div className="border-t pt-6">
        {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common system administration tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4">
              <Database className="h-5 w-5" />
              <span className="text-sm">Backup Database</span>
            </Button>
            <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4">
              <Users className="h-5 w-5" />
              <span className="text-sm">Add User</span>
            </Button>
            <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4">
              <CreditCard className="h-5 w-5" />
              <span className="text-sm">Test Payments</span>
            </Button>
            <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4">
              <Globe className="h-5 w-5" />
              <span className="text-sm">Export Data</span>
            </Button>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  )
}