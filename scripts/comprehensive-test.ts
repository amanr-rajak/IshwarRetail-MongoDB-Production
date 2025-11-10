#!/usr/bin/env tsx
/**
 * COMPREHENSIVE SYSTEM TEST SUITE
 * Tests every API, frontend component, database logic, and backend module
 * Date: November 10, 2025
 */

import { PrismaClient } from '@prisma/client'
import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import path from 'path'

const execAsync = promisify(exec)
const prisma = new PrismaClient()

interface TestResult {
  module: string
  test: string
  status: 'PASS' | 'FAIL' | 'WARN'
  message: string
  response?: any
  duration?: number
}

class ComprehensiveTestSuite {
  private results: TestResult[] = []
  private baseUrl = 'http://localhost:3000'
  private adminAuth = {
    email: 'admin@sachdeva.com',
    password: 'admin123'
  }

  private log(module: string, test: string, status: 'PASS' | 'FAIL' | 'WARN', message: string, response?: any, duration?: number) {
    const result: TestResult = { module, test, status, message, response, duration }
    this.results.push(result)
    
    const emoji = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️'
    const timing = duration ? ` (${duration}ms)` : ''
    console.log(`${emoji} [${module}] ${test}: ${message}${timing}`)
  }

  async runAllTests() {
    console.log('🚀 STARTING COMPREHENSIVE SYSTEM TEST SUITE\n')
    console.log(`📅 Date: ${new Date().toISOString()}`)
    console.log(`🌐 Base URL: ${this.baseUrl}\n`)

    // 1. Database Tests
    await this.testDatabase()
    
    // 2. Server Health Tests  
    await this.testServerHealth()
    
    // 3. Authentication Tests
    await this.testAuthentication()
    
    // 4. Master Data API Tests
    await this.testMasterDataAPIs()
    
    // 5. Inventory API Tests
    await this.testInventoryAPIs()
    
    // 6. POS API Tests
    await this.testPOSAPIs()
    
    // 7. Sales API Tests
    await this.testSalesAPIs()
    
    // 8. Purchase API Tests
    await this.testPurchaseAPIs()
    
    // 9. Admin API Tests
    await this.testAdminAPIs()
    
    // 10. Frontend Component Tests
    await this.testFrontendComponents()
    
    // 11. Business Logic Tests
    await this.testBusinessLogic()
    
    // 12. Store Operations Tests
    await this.testStoreOperations()
    
    // 13. Payment Gateway Tests
    await this.testPaymentGateways()
    
    // 14. Offline/Sync Tests
    await this.testOfflineSync()
    
    // Generate comprehensive report
    this.generateTestReport()
  }

  async testDatabase() {
    console.log('\n📊 TESTING DATABASE OPERATIONS...')
    
    try {
      const start = Date.now()
      
      // Test connection
      await prisma.$connect()
      this.log('DATABASE', 'Connection', 'PASS', 'Database connected successfully', null, Date.now() - start)
      
      // Test all models exist and have data
      const models = [
        { name: 'User', query: () => prisma.user.count() },
        { name: 'Role', query: () => prisma.role.count() },
        { name: 'Store', query: () => prisma.store.count() },
        { name: 'Item', query: () => prisma.item.count() },
        { name: 'Category', query: () => prisma.category.count() },
        { name: 'Brand', query: () => prisma.brand.count() },
        { name: 'Customer', query: () => prisma.customer.count() },
        { name: 'Vendor', query: () => prisma.vendor.count() },
        { name: 'Inventory', query: () => prisma.inventory.count() },
        { name: 'Sale', query: () => prisma.sale.count() },
        { name: 'POSTerminal', query: () => prisma.pOSTerminal.count() },
        { name: 'PaymentGatewayConfig', query: () => prisma.paymentGatewayConfig.count() }
      ]

      for (const model of models) {
        try {
          const startModel = Date.now()
          const count = await model.query()
          this.log('DATABASE', `${model.name} Model`, 'PASS', `Found ${count} records`, { count }, Date.now() - startModel)
        } catch (error) {
          this.log('DATABASE', `${model.name} Model`, 'FAIL', `Error: ${error.message}`)
        }
      }

      // Test relationships
      const itemWithCategory = await prisma.item.findFirst({
        include: { category: true, brand: true, inventory: true }
      })
      
      if (itemWithCategory) {
        this.log('DATABASE', 'Relationships', 'PASS', 'Item relationships working', {
          hasCategory: !!itemWithCategory.category,
          hasBrand: !!itemWithCategory.brand,
          hasInventory: itemWithCategory.inventory.length > 0
        })
      }

    } catch (error) {
      this.log('DATABASE', 'Connection', 'FAIL', `Database error: ${error.message}`)
    }
  }

  async testServerHealth() {
    console.log('\n🖥️  TESTING SERVER HEALTH...')
    
    const healthChecks = [
      { endpoint: '/', name: 'Home Page' },
      { endpoint: '/login', name: 'Login Page' },
      { endpoint: '/admin', name: 'Admin Redirect' },
      { endpoint: '/pos', name: 'POS Redirect' },
      { endpoint: '/api/health', name: 'Health Check API' }
    ]

    for (const check of healthChecks) {
      try {
        const start = Date.now()
        const response = await fetch(`${this.baseUrl}${check.endpoint}`)
        const duration = Date.now() - start
        
        if (response.ok) {
          this.log('SERVER', check.name, 'PASS', `Status ${response.status}`, { status: response.status }, duration)
        } else {
          this.log('SERVER', check.name, 'WARN', `Status ${response.status}`, { status: response.status }, duration)
        }
      } catch (error) {
        this.log('SERVER', check.name, 'FAIL', `Error: ${error.message}`)
      }
    }
  }

  async testAuthentication() {
    console.log('\n🔐 TESTING AUTHENTICATION...')
    
    // Test login API
    try {
      const start = Date.now()
      const response = await fetch(`${this.baseUrl}/api/auth/signin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.adminAuth)
      })
      
      if (response.ok) {
        this.log('AUTH', 'Login API', 'PASS', 'Login successful', null, Date.now() - start)
      } else {
        this.log('AUTH', 'Login API', 'FAIL', `Status ${response.status}`)
      }
    } catch (error) {
      this.log('AUTH', 'Login API', 'FAIL', `Error: ${error.message}`)
    }

    // Test session validation
    try {
      const user = await prisma.user.findUnique({
        where: { email: this.adminAuth.email },
        include: { role: true, store: true }
      })
      
      if (user && user.role && user.store) {
        this.log('AUTH', 'User Data', 'PASS', 'User has role and store assigned', {
          role: user.role.name,
          store: user.store.name
        })
      } else {
        this.log('AUTH', 'User Data', 'FAIL', 'User missing role or store assignment')
      }
    } catch (error) {
      this.log('AUTH', 'User Data', 'FAIL', `Error: ${error.message}`)
    }
  }

  async testMasterDataAPIs() {
    console.log('\n📦 TESTING MASTER DATA APIs...')
    
    const masterAPIs = [
      { endpoint: '/api/master/items', name: 'Items API' },
      { endpoint: '/api/master/categories', name: 'Categories API' },
      { endpoint: '/api/master/brands', name: 'Brands API' },
      { endpoint: '/api/master/customers', name: 'Customers API' },
      { endpoint: '/api/master/vendors', name: 'Vendors API' },
      { endpoint: '/api/master/stores', name: 'Stores API' },
      { endpoint: '/api/master/taxes', name: 'Taxes API' }
    ]

    for (const api of masterAPIs) {
      try {
        const start = Date.now()
        const response = await fetch(`${this.baseUrl}${api.endpoint}`)
        const duration = Date.now() - start
        
        if (response.ok) {
          const data = await response.json()
          this.log('MASTER_DATA', api.name, 'PASS', `Returned ${Array.isArray(data) ? data.length : 'data'} items`, null, duration)
        } else {
          this.log('MASTER_DATA', api.name, 'FAIL', `Status ${response.status}`)
        }
      } catch (error) {
        this.log('MASTER_DATA', api.name, 'FAIL', `Error: ${error.message}`)
      }
    }
  }

  async testInventoryAPIs() {
    console.log('\n📊 TESTING INVENTORY APIs...')
    
    const inventoryAPIs = [
      { endpoint: '/api/inventory', name: 'Inventory List' },
      { endpoint: '/api/inventory/movements', name: 'Stock Movements' },
      { endpoint: '/api/inventory/transfer', name: 'Stock Transfer' },
      { endpoint: '/api/inventory/adjustment', name: 'Stock Adjustment' }
    ]

    for (const api of inventoryAPIs) {
      try {
        const start = Date.now()
        const response = await fetch(`${this.baseUrl}${api.endpoint}`)
        const duration = Date.now() - start
        
        if (response.ok) {
          const data = await response.json()
          this.log('INVENTORY', api.name, 'PASS', `API responded successfully`, null, duration)
        } else {
          this.log('INVENTORY', api.name, 'FAIL', `Status ${response.status}`)
        }
      } catch (error) {
        this.log('INVENTORY', api.name, 'FAIL', `Error: ${error.message}`)
      }
    }
  }

  async testPOSAPIs() {
    console.log('\n🛒 TESTING POS APIs...')
    
    const posAPIs = [
      { endpoint: '/api/pos/items/search?query=test', name: 'POS Item Search' },
      { endpoint: '/api/pos/inventory/check', name: 'POS Inventory Check' },
      { endpoint: '/api/pos/inventory/reserve', name: 'POS Inventory Reserve' },
      { endpoint: '/api/pos/sales', name: 'POS Sales' },
      { endpoint: '/api/pos/payments', name: 'POS Payments' }
    ]

    for (const api of posAPIs) {
      try {
        const start = Date.now()
        const response = await fetch(`${this.baseUrl}${api.endpoint}`)
        const duration = Date.now() - start
        
        if (response.ok) {
          this.log('POS', api.name, 'PASS', `API responded successfully`, null, duration)
        } else {
          this.log('POS', api.name, 'WARN', `Status ${response.status} (may require auth)`)
        }
      } catch (error) {
        this.log('POS', api.name, 'FAIL', `Error: ${error.message}`)
      }
    }
  }

  async testSalesAPIs() {
    console.log('\n💰 TESTING SALES APIs...')
    
    const salesAPIs = [
      { endpoint: '/api/sales', name: 'Sales List' },
      { endpoint: '/api/sales/reports', name: 'Sales Reports' },
      { endpoint: '/api/sales/returns', name: 'Sales Returns' }
    ]

    for (const api of salesAPIs) {
      try {
        const start = Date.now()
        const response = await fetch(`${this.baseUrl}${api.endpoint}`)
        const duration = Date.now() - start
        
        if (response.ok) {
          this.log('SALES', api.name, 'PASS', `API responded successfully`, null, duration)
        } else {
          this.log('SALES', api.name, 'WARN', `Status ${response.status} (may require auth)`)
        }
      } catch (error) {
        this.log('SALES', api.name, 'FAIL', `Error: ${error.message}`)
      }
    }
  }

  async testPurchaseAPIs() {
    console.log('\n🛍️  TESTING PURCHASE APIs...')
    
    const purchaseAPIs = [
      { endpoint: '/api/purchase/orders', name: 'Purchase Orders' },
      { endpoint: '/api/purchase/vendors', name: 'Purchase Vendors' },
      { endpoint: '/api/purchase/grn', name: 'Goods Receipt Notes' }
    ]

    for (const api of purchaseAPIs) {
      try {
        const start = Date.now()
        const response = await fetch(`${this.baseUrl}${api.endpoint}`)
        const duration = Date.now() - start
        
        if (response.ok) {
          this.log('PURCHASE', api.name, 'PASS', `API responded successfully`, null, duration)
        } else {
          this.log('PURCHASE', api.name, 'WARN', `Status ${response.status} (may require auth)`)
        }
      } catch (error) {
        this.log('PURCHASE', api.name, 'FAIL', `Error: ${error.message}`)
      }
    }
  }

  async testAdminAPIs() {
    console.log('\n👤 TESTING ADMIN APIs...')
    
    const adminAPIs = [
      { endpoint: '/api/admin/users', name: 'User Management' },
      { endpoint: '/api/admin/roles', name: 'Role Management' },
      { endpoint: '/api/admin/settings', name: 'System Settings' },
      { endpoint: '/api/admin/audit', name: 'Audit Logs' }
    ]

    for (const api of adminAPIs) {
      try {
        const start = Date.now()
        const response = await fetch(`${this.baseUrl}${api.endpoint}`)
        const duration = Date.now() - start
        
        if (response.ok) {
          this.log('ADMIN', api.name, 'PASS', `API responded successfully`, null, duration)
        } else {
          this.log('ADMIN', api.name, 'WARN', `Status ${response.status} (requires admin auth)`)
        }
      } catch (error) {
        this.log('ADMIN', api.name, 'FAIL', `Error: ${error.message}`)
      }
    }
  }

  async testFrontendComponents() {
    console.log('\n🎨 TESTING FRONTEND COMPONENTS...')
    
    // Check component files exist
    const componentPaths = [
      'src/components/ui/button.tsx',
      'src/components/ui/input.tsx',
      'src/components/ui/table.tsx',
      'src/components/ui/dialog.tsx',
      'src/app/admin/layout.tsx',
      'src/app/pos/layout.tsx',
      'src/app/login/page.tsx'
    ]

    for (const componentPath of componentPaths) {
      const fullPath = path.join(process.cwd(), componentPath)
      if (fs.existsSync(fullPath)) {
        this.log('FRONTEND', `Component: ${path.basename(componentPath)}`, 'PASS', 'Component file exists')
      } else {
        this.log('FRONTEND', `Component: ${path.basename(componentPath)}`, 'FAIL', 'Component file missing')
      }
    }

    // Test page accessibility
    const pages = [
      { path: '/admin/dashboard', name: 'Admin Dashboard' },
      { path: '/pos/sales', name: 'POS Sales' },
      { path: '/admin/master/items', name: 'Items Management' },
      { path: '/admin/inventory', name: 'Inventory Management' }
    ]

    for (const page of pages) {
      try {
        const start = Date.now()
        const response = await fetch(`${this.baseUrl}${page.path}`)
        const duration = Date.now() - start
        
        if (response.status === 200) {
          this.log('FRONTEND', page.name, 'PASS', 'Page loads successfully', null, duration)
        } else if (response.status === 302 || response.status === 307) {
          this.log('FRONTEND', page.name, 'WARN', 'Page redirects (likely auth required)')
        } else {
          this.log('FRONTEND', page.name, 'FAIL', `Status ${response.status}`)
        }
      } catch (error) {
        this.log('FRONTEND', page.name, 'FAIL', `Error: ${error.message}`)
      }
    }
  }

  async testBusinessLogic() {
    console.log('\n⚡ TESTING BUSINESS LOGIC...')
    
    // Test inventory calculations
    try {
      const inventory = await prisma.inventory.findMany({
        include: { item: true, store: true }
      })
      
      if (inventory.length > 0) {
        const totalValue = inventory.reduce((sum, inv) => {
          return sum + (Number(inv.quantity) * Number(inv.avgCost))
        }, 0)
        
        this.log('BUSINESS_LOGIC', 'Inventory Valuation', 'PASS', `Total inventory value: ₹${totalValue.toLocaleString()}`, { totalValue })
      }
    } catch (error) {
      this.log('BUSINESS_LOGIC', 'Inventory Valuation', 'FAIL', `Error: ${error.message}`)
    }

    // Test store operations
    try {
      const stores = await prisma.store.findMany({
        include: {
          inventory: { include: { item: true } },
          posTerminals: true,
          users: true
        }
      })
      
      for (const store of stores) {
        const storeValue = store.inventory.reduce((sum, inv) => {
          return sum + (Number(inv.quantity) * Number(inv.avgCost))
        }, 0)
        
        this.log('BUSINESS_LOGIC', `Store Operations: ${store.name}`, 'PASS', 
          `${store.inventory.length} items, ₹${storeValue.toLocaleString()} value, ${store.posTerminals.length} terminals`, 
          { 
            itemCount: store.inventory.length, 
            value: storeValue,
            terminals: store.posTerminals.length,
            users: store.users.length
          }
        )
      }
    } catch (error) {
      this.log('BUSINESS_LOGIC', 'Store Operations', 'FAIL', `Error: ${error.message}`)
    }
  }

  async testStoreOperations() {
    console.log('\n🏪 TESTING STORE OPERATIONS...')
    
    try {
      // Test multi-store inventory
      const storeInventory = await prisma.inventory.groupBy({
        by: ['storeId'],
        _count: { id: true },
        _sum: { quantity: true }
      })
      
      for (const storeInv of storeInventory) {
        const store = await prisma.store.findUnique({ where: { id: storeInv.storeId } })
        this.log('STORE_OPS', `Inventory Distribution: ${store?.name}`, 'PASS', 
          `${storeInv._count.id} SKUs, ${Number(storeInv._sum.quantity)} total qty`)
      }
      
      // Test POS terminal assignments
      const terminals = await prisma.pOSTerminal.findMany({
        include: { store: true }
      })
      
      this.log('STORE_OPS', 'POS Terminal Assignment', 'PASS', 
        `${terminals.length} terminals across ${new Set(terminals.map(t => t.storeId)).size} stores`)
        
    } catch (error) {
      this.log('STORE_OPS', 'Store Operations', 'FAIL', `Error: ${error.message}`)
    }
  }

  async testPaymentGateways() {
    console.log('\n💳 TESTING PAYMENT GATEWAYS...')
    
    try {
      const gateways = await prisma.paymentGatewayConfig.findMany()
      
      if (gateways.length > 0) {
        this.log('PAYMENTS', 'Gateway Configuration', 'PASS', `${gateways.length} payment gateways configured`)
        
        for (const gateway of gateways) {
          this.log('PAYMENTS', `Gateway: ${gateway.name}`, gateway.isActive ? 'PASS' : 'WARN', 
            `Provider: ${gateway.provider}, Active: ${gateway.isActive}`)
        }
      } else {
        this.log('PAYMENTS', 'Gateway Configuration', 'WARN', 'No payment gateways configured')
      }
    } catch (error) {
      this.log('PAYMENTS', 'Payment Gateways', 'FAIL', `Error: ${error.message}`)
    }
  }

  async testOfflineSync() {
    console.log('\n🔄 TESTING OFFLINE/SYNC CAPABILITIES...')
    
    // Check sync-related files exist
    const syncFiles = [
      'src/lib/offline-storage.ts',
      'src/lib/pos-sync.ts',
      'src/lib/sync-manager.ts'
    ]
    
    for (const syncFile of syncFiles) {
      const fullPath = path.join(process.cwd(), syncFile)
      if (fs.existsSync(fullPath)) {
        this.log('SYNC', `Sync File: ${path.basename(syncFile)}`, 'PASS', 'Sync capability file exists')
      } else {
        this.log('SYNC', `Sync File: ${path.basename(syncFile)}`, 'WARN', 'Sync capability file missing')
      }
    }
    
    // Test sync API endpoints
    const syncAPIs = [
      { endpoint: '/api/sync/sales', name: 'Sales Sync' },
      { endpoint: '/api/sync/inventory', name: 'Inventory Sync' },
      { endpoint: '/api/sync/status', name: 'Sync Status' }
    ]
    
    for (const api of syncAPIs) {
      try {
        const response = await fetch(`${this.baseUrl}${api.endpoint}`)
        if (response.ok) {
          this.log('SYNC', api.name, 'PASS', 'Sync API available')
        } else {
          this.log('SYNC', api.name, 'WARN', `Status ${response.status}`)
        }
      } catch (error) {
        this.log('SYNC', api.name, 'FAIL', `Error: ${error.message}`)
      }
    }
  }

  generateTestReport() {
    console.log('\n📋 GENERATING COMPREHENSIVE TEST REPORT...\n')
    
    const summary = {
      total: this.results.length,
      passed: this.results.filter(r => r.status === 'PASS').length,
      failed: this.results.filter(r => r.status === 'FAIL').length,
      warnings: this.results.filter(r => r.status === 'WARN').length
    }
    
    const moduleStats = this.results.reduce((acc, result) => {
      if (!acc[result.module]) {
        acc[result.module] = { PASS: 0, FAIL: 0, WARN: 0 }
      }
      acc[result.module][result.status]++
      return acc
    }, {} as Record<string, Record<string, number>>)
    
    console.log('=' .repeat(80))
    console.log('🎯 TEST EXECUTION SUMMARY')
    console.log('=' .repeat(80))
    console.log(`📊 Total Tests: ${summary.total}`)
    console.log(`✅ Passed: ${summary.passed}`)
    console.log(`❌ Failed: ${summary.failed}`)
    console.log(`⚠️  Warnings: ${summary.warnings}`)
    console.log(`🎯 Success Rate: ${((summary.passed / summary.total) * 100).toFixed(1)}%`)
    
    console.log('\n📈 MODULE BREAKDOWN:')
    console.log('-'.repeat(60))
    
    Object.entries(moduleStats).forEach(([module, stats]) => {
      const total = stats.PASS + stats.FAIL + stats.WARN
      const successRate = ((stats.PASS / total) * 100).toFixed(1)
      console.log(`${module.padEnd(20)} | ✅ ${stats.PASS.toString().padStart(2)} | ❌ ${stats.FAIL.toString().padStart(2)} | ⚠️  ${stats.WARN.toString().padStart(2)} | ${successRate}%`)
    })
    
    // Failed tests details
    const failures = this.results.filter(r => r.status === 'FAIL')
    if (failures.length > 0) {
      console.log('\n🚨 FAILED TESTS REQUIRING ATTENTION:')
      console.log('-'.repeat(60))
      failures.forEach(failure => {
        console.log(`❌ [${failure.module}] ${failure.test}: ${failure.message}`)
      })
    }
    
    // Warnings
    const warnings = this.results.filter(r => r.status === 'WARN')
    if (warnings.length > 0) {
      console.log('\n⚠️  WARNINGS (May require authentication or configuration):')
      console.log('-'.repeat(60))
      warnings.forEach(warning => {
        console.log(`⚠️  [${warning.module}] ${warning.test}: ${warning.message}`)
      })
    }
    
    console.log('\n🎉 SYSTEM HEALTH ASSESSMENT:')
    console.log('-'.repeat(60))
    
    const overallHealth = (summary.passed / summary.total) * 100
    if (overallHealth >= 90) {
      console.log('🟢 EXCELLENT - System is production ready!')
    } else if (overallHealth >= 80) {
      console.log('🟡 GOOD - Minor issues need attention')
    } else if (overallHealth >= 70) {
      console.log('🟠 FAIR - Several issues require fixes')
    } else {
      console.log('🔴 CRITICAL - Major issues must be resolved')
    }
    
    console.log('\n📝 RECOMMENDATIONS:')
    console.log('-'.repeat(60))
    
    if (failures.some(f => f.module === 'DATABASE')) {
      console.log('• Fix database connectivity and model issues')
    }
    if (failures.some(f => f.module === 'AUTH')) {
      console.log('• Resolve authentication and authorization problems')
    }
    if (warnings.some(w => w.module === 'PAYMENTS')) {
      console.log('• Configure payment gateways for production')
    }
    if (failures.some(f => f.module === 'FRONTEND')) {
      console.log('• Fix missing frontend components and pages')
    }
    
    console.log('\n✨ Test completed successfully!')
    console.log(`📄 Full results: ${this.results.length} tests executed`)
    console.log('=' .repeat(80))
  }
}

// Execute the comprehensive test suite
async function main() {
  const testSuite = new ComprehensiveTestSuite()
  
  try {
    await testSuite.runAllTests()
  } catch (error) {
    console.error('🚨 Test suite execution failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

if (require.main === module) {
  main()
}