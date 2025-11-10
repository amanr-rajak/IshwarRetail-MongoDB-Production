'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  TrendingUp,
  Truck,
  Factory,
  AlertTriangle,
  Clock,
  DollarSign,
  Download,
  Search,
  Filter,
} from 'lucide-react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
} from 'recharts'

interface OverviewMetrics {
  activeVendors: number
  onTimeDelivery: string
  avgLeadTime: string
  inventoryTurover: string
  supplyCostRatio: string
  vendorScores: Array<{ vendor: string; score: number }>
}

interface VendorPerformance {
  vendor: string
  orders: number
  onTimeDelivery: string
  quality: string
  leadTime: string
  costPerUnit: string
  scoreTrend: string
  riskLevel: string
}

interface LogisticsData {
  shipment: string
  origin: string
  destination: string
  status: string
  inTransit: number
  delivered: number
  delayed: number
  intransitPct: string
}

interface QualityMetric {
  vendor: string
  acceptanceRate: string
  defectRate: string
  returnRate: string
  issuesCount: number
  lastAudit: string
  auditScore: string
}

interface LeadTimeAnalysis {
  month: string
  avgLeadTime: number
  target: number
  variance: string
}

interface CostTrend {
  month: string
  costPerUnit: number
  efficiency: string
  trend: string
}

export default function SupplyChainReports() {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState({
    overview: null as OverviewMetrics | null,
    vendorPerformance: [] as VendorPerformance[],
    logistics: [] as LogisticsData[],
    quality: [] as QualityMetric[],
    leadTime: [] as LeadTimeAnalysis[],
    costTrends: [] as CostTrend[],
  })
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchSupplyChainData()
  }, [])

  async function fetchSupplyChainData() {
    setLoading(true)
    try {
      const response = await fetch(
        '/api/reports/supply-chain'
      )
      const result = await response.json()
      setData(result)
    } catch (error) {
      console.error('Error fetching supply chain data:', error)
    } finally {
      setLoading(false)
    }
  }

  const convertToCSV = (reportData: {
    overview: OverviewMetrics | null
    vendorPerformance: VendorPerformance[]
  }): string => {
    let csv = 'Supply Chain Report\n\n'

    csv += 'Overview Metrics\n'
    csv += `Active Vendors,${reportData.overview?.activeVendors}\n`
    csv += `On-Time Delivery,${reportData.overview?.onTimeDelivery}\n`
    csv += `Average Lead Time,${reportData.overview?.avgLeadTime}\n`
    csv += `Inventory Turnover,${reportData.overview?.inventoryTurover}\n`
    csv += `Supply Cost Ratio,${reportData.overview?.supplyCostRatio}\n\n`

    csv += 'Vendor Performance\n'
    csv += 'Vendor,Orders,On-Time Delivery,Quality Score,Lead Time,Cost/Unit,Trend,Risk\n'
    reportData.vendorPerformance.forEach((vendor: VendorPerformance) => {
      csv += `${vendor.vendor},${vendor.orders},${vendor.onTimeDelivery},${vendor.quality},${vendor.leadTime},${vendor.costPerUnit},${vendor.scoreTrend},${vendor.riskLevel}\n`
    })

    return csv
  }

  const downloadCSV = (csv: string, filename: string) => {
    const element = document.createElement('a')
    element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv))
    element.setAttribute('download', filename)
    element.style.display = 'none'
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  const handleExport = () => {
    const csv = convertToCSV(data)
    downloadCSV(csv, 'supply-chain-report.csv')
  }

  if (loading) {
    return <div className="p-8 text-center">Loading supply chain data...</div>
  }

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Supply Chain Reports</h1>
          <p className="text-gray-600">Vendor performance, logistics, and cost analysis</p>
        </div>
        <Button onClick={handleExport} className="gap-2">
          <Download size={16} />
          Export Report
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search vendors..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline" className="gap-2">
          <Filter size={16} />
          Filters
        </Button>
      </div>

      {/* Overview KPIs */}
      {data.overview ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Vendors</p>
                <p className="text-2xl font-bold">{data.overview?.activeVendors}</p>
              </div>
              <Factory className="h-8 w-8 text-blue-500" />
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">On-Time Delivery</p>
                <p className="text-2xl font-bold">{data.overview?.onTimeDelivery}</p>
              </div>
              <Truck className="h-8 w-8 text-green-500" />
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg Lead Time</p>
                <p className="text-2xl font-bold">{data.overview?.avgLeadTime}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-500" />
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Inventory Turnover</p>
                <p className="text-2xl font-bold">{data.overview?.inventoryTurover}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-500" />
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Supply Cost Ratio</p>
                <p className="text-2xl font-bold">{data.overview?.supplyCostRatio}</p>
              </div>
              <DollarSign className="h-8 w-8 text-red-500" />
            </div>
          </Card>
        </div>
      ) : null}

      {/* Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid grid-cols-6 w-full">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="vendors">Vendor Performance</TabsTrigger>
          <TabsTrigger value="logistics">Logistics</TabsTrigger>
          <TabsTrigger value="quality">Quality Metrics</TabsTrigger>
          <TabsTrigger value="leadtime">Lead Time</TabsTrigger>
          <TabsTrigger value="costs">Cost Trends</TabsTrigger>
        </TabsList>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Vendor Score Distribution */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Vendor Score Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={data.overview?.vendorScores || []}
                    dataKey="score"
                    nameKey="vendor"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    label
                  >
                    {data.overview?.vendorScores.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            {/* Supply Chain Health */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Supply Chain Health</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Supplier Reliability</span>
                    <span className="text-sm font-bold text-green-600">92%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '92%' }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Delivery Performance</span>
                    <span className="text-sm font-bold text-green-600">88%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '88%' }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Quality Compliance</span>
                    <span className="text-sm font-bold text-yellow-600">85%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-yellow-500 h-2 rounded-full" style={{ width: '85%' }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">Cost Efficiency</span>
                    <span className="text-sm font-bold text-blue-600">78%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: '78%' }}></div>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Risk Assessment Matrix */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Risk Assessment Matrix</h3>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="cost"
                  name="Cost Impact"
                  label={{ value: 'Cost Impact →', position: 'right', offset: 10 }}
                />
                <YAxis
                  type="number"
                  dataKey="likelihood"
                  name="Probability"
                  label={{ value: 'Probability →', angle: 90, position: 'insideLeft' }}
                />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter
                  name="Vendors"
                  data={[
                    { cost: 8, likelihood: 3, vendor: 'A' },
                    { cost: 4, likelihood: 2, vendor: 'B' },
                    { cost: 7, likelihood: 8, vendor: 'C' },
                    { cost: 2, likelihood: 1, vendor: 'D' },
                    { cost: 9, likelihood: 7, vendor: 'E' },
                  ]}
                  fill="#3b82f6"
                />
              </ScatterChart>
            </ResponsiveContainer>
          </Card>
        </TabsContent>

        {/* Tab 2: Vendor Performance */}
        <TabsContent value="vendors" className="space-y-4">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left font-semibold">Vendor Name</th>
                    <th className="px-6 py-3 text-left font-semibold">Orders</th>
                    <th className="px-6 py-3 text-left font-semibold">On-Time %</th>
                    <th className="px-6 py-3 text-left font-semibold">Quality</th>
                    <th className="px-6 py-3 text-left font-semibold">Lead Time</th>
                    <th className="px-6 py-3 text-left font-semibold">Cost/Unit</th>
                    <th className="px-6 py-3 text-left font-semibold">Trend</th>
                    <th className="px-6 py-3 text-left font-semibold">Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {data.vendorPerformance.map((vendor, idx) => (
                    <tr key={idx} className="border-t hover:bg-gray-50">
                      <td className="px-6 py-3 font-medium">{vendor.vendor}</td>
                      <td className="px-6 py-3">{vendor.orders}</td>
                      <td className="px-6 py-3">
                        <Badge
                          variant={
                            parseFloat(vendor.onTimeDelivery) >= 90
                              ? 'default'
                              : 'secondary'
                          }
                        >
                          {vendor.onTimeDelivery}
                        </Badge>
                      </td>
                      <td className="px-6 py-3">
                        <Badge variant="outline">{vendor.quality}</Badge>
                      </td>
                      <td className="px-6 py-3">{vendor.leadTime}</td>
                      <td className="px-6 py-3 font-semibold">{vendor.costPerUnit}</td>
                      <td className="px-6 py-3">
                        <span
                          className={vendor.scoreTrend === 'up' ? 'text-green-600' : 'text-red-600'}
                        >
                          {vendor.scoreTrend === 'up' ? '↑' : '↓'}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <Badge
                          variant={
                            vendor.riskLevel === 'Low'
                              ? 'default'
                              : vendor.riskLevel === 'Medium'
                                ? 'secondary'
                                : 'destructive'
                          }
                        >
                          {vendor.riskLevel}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Vendor Comparison Chart */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Vendor Performance Comparison</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.vendorPerformance}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="vendor" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="quality" fill="#3b82f6" name="Quality Score" />
                <Bar dataKey="onTimeDelivery" fill="#10b981" name="On-Time %" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </TabsContent>

        {/* Tab 3: Logistics */}
        <TabsContent value="logistics" className="space-y-4">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left font-semibold">Shipment Route</th>
                    <th className="px-6 py-3 text-left font-semibold">In-Transit</th>
                    <th className="px-6 py-3 text-left font-semibold">Delivered</th>
                    <th className="px-6 py-3 text-left font-semibold">Delayed</th>
                    <th className="px-6 py-3 text-left font-semibold">Status %</th>
                  </tr>
                </thead>
                <tbody>
                  {data.logistics.map((route, idx) => (
                    <tr key={idx} className="border-t hover:bg-gray-50">
                      <td className="px-6 py-3 font-medium">
                        {route.origin} → {route.destination}
                      </td>
                      <td className="px-6 py-3">{route.inTransit}</td>
                      <td className="px-6 py-3 text-green-600 font-semibold">{route.delivered}</td>
                      <td className="px-6 py-3">
                        {route.delayed > 0 && (
                          <Badge variant="destructive">{route.delayed}</Badge>
                        )}
                        {route.delayed === 0 && <span className="text-gray-400">-</span>}
                      </td>
                      <td className="px-6 py-3 text-sm">{route.intransitPct}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Logistics Performance */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Shipment Performance Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={[
                  { week: 'W1', delivered: 45, delayed: 5, intransit: 8 },
                  { week: 'W2', delivered: 52, delayed: 3, intransit: 10 },
                  { week: 'W3', delivered: 58, delayed: 2, intransit: 7 },
                  { week: 'W4', delivered: 65, delayed: 1, intransit: 5 },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="delivered" stroke="#10b981" />
                <Line type="monotone" dataKey="delayed" stroke="#ef4444" />
                <Line type="monotone" dataKey="intransit" stroke="#f59e0b" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </TabsContent>

        {/* Tab 4: Quality Metrics */}
        <TabsContent value="quality" className="space-y-4">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left font-semibold">Vendor</th>
                    <th className="px-6 py-3 text-left font-semibold">Acceptance Rate</th>
                    <th className="px-6 py-3 text-left font-semibold">Defect Rate</th>
                    <th className="px-6 py-3 text-left font-semibold">Return Rate</th>
                    <th className="px-6 py-3 text-left font-semibold">Issues</th>
                    <th className="px-6 py-3 text-left font-semibold">Last Audit</th>
                    <th className="px-6 py-3 text-left font-semibold">Audit Score</th>
                  </tr>
                </thead>
                <tbody>
                  {data.quality.map((metric, idx) => (
                    <tr key={idx} className="border-t hover:bg-gray-50">
                      <td className="px-6 py-3 font-medium">{metric.vendor}</td>
                      <td className="px-6 py-3">
                        <Badge
                          variant={
                            parseFloat(metric.acceptanceRate) >= 95
                              ? 'default'
                              : 'secondary'
                          }
                        >
                          {metric.acceptanceRate}
                        </Badge>
                      </td>
                      <td className="px-6 py-3 text-red-600">{metric.defectRate}</td>
                      <td className="px-6 py-3">{metric.returnRate}</td>
                      <td className="px-6 py-3">
                        {metric.issuesCount > 0 && (
                          <Badge variant="destructive">{metric.issuesCount}</Badge>
                        )}
                        {metric.issuesCount === 0 && <span className="text-gray-400">0</span>}
                      </td>
                      <td className="px-6 py-3 text-sm">{metric.lastAudit}</td>
                      <td className="px-6 py-3 font-semibold">{metric.auditScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Quality Trends */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Quality Score Trends</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={[
                  { month: 'Jan', quality: 88, accepted: 92, defects: 2.1 },
                  { month: 'Feb', quality: 90, accepted: 93.5, defects: 1.8 },
                  { month: 'Mar', quality: 92, accepted: 95, defects: 1.2 },
                  { month: 'Apr', quality: 94, accepted: 96.2, defects: 0.9 },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="quality" stroke="#3b82f6" name="Quality Score" />
                <Line
                  type="monotone"
                  dataKey="accepted"
                  stroke="#10b981"
                  name="Acceptance Rate"
                />
                <Line type="monotone" dataKey="defects" stroke="#ef4444" name="Defect Rate" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </TabsContent>

        {/* Tab 5: Lead Time Analysis */}
        <TabsContent value="leadtime" className="space-y-4">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Average Lead Time Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.leadTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis label={{ value: 'Days', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="avgLeadTime"
                  stroke="#f59e0b"
                  name="Actual Lead Time"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  stroke="#10b981"
                  name="Target Lead Time"
                  strokeDasharray="5 5"
                />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Lead Time Variance */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Lead Time Variance Analysis</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left font-semibold">Month</th>
                    <th className="px-6 py-3 text-left font-semibold">Actual (days)</th>
                    <th className="px-6 py-3 text-left font-semibold">Target (days)</th>
                    <th className="px-6 py-3 text-left font-semibold">Variance</th>
                    <th className="px-6 py-3 text-left font-semibold">Performance</th>
                  </tr>
                </thead>
                <tbody>
                  {data.leadTime.map((item, idx) => (
                    <tr key={idx} className="border-t hover:bg-gray-50">
                      <td className="px-6 py-3 font-medium">{item.month}</td>
                      <td className="px-6 py-3">{item.avgLeadTime}</td>
                      <td className="px-6 py-3">{item.target}</td>
                      <td className="px-6 py-3 font-semibold">{item.variance}</td>
                      <td className="px-6 py-3">
                        <Badge
                          variant={
                            item.variance.includes('-') ? 'default' : 'destructive'
                          }
                        >
                          {item.variance.includes('-')
                            ? 'On Target'
                            : 'Delayed'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 6: Cost Trends */}
        <TabsContent value="costs" className="space-y-4">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Cost Per Unit Trends</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.costTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis label={{ value: '₹ Cost/Unit', angle: -90, position: 'insideLeft' }} />
                <Tooltip formatter={(value) => `₹${value}`} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="costPerUnit"
                  stroke="#3b82f6"
                  name="Cost Per Unit"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Cost Efficiency Analysis */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Cost Efficiency By Vendor</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={[
                  { vendor: 'Vendor A', cost: 150, efficiency: 85 },
                  { vendor: 'Vendor B', cost: 165, efficiency: 78 },
                  { vendor: 'Vendor C', cost: 140, efficiency: 90 },
                  { vendor: 'Vendor D', cost: 175, efficiency: 72 },
                  { vendor: 'Vendor E', cost: 155, efficiency: 82 },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="vendor" />
                <YAxis yAxisId="left" label={{ value: '₹ Cost', angle: -90, position: 'insideLeft' }} />
                <YAxis yAxisId="right" orientation="right" label={{ value: 'Efficiency %', angle: 90, position: 'insideRight' }} />
                <Tooltip />
                <Legend />
                <Bar yAxisId="left" dataKey="cost" fill="#3b82f6" name="Cost Per Unit" />
                <Bar yAxisId="right" dataKey="efficiency" fill="#10b981" name="Efficiency %" />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Cost Optimization Recommendations */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Cost Optimization Opportunities
            </h3>
            <div className="space-y-3">
              <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                <p className="font-semibold text-sm">Vendor D - High Cost Alert</p>
                <p className="text-xs text-gray-600 mt-1">
                  Cost per unit is 18% higher than average. Consider negotiating or sourcing alternatives.
                </p>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="font-semibold text-sm">Consolidate Orders</p>
                <p className="text-xs text-gray-600 mt-1">
                  Combining 3 smaller orders into 1 bulk order could save 8-10% on logistics costs.
                </p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="font-semibold text-sm">Vendor C - Best Performer</p>
                <p className="text-xs text-gray-600 mt-1">
                  Lowest cost with highest efficiency. Consider increasing volume share.
                </p>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
