"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Repeat, Search, Plus, Eye, FileText } from "lucide-react"
import Link from "next/link"

interface SalesReturn {
  id: string
  returnNumber: string
  originalInvoice: string
  customerName: string
  returnDate: string
  items: number
  refundAmount: number
  status: 'PENDING' | 'APPROVED' | 'REFUNDED' | 'REJECTED'
  reason: string
}

export default function SalesReturnsPage() {
  const [returns, setReturns] = useState<SalesReturn[]>([])
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    fetchReturns()
  }, [])

  const fetchReturns = async () => {
    try {
      setReturns([
        {
          id: "1",
          returnNumber: "RET-001",
          originalInvoice: "INV-2025-001",
          customerName: "John Doe",
          returnDate: "2025-11-08",
          items: 2,
          refundAmount: 15000,
          status: "APPROVED",
          reason: "Product defective"
        }
      ])
    } catch (error) {
      console.error('Failed to fetch returns:', error)
    }
  }

  const getStatusColor = (status: string) => {
    const colors = {
      PENDING: "bg-yellow-500",
      APPROVED: "bg-green-500",
      REFUNDED: "bg-blue-500",
      REJECTED: "bg-red-500"
    }
    return colors[status as keyof typeof colors] || "bg-gray-500"
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Repeat className="h-8 w-8" />
            Sales Returns
          </h1>
          <p className="text-muted-foreground">Manage customer returns and refunds</p>
        </div>
        <Link href="/admin/sales/returns/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Process Return
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Returns</CardTitle>
          <CardDescription>View and process customer returns</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search returns..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Return Number</TableHead>
                  <TableHead>Original Invoice</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Return Date</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Refund Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {returns.map((ret) => (
                  <TableRow key={ret.id}>
                    <TableCell className="font-medium">{ret.returnNumber}</TableCell>
                    <TableCell>{ret.originalInvoice}</TableCell>
                    <TableCell>{ret.customerName}</TableCell>
                    <TableCell>{new Date(ret.returnDate).toLocaleDateString()}</TableCell>
                    <TableCell>{ret.items}</TableCell>
                    <TableCell>₹{ret.refundAmount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(ret.status)}>{ret.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm">
                          <FileText className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
