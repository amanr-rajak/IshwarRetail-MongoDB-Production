"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TrendingUp, TrendingDown, ArrowUpDown, RotateCcw, Search } from "lucide-react"

interface StockMovement {
  id: string
  type: 'IN' | 'OUT' | 'TRANSFER' | 'ADJUSTMENT'
  quantity: number
  unitCost: number
  referenceType?: string
  referenceId?: string
  reason?: string
  notes?: string
  createdAt: string
  createdBy?: string
  item: {
    id: string
    sku: string
    name: string
    category?: { name: string }
    brand?: { name: string }
  }
  fromStore?: {
    id: string
    name: string
    code: string
  }
  toStore?: {
    id: string
    name: string
    code: string
  }
}

interface MovementSummary {
  IN?: { count: number; totalQuantity: number }
  OUT?: { count: number; totalQuantity: number }
  TRANSFER?: { count: number; totalQuantity: number }
  ADJUSTMENT?: { count: number; totalQuantity: number }
}

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [summary, setSummary] = useState<MovementSummary>({})
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    itemId: '',
    type: '',
    dateFrom: '',
    dateTo: ''
  })

  useEffect(() => {
    fetchMovements()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMovements = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      
      if (filters.itemId) params.append('itemId', filters.itemId)
      if (filters.type) params.append('type', filters.type)
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom)
      if (filters.dateTo) params.append('dateTo', filters.dateTo)
      
      const response = await fetch(`/api/inventory/movements?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch movements')
      
      const data = await response.json()
      setMovements(data.movements || [])
      setSummary(data.summary || {})
    } catch (error) {
      console.error('Failed to fetch movements:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchMovements()
  }

  const clearFilters = () => {
    setFilters({
      itemId: '',
      type: '',
      dateFrom: '',
      dateTo: ''
    })
    // Refetch after clearing
    setTimeout(() => fetchMovements(), 100)
  }

  const getMovementIcon = (type: string) => {
    switch (type) {
      case 'IN':
        return <TrendingUp className="h-4 w-4 text-green-600" />
      case 'OUT':
        return <TrendingDown className="h-4 w-4 text-red-600" />
      case 'TRANSFER':
        return <ArrowUpDown className="h-4 w-4 text-blue-600" />
      case 'ADJUSTMENT':
        return <RotateCcw className="h-4 w-4 text-yellow-600" />
      default:
        return null
    }
  }

  const getMovementBadgeVariant = (type: string) => {
    switch (type) {
      case 'IN':
        return 'default'
      case 'OUT':
        return 'destructive'
      case 'TRANSFER':
        return 'secondary'
      case 'ADJUSTMENT':
        return 'outline'
      default:
        return 'outline'
    }
  }

  const formatDateTime = (dateString: string) => {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateString))
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading stock movements...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Stock Movements</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Object.entries(summary).map(([type, data]) => (
          <div key={type} className="bg-white p-6 rounded-lg shadow border">
            <div className="flex items-center">
              {getMovementIcon(type)}
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{type} Movements</p>
                <p className="text-2xl font-bold text-gray-900">{data.count}</p>
                <p className="text-xs text-muted-foreground">
                  Qty: {Math.abs(data.totalQuantity)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <form onSubmit={handleFilterSubmit} className="space-y-4 p-4 bg-gray-50 rounded-lg">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Movement Type</label>
            <select
              value={filters.type}
              onChange={(e) => setFilters({...filters, type: e.target.value})}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">All Types</option>
              <option value="IN">Stock In</option>
              <option value="OUT">Stock Out</option>
              <option value="TRANSFER">Transfers</option>
              <option value="ADJUSTMENT">Adjustments</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Date From</label>
            <Input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters({...filters, dateFrom: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Date To</label>
            <Input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters({...filters, dateTo: e.target.value})}
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button type="submit" variant="outline">
            <Search className="h-4 w-4 mr-2" />
            Apply Filters
          </Button>
          <Button type="button" variant="ghost" onClick={clearFilters}>
            Clear Filters
          </Button>
        </div>
      </form>

      {/* Movements Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date & Time</TableHead>
              <TableHead>Item</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead>Stores</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movements.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  No stock movements found. Movements will appear here when inventory changes occur.
                </TableCell>
              </TableRow>
            ) : (
              movements.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell>
                    <div className="text-sm">
                      <div>{formatDateTime(movement.createdAt)}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{movement.item.name}</div>
                      <div className="text-sm text-muted-foreground">{movement.item.sku}</div>
                      <div className="text-xs text-muted-foreground">
                        {movement.item.category?.name}
                        {movement.item.brand?.name && ` • ${movement.item.brand.name}`}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getMovementBadgeVariant(movement.type)}>
                      <div className="flex items-center">
                        {getMovementIcon(movement.type)}
                        <span className="ml-1">{movement.type}</span>
                      </div>
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div className={`font-medium ${Number(movement.quantity) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {Number(movement.quantity) >= 0 ? '+' : ''}{Number(movement.quantity)}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {movement.type === 'TRANSFER' ? (
                        <div>
                          <div>{movement.fromStore?.name} →</div>
                          <div>{movement.toStore?.name}</div>
                        </div>
                      ) : (
                        <div>
                          {movement.toStore?.name || movement.fromStore?.name || '-'}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div>{movement.reason || movement.referenceType || '-'}</div>
                      {movement.notes && (
                        <div className="text-xs text-muted-foreground">{movement.notes}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {formatCurrency(Math.abs(Number(movement.quantity)) * Number(movement.unitCost))}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="text-sm text-muted-foreground">
        {movements.length === 0 ? 'No stock movements' : `${movements.length} movement${movements.length === 1 ? '' : 's'}`}
      </div>
    </div>
  )
}