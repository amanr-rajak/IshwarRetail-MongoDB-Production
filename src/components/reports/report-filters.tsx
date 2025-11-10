'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'

type FilterValue = string | number | Date | { from?: string; to?: string } | null | undefined

interface FilterConfig {
  key: string
  label: string
  type: 'text' | 'number' | 'select' | 'daterange'
  placeholder?: string
  options?: Array<{ label: string; value: string }>
}

interface ReportFiltersProps {
  filters: FilterConfig[]
  activeFilters: Record<string, FilterValue>
  onFiltersChange: (filters: Record<string, FilterValue>) => void
  onReset: () => void
}

export function ReportFilters({
  filters,
  activeFilters,
  onFiltersChange,
  onReset,
}: ReportFiltersProps) {
  const handleFilterChange = (key: string, value: FilterValue) => {
    onFiltersChange({ ...activeFilters, [key]: value })
  }

  return (
    <div className="flex gap-4">
      <div className="flex gap-2">
        {filters.map((filter) => (
          <div key={filter.key} className="space-y-1">
            <Label className="text-xs">{filter.label}</Label>
            {filter.type === 'text' && (
              <Input
                placeholder={filter.placeholder}
                value={(activeFilters[filter.key] as string) || ''}
                onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                className="h-8 w-32"
              />
            )}
            {filter.type === 'number' && (
              <Input
                type="number"
                placeholder={filter.placeholder}
                value={(activeFilters[filter.key] as number) || ''}
                onChange={(e) => handleFilterChange(filter.key, parseInt(e.target.value))}
                className="h-8 w-32"
              />
            )}
            {filter.type === 'select' && (
              <Select
                value={(activeFilters[filter.key] as string) || ''}
                onValueChange={(value) => handleFilterChange(filter.key, value)}
              >
                <SelectTrigger className="h-8 w-32">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {filter.options?.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        ))}
      </div>
      <div className="flex items-end gap-2">
        <Button variant="outline" size="sm" onClick={onReset}>
          Reset
        </Button>
      </div>
    </div>
  )
}
