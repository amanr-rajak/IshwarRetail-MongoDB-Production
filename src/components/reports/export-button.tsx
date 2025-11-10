"use client"

import { Button } from "@/components/ui/button"
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Download, FileText, FileSpreadsheet, ImageIcon } from "lucide-react"
import { useState } from "react"

export type ExportFormat = 'pdf' | 'excel' | 'csv' | 'image'

interface ExportButtonProps {
  onExport: (format: ExportFormat) => void | Promise<void>
  disabled?: boolean
  formats?: ExportFormat[]
  className?: string
}

export function ExportButton({ 
  onExport, 
  disabled = false,
  formats = ['pdf', 'excel', 'csv'],
  className
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState<ExportFormat | null>(null)

  const handleExport = async (format: ExportFormat) => {
    setIsExporting(format)
    try {
      await onExport(format)
    } finally {
      setIsExporting(null)
    }
  }

  const getFormatIcon = (format: ExportFormat) => {
    switch (format) {
      case 'pdf':
        return <FileText className="h-4 w-4" />
      case 'excel':
      case 'csv':
        return <FileSpreadsheet className="h-4 w-4" />
      case 'image':
        return <ImageIcon className="h-4 w-4" />
      default:
        return <Download className="h-4 w-4" />
    }
  }

  const getFormatLabel = (format: ExportFormat) => {
    switch (format) {
      case 'pdf':
        return 'Export as PDF'
      case 'excel':
        return 'Export as Excel'
      case 'csv':
        return 'Export as CSV'
      case 'image':
        return 'Export as Image'
      default:
        return 'Export'
    }
  }

  if (formats.length === 1) {
    const format = formats[0]
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleExport(format)}
        disabled={disabled || isExporting !== null}
        className={className}
      >
        {isExporting === format ? (
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
        ) : (
          getFormatIcon(format)
        )}
        <span className="ml-2">{getFormatLabel(format)}</span>
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled || isExporting !== null}
          className={className}
        >
          {isExporting ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span className="ml-2">Export</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Export Options</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {formats.map((format) => (
          <DropdownMenuItem
            key={format}
            onClick={() => handleExport(format)}
            disabled={isExporting !== null}
          >
            {isExporting === format ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
            ) : (
              <span className="mr-2">{getFormatIcon(format)}</span>
            )}
            {getFormatLabel(format)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Utility functions for export
export const exportUtils = {
  // Convert table data to CSV
  tableToCSV: (data: Record<string, unknown>[], filename = 'export.csv') => {
    if (data.length === 0) return

    const headers = Object.keys(data[0])
    const csvContent = [
      headers.join(','),
      ...data.map(row =>
        headers.map(header => {
          const value = row[header]
          // Handle values that might contain commas or quotes
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`
          }
          return value?.toString() || ''
        }).join(',')
      )
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  },

  // Convert chart data to CSV
  chartToCSV: (data: Record<string, unknown>[], filename = 'chart-data.csv') => {
    exportUtils.tableToCSV(data, filename)
  },

  // Download data as JSON
  downloadJSON: (data: unknown, filename = 'export.json') => {
    const jsonContent = JSON.stringify(data, null, 2)
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  },

  // Format data for Excel export (basic implementation)
  formatForExcel: (data: Record<string, unknown>[]) => {
    // This is a basic implementation. For full Excel support, you'd want to use a library like xlsx
    return exportUtils.tableToCSV(data, 'export.xlsx')
  },

  // Generate filename with timestamp
  generateFilename: (baseName: string, extension: string) => {
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:\-]/g, '')
    return `${baseName}_${timestamp}.${extension}`
  }
}