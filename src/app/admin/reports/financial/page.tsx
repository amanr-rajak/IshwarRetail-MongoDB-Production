'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { DollarSign } from 'lucide-react'
import { toast } from 'sonner'
import { ReportCard, ExportButton } from '@/components/reports'

export default function FinancialReportsPage() {
  const financialData = {
    overview: {
      totalRevenue: 9875000,
      totalExpenses: 4250000,
      netProfit: 5625000,
      profitMargin: 56.9
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Financial Reports</h1>
        </div>
        <ExportButton
          onExport={(format) => { toast.success(`Exporting as ${format.toUpperCase()}...`) }}
          formats={['pdf', 'excel']}
        />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <ReportCard title="Total Revenue" value={`₹${(financialData.overview.totalRevenue / 1000000).toFixed(1)}M`} trend={{ value: 28.5, label: 'growth', type: 'increase' }} />
        <ReportCard title="Net Profit" value={`₹${(financialData.overview.netProfit / 1000000).toFixed(1)}M`} trend={{ value: 35.2, label: 'growth', type: 'increase' }} />
        <ReportCard title="Profit Margin" value={`${financialData.overview.profitMargin}%`} trend={{ value: 4.8, label: 'improvement', type: 'increase' }} />
      </div>
    </div>
  )
}
