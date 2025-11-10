import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'current_year'

    // Date range calculation based on period
    let startDate: Date
    let endDate = new Date()
    
    switch (period) {
      case 'current_month':
        startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1)
        break
      case 'current_quarter':
        const currentQuarter = Math.floor(endDate.getMonth() / 3)
        startDate = new Date(endDate.getFullYear(), currentQuarter * 3, 1)
        break
      case 'last_quarter':
        const lastQuarter = Math.floor(endDate.getMonth() / 3) - 1
        const year = lastQuarter < 0 ? endDate.getFullYear() - 1 : endDate.getFullYear()
        const quarter = lastQuarter < 0 ? 3 : lastQuarter
        startDate = new Date(year, quarter * 3, 1)
        endDate = new Date(year, quarter * 3 + 3, 0)
        break
      case 'last_year':
        startDate = new Date(endDate.getFullYear() - 1, 0, 1)
        endDate = new Date(endDate.getFullYear() - 1, 11, 31)
        break
      default: // current_year
        startDate = new Date(endDate.getFullYear(), 0, 1)
    }

    // Get sales data with tax information
    const salesData = await prisma.sale.findMany({
      where: {
        saleDate: {
          gte: startDate,
          lte: endDate
        },
        status: {
          in: ['CONFIRMED', 'DELIVERED']
        }
      },
      include: {
        items: {
          include: {
            item: {
              include: {
                tax: true,
                category: true
              }
            }
          }
        },
        payments: true,
        store: true
      },
      orderBy: {
        saleDate: 'desc'
      }
    })

    // Calculate tax metrics
    let totalTaxCollected = 0
    let totalCGST = 0
    let totalSGST = 0
    let totalIGST = 0
    let totalTaxableAmount = 0
    const taxByCategory: Record<string, Record<string, unknown>> = {}
    const taxByMonth: Record<string, Record<string, unknown>> = {}

    salesData.forEach(sale => {
      const monthKey = sale.saleDate.toISOString().substring(0, 7) // YYYY-MM format
      
      if (!taxByMonth[monthKey]) {
        taxByMonth[monthKey] = {
          month: new Date(sale.saleDate).toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short' 
          }),
          taxableAmount: 0,
          totalTax: 0,
          cgst: 0,
          sgst: 0,
          igst: 0,
          returnsFiled: true // Mock data - in real app check filing status
        }
      }

      sale.items.forEach(item => {
        const taxRate = item.item.tax?.rate || 0
        const itemTaxableAmount = parseFloat(item.total.toString()) - parseFloat(item.taxAmount.toString())
        const itemTaxAmount = parseFloat(item.taxAmount.toString())
        
        totalTaxableAmount += itemTaxableAmount
        totalTaxCollected += itemTaxAmount
        
        // For simplicity, assuming CGST = SGST for intra-state, IGST for inter-state
        // In real app, this would be calculated based on buyer/seller state
        const cgstAmount = itemTaxAmount * 0.5
        const sgstAmount = itemTaxAmount * 0.5
        const igstAmount = 0 // Simplified - would be itemTaxAmount for inter-state
        
        totalCGST += cgstAmount
        totalSGST += sgstAmount
        totalIGST += igstAmount

        // Group by category
        const categoryName = item.item.category?.name || 'Uncategorized'
        if (!taxByCategory[categoryName]) {
          taxByCategory[categoryName] = {
            categoryId: item.item.category?.id || 'unknown',
            categoryName,
            taxRate: taxRate,
            taxableAmount: 0,
            cgst: 0,
            sgst: 0,
            igst: 0,
            totalTax: 0,
            transactionCount: 0
          }
        }

        const catEntry = taxByCategory[categoryName] as Record<string, unknown>
        catEntry.taxableAmount = (catEntry.taxableAmount as number || 0) + itemTaxableAmount
        catEntry.cgst = (catEntry.cgst as number || 0) + cgstAmount
        catEntry.sgst = (catEntry.sgst as number || 0) + sgstAmount
        catEntry.igst = (catEntry.igst as number || 0) + igstAmount
        catEntry.totalTax = (catEntry.totalTax as number || 0) + itemTaxAmount
        catEntry.transactionCount = (catEntry.transactionCount as number || 0) + 1

        // Group by month
        const monthEntry = taxByMonth[monthKey] as Record<string, unknown>
        monthEntry.taxableAmount = (monthEntry.taxableAmount as number || 0) + itemTaxableAmount
        monthEntry.totalTax = (monthEntry.totalTax as number || 0) + itemTaxAmount
        monthEntry.cgst = (monthEntry.cgst as number || 0) + cgstAmount
        monthEntry.sgst = (monthEntry.sgst as number || 0) + sgstAmount
        monthEntry.igst = (monthEntry.igst as number || 0) + igstAmount
      })
    })

    // Get audit trail data
    const auditData = await prisma.auditLog.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate
        },
        module: {
          in: ['TAX_CALCULATION', 'GST_COMPLIANCE', 'INVOICE_MANAGEMENT', 'DATA_BACKUP']
        }
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 50
    })

    // Calculate compliance metrics
    const totalSales = salesData.length
    const onTimeFiled = 8 // Mock data - would calculate from actual filing records
    const pendingReturns = 2 // Mock data
    const complianceScore = totalSales > 0 ? Math.min(95, 80 + (onTimeFiled / Math.max(onTimeFiled + pendingReturns, 1)) * 20) : 0

    // Format response data
    const reportData = {
      overview: {
        totalTaxCollected: Math.round(totalTaxCollected),
        totalTaxPaid: Math.round(totalTaxCollected * 0.99), // Mock 99% payment rate
        pendingReturns,
        complianceScore: Math.round(complianceScore * 10) / 10,
        lastFilingDate: '2024-10-20',
        nextDueDate: '2024-11-20'
      },
      taxCalculations: {
        summary: {
          totalTaxableAmount: Math.round(totalTaxableAmount),
          totalCGST: Math.round(totalCGST),
          totalSGST: Math.round(totalSGST),
          totalIGST: Math.round(totalIGST),
          totalCess: 0,
          totalTax: Math.round(totalTaxCollected),
          effectiveRate: totalTaxableAmount > 0 ? Math.round((totalTaxCollected / totalTaxableAmount) * 1000) / 10 : 0
        },
        byCategory: Object.values(taxByCategory).map((cat: Record<string, unknown>) => ({
          ...cat,
          taxableAmount: Math.round(Number(cat.taxableAmount) || 0),
          cgst: Math.round(Number(cat.cgst) || 0),
          sgst: Math.round(Number(cat.sgst) || 0),
          igst: Math.round(Number(cat.igst) || 0),
          totalTax: Math.round(Number(cat.totalTax) || 0)
        })),
        byMonth: Object.values(taxByMonth).map((month: Record<string, unknown>) => ({
          ...month,
          taxableAmount: Math.round(Number(month.taxableAmount) || 0),
          totalTax: Math.round(Number(month.totalTax) || 0),
          cgst: Math.round(Number(month.cgst) || 0),
          sgst: Math.round(Number(month.sgst) || 0),
          igst: Math.round(Number(month.igst) || 0)
        }))
      },
      auditTrail: auditData.map(audit => ({
        id: audit.id,
        timestamp: audit.createdAt.toISOString(),
        userId: audit.userId || 'system',
        userName: audit.user?.name || 'System',
        action: audit.action,
        module: audit.module,
        details: audit.description || '',
        ipAddress: '192.168.1.100', // Mock IP - would be stored in audit log
        status: 'SUCCESS' // Mock status - would be actual from audit log
      })),
      gstReports: {
        gstr1: [
          // Mock GSTR-1 data - in real app this would come from filing records
          {
            id: '1',
            month: 'October 2024',
            totalSales: Math.round(totalTaxableAmount * 0.4),
            taxableValue: Math.round(totalTaxableAmount * 0.35),
            cgst: Math.round(totalCGST * 0.4),
            sgst: Math.round(totalSGST * 0.4),
            igst: Math.round(totalIGST * 0.4),
            totalTax: Math.round(totalTaxCollected * 0.4),
            status: 'FILED',
            filingDate: '2024-10-10',
            dueDate: '2024-10-11'
          }
        ],
        gstr3b: [
          // Mock GSTR-3B data
          {
            id: '1',
            month: 'October 2024',
            outwardSupplies: Math.round(totalTaxableAmount * 0.4),
            inwardSupplies: Math.round(totalTaxableAmount * 0.15),
            inputTaxCredit: Math.round(totalTaxCollected * 0.15),
            taxLiability: Math.round(totalTaxCollected * 0.4),
            cashPayment: Math.round(totalTaxCollected * 0.35),
            creditUtilized: Math.round(totalTaxCollected * 0.15),
            status: 'FILED',
            filingDate: '2024-10-18',
            dueDate: '2024-10-20'
          }
        ]
      },
      complianceTracker: {
        upcomingDueDates: [
          {
            returnType: 'GSTR-1',
            period: 'November 2024',
            dueDate: '2024-12-11',
            status: 'UPCOMING',
            daysRemaining: Math.ceil((new Date('2024-12-11').getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
          }
        ],
        filingHistory: [
          {
            returnType: 'GSTR-1',
            period: 'October 2024',
            filingDate: '2024-10-10',
            dueDate: '2024-10-11',
            status: 'ON_TIME',
            acknowledgmentNumber: 'ACK123456789'
          }
        ]
      },
      documentManagement: {
        invoices: {
          generated: totalSales,
          cancelled: Math.floor(totalSales * 0.01), // 1% cancellation rate
          pending: Math.floor(totalSales * 0.002), // 0.2% pending
          eInvoiceCompliant: Math.floor(totalSales * 0.995) // 99.5% compliance
        }
      }
    }

    return NextResponse.json(reportData)

  } catch (error) {
    console.error('Tax compliance reports error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tax compliance data' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { action, data } = await request.json()

    switch (action) {
      case 'file_return':
        // Handle GST return filing
        await prisma.auditLog.create({
          data: {
            userId: session.user?.id,
            action: 'GST_RETURN_FILED',
            module: 'GST_COMPLIANCE',
            description: `Filed ${data.returnType} for ${data.period}`,
            newData: data
          }
        })
        
        return NextResponse.json({ 
          success: true, 
          message: 'Return filed successfully',
          acknowledgmentNumber: `ACK${Date.now()}`
        })

      case 'reconcile_gst':
        // Handle GST reconciliation
        await prisma.auditLog.create({
          data: {
            userId: session.user?.id,
            action: 'GST_RECONCILIATION',
            module: 'GST_COMPLIANCE',
            description: `Reconciled GST for ${data.period}`,
            newData: data
          }
        })
        
        return NextResponse.json({ 
          success: true, 
          message: 'GST reconciliation completed' 
        })

      case 'respond_notice':
        // Handle notice response
        await prisma.auditLog.create({
          data: {
            userId: session.user?.id,
            action: 'NOTICE_RESPONDED',
            module: 'COMPLIANCE_MANAGEMENT',
            description: `Responded to notice ${data.noticeId}`,
            newData: data
          }
        })
        
        return NextResponse.json({ 
          success: true, 
          message: 'Notice response submitted' 
        })

      case 'backup_tax_data':
        // Handle tax data backup
        await prisma.auditLog.create({
          data: {
            userId: session.user?.id,
            action: 'TAX_DATA_BACKUP',
            module: 'DATA_BACKUP',
            description: 'Initiated tax data backup',
            newData: { backupType: data.type, schedule: data.schedule }
          }
        })
        
        return NextResponse.json({ 
          success: true, 
          message: 'Tax data backup initiated',
          backupId: `BACKUP_${Date.now()}`
        })

      default:
        return NextResponse.json(
          { error: 'Invalid action specified' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Tax compliance action error:', error)
    return NextResponse.json(
      { error: 'Failed to process tax compliance action' },
      { status: 500 }
    )
  }
}