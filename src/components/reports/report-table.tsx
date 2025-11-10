"use client"

import { useState, useMemo } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ExportButton, ExportFormat, exportUtils } from "./export-button"
import { ChevronUp, ChevronDown, Search } from "lucide-react"
import { cn } from "@/lib/utils"

type SortDirection = 'asc' | 'desc' | null

interface ReportTableColumn<T = Record<string, unknown>> {
  key: string
  title: string
  sortable?: boolean
  searchable?: boolean
  render?: (value: unknown, record: T, index: number) => React.ReactNode
  width?: string
  align?: 'left' | 'center' | 'right'
  format?: 'currency' | 'number' | 'percent' | 'date'
}

interface ReportTableProps<T = Record<string, unknown>> {
  title?: string
  description?: string
  data: T[]
  columns: ReportTableColumn<T>[]
  loading?: boolean
  searchable?: boolean
  exportable?: boolean
  exportFormats?: ExportFormat[]
  pageSize?: number
  className?: string
  onRowClick?: (record: T, index: number) => void
  summary?: {
    label: string
    value: string | number
    format?: 'currency' | 'number' | 'percent'
  }[]
}

export function ReportTable<T extends Record<string, unknown>>({
  title,
  description,
  data,
  columns,
  loading = false,
  searchable = true,
  exportable = true,
  exportFormats = ['csv', 'excel'],
  pageSize = 50,
  className,
  onRowClick,
  summary
}: ReportTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('')
  const [sortColumn, setSortColumn] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<SortDirection>(null)
  const [currentPage, setCurrentPage] = useState(1)

  // Filter and sort data
  const processedData = useMemo(() => {
    let filtered = data

    // Apply search filter
    if (searchTerm && searchable) {
      const searchLower = searchTerm.toLowerCase()
      filtered = data.filter(record => {
        return columns.some(column => {
          if (!column.searchable) return false
          const value = record[column.key]
          return value?.toString().toLowerCase().includes(searchLower)
        })
      })
    }

    // Apply sorting
    if (sortColumn && sortDirection) {
      filtered = [...filtered].sort((a, b) => {
        const aValue = a[sortColumn]
        const bValue = b[sortColumn]

        if (aValue === bValue) return 0

        let comparison = 0
        if (typeof aValue === 'number' && typeof bValue === 'number') {
          comparison = aValue - bValue
        } else {
          const aStr = aValue?.toString() || ''
          const bStr = bValue?.toString() || ''
          comparison = aStr.localeCompare(bStr)
        }

        return sortDirection === 'asc' ? comparison : -comparison
      })
    }

    return filtered
  }, [data, searchTerm, sortColumn, sortDirection, columns, searchable])

  // Paginate data
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize
    const endIndex = startIndex + pageSize
    return processedData.slice(startIndex, endIndex)
  }, [processedData, currentPage, pageSize])

  const totalPages = Math.ceil(processedData.length / pageSize)

  const handleSort = (columnKey: string) => {
    const column = columns.find(col => col.key === columnKey)
    if (!column?.sortable) return

    if (sortColumn === columnKey) {
      // Cycle through: asc -> desc -> null
      setSortDirection(current => {
        if (current === 'asc') return 'desc'
        if (current === 'desc') return null
        return 'asc'
      })
      if (sortDirection === 'desc') {
        setSortColumn(null)
      }
    } else {
      setSortColumn(columnKey)
      setSortDirection('asc')
    }
  }

  const formatValue = (value: unknown, format?: string): string => {
    if (value === null || value === undefined) return ''

    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR'
        }).format(Number(value))
      case 'number':
        return new Intl.NumberFormat('en-IN').format(Number(value))
      case 'percent':
        return new Intl.NumberFormat('en-IN', {
          style: 'percent',
          minimumFractionDigits: 2
        }).format(Number(value) / 100)
      case 'date':
        return new Date(value as string).toLocaleDateString('en-IN')
      default:
        return value.toString()
    }
  }

  const handleExport = (format: ExportFormat) => {
    const exportData = processedData.map(record => {
      const exportRecord: Record<string, unknown> = {}
      columns.forEach(column => {
        const value = record[column.key]
        exportRecord[column.title] = column.format ? formatValue(value, column.format) : value
      })
      return exportRecord
    })

    const filename = exportUtils.generateFilename(
      title || 'report',
      format === 'excel' ? 'xlsx' : format
    )

    switch (format) {
      case 'csv':
        exportUtils.tableToCSV(exportData, filename)
        break
      case 'excel':
        exportUtils.formatForExcel(exportData)
        break
      default:
        exportUtils.tableToCSV(exportData, filename)
    }
  }

  const getSortIcon = (columnKey: string) => {
    if (sortColumn !== columnKey) return null
    if (sortDirection === 'asc') return <ChevronUp className="h-4 w-4" />
    if (sortDirection === 'desc') return <ChevronDown className="h-4 w-4" />
    return null
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      {(title || description || searchable || exportable) && (
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              {title && <CardTitle className="text-lg">{title}</CardTitle>}
              {description && <CardDescription>{description}</CardDescription>}
            </div>
            <div className="flex items-center space-x-2">
              {exportable && (
                <ExportButton
                  onExport={handleExport}
                  formats={exportFormats}
                />
              )}
            </div>
          </div>
          {searchable && (
            <div className="flex items-center space-x-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Badge variant="outline" className="text-xs">
                {processedData.length} of {data.length} records
              </Badge>
            </div>
          )}
        </CardHeader>
      )}

      <CardContent className="p-0">
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead
                    key={column.key}
                    className={cn(
                      "text-xs font-medium",
                      column.width && `w-${column.width}`,
                      column.align === 'center' && 'text-center',
                      column.align === 'right' && 'text-right',
                      column.sortable && 'cursor-pointer hover:bg-muted/50'
                    )}
                    onClick={() => column.sortable && handleSort(column.key)}
                    style={column.width ? { width: column.width } : undefined}
                  >
                    <div className="flex items-center space-x-1">
                      <span>{column.title}</span>
                      {column.sortable && getSortIcon(column.key)}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="text-center py-8 text-muted-foreground">
                    {searchTerm ? 'No records found matching your search' : 'No data available'}
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((record, index) => (
                  <TableRow
                    key={index}
                    className={cn(
                      onRowClick && "cursor-pointer hover:bg-muted/50"
                    )}
                    onClick={() => onRowClick?.(record, index)}
                  >
                    {columns.map((column) => {
                      const value = record[column.key]
                      const cellContent = column.render
                        ? column.render(value, record, index)
                        : column.format
                        ? formatValue(value, column.format)
                        : value?.toString() || ''

                      return (
                        <TableCell
                          key={column.key}
                          className={cn(
                            "text-sm",
                            column.align === 'center' && 'text-center',
                            column.align === 'right' && 'text-right'
                          )}
                        >
                          {cellContent}
                        </TableCell>
                      )
                    })}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <div className="text-sm text-muted-foreground">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, processedData.length)} of{' '}
              {processedData.length} results
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="text-sm">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}

        {/* Summary */}
        {summary && summary.length > 0 && (
          <div className="px-4 py-3 border-t bg-muted/30">
            <div className="flex flex-wrap gap-4">
              {summary.map((item, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <span className="text-sm font-medium">{item.label}:</span>
                  <Badge variant="secondary">
                    {formatValue(item.value, item.format)}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}