"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Download, Printer } from 'lucide-react'

interface InvoiceDetails {
  id: string
  vendorInvoiceNo: string
  myInvoiceNo: string
  invoiceDate: string
  purchaseDate: string
  vendor: {
    id: string
    code: string
    name: string
    gstNo?: string
    phone?: string
    email?: string
  }
  items: Array<{
    id: string
    item: {
      name: string
      sku: string
      barcode?: string
      hsn?: string
    }
    store: {
      name: string
      code: string
    }
    brand?: {
      name: string
    }
    size?: string
    quantity: number
    rate: number
    mrp: number
    discount1: number
    discount1Type: string
    discount2: number
    discount2Type: string
    discount3: number
    discount3Type: string
    discount4: number
    discount4Type: string
    taxPercent: number
    taxAmount: number
    total: number
  }>
  subtotal: number
  totalDiscount: number
  totalTax: number
  grandTotal: number
  createdAt: string
  createdBy?: {
    name: string
    email: string
  }
}

export default function PurchaseInvoiceDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const invoiceId = params?.id as string

  const [invoice, setInvoice] = useState<InvoiceDetails | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (invoiceId) {
      fetchInvoiceDetails()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId])

  const fetchInvoiceDetails = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/purchase/invoices/${invoiceId}`)
      if (response.ok) {
        const data = await response.json()
        setInvoice(data)
      } else {
        alert('Invoice not found')
        router.push('/admin/purchase/invoices')
      }
    } catch (error) {
      console.error('Error fetching invoice:', error)
      alert('Failed to load invoice')
    } finally {
      setLoading(false)
    }
  }

  const handleExport = async (format: 'pdf' | 'excel') => {
    try {
      const response = await fetch(`/api/purchase/invoices/${invoiceId}/export?format=${format}`)
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `invoice_${invoice?.myInvoiceNo || invoiceId}.${format === 'pdf' ? 'pdf' : 'xlsx'}`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Error exporting invoice:', error)
      alert('Failed to export invoice')
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">Loading invoice details...</div>
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="p-6">
        <div className="text-center py-12">Invoice not found</div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h1 className="text-3xl font-bold">Purchase Invoice Details</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" />
            Print
          </Button>
          <Button variant="outline" onClick={() => handleExport('excel')}>
            <Download className="w-4 h-4 mr-2" />
            Export Excel
          </Button>
        </div>
      </div>

      {/* Invoice Header */}
      <Card>
        <CardHeader className="bg-gray-50">
          <CardTitle className="text-2xl">Invoice Information</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <label className="text-sm text-gray-600">My Invoice No</label>
              <div className="text-lg font-bold">{invoice.myInvoiceNo}</div>
            </div>
            <div>
              <label className="text-sm text-gray-600">Vendor Invoice No</label>
              <div className="text-lg font-semibold">{invoice.vendorInvoiceNo}</div>
            </div>
            <div>
              <label className="text-sm text-gray-600">Invoice Date</label>
              <div className="text-lg">
                {new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-600">Purchase Date</label>
              <div className="text-lg">
                {new Date(invoice.purchaseDate).toLocaleDateString('en-IN')}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vendor Information */}
      <Card>
        <CardHeader className="bg-gray-50">
          <CardTitle>Vendor Information</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-gray-600">Vendor Name</label>
              <div className="text-lg font-semibold">{invoice.vendor.name}</div>
              <div className="text-sm text-gray-500">Code: {invoice.vendor.code}</div>
            </div>
            {invoice.vendor.gstNo && (
              <div>
                <label className="text-sm text-gray-600">GST No</label>
                <div className="text-lg">{invoice.vendor.gstNo}</div>
              </div>
            )}
            <div>
              <label className="text-sm text-gray-600">Contact</label>
              <div className="text-sm">{invoice.vendor.phone}</div>
              <div className="text-sm text-gray-500">{invoice.vendor.email}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Items Table */}
      <Card>
        <CardHeader className="bg-gray-50">
          <CardTitle>Items ({invoice.items.length})</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-gray-100 border-b">
                  <th className="p-2 text-left">#</th>
                  <th className="p-2 text-left">Item Name</th>
                  <th className="p-2 text-left">SKU/Barcode</th>
                  <th className="p-2 text-left">HSN</th>
                  <th className="p-2 text-left">Size</th>
                  <th className="p-2 text-left">Warehouse</th>
                  <th className="p-2 text-left">Brand</th>
                  <th className="p-2 text-right">MRP</th>
                  <th className="p-2 text-right">Rate</th>
                  <th className="p-2 text-right">Qty</th>
                  <th className="p-2 text-right">Disc</th>
                  <th className="p-2 text-right">Tax %</th>
                  <th className="p-2 text-right">Tax Amt</th>
                  <th className="p-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => {
                  const totalDiscount = 
                    (item.discount1Type === 'percent' ? item.rate * item.quantity * item.discount1 / 100 : item.discount1) +
                    (item.discount2Type === 'percent' ? item.rate * item.quantity * item.discount2 / 100 : item.discount2) +
                    (item.discount3Type === 'percent' ? item.rate * item.quantity * item.discount3 / 100 : item.discount3) +
                    (item.discount4Type === 'percent' ? item.rate * item.quantity * item.discount4 / 100 : item.discount4)

                  return (
                    <tr key={item.id} className="border-b hover:bg-gray-50">
                      <td className="p-2">{index + 1}</td>
                      <td className="p-2 font-medium">{item.item.name}</td>
                      <td className="p-2 text-xs">
                        <div>{item.item.sku}</div>
                        {item.item.barcode && (
                          <div className="text-gray-500">{item.item.barcode}</div>
                        )}
                      </td>
                      <td className="p-2 text-xs">{item.item.hsn || '-'}</td>
                      <td className="p-2">{item.size || '-'}</td>
                      <td className="p-2 text-xs">
                        <div>{item.store.name}</div>
                        <div className="text-gray-500">{item.store.code}</div>
                      </td>
                      <td className="p-2">{item.brand?.name || '-'}</td>
                      <td className="p-2 text-right">₹{item.mrp.toFixed(2)}</td>
                      <td className="p-2 text-right">₹{item.rate.toFixed(2)}</td>
                      <td className="p-2 text-right">{item.quantity}</td>
                      <td className="p-2 text-right text-red-600">
                        {totalDiscount > 0 ? `-₹${totalDiscount.toFixed(2)}` : '-'}
                      </td>
                      <td className="p-2 text-right">{item.taxPercent}%</td>
                      <td className="p-2 text-right text-green-600">
                        ₹{item.taxAmount.toFixed(2)}
                      </td>
                      <td className="p-2 text-right font-semibold">
                        ₹{item.total.toFixed(2)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Totals */}
      <Card>
        <CardHeader className="bg-gray-50">
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="max-w-md ml-auto space-y-3">
            <div className="flex justify-between text-lg">
              <span className="font-medium">Subtotal:</span>
              <span>₹{invoice.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg text-red-600">
              <span className="font-medium">Total Discount:</span>
              <span>-₹{invoice.totalDiscount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg">
              <span className="font-medium">After Discount:</span>
              <span>₹{(invoice.subtotal - invoice.totalDiscount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg text-green-600">
              <span className="font-medium">Total Tax:</span>
              <span>+₹{invoice.totalTax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-2xl font-bold border-t-2 pt-3">
              <span>Grand Total:</span>
              <span>₹{invoice.grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <Card className="print:hidden">
        <CardContent className="pt-6">
          <div className="text-sm text-gray-600">
            <div>Created: {new Date(invoice.createdAt).toLocaleString('en-IN')}</div>
            {invoice.createdBy && (
              <div>Created By: {invoice.createdBy.name} ({invoice.createdBy.email})</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
