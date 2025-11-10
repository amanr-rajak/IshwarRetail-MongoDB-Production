'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Users } from 'lucide-react'
import { toast } from 'sonner'
import { ReportCard, ExportButton } from '@/components/reports'

export default function CustomerReportsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const customerData = {
    overview: {
      totalCustomers: 15847,
      activeCustomers: 12654,
      avgLifetimeValue: 45000,
      retentionRate: 82.5
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Customer Reports</h1>
        </div>
        <ExportButton
          onExport={(format) => { toast.success(`Exporting as ${format.toUpperCase()}...`) }}
          formats={['pdf', 'excel']}
        />
      </div>
      <div className="grid grid-cols-4 gap-4">
        <ReportCard title="Total Customers" value={customerData.overview.totalCustomers} trend={{ value: 8.2, label: 'growth', type: 'increase' }} />
        <ReportCard title="Active" value={customerData.overview.activeCustomers} trend={{ value: 3.5, label: 'this month', type: 'increase' }} />
        <ReportCard title="LTV" value={`₹${customerData.overview.avgLifetimeValue}`} trend={{ value: 12.8, label: 'growth', type: 'increase' }} />
        <ReportCard title="Retention" value={`${customerData.overview.retentionRate}%`} trend={{ value: 4.2, label: 'improvement', type: 'increase' }} />
      </div>
    </div>
  )
}
