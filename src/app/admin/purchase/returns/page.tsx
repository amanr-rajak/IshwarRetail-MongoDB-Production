"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PackageMinus, Search, Plus, Eye, FileText } from "lucide-react"
import Link from "next/link"

interface PurchaseReturn {
  id: string
  returnNumber: string
  vendorName: string
  vendorCode: string
  returnDate: string
  items: number
  totalAmount: number
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'COMPLETED'
  reason: string
}

export default function PurchaseReturnsPage() {
  const [returns, setReturns] = useState<PurchaseReturn[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    fetchReturns()
  }, [])

  const fetchReturns = async () => {
    try {
      // Mock data for now
      setReturns([
        {
          id: "1",
          returnNumber: "PR-001",
          vendorName: "ABC Suppliers",
          vendorCode: "VEN001",
          returnDate: "2025-11-08",
          items: 5,
          totalAmount: 25000,
          status: "APPROVED",
          reason: "Damaged goods"
        },
        {
          id: "2",
          returnNumber: "PR-002",
          vendorName: "XYZ Electronics",
          vendorCode: "VEN002",
          returnDate: "2025-11-07",
          items: 3,
          totalAmount: 15000,
          status: "SUBMITTED",
          reason: "Wrong items received"
        }
      ])
    } catch (error) {
      console.error('Failed to fetch returns:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    const colors = {
      DRAFT: "bg-gray-500",
      SUBMITTED: "bg-blue-500",
      APPROVED: "bg-green-500",
      COMPLETED: "bg-purple-500"
    }
    return colors[status as keyof typeof colors] || "bg-gray-500"
  }

  const filteredReturns = returns.filter(ret =>
    ret.returnNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ret.vendorName.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <PackageMinus className="h-8 w-8" />
            Purchase Returns
          </h1>
          <p className="text-muted-foreground">Manage goods returned to vendors</p>
        </div>
        <Link href="/admin/purchase/returns/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Return
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Purchase Returns</CardTitle>
          <CardDescription>View and manage returns to vendors</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by return number or vendor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Return Number</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Return Date</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReturns.map((ret) => (
                  <TableRow key={ret.id}>
                    <TableCell className="font-medium">{ret.returnNumber}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{ret.vendorName}</div>
                        <div className="text-sm text-muted-foreground">{ret.vendorCode}</div>
                      </div>
                    </TableCell>
                    <TableCell>{new Date(ret.returnDate).toLocaleDateString()}</TableCell>
                    <TableCell>{ret.items}</TableCell>
                    <TableCell>₹{ret.totalAmount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(ret.status)}>
                        {ret.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">{ret.reason}</TableCell>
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
