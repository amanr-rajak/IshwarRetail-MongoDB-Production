'use client'

import { Card } from '@/components/ui/card'
import { Headphones } from 'lucide-react'
import { toast } from 'sonner'
import { ReportCard, ExportButton } from '@/components/reports'

export default function ServiceReportsPage() {
  const serviceData = {
    overview: {
      totalTickets: 2847,
      resolvedTickets: 2654,
      avgResolutionTime: 4.2,
      satisfactionScore: 4.6
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Service Reports</h1>
        </div>
        <ExportButton
          onExport={(format) => { toast.success(`Exporting as ${format.toUpperCase()}...`) }}
          formats={['pdf', 'excel']}
        />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <ReportCard title="Total Tickets" value={serviceData.overview.totalTickets} trend={{ value: 12.5, label: 'this month', type: 'increase' }} />
        <ReportCard title="Resolution Rate" value={`${Math.round((serviceData.overview.resolvedTickets / serviceData.overview.totalTickets) * 100)}%`} trend={{ value: 5.2, label: 'improvement', type: 'increase' }} />
        <ReportCard title="Satisfaction" value={`${serviceData.overview.satisfactionScore}/5`} trend={{ value: 0.3, label: 'points', type: 'increase' }} />
      </div>
    </div>
  )
}
