"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { TrendingUp, Target, Users, Zap, BarChart3 } from "lucide-react"
import { toast } from 'sonner'
import { ReportCard, ReportChart, ReportTable, ReportFilters, ExportButton } from '@/components/reports'

type FilterValue = string | number | Date | { from?: string; to?: string } | null | undefined

interface MarketingData {
  overview: {
    totalCampaigns: number
    activeCampaigns: number
    totalSpent: number
    totalRevenue: number
    averageROI: number
    averageConversion: number
    reachMetric: number
  }
  campaigns: Array<{
    id: string
    name: string
    channel: string
    startDate: string
    endDate: string
    status: 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'DRAFT'
    budget: number
    spent: number
    reach: number
    impressions: number
    clicks: number
    conversions: number
    revenue: number
    roi: number
    ctr: number
    cpc: number
    cpa: number
    conversionRate: number
  }>
  channelPerformance: Array<{
    channel: string
    campaigns: number
    totalSpent: number
    totalRevenue: number
    roi: number
    reach: number
    impressions: number
    clicks: number
    conversions: number
    cpc: number
    conversionRate: number
  }>
  customerAcquisition: {
    totalAcquired: number
    acquisitionCost: number
    cost: number
    trend: Array<{
      month: string
      acquired: number
      cost: number
      cac: number
    }>
    byChannel: Array<{
      channel: string
      acquired: number
      cost: number
      cac: number
      ltv: number
      paybackPeriod: number
    }>
    retention: {
      month1: number
      month3: number
      month6: number
      month12: number
    }
  }
  conversionAnalysis: {
    funnelData: Array<{
      stage: string
      users: number
      conversionRate: number
      dropoffRate: number
    }>
    abtesting: Array<{
      testName: string
      controlConversionRate: number
      variantConversionRate: number
      improvement: number
      statistical_significance: boolean
      status: string
    }>
    touchpoints: Array<{
      touchpoint: string
      conversions: number
      revenue: number
      conversionRate: number
      valuePerConversion: number
    }>
  }
  attribution: {
    firstTouch: Record<string, number>
    lastTouch: Record<string, number>
    linear: Record<string, number>
    timeDynamic: Record<string, number>
  }
  segmentation: Array<{
    segment: string
    size: number
    conversionRate: number
    avgOrderValue: number
    ltv: number
    churnRate: number
    priority: string
  }>
}

export default function MarketingReportsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [loading] = useState(false)
  const [filters, setFilters] = useState<Record<string, FilterValue>>({
    period: 'current_month',
    channel: '',
    status: '',
    campaign: ''
  })

  // Mock marketing data
  const marketingData: MarketingData = {
    overview: {
      totalCampaigns: 24,
      activeCampaigns: 8,
      totalSpent: 2850000,
      totalRevenue: 9875000,
      averageROI: 246.7,
      averageConversion: 4.8,
      reachMetric: 1245000
    },
    campaigns: [
      {
        id: '1',
        name: 'Diwali Mega Sale 2024',
        channel: 'Email',
        startDate: '2024-10-15',
        endDate: '2024-11-05',
        status: 'COMPLETED',
        budget: 350000,
        spent: 348500,
        reach: 125000,
        impressions: 450000,
        clicks: 18500,
        conversions: 2340,
        revenue: 1245000,
        roi: 257.3,
        ctr: 4.1,
        cpc: 18.84,
        cpa: 148.93,
        conversionRate: 12.6
      },
      {
        id: '2',
        name: 'Summer Collection Launch',
        channel: 'Social Media',
        startDate: '2024-10-20',
        endDate: '2024-11-10',
        status: 'ACTIVE',
        budget: 450000,
        spent: 420000,
        reach: 385000,
        impressions: 1250000,
        clicks: 45000,
        conversions: 2160,
        revenue: 1598000,
        roi: 281.4,
        ctr: 3.6,
        cpc: 9.33,
        cpa: 194.44,
        conversionRate: 4.8
      },
      {
        id: '3',
        name: 'Flash Sale - Accessories',
        channel: 'Mobile App',
        startDate: '2024-11-01',
        endDate: '2024-11-10',
        status: 'ACTIVE',
        budget: 200000,
        spent: 185000,
        reach: 245000,
        impressions: 580000,
        clicks: 34500,
        conversions: 2050,
        revenue: 890000,
        roi: 381.1,
        ctr: 5.95,
        cpc: 5.36,
        cpa: 90.24,
        conversionRate: 5.9
      },
      {
        id: '4',
        name: 'Influencer Collaboration',
        channel: 'Influencer',
        startDate: '2024-10-25',
        endDate: '2024-11-15',
        status: 'ACTIVE',
        budget: 500000,
        spent: 485000,
        reach: 450000,
        impressions: 920000,
        clicks: 52000,
        conversions: 1890,
        revenue: 2145000,
        roi: 342.3,
        ctr: 5.65,
        cpc: 9.33,
        cpa: 256.61,
        conversionRate: 3.64
      },
      {
        id: '5',
        name: 'Google Ads - Phone Category',
        channel: 'Google Ads',
        startDate: '2024-10-01',
        endDate: '2024-11-10',
        status: 'ACTIVE',
        budget: 600000,
        spent: 598000,
        reach: 320000,
        impressions: 850000,
        clicks: 28500,
        conversions: 1245,
        revenue: 2198000,
        roi: 267.4,
        ctr: 3.35,
        cpc: 20.98,
        cpa: 480.16,
        conversionRate: 4.37
      }
    ],
    channelPerformance: [
      {
        channel: 'Email',
        campaigns: 4,
        totalSpent: 380000,
        totalRevenue: 1450000,
        roi: 281.6,
        reach: 245000,
        impressions: 580000,
        clicks: 28500,
        conversions: 3200,
        cpc: 13.33,
        conversionRate: 11.2
      },
      {
        channel: 'Social Media',
        campaigns: 6,
        totalSpent: 620000,
        totalRevenue: 2890000,
        roi: 366.1,
        reach: 785000,
        impressions: 2450000,
        clicks: 95000,
        conversions: 4560,
        cpc: 6.53,
        conversionRate: 4.8
      },
      {
        channel: 'Google Ads',
        campaigns: 5,
        totalSpent: 750000,
        totalRevenue: 2340000,
        roi: 212.0,
        reach: 420000,
        impressions: 1200000,
        clicks: 38000,
        conversions: 1890,
        cpc: 19.74,
        conversionRate: 4.97
      },
      {
        channel: 'Influencer',
        campaigns: 3,
        totalSpent: 380000,
        totalRevenue: 1980000,
        roi: 421.1,
        reach: 520000,
        impressions: 890000,
        clicks: 42000,
        conversions: 2340,
        cpc: 9.05,
        conversionRate: 5.57
      },
      {
        channel: 'Mobile App',
        campaigns: 2,
        totalSpent: 240000,
        totalRevenue: 1215000,
        roi: 406.3,
        reach: 385000,
        impressions: 680000,
        clicks: 48000,
        conversions: 2890,
        cpc: 5.0,
        conversionRate: 6.02
      }
    ],
    customerAcquisition: {
      totalAcquired: 18500,
      acquisitionCost: 154,
      cost: 2850000,
      trend: [
        { month: 'Aug 2024', acquired: 2845, cost: 425000, cac: 149 },
        { month: 'Sep 2024', acquired: 3124, cost: 485000, cac: 155 },
        { month: 'Oct 2024', acquired: 4215, cost: 680000, cac: 161 },
        { month: 'Nov 2024', acquired: 8316, cost: 1260000, cac: 151 }
      ],
      byChannel: [
        { channel: 'Email', acquired: 3200, cost: 380000, cac: 118.75, ltv: 2850, paybackPeriod: 2.1 },
        { channel: 'Social Media', acquired: 4560, cost: 620000, cac: 136.0, ltv: 3200, paybackPeriod: 2.3 },
        { channel: 'Google Ads', acquired: 1890, cost: 750000, cac: 396.8, ltv: 2400, paybackPeriod: 4.0 },
        { channel: 'Influencer', acquired: 2340, cost: 380000, cac: 162.4, ltv: 4100, paybackPeriod: 2.8 },
        { channel: 'Mobile App', acquired: 2890, cost: 240000, cac: 83.04, ltv: 2950, paybackPeriod: 1.7 },
        { channel: 'Organic', acquired: 3620, cost: 0, cac: 0, ltv: 2100, paybackPeriod: 0.0 }
      ],
      retention: {
        month1: 92.5,
        month3: 78.3,
        month6: 65.8,
        month12: 42.1
      }
    },
    conversionAnalysis: {
      funnelData: [
        { stage: 'Awareness', users: 8500000, conversionRate: 100, dropoffRate: 0 },
        { stage: 'Consideration', users: 1245000, conversionRate: 14.6, dropoffRate: 85.4 },
        { stage: 'Conversion', users: 65000, conversionRate: 5.2, dropoffRate: 94.8 },
        { stage: 'Retention', users: 18500, conversionRate: 28.5, dropoffRate: 71.5 }
      ],
      abtesting: [
        {
          testName: 'Email Subject Line Test',
          controlConversionRate: 3.8,
          variantConversionRate: 4.6,
          improvement: 21.1,
          statistical_significance: true,
          status: 'WINNER'
        },
        {
          testName: 'Landing Page CTA Button Color',
          controlConversionRate: 5.2,
          variantConversionRate: 5.8,
          improvement: 11.5,
          statistical_significance: true,
          status: 'WINNER'
        },
        {
          testName: 'Checkout Flow Optimization',
          controlConversionRate: 4.1,
          variantConversionRate: 4.3,
          improvement: 4.9,
          statistical_significance: false,
          status: 'NO WINNER'
        }
      ],
      touchpoints: [
        { touchpoint: 'First Click', conversions: 2345, revenue: 892000, conversionRate: 3.2, valuePerConversion: 380.5 },
        { touchpoint: 'Email Campaign', conversions: 5678, revenue: 2145000, conversionRate: 6.8, valuePerConversion: 378.1 },
        { touchpoint: 'Social Media Ad', conversions: 4590, revenue: 1875000, conversionRate: 5.1, valuePerConversion: 408.5 },
        { touchpoint: 'Product Search', conversions: 3210, revenue: 1289000, conversionRate: 4.2, valuePerConversion: 401.2 },
        { touchpoint: 'Retargeting Ad', conversions: 2890, revenue: 1245000, conversionRate: 7.8, valuePerConversion: 430.8 }
      ]
    },
    attribution: {
      firstTouch: { Email: 2340, 'Social Media': 3450, 'Google Ads': 1890, Influencer: 2340, 'Mobile App': 2890 },
      lastTouch: { Email: 3200, 'Social Media': 4560, 'Google Ads': 1890, Influencer: 2340, 'Mobile App': 2890, Organic: 3620 },
      linear: { Email: 2850, 'Social Media': 4200, 'Google Ads': 1950, Influencer: 2400, 'Mobile App': 2950, Organic: 2150 },
      timeDynamic: { Email: 3100, 'Social Media': 4600, 'Google Ads': 2050, Influencer: 2600, 'Mobile App': 3200, Organic: 1950 }
    },
    segmentation: [
      {
        segment: 'High-Value Customers',
        size: 2340,
        conversionRate: 8.5,
        avgOrderValue: 5200,
        ltv: 18500,
        churnRate: 2.1,
        priority: 'RETENTION'
      },
      {
        segment: 'Growth Potential',
        size: 5670,
        conversionRate: 6.2,
        avgOrderValue: 3800,
        ltv: 12500,
        churnRate: 8.3,
        priority: 'ENGAGEMENT'
      },
      {
        segment: 'At-Risk Customers',
        size: 3450,
        conversionRate: 3.1,
        avgOrderValue: 2100,
        ltv: 6200,
        churnRate: 18.5,
        priority: 'WIN_BACK'
      },
      {
        segment: 'New Customers',
        size: 7040,
        conversionRate: 4.8,
        avgOrderValue: 2800,
        ltv: 8900,
        churnRate: 25.2,
        priority: 'ONBOARDING'
      }
    ]
  }

  const filterConfig = [
    {
      key: 'period',
      label: 'Period',
      type: 'select' as const,
      options: [
        { label: 'Last 7 Days', value: 'last_7_days' },
        { label: 'Current Month', value: 'current_month' },
        { label: 'Last Month', value: 'last_month' },
        { label: 'Current Quarter', value: 'current_quarter' },
        { label: 'Last Year', value: 'last_year' }
      ]
    },
    {
      key: 'channel',
      label: 'Channel',
      type: 'select' as const,
      options: [
        { label: 'All Channels', value: '' },
        { label: 'Email', value: 'email' },
        { label: 'Social Media', value: 'social' },
        { label: 'Google Ads', value: 'google' },
        { label: 'Influencer', value: 'influencer' },
        { label: 'Mobile App', value: 'mobile' }
      ]
    },
    {
      key: 'status',
      label: 'Status',
      type: 'select' as const,
      options: [
        { label: 'All Status', value: '' },
        { label: 'Active', value: 'active' },
        { label: 'Completed', value: 'completed' },
        { label: 'Paused', value: 'paused' }
      ]
    }
  ]

  const campaignColumns = [
    { key: 'name', title: 'Campaign Name', sortable: true, searchable: true },
    { key: 'channel', title: 'Channel', sortable: true },
    { key: 'status', title: 'Status', sortable: true },
    { key: 'spent', title: 'Spent', sortable: true, format: 'currency' as const },
    { key: 'revenue', title: 'Revenue', sortable: true, format: 'currency' as const },
    { key: 'roi', title: 'ROI %', sortable: true, format: 'percent' as const },
    { key: 'conversions', title: 'Conversions', sortable: true, format: 'number' as const },
    { key: 'conversionRate', title: 'Conv. Rate %', sortable: true, format: 'percent' as const }
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
      case 'WINNER':
        return 'bg-green-100 text-green-800'
      case 'COMPLETED':
      case 'SUCCESS':
        return 'bg-blue-100 text-blue-800'
      case 'PAUSED':
      case 'RUNNING':
        return 'bg-yellow-100 text-yellow-800'
      case 'DRAFT':
      case 'NO WINNER':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <TrendingUp className="h-8 w-8" />
            Marketing Campaign Analytics
          </h1>
          <p className="text-muted-foreground">Campaign performance, ROI tracking, and customer acquisition analytics</p>
        </div>
        <ExportButton
          onExport={(format) => {
            toast.success(`Exporting marketing report as ${format.toUpperCase()}...`)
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
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
          <TabsTrigger value="acquisition">Acquisition</TabsTrigger>
          <TabsTrigger value="conversion">Conversion</TabsTrigger>
          <TabsTrigger value="attribution">Attribution</TabsTrigger>
          <TabsTrigger value="segments">Segments</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ReportCard
              title="Active Campaigns"
              value={marketingData.overview.activeCampaigns.toString()}
              trend={{
                value: 12.5,
                label: "vs last month",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Total Spent"
              value={`₹${(marketingData.overview.totalSpent / 100000).toFixed(1)}L`}
              trend={{
                value: 28.3,
                label: "increase in spend",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Total Revenue"
              value={`₹${(marketingData.overview.totalRevenue / 1000000).toFixed(1)}M`}
              trend={{
                value: 45.6,
                label: "revenue growth",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Average ROI"
              value={`${marketingData.overview.averageROI}%`}
              trend={{
                value: 15.8,
                label: "ROI improvement",
                type: 'increase'
              }}
            />
          </div>

          {/* Channel Performance Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-blue-500" />
                  Channel Performance Summary
                </CardTitle>
                <CardDescription>ROI and spend by channel</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {marketingData.channelPerformance.map((channel) => (
                    <div key={channel.channel} className="space-y-2">
                      <div className="flex justify-between">
                        <span className="font-medium">{channel.channel}</span>
                        <span className="text-green-600 font-bold">{channel.roi}%</span>
                      </div>
                      <Progress value={Math.min(channel.roi, 100)} />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Spent: ₹{(channel.totalSpent / 100000).toFixed(1)}L</span>
                        <span>Revenue: ₹{(channel.totalRevenue / 1000000).toFixed(1)}M</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-500" />
                  Key Metrics
                </CardTitle>
                <CardDescription>Performance indicators</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-blue-50 rounded">
                    <p className="text-2xl font-bold text-blue-900">1.2M</p>
                    <p className="text-sm text-blue-700">Total Reach</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded">
                    <p className="text-2xl font-bold text-green-900">18.5K</p>
                    <p className="text-sm text-green-700">New Customers</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded">
                    <p className="text-2xl font-bold text-purple-900">4.8%</p>
                    <p className="text-sm text-purple-700">Avg Conversion</p>
                  </div>
                  <div className="p-3 bg-orange-50 rounded">
                    <p className="text-2xl font-bold text-orange-900">₹154</p>
                    <p className="text-sm text-orange-700">CAC</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ROI Trend */}
          <ReportChart
            title="Campaign ROI Trends"
            description="ROI performance across campaigns over time"
            data={[
              { month: 'Aug', 'Email': 215, 'Social': 280, 'Google': 180, 'Influencer': 350 },
              { month: 'Sep', 'Email': 235, 'Social': 310, 'Google': 195, 'Influencer': 385 },
              { month: 'Oct', 'Email': 258, 'Social': 340, 'Google': 210, 'Influencer': 420 },
              { month: 'Nov', 'Email': 282, 'Social': 366, 'Google': 212, 'Influencer': 421 }
            ]}
            type="line"
            dataKey="Email"
            nameKey="month"
            height={350}
          />

          {/* Channel Contribution */}
          <ReportChart
            title="Revenue Contribution by Channel"
            description="Which channels drive the most revenue"
            data={marketingData.channelPerformance.map(c => ({
              channel: c.channel,
              'Revenue': c.totalRevenue / 1000000,
              'Spend': c.totalSpent / 100000,
              'ROI': c.roi
            }))}
            type="bar"
            dataKey="Revenue"
            nameKey="channel"
            height={350}
          />
        </TabsContent>

        {/* Campaigns Tab */}
        <TabsContent value="campaigns">
          <ReportTable
            title="Active Campaigns"
            description="Performance metrics for all marketing campaigns"
            data={marketingData.campaigns}
            columns={campaignColumns}
            loading={loading}
            summary={[
              { label: 'Total Campaigns', value: marketingData.campaigns.length, format: 'number' },
              { label: 'Total Spent', value: marketingData.campaigns.reduce((sum, c) => sum + c.spent, 0), format: 'currency' },
              { label: 'Total Revenue', value: marketingData.campaigns.reduce((sum, c) => sum + c.revenue, 0), format: 'currency' },
              { label: 'Avg ROI', value: marketingData.campaigns.reduce((sum, c) => sum + c.roi, 0) / marketingData.campaigns.length, format: 'percent' }
            ]}
          />
        </TabsContent>

        {/* Acquisition Tab */}
        <TabsContent value="acquisition" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ReportCard
              title="New Customers"
              value={marketingData.customerAcquisition.totalAcquired.toLocaleString()}
              trend={{
                value: 34.5,
                label: "growth this period",
                type: 'increase'
              }}
            />
            <ReportCard
              title="CAC (Customer Acquisition Cost)"
              value={`₹${marketingData.customerAcquisition.acquisitionCost}`}
              trend={{
                value: 8.2,
                label: "increase in cost",
                type: 'increase'
              }}
            />
            <ReportCard
              title="LTV:CAC Ratio"
              value="12.8:1"
              trend={{
                value: 2.5,
                label: "ratio improvement",
                type: 'increase'
              }}
            />
          </div>

          {/* CAC by Channel */}
          <Card>
            <CardHeader>
              <CardTitle>Customer Acquisition by Channel</CardTitle>
              <CardDescription>Acquisition cost and lifetime value comparison</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {marketingData.customerAcquisition.byChannel.map((channel) => (
                  <div key={channel.channel} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="font-semibold">{channel.channel}</h4>
                      <Badge className="bg-green-100 text-green-800">
                        LTV:CAC {(channel.ltv / channel.cac).toFixed(1)}:1
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Acquired</p>
                        <p className="font-bold">{channel.acquired.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">CAC</p>
                        <p className="font-bold">₹{channel.cac.toFixed(0)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">LTV</p>
                        <p className="font-bold">₹{channel.ltv}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Payback</p>
                        <p className="font-bold">{channel.paybackPeriod} mo</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Retention Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Customer Retention by Month</CardTitle>
              <CardDescription>Cohort retention rates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Month 1</span>
                    <span className="font-bold">{marketingData.customerAcquisition.retention.month1}%</span>
                  </div>
                  <Progress value={marketingData.customerAcquisition.retention.month1} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Month 3</span>
                    <span className="font-bold">{marketingData.customerAcquisition.retention.month3}%</span>
                  </div>
                  <Progress value={marketingData.customerAcquisition.retention.month3} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Month 6</span>
                    <span className="font-bold">{marketingData.customerAcquisition.retention.month6}%</span>
                  </div>
                  <Progress value={marketingData.customerAcquisition.retention.month6} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Month 12</span>
                    <span className="font-bold">{marketingData.customerAcquisition.retention.month12}%</span>
                  </div>
                  <Progress value={marketingData.customerAcquisition.retention.month12} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Conversion Tab */}
        <TabsContent value="conversion" className="space-y-6">
          {/* Conversion Funnel */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-500" />
                Conversion Funnel
              </CardTitle>
              <CardDescription>User flow through conversion stages</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {marketingData.conversionAnalysis.funnelData.map((stage, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{stage.stage}</span>
                      <div className="text-right">
                        <span className="font-bold">{stage.users.toLocaleString()}</span>
                        <span className="text-muted-foreground ml-2">({stage.conversionRate.toFixed(1)}%)</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-6 relative">
                      <div 
                        className="bg-blue-500 h-6 rounded-full flex items-center justify-center" 
                        style={{ width: `${stage.conversionRate}%` }}
                      >
                        {stage.conversionRate > 10 && (
                          <span className="text-white text-xs font-bold">{stage.conversionRate.toFixed(1)}%</span>
                        )}
                      </div>
                    </div>
                    {stage.dropoffRate > 0 && (
                      <p className="text-xs text-red-600">Dropoff: {stage.dropoffRate.toFixed(1)}%</p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* A/B Test Results */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-purple-500" />
                A/B Testing Results
              </CardTitle>
              <CardDescription>Active and completed tests</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {marketingData.conversionAnalysis.abtesting.map((test, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-semibold">{test.testName}</h4>
                        <p className="text-sm text-muted-foreground">
                          {test.statistical_significance ? '✓ Statistically Significant' : 'Not Significant'}
                        </p>
                      </div>
                      <Badge className={getStatusColor(test.status)}>
                        {test.status}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Control</p>
                        <p className="font-bold">{test.controlConversionRate}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Variant</p>
                        <p className="font-bold">{test.variantConversionRate}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Improvement</p>
                        <p className="font-bold text-green-600">+{test.improvement}%</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Touchpoint Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Conversion Touchpoint Analysis</CardTitle>
              <CardDescription>Which touchpoints drive conversions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {marketingData.conversionAnalysis.touchpoints.map((touchpoint, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h4 className="font-semibold">{touchpoint.touchpoint}</h4>
                      <p className="text-sm text-muted-foreground">
                        {touchpoint.conversions} conversions
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{touchpoint.conversionRate}%</p>
                      <p className="text-sm text-muted-foreground">₹{touchpoint.valuePerConversion.toFixed(0)}/conv</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Attribution Tab */}
        <TabsContent value="attribution" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Attribution Model Comparison</CardTitle>
              <CardDescription>Different attribution approaches for the same conversions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {['firstTouch', 'lastTouch', 'linear', 'timeDynamic'].map((model) => {
                const modelData = marketingData.attribution[model as keyof typeof marketingData.attribution]
                const total = Object.values(modelData).reduce((sum, v) => sum + (v as number), 0)
                
                return (
                  <div key={model} className="space-y-3">
                    <h4 className="font-semibold">
                      {model === 'firstTouch' && 'First Touch Attribution'}
                      {model === 'lastTouch' && 'Last Touch Attribution'}
                      {model === 'linear' && 'Linear Attribution'}
                      {model === 'timeDynamic' && 'Time Decay Attribution'}
                    </h4>
                    <div className="space-y-2">
                      {Object.entries(modelData).map(([channel, value]) => {
                        const percentage = ((value as number) / total) * 100
                        return (
                          <div key={channel} className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span>{channel}</span>
                              <span className="font-medium">{percentage.toFixed(1)}%</span>
                            </div>
                            <Progress value={percentage} />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Segmentation Tab */}
        <TabsContent value="segments" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {marketingData.segmentation.map((segment, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{segment.segment}</span>
                    <Badge className={
                      segment.priority === 'RETENTION' ? 'bg-green-100 text-green-800' :
                      segment.priority === 'ENGAGEMENT' ? 'bg-blue-100 text-blue-800' :
                      segment.priority === 'WIN_BACK' ? 'bg-orange-100 text-orange-800' :
                      'bg-purple-100 text-purple-800'
                    }>
                      {segment.priority}
                    </Badge>
                  </CardTitle>
                  <CardDescription>{segment.size.toLocaleString()} customers</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Conv. Rate</p>
                      <p className="text-2xl font-bold">{segment.conversionRate}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Order</p>
                      <p className="text-2xl font-bold">₹{segment.avgOrderValue.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">LTV</p>
                      <p className="text-2xl font-bold">₹{segment.ltv.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Churn Rate</p>
                      <p className="text-2xl font-bold">{segment.churnRate}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
