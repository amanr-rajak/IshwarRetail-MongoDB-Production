"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Receipt, Plus, Settings } from "lucide-react"

interface Tax {
  id: string
  name: string
  rate: number
  type: string
  isActive: boolean
}

export default function TaxSettingsPage() {
  const [taxes] = useState<Tax[]>([
    { id: "1", name: "GST 5%", rate: 5, type: "GST", isActive: true },
    { id: "2", name: "GST 12%", rate: 12, type: "GST", isActive: true },
    { id: "3", name: "GST 18%", rate: 18, type: "GST", isActive: true },
    { id: "4", name: "GST 28%", rate: 28, type: "GST", isActive: true }
  ])

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Receipt className="h-8 w-8" />
            Tax Configuration
          </h1>
          <p className="text-muted-foreground">Manage tax rates and settings</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Tax Rate
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>GST Configuration</CardTitle>
          <CardDescription>Configure GST number and registration details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="gstNumber">GST Number</Label>
              <Input id="gstNumber" placeholder="27AABCS1234E1Z5" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gstDate">GST Registration Date</Label>
              <Input id="gstDate" type="date" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tax Rates</CardTitle>
          <CardDescription>Manage different tax rates for products</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tax Name</TableHead>
                <TableHead>Rate (%)</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {taxes.map((tax) => (
                <TableRow key={tax.id}>
                  <TableCell className="font-medium">{tax.name}</TableCell>
                  <TableCell>{tax.rate}%</TableCell>
                  <TableCell>{tax.type}</TableCell>
                  <TableCell>
                    <Badge className={tax.isActive ? "bg-green-500" : "bg-gray-500"}>
                      {tax.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm">
                      <Settings className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
