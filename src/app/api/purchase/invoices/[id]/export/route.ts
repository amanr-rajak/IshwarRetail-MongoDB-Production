import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// Type-safe interfaces for export function
type InvoiceForExport = {
  id: string
  invoiceNo: string
  vendorInvoiceNo?: string | null
  purchaseDate: Date
  invoiceDate: Date
  vendor: { name: string }
  items: unknown[]
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const format = searchParams.get('format') || 'csv'
    const { id } = await params

    const invoice = await prisma.purchaseInvoice.findUnique({
      where: { id },
      include: {
        vendor: true,
        items: {
          include: {
            item: true,
            store: true,
            brand: true
          }
        }
      }
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    if (format === 'csv') {
      // Create CSV data in exact GRC format
      const csv = createGRCFormatCSV(invoice)
      
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="PI_${invoice.invoiceNo}_${new Date().toISOString().split('T')[0]}.csv"`
        }
      })
    }

    return NextResponse.json({ error: 'Unsupported format' }, { status: 400 })
  } catch (error) {
    console.error('Error exporting invoice:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

function createGRCFormatCSV(invoice: InvoiceForExport) {
  // CSV Headers - exact format from GRC MAR COPY.csv
  const headers = [
    'DIVISION', 'SECTION', 'DEPARTMENT', 'RECEIVE DATE', '.', 'DOC NO', 'DOC DATE',
    'VENDOR NAME', 'BRAND', 'BARCODE', 'Item Name', 'SIZE', 'HSN CODE',
    'MRP', 'QTY', 'RATE', 'GROSS AMOUNT',
    'DISC 1 %', 'DISC 1', 'DISC 2%', 'DISC 2', 'DISC FIX AMT', 'TOTAL DISC.',
    'TAXABLE AMT.', 'TAX AMOUNT',
    'CGST RATE', 'CGST AMT.', 'SGST RATE', 'SGST AMT.', 'IGST RATE', 'IGST AMT.',
    'BILL  NET AMT.', 'TOTAL TAX %', 'Rate + Tax', 'BILL 1pc.Net Rate',
    'Margin on PUR. RATE', 'Margin on MRP', 'MRP With Qty'
  ]

  const rows: string[] = []
  rows.push(headers.join(','))

  // Format dates
  const formatDate = (date: Date) => {
    const d = new Date(date)
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
  }

  const receiveDate = formatDate(invoice.purchaseDate)
  const docDate = formatDate(invoice.invoiceDate)
  const docNo = invoice.vendorInvoiceNo || invoice.invoiceNo

  // Process each item
  invoice.items.forEach((item: unknown) => {
    // Type guard for item properties
    const itemData = item as Record<string, unknown>
    const qty = Number(itemData.quantity)
    const rate = Number(itemData.rate)
    const mrp = Number(itemData.mrp)
    
    // Calculate GROSS AMOUNT (QTY * RATE)
    const grossAmount = qty * rate
    
    // Calculate discounts based on your data format
    const disc1Percent = Number(itemData.discount1 || 0)
    const disc2Percent = Number(itemData.discount2 || 0) 
    const discFixAmt = Number(itemData.discount4 || 0)
    
    // Calculate discount amounts
    const disc1Amt = disc1Percent > 0 ? -(grossAmount * disc1Percent / 100) : 0
    const afterDisc1 = grossAmount + disc1Amt
    const disc2Amt = disc2Percent > 0 ? -(afterDisc1 * disc2Percent / 100) : 0
    
    // Total discount
    const totalDisc = disc1Amt + disc2Amt - discFixAmt
    
    // Taxable amount (after discounts)
    const taxableAmt = grossAmount + totalDisc
    
    // Tax calculations
    const totalTaxPercent = Number(itemData.taxPercent || 0)
    const taxAmount = taxableAmt * totalTaxPercent / 100
    
    // Bill net amount
    const billNetAmt = taxableAmt + taxAmount
    
    // Rate + Tax calculations based on your data
    // For items with discounts, use effective rate after discount
    let effectiveRate = rate
    if (totalDisc !== 0) {
      effectiveRate = taxableAmt / qty  // Effective rate per unit after discount
    }
    
    const rateWithTax = effectiveRate + (effectiveRate * totalTaxPercent / 100)
    
    // Bill 1pc Net Rate (for heavy discounts, use effective rate with tax)
    const bill1pcNetRate = disc1Percent >= 20 ? rateWithTax : effectiveRate + (taxAmount / qty)
    
    // Split tax into CGST and SGST (half each for intra-state)
    const cgstRate = totalTaxPercent / 2
    const sgstRate = totalTaxPercent / 2
    const cgstAmt = taxAmount / 2
    const sgstAmt = taxAmount / 2
    const igstRate = 0
    const igstAmt = 0
    
    // Margin on purchase rate: (MRP - Rate with Tax) * 100 / Rate with Tax
    const marginOnPurRate = rateWithTax > 0 ? ((mrp - rateWithTax) * 100 / rateWithTax).toFixed(2) + '%' : '0%'

    // MRP with qty
    const mrpWithQty = mrp * qty
    
    // Margin on MRP: ((MRP With Qty - Bill Net Amt) * 100 / MRP With Qty)
    const marginOnMRP = mrpWithQty > 0 ? ((mrpWithQty - billNetAmt) * 100 / mrpWithQty).toFixed(2) : '0.00'

    // Build row data
    const rowData = [
      'RETAIL',                                    // DIVISION
      'GENERAL',                                   // SECTION
      ((itemData.item as Record<string, unknown>)?.categoryId as string) || 'GENERAL',          // DEPARTMENT
      receiveDate,                                 // RECEIVE DATE
      invoice.invoiceNo,                           // . (internal reference)
      docNo,                                       // DOC NO
      docDate,                                     // DOC DATE
      invoice.vendor.name,                         // VENDOR NAME
      ((itemData.brand as Record<string, unknown>)?.name as string) || '',                      // BRAND
      ((itemData.item as Record<string, unknown>)?.barcode as string) || ((itemData.item as Record<string, unknown>)?.sku as string) || '',         // BARCODE
      ((itemData.item as Record<string, unknown>)?.name as string) || '',                              // Item Name
      (itemData.size as string) || '',                             // SIZE
      '33049990',                                  // HSN CODE (default)
      mrp.toFixed(2),                              // MRP
      qty.toFixed(2),                              // QTY
      rate.toFixed(2),                             // RATE
      grossAmount.toFixed(2),                      // GROSS AMOUNT
      disc1Percent.toFixed(2),                     // DISC 1 %
      disc1Amt.toFixed(2),                         // DISC 1
      disc2Percent.toFixed(2),                     // DISC 2%
      disc2Amt.toFixed(2),                         // DISC 2
      discFixAmt.toFixed(2),                       // DISC FIX AMT
      totalDisc.toFixed(2),                        // TOTAL DISC.
      taxableAmt.toFixed(2),                       // TAXABLE AMT.
      taxAmount.toFixed(2),                        // TAX AMOUNT
      cgstRate.toFixed(2),                         // CGST RATE
      cgstAmt.toFixed(2),                          // CGST AMT.
      sgstRate.toFixed(2),                         // SGST RATE
      sgstAmt.toFixed(2),                          // SGST AMT.
      igstRate.toFixed(2),                         // IGST RATE
      igstAmt.toFixed(2),                          // IGST AMT.
      billNetAmt.toFixed(2),                       // BILL  NET AMT.
      totalTaxPercent.toFixed(0),                  // TOTAL TAX %
      rateWithTax.toFixed(2),                      // Rate + Tax
      bill1pcNetRate.toFixed(2),                   // BILL 1pc.Net Rate
      marginOnPurRate,                             // Margin on PUR. RATE
      marginOnMRP,                                 // Margin on MRP
      mrpWithQty.toFixed(2)                        // MRP With Qty
    ]

    rows.push(rowData.join(','))
  })

  return rows.join('\n')
}
