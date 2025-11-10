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

    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { invoiceNo: { contains: search, mode: 'insensitive' } },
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
          select: {
            id: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    const formattedInvoices = invoices.map(invoice => ({
      id: invoice.id,
      vendorInvoiceNo: invoice.vendorInvoiceNo,
      myInvoiceNo: invoice.invoiceNo,
      invoiceDate: invoice.invoiceDate,
      vendor: invoice.vendor,
      subtotal: Number(invoice.subtotal),
      totalDiscount: Number(invoice.discountTotal),
      totalTax: Number(invoice.taxTotal),
      grandTotal: Number(invoice.total),
      itemCount: invoice.items.length,
      createdAt: invoice.createdAt
    }))

    return NextResponse.json(formattedInvoices)
  } catch (error) {
    console.error('Error fetching invoices:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
