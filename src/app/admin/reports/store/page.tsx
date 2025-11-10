'use client'

import { Card } from '@/components/ui/card'
import { Store } from 'lucide-react'
import { toast } from 'sonner'
import { ReportCard, ExportButton } from '@/components/reports'

export default function StoreReportsPage() {
  const storeData = {
    overview: {
      totalStores: 24,
      totalFootfall: 156000,
      avgConversion: 3.8,
      avgTicketSize: 2850
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Store Reports</h1>
        </div>
        <ExportButton
          onExport={(format) => { toast.success(`Exporting as ${format.toUpperCase()}...`) }}
          formats={['pdf', 'excel']}
        />
      </div>
      <div className="grid grid-cols-4 gap-4">
        <ReportCard title="Total Stores" value={storeData.overview.totalStores} trend={{ value: 2, label: 'new', type: 'increase' }} />
        <ReportCard title="Total Footfall" value={`${(storeData.overview.totalFootfall / 1000).toFixed(0)}K`} trend={{ value: 18.5, label: 'growth', type: 'increase' }} />
        <ReportCard title="Conversion Rate" value={`${storeData.overview.avgConversion}%`} trend={{ value: 0.6, label: 'improvement', type: 'increase' }} />
        <ReportCard title="Avg Ticket" value={`₹${storeData.overview.avgTicketSize}`} trend={{ value: 12.3, label: 'growth', type: 'increase' }} />
      </div>
    </div>
  )
}
