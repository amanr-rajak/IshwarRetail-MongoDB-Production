"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FileText, Search, Plus, Eye, Send, CheckCircle } from "lucide-react"
import Link from "next/link"

interface Quotation {
  id: string
  quoteNumber: string
  customerName: string
  quoteDate: string
  validUntil: string
  items: number
  totalAmount: number
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED'
}

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([])
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    fetchQuotations()
  }, [])

  const fetchQuotations = async () => {
    try {
      setQuotations([
        {
          id: "1",
          quoteNumber: "QUO-2025-001",
          customerName: "ABC Corporation",
          quoteDate: "2025-11-09",
          validUntil: "2025-11-23",
          items: 10,
          totalAmount: 125000,
          status: "SENT"
        },
        {
          id: "2",
          quoteNumber: "QUO-2025-002",
          customerName: "XYZ Enterprises",
          quoteDate: "2025-11-08",
          validUntil: "2025-11-22",
          items: 5,
          totalAmount: 65000,
          status: "ACCEPTED"
        }
      ])
    } catch (error) {
      console.error('Failed to fetch quotations:', error)
    }
  }

  const getStatusColor = (status: string) => {
    const colors = {
      DRAFT: "bg-gray-500",
      SENT: "bg-blue-500",
      ACCEPTED: "bg-green-500",
      REJECTED: "bg-red-500",
      EXPIRED: "bg-orange-500"
    }
    return colors[status as keyof typeof colors] || "bg-gray-500"
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <FileText className="h-8 w-8" />
            Quotations
          </h1>
          <p className="text-muted-foreground">Create and manage sales quotations</p>
        </div>
        <Link href="/admin/sales/quotations/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Quotation
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Quotations</CardTitle>
          <CardDescription>View and manage sales quotations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search quotations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quote Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Quote Date</TableHead>
                  <TableHead>Valid Until</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Total Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quotations.map((quote) => (
                  <TableRow key={quote.id}>
                    <TableCell className="font-medium">{quote.quoteNumber}</TableCell>
                    <TableCell>{quote.customerName}</TableCell>
                    <TableCell>{new Date(quote.quoteDate).toLocaleDateString()}</TableCell>
                    <TableCell>{new Date(quote.validUntil).toLocaleDateString()}</TableCell>
                    <TableCell>{quote.items}</TableCell>
                    <TableCell>₹{quote.totalAmount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(quote.status)}>{quote.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm">
                          <Send className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm">
                          <CheckCircle className="h-4 w-4" />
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
