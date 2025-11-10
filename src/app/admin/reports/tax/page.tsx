"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReportCard, ReportChart, ReportTable, ReportFilters, ExportButton } from '@/components/reports'
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { FileText, Shield, AlertCircle, CheckCircle, Calendar, Download } from "lucide-react"
import { toast } from 'sonner'

type FilterValue = string | number | Date | { from?: string; to?: string } | null | undefined

interface TaxComplianceData {
  overview: {
    totalTaxCollected: number
    totalTaxPaid: number
    pendingReturns: number
    complianceScore: number
    lastFilingDate: string
    nextDueDate: string
  }
  gstReports: {
    gstr1: Array<{
      id: string
      month: string
      totalSales: number
      taxableValue: number
      cgst: number
      sgst: number
      igst: number
      totalTax: number
      status: 'FILED' | 'PENDING' | 'DRAFT'
      filingDate?: string
      dueDate: string
    }>
    gstr3b: Array<{
      id: string
      month: string
      outwardSupplies: number
      inwardSupplies: number
      inputTaxCredit: number
      taxLiability: number
      cashPayment: number
      creditUtilized: number
      status: 'FILED' | 'PENDING' | 'DRAFT'
      filingDate?: string
      dueDate: string
    }>
    reconciliation: Array<{
      month: string
      salesAsPerBooks: number
      salesAsPerGSTR1: number
      variance: number
      purchaseAsPerBooks: number
      purchaseAsPerGSTR2A: number
      itcVariance: number
      reconciled: boolean
    }>
  }
  taxCalculations: {
    summary: {
      totalTaxableAmount: number
      totalCGST: number
      totalSGST: number
      totalIGST: number
      totalCess: number
      totalTax: number
      effectiveRate: number
    }
    byCategory: Array<{
      categoryId: string
      categoryName: string
      taxRate: number
      taxableAmount: number
      cgst: number
      sgst: number
      igst: number
      totalTax: number
      transactionCount: number
    }>
    byMonth: Array<{
      month: string
      taxableAmount: number
      totalTax: number
      cgst: number
      sgst: number
      igst: number
      returnsFiled: boolean
    }>
  }
  complianceTracker: {
    upcomingDueDates: Array<{
      returnType: string
      period: string
      dueDate: string
      status: 'UPCOMING' | 'DUE' | 'OVERDUE'
      daysRemaining: number
      penalty?: number
    }>
    filingHistory: Array<{
      returnType: string
      period: string
      filingDate: string
      dueDate: string
      status: 'ON_TIME' | 'LATE' | 'REVISED'
      acknowledgmentNumber?: string
      penalty?: number
    }>
    notices: Array<{
      id: string
      noticeType: string
      issueDate: string
      responseDate?: string
      status: 'OPEN' | 'RESPONDED' | 'CLOSED'
      amount?: number
      description: string
      priority: 'HIGH' | 'MEDIUM' | 'LOW'
    }>
  }
  auditTrail: Array<{
    id: string
    timestamp: string
    userId: string
    userName: string
    action: string
    module: string
    details: string
    ipAddress: string
    status: 'SUCCESS' | 'FAILED' | 'WARNING'
  }>
  documentManagement: {
    invoices: {
      generated: number
      cancelled: number
      pending: number
      eInvoiceCompliant: number
    }
    certificates: Array<{
      type: string
      issueDate: string
      expiryDate: string
      status: 'ACTIVE' | 'EXPIRED' | 'EXPIRING_SOON'
      documentPath?: string
    }>
    backups: Array<{
      date: string
      type: string
      size: string
      status: 'COMPLETED' | 'FAILED' | 'IN_PROGRESS'
      retentionDays: number
    }>
  }
  riskAssessment: {
    overallRisk: 'LOW' | 'MEDIUM' | 'HIGH'
    riskFactors: Array<{
      category: string
      risk: 'LOW' | 'MEDIUM' | 'HIGH'
      description: string
      recommendations: string[]
      impact: number
    }>
    complianceGaps: Array<{
      area: string
      description: string
      severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
      actionRequired: string
      timeline: string
    }>
  }
}

export default function TaxComplianceReportsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [loading] = useState(false)
  const [filters, setFilters] = useState<Record<string, FilterValue>>({
    period: 'current_year',
    returnType: '',
    status: '',
    riskLevel: ''
  })

  // Mock tax compliance data - in real app this would come from API
  const taxData: TaxComplianceData = {
    overview: {
      totalTaxCollected: 2850000,
      totalTaxPaid: 2820000,
      pendingReturns: 2,
      complianceScore: 94.5,
      lastFilingDate: '2024-10-20',
      nextDueDate: '2024-11-20'
    },
    gstReports: {
      gstr1: [
        {
          id: '1',
          month: 'October 2024',
          totalSales: 8950000,
          taxableValue: 7585593,
          cgst: 683303,
          sgst: 683303,
          igst: 145000,
          totalTax: 1511606,
          status: 'FILED',
          filingDate: '2024-10-10',
          dueDate: '2024-10-11'
        },
        {
          id: '2',
          month: 'September 2024',
          totalSales: 7650000,
          taxableValue: 6483051,
          cgst: 583475,
          sgst: 583475,
          igst: 98000,
          totalTax: 1264950,
          status: 'FILED',
          filingDate: '2024-09-08',
          dueDate: '2024-09-11'
        },
        {
          id: '3',
          month: 'November 2024',
          totalSales: 9250000,
          taxableValue: 7838983,
          cgst: 705508,
          sgst: 705508,
          igst: 156000,
          totalTax: 1567016,
          status: 'PENDING',
          dueDate: '2024-12-11'
        }
      ],
      gstr3b: [
        {
          id: '1',
          month: 'October 2024',
          outwardSupplies: 8950000,
          inwardSupplies: 3200000,
          inputTaxCredit: 425000,
          taxLiability: 1511606,
          cashPayment: 1086606,
          creditUtilized: 425000,
          status: 'FILED',
          filingDate: '2024-10-18',
          dueDate: '2024-10-20'
        },
        {
          id: '2',
          month: 'September 2024',
          outwardSupplies: 7650000,
          inwardSupplies: 2800000,
          inputTaxCredit: 372000,
          taxLiability: 1264950,
          cashPayment: 892950,
          creditUtilized: 372000,
          status: 'FILED',
          filingDate: '2024-09-19',
          dueDate: '2024-09-20'
        },
        {
          id: '3',
          month: 'November 2024',
          outwardSupplies: 9250000,
          inwardSupplies: 3500000,
          inputTaxCredit: 465000,
          taxLiability: 1567016,
          cashPayment: 1102016,
          creditUtilized: 465000,
          status: 'PENDING',
          dueDate: '2024-12-20'
        }
      ],
      reconciliation: [
        {
          month: 'October 2024',
          salesAsPerBooks: 8950000,
          salesAsPerGSTR1: 8950000,
          variance: 0,
          purchaseAsPerBooks: 3200000,
          purchaseAsPerGSTR2A: 3180000,
          itcVariance: 20000,
          reconciled: false
        },
        {
          month: 'September 2024',
          salesAsPerBooks: 7650000,
          salesAsPerGSTR1: 7650000,
          variance: 0,
          purchaseAsPerBooks: 2800000,
          purchaseAsPerGSTR2A: 2800000,
          itcVariance: 0,
          reconciled: true
        }
      ]
    },
    taxCalculations: {
      summary: {
        totalTaxableAmount: 25874627,
        totalCGST: 1972286,
        totalSGST: 1972286,
        totalIGST: 399000,
        totalCess: 25000,
        totalTax: 4368572,
        effectiveRate: 16.89
      },
      byCategory: [
        {
          categoryId: '1',
          categoryName: 'Mobile Phones',
          taxRate: 18,
          taxableAmount: 15870000,
          cgst: 1428300,
          sgst: 1428300,
          igst: 250000,
          totalTax: 3106600,
          transactionCount: 456
        },
        {
          categoryId: '2',
          categoryName: 'Accessories',
          taxRate: 18,
          taxableAmount: 5200000,
          cgst: 468000,
          sgst: 468000,
          igst: 95000,
          totalTax: 1031000,
          transactionCount: 892
        },
        {
          categoryId: '3',
          categoryName: 'Tablets',
          taxRate: 18,
          taxableAmount: 3450000,
          cgst: 310500,
          sgst: 310500,
          igst: 54000,
          totalTax: 675000,
          transactionCount: 234
        },
        {
          categoryId: '4',
          categoryName: 'Laptops',
          taxRate: 18,
          taxableAmount: 1354627,
          cgst: 121916,
          sgst: 121916,
          igst: 0,
          totalTax: 243832,
          transactionCount: 89
        }
      ],
      byMonth: [
        {
          month: 'Aug 2024',
          taxableAmount: 5200000,
          totalTax: 936000,
          cgst: 468000,
          sgst: 468000,
          igst: 0,
          returnsFiled: true
        },
        {
          month: 'Sep 2024',
          taxableAmount: 7650000,
          totalTax: 1377000,
          cgst: 688500,
          sgst: 688500,
          igst: 0,
          returnsFiled: true
        },
        {
          month: 'Oct 2024',
          taxableAmount: 8950000,
          totalTax: 1611000,
          cgst: 805500,
          sgst: 805500,
          igst: 0,
          returnsFiled: true
        },
        {
          month: 'Nov 2024',
          taxableAmount: 4074627,
          totalTax: 733433,
          cgst: 366716,
          sgst: 366716,
          igst: 0,
          returnsFiled: false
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
          daysRemaining: 31
        },
        {
          returnType: 'GSTR-3B',
          period: 'November 2024',
          dueDate: '2024-12-20',
          status: 'UPCOMING',
          daysRemaining: 40
        },
        {
          returnType: 'GSTR-9',
          period: 'FY 2023-24',
          dueDate: '2024-12-31',
          status: 'DUE',
          daysRemaining: 51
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
        },
        {
          returnType: 'GSTR-3B',
          period: 'October 2024',
          filingDate: '2024-10-18',
          dueDate: '2024-10-20',
          status: 'ON_TIME',
          acknowledgmentNumber: 'ACK987654321'
        },
        {
          returnType: 'GSTR-1',
          period: 'September 2024',
          filingDate: '2024-09-08',
          dueDate: '2024-09-11',
          status: 'ON_TIME',
          acknowledgmentNumber: 'ACK456789123'
        }
      ],
      notices: [
        {
          id: '1',
          noticeType: 'DRC-01',
          issueDate: '2024-10-15',
          status: 'OPEN',
          amount: 25000,
          description: 'Discrepancy in ITC claim for August 2024',
          priority: 'HIGH'
        },
        {
          id: '2',
          noticeType: 'SCN',
          issueDate: '2024-09-20',
          responseDate: '2024-10-05',
          status: 'RESPONDED',
          amount: 15000,
          description: 'Short payment of tax liability',
          priority: 'MEDIUM'
        }
      ]
    },
    auditTrail: [
      {
        id: '1',
        timestamp: '2024-11-10 14:30:25',
        userId: '1',
        userName: 'Admin User',
        action: 'GSTR1_FILED',
        module: 'GST_COMPLIANCE',
        details: 'Filed GSTR-1 for October 2024',
        ipAddress: '192.168.1.100',
        status: 'SUCCESS'
      },
      {
        id: '2',
        timestamp: '2024-11-10 12:15:10',
        userId: '2',
        userName: 'Tax Manager',
        action: 'TAX_CALCULATION_UPDATED',
        module: 'TAX_ENGINE',
        details: 'Updated tax rates for electronics category',
        ipAddress: '192.168.1.105',
        status: 'SUCCESS'
      },
      {
        id: '3',
        timestamp: '2024-11-10 10:45:32',
        userId: '1',
        userName: 'Admin User',
        action: 'INVOICE_CANCELLED',
        module: 'INVOICE_MANAGEMENT',
        details: 'Cancelled invoice INV-2024-001234',
        ipAddress: '192.168.1.100',
        status: 'SUCCESS'
      },
      {
        id: '4',
        timestamp: '2024-11-09 16:22:18',
        userId: '3',
        userName: 'Store Manager',
        action: 'BACKUP_FAILED',
        module: 'DATA_BACKUP',
        details: 'Daily backup failed - insufficient storage',
        ipAddress: '192.168.1.110',
        status: 'FAILED'
      }
    ],
    documentManagement: {
      invoices: {
        generated: 2847,
        cancelled: 23,
        pending: 5,
        eInvoiceCompliant: 2819
      },
      certificates: [
        {
          type: 'GST Registration Certificate',
          issueDate: '2023-04-15',
          expiryDate: 'N/A',
          status: 'ACTIVE'
        },
        {
          type: 'Digital Signature Certificate',
          issueDate: '2023-06-20',
          expiryDate: '2025-06-19',
          status: 'ACTIVE'
        },
        {
          type: 'SSL Certificate',
          issueDate: '2024-01-10',
          expiryDate: '2024-12-31',
          status: 'EXPIRING_SOON'
        }
      ],
      backups: [
        {
          date: '2024-11-10',
          type: 'Full Backup',
          size: '2.5 GB',
          status: 'COMPLETED',
          retentionDays: 365
        },
        {
          date: '2024-11-09',
          type: 'Incremental Backup',
          size: '450 MB',
          status: 'COMPLETED',
          retentionDays: 90
        },
        {
          date: '2024-11-08',
          type: 'Tax Data Backup',
          size: '125 MB',
          status: 'COMPLETED',
          retentionDays: 2555
        }
      ]
    },
    riskAssessment: {
      overallRisk: 'MEDIUM',
      riskFactors: [
        {
          category: 'ITC Reconciliation',
          risk: 'HIGH',
          description: 'Variance in ITC claims vs GSTR-2A',
          recommendations: [
            'Implement monthly reconciliation process',
            'Set up automated alerts for large variances',
            'Review vendor GST compliance'
          ],
          impact: 85
        },
        {
          category: 'Filing Timeliness',
          risk: 'LOW',
          description: 'All returns filed on time in last 6 months',
          recommendations: [
            'Maintain current filing schedule',
            'Setup reminder alerts'
          ],
          impact: 15
        },
        {
          category: 'Tax Rate Changes',
          risk: 'MEDIUM',
          description: 'Potential impact from upcoming GST rate changes',
          recommendations: [
            'Monitor GST council notifications',
            'Update tax configuration quarterly',
            'Train staff on tax rate changes'
          ],
          impact: 55
        }
      ],
      complianceGaps: [
        {
          area: 'E-Invoice Compliance',
          description: '5 invoices not e-invoice compliant this month',
          severity: 'MEDIUM',
          actionRequired: 'Ensure all invoices above threshold are e-invoice compliant',
          timeline: '7 days'
        },
        {
          area: 'Input Tax Credit',
          description: 'Pending reconciliation of ₹20,000 ITC variance',
          severity: 'HIGH',
          actionRequired: 'Complete ITC reconciliation and file revised return if needed',
          timeline: '15 days'
        }
      ]
    }
  }

  // Filter configuration
  const filterConfig = [
    {
      key: 'period',
      label: 'Period',
      type: 'select' as const,
      options: [
        { label: 'Current Month', value: 'current_month' },
        { label: 'Current Quarter', value: 'current_quarter' },
        { label: 'Current Year', value: 'current_year' },
        { label: 'Last Quarter', value: 'last_quarter' },
        { label: 'Last Year', value: 'last_year' }
      ]
    },
    {
      key: 'returnType',
      label: 'Return Type',
      type: 'select' as const,
      options: [
        { label: 'All Returns', value: '' },
        { label: 'GSTR-1', value: 'gstr1' },
        { label: 'GSTR-3B', value: 'gstr3b' },
        { label: 'GSTR-9', value: 'gstr9' }
      ]
    },
    {
      key: 'status',
      label: 'Status',
      type: 'select' as const,
      options: [
        { label: 'All Status', value: '' },
        { label: 'Filed', value: 'filed' },
        { label: 'Pending', value: 'pending' },
        { label: 'Overdue', value: 'overdue' }
      ]
    }
  ]

  // Table column configurations
  const gstReturnsColumns = [
    { 
      key: 'month' as keyof TaxComplianceData['gstReports']['gstr1'][0], 
      title: 'Month', 
      sortable: true 
    },
    { 
      key: 'totalSales' as keyof TaxComplianceData['gstReports']['gstr1'][0], 
      title: 'Total Sales', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'taxableValue' as keyof TaxComplianceData['gstReports']['gstr1'][0], 
      title: 'Taxable Value', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'totalTax' as keyof TaxComplianceData['gstReports']['gstr1'][0], 
      title: 'Total Tax', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'status' as keyof TaxComplianceData['gstReports']['gstr1'][0], 
      title: 'Status', 
      sortable: true 
    },
    { 
      key: 'dueDate' as keyof TaxComplianceData['gstReports']['gstr1'][0], 
      title: 'Due Date', 
      sortable: true 
    }
  ]

  const auditTrailColumns = [
    { 
      key: 'timestamp' as keyof TaxComplianceData['auditTrail'][0], 
      title: 'Timestamp', 
      sortable: true 
    },
    { 
      key: 'userName' as keyof TaxComplianceData['auditTrail'][0], 
      title: 'User', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'action' as keyof TaxComplianceData['auditTrail'][0], 
      title: 'Action', 
      sortable: true 
    },
    { 
      key: 'module' as keyof TaxComplianceData['auditTrail'][0], 
      title: 'Module', 
      sortable: true 
    },
    { 
      key: 'details' as keyof TaxComplianceData['auditTrail'][0], 
      title: 'Details', 
      sortable: false 
    },
    { 
      key: 'status' as keyof TaxComplianceData['auditTrail'][0], 
      title: 'Status', 
      sortable: true 
    }
  ]

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'FILED': case 'ON_TIME': case 'COMPLETED': case 'SUCCESS': case 'ACTIVE':
        return 'bg-green-100 text-green-800'
      case 'PENDING': case 'UPCOMING': case 'PROCESSING': case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800'
      case 'OVERDUE': case 'LATE': case 'FAILED': case 'EXPIRED':
        return 'bg-red-100 text-red-800'
      case 'DUE': case 'WARNING': case 'EXPIRING_SOON':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'HIGH': case 'CRITICAL':
        return 'bg-red-100 text-red-800'
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800'
      case 'LOW':
        return 'bg-green-100 text-green-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Tax & Compliance Management
          </h1>
          <p className="text-muted-foreground">Comprehensive tax reporting and compliance tracking</p>
        </div>
        <ExportButton
          onExport={(format) => {
            toast.success(`Exporting tax compliance report as ${format.toUpperCase()}...`)
          }}
          formats={['pdf', 'excel', 'csv']}
        />
      </div>

      <ReportFilters
        filters={filterConfig}
        activeFilters={filters}
        onFiltersChange={setFilters}
        onReset={() => setFilters({})}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="gst">GST Returns</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="risk">Risk Assessment</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Key Tax Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ReportCard
              title="Tax Collected"
              value={formatCurrency(taxData.overview.totalTaxCollected)}
              trend={{
                value: 12.5,
                label: "vs last period",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Tax Paid"
              value={formatCurrency(taxData.overview.totalTaxPaid)}
              trend={{
                value: 98.9,
                label: "compliance rate",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Compliance Score"
              value={`${taxData.overview.complianceScore}%`}
              trend={{
                value: 2.1,
                label: "improvement",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Pending Returns"
              value={taxData.overview.pendingReturns.toString()}
              trend={{
                value: taxData.overview.pendingReturns,
                label: "returns due soon",
                type: 'decrease'
              }}
            />
          </div>

          {/* Compliance Dashboard */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  Compliance Status
                </CardTitle>
                <CardDescription>Current compliance overview</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Overall Compliance Score</span>
                      <span className="font-semibold">{taxData.overview.complianceScore}%</span>
                    </div>
                    <Progress value={taxData.overview.complianceScore} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-green-50 rounded">
                      <p className="text-2xl font-bold text-green-900">
                        {taxData.complianceTracker.filingHistory.filter(f => f.status === 'ON_TIME').length}
                      </p>
                      <p className="text-sm text-green-700">On-time Filings</p>
                    </div>
                    <div className="text-center p-3 bg-blue-50 rounded">
                      <p className="text-2xl font-bold text-blue-900">
                        {taxData.complianceTracker.upcomingDueDates.length}
                      </p>
                      <p className="text-sm text-blue-700">Upcoming Due Dates</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-blue-500" />
                  Upcoming Due Dates
                </CardTitle>
                <CardDescription>Important compliance deadlines</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {taxData.complianceTracker.upcomingDueDates.slice(0, 4).map((due, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <h4 className="font-semibold">{due.returnType}</h4>
                        <p className="text-sm text-muted-foreground">{due.period}</p>
                      </div>
                      <div className="text-right">
                        <Badge className={getStatusColor(due.status)}>
                          {due.status}
                        </Badge>
                        <p className="text-sm text-muted-foreground mt-1">
                          {due.daysRemaining} days left
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tax Summary Chart */}
          <ReportChart
            title="Monthly Tax Collection Trend"
            description="Tax collected and paid over time"
            data={taxData.taxCalculations.byMonth.map(month => ({
              month: month.month,
              'Tax Collected': month.totalTax / 1000,
              'CGST': month.cgst / 1000,
              'SGST': month.sgst / 1000,
              'IGST': month.igst / 1000
            }))}
            type="bar"
            dataKey="Tax Collected"
            nameKey="month"
            height={350}
          />

          {/* Tax by Category Chart */}
          <ReportChart
            title="Tax Collection by Product Category"
            description="Tax distribution across different product categories"
            data={taxData.taxCalculations.byCategory.map(cat => ({
              category: cat.categoryName,
              'Tax Amount': cat.totalTax / 1000,
              'Taxable Value': cat.taxableAmount / 1000,
              'Tax Rate': cat.taxRate
            }))}
            type="bar"
            dataKey="Tax Amount"
            nameKey="category"
            height={350}
          />
        </TabsContent>

        {/* GST Returns Tab */}
        <TabsContent value="gst" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ReportCard
              title="GSTR-1 Returns"
              value={taxData.gstReports.gstr1.filter(r => r.status === 'FILED').length.toString()}
              trend={{
                value: taxData.gstReports.gstr1.filter(r => r.status === 'PENDING').length,
                label: "pending filings",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="GSTR-3B Returns"
              value={taxData.gstReports.gstr3b.filter(r => r.status === 'FILED').length.toString()}
              trend={{
                value: 100,
                label: "on-time filing rate",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Total Tax Liability"
              value={formatCurrency(taxData.taxCalculations.summary.totalTax)}
              trend={{
                value: taxData.taxCalculations.summary.effectiveRate,
                label: "effective tax rate",
                type: 'increase'
              }}
            />
          </div>

          {/* GSTR-1 Returns Table */}
          <ReportTable
            title="GSTR-1 Returns Summary"
            description="Outward supply returns filing status and details"
            data={taxData.gstReports.gstr1}
            columns={gstReturnsColumns}
            loading={loading}
            summary={[
              { label: 'Total Sales', value: taxData.gstReports.gstr1.reduce((sum, r) => sum + r.totalSales, 0), format: 'currency' },
              { label: 'Total Tax', value: taxData.gstReports.gstr1.reduce((sum, r) => sum + r.totalTax, 0), format: 'currency' },
              { label: 'Filed Returns', value: taxData.gstReports.gstr1.filter(r => r.status === 'FILED').length, format: 'number' }
            ]}
          />

          {/* GST Reconciliation */}
          <Card>
            <CardHeader>
              <CardTitle>GST Reconciliation Status</CardTitle>
              <CardDescription>Monthly reconciliation of books vs GST returns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {taxData.gstReports.reconciliation.map((recon, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-semibold">{recon.month}</h4>
                      <Badge className={recon.reconciled ? getStatusColor('FILED') : getStatusColor('PENDING')}>
                        {recon.reconciled ? 'Reconciled' : 'Pending'}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Sales Variance</p>
                        <p className="font-medium">{formatCurrency(recon.variance)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">ITC Variance</p>
                        <p className="font-medium">{formatCurrency(recon.itcVariance)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Books Sales</p>
                        <p className="font-medium">{formatCurrency(recon.salesAsPerBooks)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">GSTR-1 Sales</p>
                        <p className="font-medium">{formatCurrency(recon.salesAsPerGSTR1)}</p>
                      </div>
                    </div>
                    {!recon.reconciled && recon.variance !== 0 && (
                      <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                        <AlertCircle className="h-4 w-4 inline mr-2" />
                        Variance detected. Please review and reconcile the differences.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Compliance Tab */}
        <TabsContent value="compliance" className="space-y-6">
          {/* Filing History */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Filing History</CardTitle>
              <CardDescription>Track of all return filings and their status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {taxData.complianceTracker.filingHistory.map((filing, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-semibold">{filing.returnType} - {filing.period}</h4>
                      <p className="text-sm text-muted-foreground">
                        Filed: {filing.filingDate} | Due: {filing.dueDate}
                      </p>
                      {filing.acknowledgmentNumber && (
                        <p className="text-xs text-muted-foreground">
                          ACK: {filing.acknowledgmentNumber}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <Badge className={getStatusColor(filing.status)}>
                        {filing.status.replace('_', ' ')}
                      </Badge>
                      {filing.penalty && (
                        <p className="text-sm text-red-600 mt-1">
                          Penalty: {formatCurrency(filing.penalty)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Notices and Communications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-orange-500" />
                Tax Notices & Communications
              </CardTitle>
              <CardDescription>Government notices and required responses</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {taxData.complianceTracker.notices.map((notice, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-semibold">{notice.noticeType}</h4>
                        <p className="text-sm text-muted-foreground">
                          Issued: {notice.issueDate}
                          {notice.responseDate && ` | Responded: ${notice.responseDate}`}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Badge className={getRiskColor(notice.priority)}>
                          {notice.priority}
                        </Badge>
                        <Badge className={getStatusColor(notice.status)}>
                          {notice.status}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm mb-2">{notice.description}</p>
                    {notice.amount && (
                      <p className="text-sm font-medium text-red-600">
                        Amount: {formatCurrency(notice.amount)}
                      </p>
                    )}
                    {notice.status === 'OPEN' && (
                      <div className="mt-3 flex gap-2">
                        <button 
                          className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
                          onClick={() => toast.info(`Responding to notice ${notice.noticeType}`)}
                        >
                          Respond
                        </button>
                        <button 
                          className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
                          onClick={() => toast.info(`Downloading notice ${notice.noticeType}`)}
                        >
                          <Download className="h-3 w-3 inline mr-1" />
                          Download
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit Trail Tab */}
        <TabsContent value="audit">
          <ReportTable
            title="System Audit Trail"
            description="Complete log of all tax and compliance related activities"
            data={taxData.auditTrail}
            columns={auditTrailColumns}
            loading={loading}
            summary={[
              { label: 'Total Actions', value: taxData.auditTrail.length, format: 'number' },
              { label: 'Success Rate', value: (taxData.auditTrail.filter(a => a.status === 'SUCCESS').length / taxData.auditTrail.length) * 100, format: 'percent' },
              { label: 'Failed Actions', value: taxData.auditTrail.filter(a => a.status === 'FAILED').length, format: 'number' }
            ]}
          />
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-6">
          {/* Invoice Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <ReportCard
              title="Generated Invoices"
              value={taxData.documentManagement.invoices.generated.toString()}
              trend={{
                value: taxData.documentManagement.invoices.eInvoiceCompliant,
                label: "e-invoice compliant",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Cancelled Invoices"
              value={taxData.documentManagement.invoices.cancelled.toString()}
              trend={{
                value: 0.8,
                label: "cancellation rate",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Pending Invoices"
              value={taxData.documentManagement.invoices.pending.toString()}
              trend={{
                value: 5,
                label: "require attention",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Compliance Rate"
              value={`${((taxData.documentManagement.invoices.eInvoiceCompliant / taxData.documentManagement.invoices.generated) * 100).toFixed(1)}%`}
              trend={{
                value: 99.2,
                label: "e-invoice compliance",
                type: 'increase'
              }}
            />
          </div>

          {/* Certificates Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-500" />
                Certificates & Licenses
              </CardTitle>
              <CardDescription>Track important certificates and their expiry dates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {taxData.documentManagement.certificates.map((cert, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h4 className="font-semibold">{cert.type}</h4>
                      <p className="text-sm text-muted-foreground">
                        Issued: {cert.issueDate}
                        {cert.expiryDate !== 'N/A' && ` | Expires: ${cert.expiryDate}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(cert.status)}>
                        {cert.status.replace('_', ' ')}
                      </Badge>
                      <button 
                        className="p-1 text-blue-500 hover:text-blue-700"
                        onClick={() => toast.info(`Downloading ${cert.type}`)}
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Backup Status */}
          <Card>
            <CardHeader>
              <CardTitle>Data Backup Status</CardTitle>
              <CardDescription>Regular backup status for compliance data retention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {taxData.documentManagement.backups.map((backup, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h4 className="font-semibold">{backup.type}</h4>
                      <p className="text-sm text-muted-foreground">
                        Date: {backup.date} | Size: {backup.size} | Retention: {backup.retentionDays} days
                      </p>
                    </div>
                    <Badge className={getStatusColor(backup.status)}>
                      {backup.status.replace('_', ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Risk Assessment Tab */}
        <TabsContent value="risk" className="space-y-6">
          {/* Overall Risk Score */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-orange-500" />
                Risk Assessment Overview
              </CardTitle>
              <CardDescription>Current compliance risk analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-32 h-32 rounded-full border-8 border-orange-200 bg-orange-50">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-orange-700">{taxData.riskAssessment.overallRisk}</p>
                    <p className="text-sm text-orange-600">Risk Level</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                {taxData.riskAssessment.riskFactors.map((factor, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold">{factor.category}</h4>
                      <Badge className={getRiskColor(factor.risk)}>
                        {factor.risk} RISK
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{factor.description}</p>
                    <div className="mb-3">
                      <div className="flex justify-between text-sm mb-1">
                        <span>Impact Level</span>
                        <span>{factor.impact}%</span>
                      </div>
                      <Progress value={factor.impact} />
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Recommendations:</p>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {factor.recommendations.map((rec, i) => (
                          <li key={i}>• {rec}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Compliance Gaps */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                Compliance Gaps
              </CardTitle>
              <CardDescription>Areas requiring immediate attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {taxData.riskAssessment.complianceGaps.map((gap, index) => (
                  <div key={index} className="p-4 border border-red-200 bg-red-50 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold text-red-900">{gap.area}</h4>
                      <Badge className={getRiskColor(gap.severity)}>
                        {gap.severity}
                      </Badge>
                    </div>
                    <p className="text-sm text-red-700 mb-3">{gap.description}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="font-medium text-red-800">Action Required:</p>
                        <p className="text-red-700">{gap.actionRequired}</p>
                      </div>
                      <div>
                        <p className="font-medium text-red-800">Timeline:</p>
                        <p className="text-red-700">{gap.timeline}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}