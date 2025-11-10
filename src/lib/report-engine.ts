import { prisma } from '@/lib/prisma'
import { FormulaEngine } from './reporting/formula-engine'

export interface ReportColumn {
  field: string
  label: string
  aggregation?: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'median' | 'stddev' | 'variance'
  format?: 'text' | 'number' | 'currency' | 'percentage' | 'date'
}

export interface ReportFilter {
  field: string
  operator: 'equals' | 'notEquals' | 'contains' | 'startsWith' | 'endsWith' | 'greaterThan' | 'lessThan' | 'between' | 'in'
  value: unknown
}

export interface ReportConfig {
  id: string
  name: string
  description?: string
  dataSource: string
  customQuery?: string
  parameters?: Record<string, unknown>
  columns: ReportColumn[]
  filters?: ReportFilter[]
  groupBy?: string[]
  orderBy?: Array<{ field: string; direction: 'asc' | 'desc' }>
  limit?: number
  chartType?: 'bar' | 'line' | 'pie' | 'table'
  chartConfig?: Record<string, unknown>
  refreshInterval?: number
  isPublic: boolean
  createdBy: string
}

interface ReportResult {
  data: Record<string, unknown>[]
  summary: Record<string, unknown>
  columns: ReportColumn[]
  executionTime: number
}

export class ReportEngine {
  private config: ReportConfig
  private formulaEngine: FormulaEngine

  constructor(config: ReportConfig) {
    this.config = config
    this.formulaEngine = new FormulaEngine()
  }

  async generate(_parameters: Record<string, unknown> = {}): Promise<ReportResult> {
    const startTime = Date.now()
    
    try {
      // Fetch base data based on data source
      let data = await this.fetchData()
      
      // Apply filters
      if (this.config.filters && this.config.filters.length > 0) {
        data = this.applyFilters(data, this.config.filters)
      }
      
      // Apply grouping if specified
      if (this.config.groupBy && this.config.groupBy.length > 0) {
        data = this.applyGrouping(data)
      }
      
      // Apply formulas to create calculated columns
      data = this.applyFormulas(data)
      
      // Apply sorting
      if (this.config.orderBy && this.config.orderBy.length > 0) {
        data = this.applySorting(data)
      }
      
      // Apply limit
      if (this.config.limit && this.config.limit > 0) {
        data = data.slice(0, this.config.limit)
      }
      
      // Calculate summary
      const summary = this.calculateSummary(data)
      
      const executionTime = Date.now() - startTime
      
      return {
        data,
        summary,
        columns: this.config.columns,
        executionTime
      }
    } catch (error) {
      console.error('Report generation error:', error)
      throw error
    }
  }

  private async fetchData(): Promise<Record<string, unknown>[]> {
    switch (this.config.dataSource) {
      case 'sales':
        return this.fetchSalesData()
      case 'items':
        return this.fetchItemsData()
      case 'inventory':
        return this.fetchInventoryData()
      case 'customers':
        return this.fetchCustomersData()
      case 'purchase':
        return this.fetchPurchaseData()
      default:
        throw new Error(`Unsupported data source: ${this.config.dataSource}`)
    }
  }

  private async fetchSalesData(): Promise<Record<string, unknown>[]> {
    const sales = await prisma.sale.findMany({
      include: {
        items: {
          include: {
            item: true
          }
        },
        customer: true,
        store: true,
        user: true
      },
      orderBy: { saleDate: 'desc' }
    })

    return sales.map(sale => ({
      id: sale.id,
      saleNumber: sale.saleNumber,
      channel: sale.channel,
      status: sale.status,
      subtotal: Number(sale.subtotal),
      taxTotal: Number(sale.taxTotal),
      discountTotal: Number(sale.discountTotal),
      total: Number(sale.total),
      saleDate: sale.saleDate,
      customerName: sale.customer?.name || 'Walk-in',
      customerPhone: sale.customer?.phone || '',
      storeName: sale.store.name,
      storeCode: sale.store.code,
      userName: sale.user?.name || 'System',
      itemCount: sale.items.length,
      pointsEarned: sale.pointsEarned,
      pointsRedeemed: sale.pointsRedeemed,
      paymentStatus: sale.paymentStatus,
      createdAt: sale.createdAt
    }))
  }

  private async fetchItemsData(): Promise<Record<string, unknown>[]> {
    const items = await prisma.item.findMany({
      include: {
        category: true,
        brand: true,
        tax: true,
        inventory: {
          include: {
            store: true
          }
        }
      }
    })

    return items.map(item => ({
      id: item.id,
      sku: item.sku,
      name: item.name,
      description: item.description,
      categoryName: item.category?.name || '',
      brandName: item.brand?.name || '',
      mrp: Number(item.mrp),
      sellingPrice: Number(item.sellingPrice),
      costPrice: Number(item.costPrice),
      taxRate: item.tax ? Number(item.tax.rate) : 0,
      taxType: item.tax?.type || '',
      barcode: item.barcode,
      isActive: item.isActive,
      isOnline: item.isOnline,
      trackStock: item.trackStock,
      allowBackorder: item.allowBackorder,
      weight: item.weight ? Number(item.weight) : 0,
      totalStock: item.inventory.reduce((sum, inv) => sum + Number(inv.quantity), 0),
      totalValue: item.inventory.reduce((sum, inv) => sum + (Number(inv.quantity) * Number(inv.avgCost)), 0),
      storeCount: item.inventory.length,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt
    }))
  }

  private async fetchInventoryData(): Promise<Record<string, unknown>[]> {
    const inventory = await prisma.inventory.findMany({
      include: {
        item: {
          include: {
            category: true,
            brand: true
          }
        },
        store: true
      }
    })

    return inventory.map(inv => ({
      id: inv.id,
      itemId: inv.itemId,
      itemName: inv.item.name,
      itemSku: inv.item.sku,
      categoryName: inv.item.category?.name || '',
      brandName: inv.item.brand?.name || '',
      storeId: inv.storeId,
      storeName: inv.store.name,
      storeCode: inv.store.code,
      quantity: Number(inv.quantity),
      reservedQty: Number(inv.reservedQty),
      availableQty: Number(inv.quantity) - Number(inv.reservedQty),
      avgCost: Number(inv.avgCost),
      lastCost: Number(inv.lastCost),
      totalValue: Number(inv.quantity) * Number(inv.avgCost),
      batchNo: inv.batchNo,
      serialNo: inv.serialNo,
      expiryDate: inv.expiryDate,
      binLocation: inv.binLocation,
      updatedAt: inv.updatedAt
    }))
  }

  private async fetchCustomersData(): Promise<Record<string, unknown>[]> {
    const customers = await prisma.customer.findMany({
      include: {
        sales: {
          select: {
            total: true,
            saleDate: true
          }
        }
      }
    })

    return customers.map(customer => {
      const totalPurchases = customer.sales.reduce((sum, sale) => sum + Number(sale.total), 0)
      const purchaseCount = customer.sales.length
      const lastPurchase = customer.sales.length > 0 ? 
        Math.max(...customer.sales.map(s => s.saleDate.getTime())) : null

      return {
        id: customer.id,
        code: customer.code,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        loyaltyPoints: customer.loyaltyPoints,
        loyaltyTier: customer.loyaltyTier,
        dateOfBirth: customer.dateOfBirth,
        anniversary: customer.anniversary,
        gender: customer.gender,
        gstNo: customer.gstNo,
        creditLimit: customer.creditLimit ? Number(customer.creditLimit) : 0,
        creditTerms: customer.creditTerms,
        isActive: customer.isActive,
        totalPurchases,
        purchaseCount,
        avgPurchase: purchaseCount > 0 ? totalPurchases / purchaseCount : 0,
        lastPurchaseDate: lastPurchase ? new Date(lastPurchase) : null,
        createdAt: customer.createdAt,
        updatedAt: customer.updatedAt
      }
    })
  }

  private async fetchPurchaseData(): Promise<Record<string, unknown>[]> {
    const purchases = await prisma.purchaseOrder.findMany({
      include: {
        vendor: true,
        store: true,
        items: {
          include: {
            item: true
          }
        }
      }
    })

    return purchases.map(po => ({
      id: po.id,
      poNumber: po.poNumber,
      vendorName: po.vendor.name,
      vendorCode: po.vendor.code,
      storeName: po.store.name,
      storeCode: po.store.code,
      status: po.status,
      subtotal: Number(po.subtotal),
      taxTotal: Number(po.taxTotal),
      total: Number(po.total),
      orderDate: po.orderDate,
      expectedDate: po.expectedDate,
      itemCount: po.items.length,
      totalQty: po.items.reduce((sum, item) => sum + Number(item.quantity), 0),
      receivedQty: po.items.reduce((sum, item) => sum + Number(item.receivedQty), 0),
      pendingQty: po.items.reduce((sum, item) => sum + (Number(item.quantity) - Number(item.receivedQty)), 0),
      notes: po.notes,
      createdAt: po.createdAt,
      updatedAt: po.updatedAt
    }))
  }

  private applyFilters(data: Record<string, unknown>[], filters: ReportFilter[]): Record<string, unknown>[] {
    return data.filter(row => {
      return filters.every(filter => {
        const fieldValue = row[filter.field]
        const filterValue = filter.value

        switch (filter.operator) {
          case 'equals':
            return fieldValue === filterValue
          case 'notEquals':
            return fieldValue !== filterValue
          case 'contains':
            return String(fieldValue).toLowerCase().includes(String(filterValue).toLowerCase())
          case 'startsWith':
            return String(fieldValue).toLowerCase().startsWith(String(filterValue).toLowerCase())
          case 'endsWith':
            return String(fieldValue).toLowerCase().endsWith(String(filterValue).toLowerCase())
          case 'greaterThan':
            return Number(fieldValue) > Number(filterValue)
          case 'lessThan':
            return Number(fieldValue) < Number(filterValue)
          case 'between':
            if (Array.isArray(filterValue) && filterValue.length === 2) {
              return Number(fieldValue) >= Number(filterValue[0]) && Number(fieldValue) <= Number(filterValue[1])
            }
            return false
          case 'in':
            if (Array.isArray(filterValue)) {
              return filterValue.includes(fieldValue)
            }
            return false
          default:
            return true
        }
      })
    })
  }

  private applyGrouping(data: Record<string, unknown>[]): Record<string, unknown>[] {
    if (!this.config.groupBy || this.config.groupBy.length === 0) {
      return data
    }

    const groupKey = this.config.groupBy[0] // For now, support single field grouping
    const groups = new Map<string, Record<string, unknown>[]>()

    // Group data
    data.forEach(row => {
      const key = String(row[groupKey] || '')
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      groups.get(key)!.push(row)
    })

    // Create aggregated results
    const result: Record<string, unknown>[] = []
    groups.forEach((groupData, groupValue) => {
      const aggregated: Record<string, unknown> = {
        [groupKey]: groupValue
      }

      // Apply aggregations for each column
      this.config.columns.forEach(column => {
        if (column.aggregation) {
          const values = groupData.map(row => Number(row[column.field]) || 0)
          
          switch (column.aggregation) {
            case 'sum':
              aggregated[column.field] = values.reduce((sum, val) => sum + val, 0)
              break
            case 'avg':
              aggregated[column.field] = values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0
              break
            case 'count':
              aggregated[column.field] = groupData.length
              break
            case 'min':
              aggregated[column.field] = Math.min(...values)
              break
            case 'max':
              aggregated[column.field] = Math.max(...values)
              break
            default:
              aggregated[column.field] = groupData[0][column.field]
          }
        } else if (column.field !== groupKey) {
          aggregated[column.field] = groupData[0][column.field]
        }
      })

      result.push(aggregated)
    })

    return result
  }

  private applyFormulas(data: Record<string, unknown>[]): Record<string, unknown>[] {
    return data.map(row => {
      const newRow = { ...row }
      
      this.config.columns.forEach(column => {
        // Check if column field is a formula (starts with =)
        if (column.field.startsWith('=')) {
          const formula = column.field.substring(1) // Remove = sign
          try {
            const result = this.formulaEngine.evaluate(formula)
            newRow[column.label] = result
          } catch (error) {
            console.error(`Formula error in column ${column.label}:`, error)
            newRow[column.label] = null
          }
        }
      })
      
      return newRow
    })
  }

  private applySorting(data: Record<string, unknown>[]): Record<string, unknown>[] {
    if (!this.config.orderBy || this.config.orderBy.length === 0) {
      return data
    }

    return data.sort((a, b) => {
      for (const sort of this.config.orderBy!) {
        const aVal = a[sort.field]
        const bVal = b[sort.field]
        
        let comparison = 0
        
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          comparison = aVal - bVal
        } else if (aVal instanceof Date && bVal instanceof Date) {
          comparison = aVal.getTime() - bVal.getTime()
        } else {
          comparison = String(aVal).localeCompare(String(bVal))
        }
        
        if (comparison !== 0) {
          return sort.direction === 'desc' ? -comparison : comparison
        }
      }
      
      return 0
    })
  }

  private calculateSummary(data: Record<string, unknown>[]): Record<string, unknown> {
    const summary: Record<string, unknown> = {
      totalRows: data.length
    }

    this.config.columns.forEach(column => {
      if (column.field.startsWith('=')) return // Skip formula columns

      const values = data.map(row => row[column.field])
      const numericValues = values.map(v => Number(v)).filter(v => !isNaN(v))

      if (numericValues.length > 0) {
        summary[`${column.field}_sum`] = numericValues.reduce((sum, val) => sum + val, 0)
        summary[`${column.field}_avg`] = numericValues.reduce((sum, val) => sum + val, 0) / numericValues.length
        summary[`${column.field}_min`] = Math.min(...numericValues)
        summary[`${column.field}_max`] = Math.max(...numericValues)
        summary[`${column.field}_count`] = numericValues.length
      }
    })

    return summary
  }
}
