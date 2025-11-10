"use client"

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import ReportChart from '@/components/charts/report-chart'
import { 
  Play, 
  Download, 
  Settings, 
  Clock, 
  RefreshCw,
  FileText,
  BarChart3,
  Filter
} from 'lucide-react'
import { toast } from 'sonner'

interface ReportViewerProps {
  reportId?: string
}

interface ReportConfig {
  id: string
  name: string
  description?: string
  dataSource: string
  columns: Array<{
    field: string
    label: string
    format?: string
    aggregation?: string
  }>
  filters?: Array<{
    field: string
    operator: string
    value: unknown
  }>
  chartType?: string
  isPublic: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
}

interface ReportResult {
  data: Record<string, unknown>[]
  summary: Record<string, unknown>
  columns: Array<{ field: string; label: string; format?: string }>
  executionTime: number
  totalRows: number
}

export default function ReportViewer({ reportId }: ReportViewerProps) {
  const [report, setReport] = useState<ReportConfig | null>(null)
  const [result, setResult] = useState<ReportResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [parameters, setParameters] = useState<Record<string, string>>({})
  const [activeTab, setActiveTab] = useState('data')
  const [exportFormat, setExportFormat] = useState('csv')

  const fetchReport = useCallback(async () => {
    if (!reportId) return

    try {
      const response = await fetch(`/api/reports/${reportId}`)
      if (response.ok) {
        const data = await response.json()
        setReport(data)
      } else {
        toast.error('Failed to load report')
      }
    } catch (error) {
      toast.error('Error loading report')
      console.error(error)
    }
  }, [reportId])

  useEffect(() => {
    if (reportId) {
      fetchReport()
    }
  }, [reportId, fetchReport])

  const executeReport = async () => {
    if (!report) return

    setLoading(true)
    try {
      const response = await fetch(`/api/reports/${report.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parameters })
      })

      if (response.ok) {
        const data = await response.json()
        setResult(data)
        setActiveTab('data')
        toast.success(`Report executed successfully: ${data.totalRows} rows in ${data.executionTime}ms`)
      } else {
        throw new Error('Report execution failed')
      }
    } catch (error) {
      toast.error('Failed to execute report')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const exportReport = async () => {
    if (!result) return

    try {
      let content = ''
      let filename = `report-${report?.name || 'export'}-${new Date().toISOString().split('T')[0]}`

      switch (exportFormat) {
        case 'csv':
          // CSV Export
          const headers = result.columns.map(col => col.label).join(',')
          const rows = result.data.map(row => 
            result.columns.map(col => {
              const value = row[col.field]
              return typeof value === 'string' && value.includes(',') 
                ? `"${value}"` 
                : String(value || '')
            }).join(',')
          ).join('\n')
          content = headers + '\n' + rows
          filename += '.csv'
          break

        case 'json':
          content = JSON.stringify({
            report: {
              name: report?.name,
              executedAt: new Date().toISOString(),
              executionTime: result.executionTime,
              totalRows: result.totalRows
            },
            data: result.data,
            summary: result.summary
          }, null, 2)
          filename += '.json'
          break

        case 'txt':
          content = `Report: ${report?.name}\n`
          content += `Executed: ${new Date().toISOString()}\n`
          content += `Rows: ${result.totalRows}\n`
          content += `Execution Time: ${result.executionTime}ms\n\n`
          content += result.columns.map(col => col.label).join('\t') + '\n'
          content += result.data.map(row =>
            result.columns.map(col => String(row[col.field] || '')).join('\t')
          ).join('\n')
          filename += '.txt'
          break
      }

      // Download file
      const blob = new Blob([content], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success(`Report exported as ${filename}`)
    } catch (error) {
      toast.error('Export failed')
      console.error(error)
    }
  }

  const scheduleReport = async () => {
    // TODO: Implement report scheduling
    toast.info('Report scheduling feature coming soon!')
  }

  if (!report) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No report selected</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const getChartData = () => {
    if (!result?.data) return []
    
    return result.data.map(row => {
      const chartRow: Record<string, unknown> = {}
      result.columns.forEach(col => {
        chartRow[col.field] = row[col.field]
      })
      return chartRow
    })
  }

  const getXAxisKey = () => result?.columns[0]?.field || ''
  const getYAxisKey = () => result?.columns[1]?.field || ''

  return (
    <div className="h-full overflow-y-auto space-y-4">
      {/* Report Header */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col lg:flex-row items-start justify-between gap-4">
            <div className="flex-1">
              <CardTitle className="text-lg lg:text-xl">{report.name}</CardTitle>
              {report.description && (
                <CardDescription className="text-sm mt-1">{report.description}</CardDescription>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <Badge variant="outline" className="text-xs">
                  Data Source: {report.dataSource}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {report.columns.length} columns
                </Badge>
                <Badge variant={report.isPublic ? 'default' : 'secondary'} className="text-xs">
                  {report.isPublic ? 'Public' : 'Private'}
                </Badge>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" onClick={scheduleReport}>
                <Clock className="h-4 w-4 mr-2" />
                Schedule
              </Button>
              <Button onClick={executeReport} disabled={loading}>
                {loading ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 mr-2" />
                )}
                {loading ? 'Executing...' : 'Execute'}
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Parameters Section */}
      {report.filters && report.filters.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <Filter className="h-5 w-5 mr-2" />
              Parameters
            </CardTitle>
            <CardDescription>Configure report parameters before execution</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {report.filters.map((filter, index) => (
                <div key={index} className="space-y-2">
                  <Label>{filter.field}</Label>
                  <Input
                    placeholder={`Enter ${filter.field}...`}
                    value={parameters[filter.field] || ''}
                    onChange={(e) => setParameters({
                      ...parameters,
                      [filter.field]: e.target.value
                    })}
                  />
                  <p className="text-xs text-muted-foreground">
                    {filter.operator}: {String(filter.value)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Section */}
      {result && (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="data" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Data ({result.totalRows})
              </TabsTrigger>
              <TabsTrigger value="chart" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Chart
              </TabsTrigger>
              <TabsTrigger value="summary" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Summary
              </TabsTrigger>
            </TabsList>
            
            <div className="flex items-center space-x-2">
              <Select value={exportFormat} onValueChange={setExportFormat}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="txt">Text</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={exportReport}>
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>

          <TabsContent value="data" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Report Data</CardTitle>
                <CardDescription>
                  Showing {Math.min(result.data.length, 100)} of {result.totalRows} rows 
                  • Executed in {result.executionTime}ms
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b">
                        {result.columns.map((col, index) => (
                          <th key={index} className="text-left p-3 font-medium">
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.data.slice(0, 100).map((row, index) => (
                        <tr key={index} className="border-b hover:bg-muted/50">
                          {result.columns.map((col, colIndex) => (
                            <td key={colIndex} className="p-3">
                              {col.format === 'currency' ? 
                                `₹${Number(row[col.field] || 0).toLocaleString()}` :
                                String(row[col.field] || '')
                              }
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {result.data.length > 100 && (
                  <div className="text-center mt-4 text-muted-foreground">
                    Showing first 100 rows. Export to see all {result.totalRows} rows.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="chart" className="space-y-4">
            <ReportChart
              title={report.name}
              description={`Data visualization for ${result.totalRows} records`}
              type={(report.chartType as 'bar' | 'line' | 'pie' | 'area' | 'scatter' | 'metric') || 'bar'}
              data={getChartData()}
              xAxisKey={getXAxisKey()}
              yAxisKey={getYAxisKey()}
              format={result.columns[1]?.format as 'currency' | 'number' | 'percentage' | undefined}
              height={400}
              onRefresh={executeReport}
              onExport={exportReport}
            />
          </TabsContent>

          <TabsContent value="summary" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="text-2xl font-bold text-primary">{result.totalRows}</div>
                  <div className="text-sm text-muted-foreground">Total Rows</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="text-2xl font-bold text-blue-600">{result.columns.length}</div>
                  <div className="text-sm text-muted-foreground">Columns</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="text-2xl font-bold text-green-600">{result.executionTime}ms</div>
                  <div className="text-sm text-muted-foreground">Execution Time</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="text-2xl font-bold text-purple-600">
                    {new Date().toLocaleTimeString()}
                  </div>
                  <div className="text-sm text-muted-foreground">Last Executed</div>
                </CardContent>
              </Card>
            </div>

            {Object.keys(result.summary).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Summary Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(result.summary).map(([key, value]) => (
                      <div key={key} className="p-3 border rounded-lg">
                        <div className="font-medium text-sm text-muted-foreground uppercase">
                          {key.replace(/_/g, ' ')}
                        </div>
                        <div className="text-lg font-semibold">
                          {typeof value === 'number' ? value.toLocaleString() : String(value)}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}