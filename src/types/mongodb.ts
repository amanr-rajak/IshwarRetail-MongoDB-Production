import { ObjectId } from 'mongodb'

// Base interface for all documents
export interface BaseDocument {
  _id?: ObjectId
  createdAt?: Date
  updatedAt?: Date
  createdBy?: string
  updatedBy?: string
}

// User Management
export interface User extends BaseDocument {
  email: string
  name?: string
  passwordHash?: string
  phone?: string
  avatar?: string
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
  roleId?: ObjectId
  storeId?: ObjectId
}

export interface Role extends BaseDocument {
  name: string
  description?: string
  permissions: string[]
}

export interface Store extends BaseDocument {
  code: string
  name: string
  type: 'OWNED' | 'FRANCHISE' | 'CONSIGNMENT'
  address?: {
    line1?: string
    line2?: string
    city?: string
    state?: string
    pincode?: string
    country?: string
  }
  coordinates?: {
    lat: number
    lng: number
  }
  gstNo?: string
  phone?: string
  email?: string
  parentStoreId?: ObjectId
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
}

// Master Data
export interface Item extends BaseDocument {
  name: string
  description?: string
  categoryId?: ObjectId
  brandId?: ObjectId
  mrp: number
  sellingPrice: number
  costPrice: number
  taxId?: ObjectId
  barcode?: string
  images?: string[]
  isActive: boolean
  isOnline: boolean
  trackStock: boolean
  allowBackorder: boolean
  weight?: number
  dimensions?: {
    length: number
    width: number
    height: number
  }
  // Denormalized fields for faster queries
  categoryName?: string
  brandName?: string
  taxRate?: number
  hsnCode?: string
}

export interface Category extends BaseDocument {
  name: string
  description?: string
  slug: string
  parentId?: ObjectId
  image?: string
  sortOrder: number
  isActive: boolean
  // Denormalized field for faster hierarchical queries
  fullPath?: string
  level?: number
}

export interface Brand extends BaseDocument {
  name: string
  description?: string
  logo?: string
  website?: string
  isActive: boolean
}

export interface Tax extends BaseDocument {
  name: string
  rate: number
  type: 'GST' | 'VAT' | 'FLAT' | 'NONE'
  description?: string
  isActive: boolean
}

export interface Customer extends BaseDocument {
  code: string
  name: string
  phone?: string
  email?: string
  loyaltyPoints: number
  loyaltyTier: string
  dateOfBirth?: Date
  anniversary?: Date
  gender?: string
  addresses?: Array<{
    type: string
    line1: string
    line2?: string
    city: string
    state: string
    pincode: string
    country: string
  }>
  gstNo?: string
  creditLimit?: number
  creditTerms?: number
  isActive: boolean
}

export interface Vendor extends BaseDocument {
  code: string
  name: string
  phone?: string
  email?: string
  website?: string
  gstNo?: string
  panNo?: string
  address?: {
    line1: string
    line2?: string
    city: string
    state: string
    pincode: string
    country: string
  }
  paymentTerms?: number
  creditLimit?: number
  bankDetails?: {
    accountName: string
    accountNumber: string
    bankName: string
    ifscCode: string
  }
  isActive: boolean
}

// Inventory Management
export interface Inventory extends BaseDocument {
  storeId: ObjectId
  itemId: ObjectId
  quantity: number
  reservedQty: number
  batchNo?: string
  serialNo?: string
  expiryDate?: Date
  binLocation?: string
  avgCost: number
  lastCost: number
  // Denormalized fields for faster queries
  itemName?: string
  itemBarcode?: string
  storeName?: string
}

export interface StockMovement extends BaseDocument {
  type: 'IN' | 'OUT' | 'TRANSFER' | 'ADJUSTMENT'
  itemId: ObjectId
  fromStoreId?: ObjectId
  toStoreId?: ObjectId
  quantity: number
  unitCost: number
  referenceType?: string
  referenceId?: string
  reason?: string
  notes?: string
  // Denormalized fields
  itemName?: string
  itemBarcode?: string
  fromStoreName?: string
  toStoreName?: string
}

// Sales Management
export interface Sale extends BaseDocument {
  saleNumber: string
  channel: 'POS' | 'ONLINE' | 'WHOLESALE' | 'PHONE'
  storeId: ObjectId
  customerId?: ObjectId
  userId?: ObjectId
  status: 'DRAFT' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'RETURNED' | 'CANCELLED'
  subtotal: number
  taxTotal: number
  discountTotal: number
  total: number
  pointsEarned: number
  pointsRedeemed: number
  paymentStatus: 'PENDING' | 'PARTIAL' | 'PAID' | 'REFUNDED'
  saleDate: Date
  notes?: string
  // Denormalized fields
  customerName?: string
  customerPhone?: string
  storeName?: string
  userName?: string
}

export interface SaleItem extends BaseDocument {
  saleId: ObjectId
  itemId: ObjectId
  quantity: number
  unitPrice: number
  discountPercent: number
  discountAmount: number
  taxAmount: number
  total: number
  // Denormalized fields
  itemName?: string
  itemBarcode?: string
  categoryName?: string
  brandName?: string
}

// Purchase Management
export interface PurchaseOrder extends BaseDocument {
  poNumber: string
  vendorId: ObjectId
  storeId: ObjectId
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CLOSED' | 'CANCELLED'
  subtotal: number
  taxTotal: number
  total: number
  orderDate: Date
  expectedDate?: Date
  notes?: string
  // Denormalized fields
  vendorName?: string
  storeName?: string
}

export interface PurchaseOrderItem extends BaseDocument {
  purchaseOrderId: ObjectId
  itemId: ObjectId
  quantity: number
  receivedQty: number
  unitPrice: number
  total: number
  // Denormalized fields
  itemName?: string
  itemBarcode?: string
}

// Payment Management
export interface Payment extends BaseDocument {
  saleId: ObjectId
  amount: number
  method: 'CASH' | 'CARD' | 'UPI' | 'WALLET' | 'BANK_TRANSFER' | 'LOYALTY_POINTS'
  gateway?: string
  transactionId?: string
  gatewayResponse?: Record<string, unknown>
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'REFUNDED'
  cashTendered?: number
  changeGiven?: number
  cardLast4?: string
  cardType?: string
  processedAt?: Date
}

// POS System
export interface POSTerminal extends BaseDocument {
  code: string
  name: string
  storeId: ObjectId
  deviceId?: string
  macAddress?: string
  ipAddress?: string
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
  hardwareProfile?: {
    printer?: {
      type: string
      port: string
    }
    cashDrawer?: {
      enabled: boolean
      port: string
    }
    scanner?: {
      enabled: boolean
      type: string
    }
  }
}

export interface POSShift extends BaseDocument {
  terminalId: ObjectId
  userId: ObjectId
  openTime: Date
  closeTime?: Date
  openingBalance: number
  closingBalance?: number
  expectedCash?: number
  actualCash?: number
  variance?: number
  status: 'OPEN' | 'CLOSED'
  notes?: string
  // Denormalized fields
  terminalName?: string
  userName?: string
}

// System & Audit
export interface AuditLog extends BaseDocument {
  userId?: ObjectId
  action: string
  module: string
  description?: string
  ipAddress?: string
  userAgent?: string
  oldData?: Record<string, unknown>
  newData?: Record<string, unknown>
  // Denormalized fields
  userName?: string
}

// Indexes for optimal performance
export const mongoIndexes = {
  users: [
    { email: 1 },
    { status: 1 },
    { roleId: 1 },
    { storeId: 1 }
  ],
  roles: [
    { name: 1 }
  ],
  stores: [
    { code: 1 },
    { type: 1 },
    { status: 1 },
    { parentStoreId: 1 }
  ],
  items: [
    { barcode: 1 },
    { name: 'text' },
    { description: 'text' },
    { isActive: 1 },
    { isOnline: 1 },
    { categoryId: 1 },
    { brandId: 1 },
    { sellingPrice: 1 },
    { 'name': 'text', 'description': 'text', 'brandName': 'text' }
  ],
  categories: [
    { slug: 1 },
    { parentId: 1 },
    { isActive: 1 },
    { sortOrder: 1 },
    { fullPath: 1 }
  ],
  brands: [
    { name: 1 },
    { isActive: 1 }
  ],
  customers: [
    { code: 1 },
    { phone: 1 },
    { email: 1 },
    { isActive: 1 },
    { loyaltyTier: 1 }
  ],
  vendors: [
    { code: 1 },
    { name: 1 },
    { isActive: 1 }
  ],
  inventory: [
    { storeId: 1, itemId: 1 },
    { itemId: 1 },
    { storeId: 1 },
    { quantity: 1 },
    { itemBarcode: 1 }
  ],
  stockMovements: [
    { itemId: 1 },
    { fromStoreId: 1 },
    { toStoreId: 1 },
    { createdAt: -1 },
    { type: 1 }
  ],
  sales: [
    { saleNumber: 1 },
    { storeId: 1 },
    { customerId: 1 },
    { saleDate: -1 },
    { status: 1 },
    { channel: 1 }
  ],
  saleItems: [
    { saleId: 1 },
    { itemId: 1 }
  ],
  purchaseOrders: [
    { poNumber: 1 },
    { vendorId: 1 },
    { storeId: 1 },
    { status: 1 },
    { orderDate: -1 }
  ],
  payments: [
    { saleId: 1 },
    { method: 1 },
    { status: 1 },
    { processedAt: -1 }
  ],
  posTerminals: [
    { code: 1 },
    { storeId: 1 },
    { status: 1 }
  ],
  posShifts: [
    { terminalId: 1 },
    { userId: 1 },
    { status: 1 },
    { openTime: -1 }
  ],
  auditLogs: [
    { userId: 1 },
    { module: 1 },
    { action: 1 },
    { createdAt: -1 }
  ]
}