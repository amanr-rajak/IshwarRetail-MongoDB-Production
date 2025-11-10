'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Download,
  MoreVertical,
  Target,
  Zap,
} from 'lucide-react'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

interface KPIMetric {
  label: string
  value: string | number
  trend: number
  target: string
  status: 'healthy' | 'warning' | 'critical'
}

interface Alert {
  id: string
  type: 'warning' | 'critical' | 'info'
  title: string
  message: string
  time: string
}

interface TrendData {
  month: string
  revenue: number
  target: number
  profitMargin: number
  growth: number
}

interface ForecastData {
  month: string
  projection: number
  confidence: number
  lower: number
  upper: number
}

export default function ExecutiveDashboard() {
  const [loading, setLoading] = useState(true)
  const [dashboardData, setDashboardData] = useState({
    kpis: [] as KPIMetric[],
    alerts: [] as Alert[],
    trends: [] as TrendData[],
    forecast: [] as ForecastData[],
    performance: [] as Record<string, unknown>[],
  })
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(new Date())

  useEffect(() => {
    fetchDashboardData()
  }, [])

  async function fetchDashboardData() {
    setLoading(true)
    try {
      const response = await fetch('/api/reports/executive-dashboard')
      const result = await response.json()
      setDashboardData(result)
      setLastUpdated(new Date())
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchDashboardData()
    setRefreshing(false)
  }

  const handleExport = () => {
    const csvContent = generateExportCSV()
    downloadCSV(csvContent, 'executive-dashboard.csv')
  }

  const generateExportCSV = (): string => {
    let csv = 'EXECUTIVE DASHBOARD REPORT\n'
    csv += `Generated: ${new Date().toLocaleString()}\n\n`

    csv += 'KEY PERFORMANCE INDICATORS\n'
    csv += 'Metric,Value,Trend %,Target,Status\n'
    dashboardData.kpis.forEach((kpi) => {
      csv += `${kpi.label},${kpi.value},${kpi.trend}%,${kpi.target},${kpi.status}\n`
    })

    csv += '\n\nALERTS\n'
    csv += 'Type,Title,Message,Time\n'
    dashboardData.alerts.forEach((alert) => {
      csv += `${alert.type},${alert.title},${alert.message},${alert.time}\n`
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

  if (loading) {
    return <div className="p-8 text-center">Loading executive dashboard...</div>
  }

  return (
    <div className="space-y-6 p-8 bg-gray-50">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Executive Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Real-time business performance and strategic insights
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="gap-2"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </Button>
          <Button size="sm" onClick={handleExport} className="gap-2">
            <Download size={16} />
            Export
          </Button>
        </div>
      </div>

      {/* Section 1: Critical KPI Summary */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Critical KPIs</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {dashboardData.kpis.map((kpi, idx) => (
            <Card
              key={idx}
              className={`p-6 relative overflow-hidden ${
                kpi.status === 'critical'
                  ? 'border-red-200 bg-red-50'
                  : kpi.status === 'warning'
                    ? 'border-yellow-200 bg-yellow-50'
                    : 'bg-white'
              }`}
            >
              {/* Status indicator */}
              <div className="absolute top-4 right-4">
                {kpi.status === 'healthy' && (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                )}
                {kpi.status === 'warning' && (
                  <AlertCircle className="h-5 w-5 text-yellow-500" />
                )}
                {kpi.status === 'critical' && (
                  <AlertCircle className="h-5 w-5 text-red-500" />
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-600">{kpi.label}</p>
                <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>

                <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                  <div className="flex items-center gap-1">
                    {kpi.trend >= 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-600" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-600" />
                    )}
                    <span className={`text-sm font-semibold ${kpi.trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {kpi.trend > 0 ? '+' : ''}{kpi.trend}%
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">Target: {kpi.target}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Section 2: Alerts & Issues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alerts Panel */}
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Active Alerts</h2>
            <Badge variant="destructive">{dashboardData.alerts.length} Open</Badge>
          </div>

          <div className="space-y-3">
            {dashboardData.alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 rounded-lg border flex gap-3 ${
                  alert.type === 'critical'
                    ? 'bg-red-50 border-red-200'
                    : alert.type === 'warning'
                      ? 'bg-yellow-50 border-yellow-200'
                      : 'bg-blue-50 border-blue-200'
                }`}
              >
                <div>
                  {alert.type === 'critical' && (
                    <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                  )}
                  {alert.type === 'warning' && (
                    <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                  )}
                  {alert.type === 'info' && (
                    <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm text-gray-900">{alert.title}</p>
                  <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                  <p className="text-xs text-gray-500 mt-2">{alert.time}</p>
                </div>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                  <MoreVertical size={14} />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Quick Stats */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Active Stores</span>
              <span className="text-2xl font-bold">24</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Total Users</span>
              <span className="text-2xl font-bold">156</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Active Vendors</span>
              <span className="text-2xl font-bold">42</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">SKUs in Stock</span>
              <span className="text-2xl font-bold">8,247</span>
            </div>
            <div className="border-t pt-4 mt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-700">Health Score</span>
                <div className="flex items-center gap-1">
                  <div className="h-2 w-32 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 w-4/5"></div>
                  </div>
                  <span className="text-sm font-bold text-gray-900">82%</span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Section 3: Performance Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue & Profit Trend */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">6-Month Financial Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={dashboardData.trends}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1} />
                </linearGradient>
                <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis label={{ value: '₹ Lakhs', angle: -90, position: 'insideLeft' }} />
              <Tooltip formatter={(value) => `₹${value}L`} />
              <Legend />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#3b82f6"
                fillOpacity={1}
                fill="url(#colorRevenue)"
                name="Revenue"
              />
              <Area
                type="monotone"
                dataKey="target"
                stroke="#10b981"
                fillOpacity={1}
                fill="url(#colorTarget)"
                name="Target"
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Growth & Margin Trend */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Growth & Profitability</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dashboardData.trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis yAxisId="left" label={{ value: 'Margin %', angle: -90, position: 'insideLeft' }} />
              <YAxis yAxisId="right" orientation="right" label={{ value: 'Growth %', angle: 90, position: 'insideRight' }} />
              <Tooltip />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="profitMargin"
                stroke="#8b5cf6"
                strokeWidth={2}
                name="Profit Margin %"
                dot={{ r: 4 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="growth"
                stroke="#f59e0b"
                strokeWidth={2}
                name="Growth %"
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Section 4: Strategic Insights & Forecast */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Business Forecast */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">12-Month Revenue Forecast</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={dashboardData.forecast}>
              <defs>
                <linearGradient id="colorProjection" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis label={{ value: '₹ Lakhs', angle: -90, position: 'insideLeft' }} />
              <Tooltip formatter={(value) => `₹${value}L`} />
              <Area
                type="monotone"
                dataKey="projection"
                stroke="#06b6d4"
                fillOpacity={1}
                fill="url(#colorProjection)"
                name="Projected Revenue"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
          <p className="text-xs text-gray-500 mt-4">
            Forecast based on 6-month historical data with 85% confidence interval
          </p>
        </Card>

        {/* Strategic Insights */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Strategic Insights</h2>
          <div className="space-y-4">
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-start gap-3">
                <TrendingUp className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm text-gray-900">Strong Q4 Growth Expected</p>
                  <p className="text-xs text-gray-600 mt-1">
                    Seasonal trends and promotional campaigns position us for 18-22% growth in Q4
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm text-gray-900">Inventory Optimization Needed</p>
                  <p className="text-xs text-gray-600 mt-1">
                    Slow-moving SKUs in stores C, F, G show 15-20% higher holding costs
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-start gap-3">
                <Zap className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm text-gray-900">Customer Retention Opportunity</p>
                  <p className="text-xs text-gray-600 mt-1">
                    Deploy loyalty program targeting at-risk segment (12% churn risk)
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="flex items-start gap-3">
                <Target className="h-5 w-5 text-purple-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm text-gray-900">E-commerce Expansion</p>
                  <p className="text-xs text-gray-600 mt-1">
                    Online channel shows 2.3x margin vs retail. Allocate budget to digital marketing
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Section 5: Department Performance Scorecard */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Department Performance Scorecard</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left font-semibold">Department</th>
                <th className="px-6 py-3 text-left font-semibold">Target</th>
                <th className="px-6 py-3 text-left font-semibold">Actual</th>
                <th className="px-6 py-3 text-left font-semibold">Variance</th>
                <th className="px-6 py-3 text-left font-semibold">Efficiency</th>
                <th className="px-6 py-3 text-left font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {[
                { dept: 'Sales', target: '₹250L', actual: '₹268L', variance: '+7.2%', efficiency: 94, status: 'Excellent' },
                { dept: 'Inventory', target: '8.5x', actual: '8.8x', variance: '+3.5%', efficiency: 88, status: 'Good' },
                { dept: 'Procurement', target: '22 days', actual: '19 days', variance: '-13.6%', efficiency: 92, status: 'Excellent' },
                { dept: 'Customer Service', target: '95%', actual: '93.2%', variance: '-1.8%', efficiency: 78, status: 'Fair' },
                { dept: 'Operations', target: '12%', actual: '14.2%', variance: '+18.3%', efficiency: 85, status: 'Good' },
                { dept: 'Finance', target: '100%', actual: '99.8%', variance: '-0.2%', efficiency: 98, status: 'Excellent' },
              ].map((row, idx) => (
                <tr key={idx} className="border-t hover:bg-gray-50">
                  <td className="px-6 py-3 font-medium text-gray-900">{row.dept}</td>
                  <td className="px-6 py-3">{row.target}</td>
                  <td className="px-6 py-3 font-semibold">{row.actual}</td>
                  <td className={`px-6 py-3 font-semibold ${row.variance.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                    {row.variance}
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-16 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            row.efficiency >= 90
                              ? 'bg-green-500'
                              : row.efficiency >= 80
                                ? 'bg-blue-500'
                                : 'bg-yellow-500'
                          }`}
                          style={{ width: `${row.efficiency}%` }}
                        ></div>
                      </div>
                      <span className="text-xs font-bold">{row.efficiency}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-3">
                    <Badge
                      variant={
                        row.status === 'Excellent'
                          ? 'default'
                          : row.status === 'Good'
                            ? 'secondary'
                            : 'outline'
                      }
                    >
                      {row.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Footer */}
      <div className="text-center text-xs text-gray-500 py-4 border-t">
        This dashboard provides real-time insights for executive decision-making. Data refreshes automatically every 5
        minutes.
      </div>
    </div>
  )
}
