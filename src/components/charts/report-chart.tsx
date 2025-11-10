"use client"

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Download, Maximize2, RefreshCw } from 'lucide-react'

interface ChartData {
  [key: string]: unknown
}

interface ReportChartProps {
  title: string
  description?: string
  type: 'bar' | 'line' | 'pie' | 'area' | 'scatter' | 'metric'
  data: ChartData[]
  xAxisKey: string
  yAxisKey: string
  colorKey?: string
  format?: 'currency' | 'number' | 'percentage'
  height?: number
  showLegend?: boolean
  showGrid?: boolean
  onRefresh?: () => void
  onExport?: () => void
  onFullscreen?: () => void
}

const COLORS = [
  '#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff7f',
  '#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24', '#f0932b'
]

const formatValue = (value: unknown, format?: string): string => {
  const num = Number(value)
  if (isNaN(num)) return String(value)

  switch (format) {
    case 'currency':
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
      }).format(num)
    case 'percentage':
      return `${num.toFixed(1)}%`
    case 'number':
      return num.toLocaleString()
    default:
      return String(value)
  }
}

interface TooltipProps {
  active?: boolean
  payload?: Array<{
    name: string
    value: unknown
    color: string
  }>
  label?: string
  format?: string
}

const CustomTooltip = ({ active, payload, label, format }: TooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border rounded-lg shadow-lg">
        <p className="font-medium text-sm">{label}</p>
        {payload.map((entry, index: number) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {formatValue(entry.value, format)}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export function ReportChart({
  title,
  description,
  type,
  data,
  xAxisKey,
  yAxisKey,
  format = 'number',
  height = 300,
  showLegend = true,
  showGrid = true,
  onRefresh,
  onExport,
  onFullscreen
}: ReportChartProps) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64 text-muted-foreground">
            No data available
          </div>
        </CardContent>
      </Card>
    )
  }

  const renderChart = () => {
    switch (type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" />}
              <XAxis 
                dataKey={xAxisKey} 
                tick={{ fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip format={format} />} />
              {showLegend && <Legend />}
              <Bar 
                dataKey={yAxisKey} 
                fill={COLORS[0]}
                name={yAxisKey}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )

      case 'line':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={data}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" />}
              <XAxis dataKey={xAxisKey} tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip format={format} />} />
              {showLegend && <Legend />}
              <Line 
                type="monotone" 
                dataKey={yAxisKey} 
                stroke={COLORS[1]} 
                strokeWidth={3}
                name={yAxisKey}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" />}
              <XAxis dataKey={xAxisKey} tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip format={format} />} />
              {showLegend && <Legend />}
              <Area 
                type="monotone" 
                dataKey={yAxisKey} 
                stroke={COLORS[2]} 
                fill={COLORS[2]}
                fillOpacity={0.3}
                name={yAxisKey}
              />
            </AreaChart>
          </ResponsiveContainer>
        )

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <PieChart>
              <Pie
                data={data}
                dataKey={yAxisKey}
                nameKey={xAxisKey}
                cx="50%"
                cy="50%"
                outerRadius={Math.min(height * 0.35, 100)}
                fill={COLORS[0]}
                label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(1)}%`}
                labelLine={false}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value) => [formatValue(value, format), yAxisKey]}
              />
            </PieChart>
          </ResponsiveContainer>
        )

      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <ScatterChart data={data}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" />}
              <XAxis dataKey={xAxisKey} tick={{ fontSize: 12 }} />
              <YAxis dataKey={yAxisKey} tick={{ fontSize: 12 }} />
              <Tooltip content={<CustomTooltip format={format} />} />
              {showLegend && <Legend />}
              <Scatter name={yAxisKey} fill={COLORS[3]} />
            </ScatterChart>
          </ResponsiveContainer>
        )

      case 'metric':
        const totalValue = data.reduce((sum, item) => sum + Number(item[yAxisKey] || 0), 0)
        const avgValue = totalValue / data.length
        const maxValue = Math.max(...data.map(item => Number(item[yAxisKey] || 0)))
        const minValue = Math.min(...data.map(item => Number(item[yAxisKey] || 0)))

        return (
          <div className="grid grid-cols-2 gap-4 p-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {formatValue(totalValue, format)}
              </div>
              <div className="text-sm text-muted-foreground">Total</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {formatValue(avgValue, format)}
              </div>
              <div className="text-sm text-muted-foreground">Average</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {formatValue(maxValue, format)}
              </div>
              <div className="text-sm text-muted-foreground">Maximum</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-red-600">
                {formatValue(minValue, format)}
              </div>
              <div className="text-sm text-muted-foreground">Minimum</div>
            </div>
          </div>
        )

      default:
        return <div>Unsupported chart type: {type}</div>
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="text-xs">
              {data.length} records
            </Badge>
            <div className="flex items-center space-x-1">
              {onRefresh && (
                <Button variant="ghost" size="sm" onClick={onRefresh}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              )}
              {onExport && (
                <Button variant="ghost" size="sm" onClick={onExport}>
                  <Download className="h-4 w-4" />
                </Button>
              )}
              {onFullscreen && (
                <Button variant="ghost" size="sm" onClick={onFullscreen}>
                  <Maximize2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {renderChart()}
      </CardContent>
    </Card>
  )
}

export default ReportChart