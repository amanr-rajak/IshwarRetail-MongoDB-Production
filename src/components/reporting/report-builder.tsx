"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'

import { 
  Plus, 
  X, 
  Save, 
  Filter,
  Eye
} from 'lucide-react'
import { toast } from 'sonner'

interface Column {
  field: string
  label: string
  formula?: string
  aggregation?: string
  format?: string
}

interface Filter {
  field: string
  operator: string
  value: string
}

interface ReportBuilderProps {
  onSave?: (config: unknown) => void
}

export default function ReportBuilder({ onSave }: ReportBuilderProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [dataSource, setDataSource] = useState('')
  const [columns, setColumns] = useState<Column[]>([])
  const [filters, setFilters] = useState<Filter[]>([])
  const [limit, setLimit] = useState('')
  const [chartType, setChartType] = useState('')
  const [preview, setPreview] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(false)

  const dataSources = [
    { value: 'sales', label: 'Sales' },
    { value: 'items', label: 'Items' },
    { value: 'inventory', label: 'Inventory' },
    { value: 'customers', label: 'Customers' },
    { value: 'purchase', label: 'Purchase Orders' },
    { value: 'custom', label: 'Custom Query' }
  ]

  const availableFields: Record<string, string[]> = {
    sales: ['saleNumber', 'saleDate', 'total', 'subtotal', 'taxTotal', 'customerName', 'storeName', 'status'],
    items: ['sku', 'name', 'categoryName', 'brandName', 'sellingPrice', 'costPrice', 'margin', 'stock'],
    inventory: ['itemName', 'storeName', 'quantity', 'availableQty', 'stockValue', 'avgCost'],
    customers: ['name', 'phone', 'email', 'loyaltyPoints', 'totalPurchases', 'purchaseCount'],
    purchase: ['poNumber', 'vendorName', 'orderDate', 'total', 'status']
  }

  const aggregations = [
    { value: 'sum', label: 'Sum' },
    { value: 'avg', label: 'Average' },
    { value: 'count', label: 'Count' },
    { value: 'min', label: 'Minimum' },
    { value: 'max', label: 'Maximum' }
  ]

  const operators = [
    { value: 'equals', label: 'Equals' },
    { value: 'notEquals', label: 'Not Equals' },
    { value: 'contains', label: 'Contains' },
    { value: 'greaterThan', label: 'Greater Than' },
    { value: 'lessThan', label: 'Less Than' },
    { value: 'between', label: 'Between' }
  ]

  const formats = [
    { value: 'text', label: 'Text' },
    { value: 'number', label: 'Number' },
    { value: 'currency', label: 'Currency' },
    { value: 'percentage', label: 'Percentage' },
    { value: 'date', label: 'Date' }
  ]

  const chartTypes = [
    { value: 'table', label: 'Table' },
    { value: 'bar', label: 'Bar Chart' },
    { value: 'line', label: 'Line Chart' },
    { value: 'pie', label: 'Pie Chart' },
    { value: 'area', label: 'Area Chart' },
    { value: 'metric', label: 'Single Metric' }
  ]

  const addColumn = () => {
    setColumns([...columns, { field: '', label: '', format: 'text' }])
  }

  const updateColumn = (index: number, updates: Partial<Column>) => {
    const newColumns = [...columns]
    newColumns[index] = { ...newColumns[index], ...updates }
    setColumns(newColumns)
  }

  const removeColumn = (index: number) => {
    setColumns(columns.filter((_, i) => i !== index))
  }

  const addFilter = () => {
    setFilters([...filters, { field: '', operator: 'equals', value: '' }])
  }

  const updateFilter = (index: number, updates: Partial<Filter>) => {
    const newFilters = [...filters]
    newFilters[index] = { ...newFilters[index], ...updates }
    setFilters(newFilters)
  }

  const removeFilter = (index: number) => {
    setFilters(filters.filter((_, i) => i !== index))
  }

  const runPreview = async () => {
    if (!dataSource) {
      toast.error('Please select a data source')
      return
    }

    if (columns.length === 0) {
      toast.error('Please add at least one column')
      return
    }

    setLoading(true)
    try {
      const config = {
        name,
        description,
        dataSource,
        columns,
        filters,
        limit: limit ? parseInt(limit) : undefined,
        chartType
      }

      const response = await fetch('/api/reports/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      })

      if (response.ok) {
        const result = await response.json()
        setPreview(result.data)
        toast.success(`Preview generated: ${result.metadata.totalRows} rows`)
      } else {
        throw new Error('Preview failed')
      }
    } catch (error) {
      toast.error('Failed to generate preview')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const saveReport = async () => {
    if (!name || !dataSource || columns.length === 0) {
      toast.error('Please fill in all required fields')
      return
    }

    setLoading(true)
    try {
      const config = {
        name,
        description,
        dataSource,
        columns,
        filters,
        limit: limit ? parseInt(limit) : undefined,
        chartType,
        isPublic: false
      }

      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      })

      if (response.ok) {
        const report = await response.json()
        toast.success('Report saved successfully')
        if (onSave) onSave(report)
      } else {
        throw new Error('Save failed')
      }
    } catch (error) {
      toast.error('Failed to save report')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full overflow-y-auto space-y-4">
      {/* Basic Info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Report Configuration</CardTitle>
          <CardDescription>Define your report structure and data source</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Report Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Monthly Sales Report"
              />
            </div>
            
            <div>
              <Label htmlFor="dataSource">Data Source *</Label>
              <Select value={dataSource} onValueChange={setDataSource}>
                <SelectTrigger>
                  <SelectValue placeholder="Select data source" />
                </SelectTrigger>
                <SelectContent>
                  {dataSources.map(ds => (
                    <SelectItem key={ds.value} value={ds.value}>
                      {ds.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this report shows..."
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      {/* Columns */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Columns</CardTitle>
              <CardDescription>Define what fields to display</CardDescription>
            </div>
            <Button onClick={addColumn} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Column
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {columns.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No columns added yet. Click &quot;Add Column&quot; to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {columns.map((column, index) => (
                <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                  <div className="flex-1 grid grid-cols-4 gap-3">
                    <div>
                      <Label className="text-xs">Field</Label>
                      <Select
                        value={column.field}
                        onValueChange={(value) => updateColumn(index, { field: value, label: value })}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {dataSource && availableFields[dataSource]?.map(field => (
                            <SelectItem key={field} value={field}>{field}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-xs">Label</Label>
                      <Input
                        value={column.label}
                        onChange={(e) => updateColumn(index, { label: e.target.value })}
                        className="h-9"
                      />
                    </div>

                    <div>
                      <Label className="text-xs">Format</Label>
                      <Select
                        value={column.format}
                        onValueChange={(value) => updateColumn(index, { format: value })}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {formats.map(fmt => (
                            <SelectItem key={fmt.value} value={fmt.value}>
                              {fmt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-xs">Aggregation</Label>
                      <Select
                        value={column.aggregation || ''}
                        onValueChange={(value) => updateColumn(index, { aggregation: value || undefined })}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="None" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">None</SelectItem>
                          {aggregations.map(agg => (
                            <SelectItem key={agg.value} value={agg.value}>
                              {agg.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeColumn(index)}
                    className="mt-6"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Filters</CardTitle>
              <CardDescription>Add conditions to filter data</CardDescription>
            </div>
            <Button onClick={addFilter} size="sm" variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Add Filter
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {filters.length === 0 ? (
            <div className="text-center py-6 text-sm text-muted-foreground">
              No filters applied
            </div>
          ) : (
            <div className="space-y-3">
              {filters.map((filter, index) => (
                <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                  <Select
                    value={filter.field}
                    onValueChange={(value) => updateFilter(index, { field: value })}
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Field" />
                    </SelectTrigger>
                    <SelectContent>
                      {dataSource && availableFields[dataSource]?.map(field => (
                        <SelectItem key={field} value={field}>{field}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={filter.operator}
                    onValueChange={(value) => updateFilter(index, { operator: value })}
                  >
                    <SelectTrigger className="w-[150px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {operators.map(op => (
                        <SelectItem key={op.value} value={op.value}>
                          {op.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Input
                    value={filter.value}
                    onChange={(e) => updateFilter(index, { value: e.target.value })}
                    placeholder="Value"
                    className="flex-1"
                  />

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFilter(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Visualization & Options */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Visualization</CardTitle>
          </CardHeader>
          <CardContent>
            <Label>Chart Type</Label>
            <Select value={chartType} onValueChange={setChartType}>
              <SelectTrigger>
                <SelectValue placeholder="Select chart type" />
              </SelectTrigger>
              <SelectContent>
                {chartTypes.map(ct => (
                  <SelectItem key={ct.value} value={ct.value}>
                    {ct.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Options</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Limit Rows</Label>
              <Input
                type="number"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                placeholder="No limit"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Badge variant="secondary">
            {columns.length} columns
          </Badge>
          <Badge variant="secondary">
            {filters.length} filters
          </Badge>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={runPreview} disabled={loading}>
            <Eye className="h-4 w-4 mr-2" />
            Preview
          </Button>
          <Button onClick={saveReport} disabled={loading}>
            <Save className="h-4 w-4 mr-2" />
            Save Report
          </Button>
        </div>
      </div>

      {/* Preview */}
      {preview.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>First {preview.length} rows</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    {columns.map((col, i) => (
                      <th key={i} className="px-4 py-2 text-left font-semibold">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(preview as Record<string, unknown>[]).slice(0, 10).map((row, i) => (
                    <tr key={i} className="border-b hover:bg-accent">
                      {columns.map((col, j) => (
                        <td key={j} className="px-4 py-2">
                          {String(row[col.field] || '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
