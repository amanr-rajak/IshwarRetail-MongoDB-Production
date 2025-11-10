import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const format = searchParams.get('format') || 'excel'

    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { myInvoiceNo: { contains: search, mode: 'insensitive' } },
        { vendorInvoiceNo: { contains: search, mode: 'insensitive' } },
        { vendor: { name: { contains: search, mode: 'insensitive' } } }
      ]
    }

    if (dateFrom) {
      where.invoiceDate = { ...where.invoiceDate as object, gte: new Date(dateFrom) }
    }

    if (dateTo) {
      where.invoiceDate = { ...where.invoiceDate as object, lte: new Date(dateTo) }
    }

    const invoices = await prisma.purchaseInvoice.findMany({
      where,
      include: {
        vendor: {
          select: {
            name: true,
            code: true
          }
        },
        items: {
          include: {
            item: {
              select: {
                name: true,
                sku: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    if (format === 'excel') {
      // Create Excel-compatible data
      const excelData = invoices.map(invoice => ({
        myInvoiceNo: invoice.invoiceNo,
        vendorInvoiceNo: invoice.vendorInvoiceNo,
        invoiceDate: new Date(invoice.invoiceDate).toLocaleDateString('en-IN'),
        purchaseDate: new Date(invoice.purchaseDate).toLocaleDateString('en-IN'),
        vendorName: invoice.vendor.name,
        vendorCode: invoice.vendor.code,
        itemCount: invoice.items.length,
        subtotal: invoice.subtotal,
        totalDiscount: invoice.discountTotal,
        totalTax: invoice.taxTotal,
        grandTotal: invoice.total,
        items: invoice.items.map(item => item.item.name).join(', ')
      }))

      // Return as JSON (you can add Excel library later for .xlsx format)
      return NextResponse.json(excelData, {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="purchase_invoices_${new Date().toISOString().split('T')[0]}.json"`
        }
      })
    }

    return NextResponse.json({ error: 'Unsupported format' }, { status: 400 })
  } catch (error) {
    console.error('Error exporting invoices:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
