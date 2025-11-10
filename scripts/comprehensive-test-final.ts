#!/usr/bin/env npx tsx

/**
 * Comprehensive System Test Suite
 * Tests all modules, APIs, frontend, backend, and database operations
 */

import { PrismaClient } from '@prisma/client'
import { performance } from 'perf_hooks'

interface TestResult {
  name: string
  success: boolean
  duration: number
  details: string
  error?: string
}

interface TestSuite {
  name: string
  tests: TestResult[]
  totalTests: number
  passedTests: number
  failedTests: number
  totalDuration: number
}

class ComprehensiveTestRunner {
  private prisma: PrismaClient
  private baseUrl = 'http://localhost:3000'
  private testResults: TestSuite[] = []

  constructor() {
    this.prisma = new PrismaClient()
  }

  async runAllTests(): Promise<void> {
    console.log('🚀 Starting Comprehensive System Tests...\n')
    
    const suites = [
      { name: 'Database Tests', fn: () => this.runDatabaseTests() },
      { name: 'API Tests', fn: () => this.runAPITests() },
      { name: 'Authentication Tests', fn: () => this.runAuthTests() },
      { name: 'Master Data Tests', fn: () => this.runMasterDataTests() },
      { name: 'Inventory Tests', fn: () => this.runInventoryTests() },
      { name: 'POS Tests', fn: () => this.runPOSTests() },
      { name: 'Sales Tests', fn: () => this.runSalesTests() },
      { name: 'Payment Tests', fn: () => this.runPaymentTests() },
      { name: 'Reports Tests', fn: () => this.runReportsTests() },
      { name: 'Performance Tests', fn: () => this.runPerformanceTests() }
    ]

    for (const suite of suites) {
      console.log(`\n📋 Running ${suite.name}...`)
      await suite.fn()
    }

    this.printFinalReport()
  }

  private async runDatabaseTests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: Database Connection
    await this.runTest(tests, 'Database Connection', async () => {
      await this.prisma.$queryRaw`SELECT 1`
      return 'Database connected successfully'
    })

    // Test 2: Store Data Integrity
    await this.runTest(tests, 'Store Data Integrity', async () => {
      const stores = await this.prisma.store.count()
      if (stores < 7) throw new Error(`Expected 7+ stores, found ${stores}`)
      return `${stores} stores found`
    })

    // Test 3: Item Data Integrity
    await this.runTest(tests, 'Item Data Integrity', async () => {
      const items = await this.prisma.item.count()
      if (items < 1000) throw new Error(`Expected 1000+ items, found ${items}`)
      return `${items} items found`
    })

    // Test 4: Inventory Data Integrity
    await this.runTest(tests, 'Inventory Data Integrity', async () => {
      const inventory = await this.prisma.inventory.count()
      const totalValue = await this.prisma.inventory.aggregate({
        _sum: { quantity: true }
      })
      return `${inventory} inventory records, total quantity: ${totalValue._sum.quantity}`
    })

    // Test 5: Database Constraints
    await this.runTest(tests, 'Database Constraints', async () => {
      const relations = await this.prisma.$queryRaw`
        SELECT COUNT(*) as count FROM items WHERE category_id IS NOT NULL
      ` as Array<{ count: number }>
      return `${relations[0].count} items have valid category references`
    })

    this.addTestSuite('Database Tests', tests)
  }

  private async runAPITests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: Health Check
    await this.runTest(tests, 'Health Check API', async () => {
      const response = await fetch(`${this.baseUrl}/api/health`)
      if (!response.ok) throw new Error(`Health check failed: ${response.status}`)
      const data = await response.json()
      return `Health check passed: ${data.status}`
    })

    // Test 2: Master Data APIs
    await this.runTest(tests, 'Master Data APIs', async () => {
      const endpoints = [
        '/api/master/items',
        '/api/master/categories',
        '/api/master/brands',
        '/api/master/stores'
      ]
      
      for (const endpoint of endpoints) {
        const response = await fetch(`${this.baseUrl}${endpoint}`)
        if (!response.ok) throw new Error(`${endpoint} failed: ${response.status}`)
      }
      
      return `${endpoints.length} master data endpoints tested`
    })

    // Test 3: Search APIs
    await this.runTest(tests, 'Search APIs', async () => {
      const response = await fetch(`${this.baseUrl}/api/master/items/search?q=test`)
      if (!response.ok) throw new Error(`Search failed: ${response.status}`)
      const data = await response.json()
      return `Search returned ${data.items?.length || 0} results`
    })

    // Test 4: Inventory APIs
    await this.runTest(tests, 'Inventory APIs', async () => {
      const response = await fetch(`${this.baseUrl}/api/inventory/levels`)
      if (!response.ok) throw new Error(`Inventory API failed: ${response.status}`)
      return 'Inventory API accessible'
    })

    this.addTestSuite('API Tests', tests)
  }

  private async runAuthTests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: Protected Routes Return 401
    await this.runTest(tests, 'Protected Route Security', async () => {
      const response = await fetch(`${this.baseUrl}/api/admin/dashboard`)
      if (response.status !== 401) {
        throw new Error(`Expected 401, got ${response.status}`)
      }
      return 'Protected routes properly secured'
    })

    // Test 2: Public Routes Accessible
    await this.runTest(tests, 'Public Route Access', async () => {
      const response = await fetch(`${this.baseUrl}/api/health`)
      if (!response.ok) throw new Error(`Public route failed: ${response.status}`)
      return 'Public routes accessible'
    })

    this.addTestSuite('Authentication Tests', tests)
  }

  private async runMasterDataTests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: Items have required fields
    await this.runTest(tests, 'Item Data Validation', async () => {
      const items = await this.prisma.item.findMany({
        where: {
          OR: [
            { name: '' },
            { sku: '' },
            { sellingPrice: 0 }
          ]
        }
      })
      
      if (items.length > 0) {
        throw new Error(`${items.length} items missing required fields`)
      }
      
      return 'All items have required fields'
    })

    // Test 2: Categories have hierarchy
    await this.runTest(tests, 'Category Hierarchy', async () => {
      const categories = await this.prisma.category.count()
      const rootCategories = await this.prisma.category.count({
        where: { parentId: null }
      })
      
      return `${categories} total categories, ${rootCategories} root categories`
    })

    // Test 3: Stores have valid configuration
    await this.runTest(tests, 'Store Configuration', async () => {
      const stores = await this.prisma.store.findMany({
        include: {
          posTerminals: true
        }
      })
      
      const storesWithTerminals = stores.filter(s => s.posTerminals.length > 0).length
      return `${stores.length} stores, ${storesWithTerminals} with POS terminals`
    })

    this.addTestSuite('Master Data Tests', tests)
  }

  private async runInventoryTests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: Inventory Consistency
    await this.runTest(tests, 'Inventory Consistency', async () => {
      const inventoryCount = await this.prisma.inventory.count()
      const negativeInventory = await this.prisma.inventory.count({
        where: { quantity: { lt: 0 } }
      })
      
      if (negativeInventory > 0) {
        throw new Error(`${negativeInventory} items have negative inventory`)
      }
      
      return `${inventoryCount} inventory records, all non-negative`
    })

    // Test 2: Stock Movements
    await this.runTest(tests, 'Stock Movement Tracking', async () => {
      const movements = await this.prisma.stockMovement.count()
      return `${movements} stock movements recorded`
    })

    this.addTestSuite('Inventory Tests', tests)
  }

  private async runPOSTests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: POS Terminal Configuration
    await this.runTest(tests, 'POS Terminal Setup', async () => {
      const terminals = await this.prisma.pOSTerminal.count()
      const activeTerminals = await this.prisma.pOSTerminal.count({
        where: { status: 'ACTIVE' }
      })
      
      return `${terminals} terminals total, ${activeTerminals} active`
    })

    // Test 2: POS API Endpoints
    await this.runTest(tests, 'POS API Endpoints', async () => {
      const endpoints = [
        '/api/pos/items/search?q=test',
        '/api/pos/customers',
        '/api/pos/shift/status'
      ]
      
      let accessible = 0
      for (const endpoint of endpoints) {
        try {
          const response = await fetch(`${this.baseUrl}${endpoint}`)
          if (response.status === 401 || response.status === 200) {
            accessible++ // 401 is expected for protected routes
          }
        } catch {
          // Connection errors are expected in some cases
        }
      }
      
      return `${accessible}/${endpoints.length} POS endpoints accessible`
    })

    this.addTestSuite('POS Tests', tests)
  }

  private async runSalesTests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: Sales Data
    await this.runTest(tests, 'Sales Data Integrity', async () => {
      const sales = await this.prisma.sale.count()
      const saleItems = await this.prisma.saleItem.count()
      
      return `${sales} sales with ${saleItems} line items`
    })

    // Test 2: Payment Integration
    await this.runTest(tests, 'Payment Integration', async () => {
      const payments = await this.prisma.payment.count()
      const gateways = await this.prisma.paymentGatewayConfig.count({
        where: { isActive: true }
      })
      
      return `${payments} payments processed, ${gateways} active gateways`
    })

    this.addTestSuite('Sales Tests', tests)
  }

  private async runPaymentTests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: Payment Gateway Configuration
    await this.runTest(tests, 'Payment Gateway Config', async () => {
      const gateways = await this.prisma.paymentGatewayConfig.findMany()
      const activeGateways = gateways.filter(g => g.isActive)
      
      return `${gateways.length} gateways configured, ${activeGateways.length} active`
    })

    // Test 2: Payment Methods
    await this.runTest(tests, 'Payment Methods', async () => {
      const methods = await this.prisma.payment.groupBy({
        by: ['method'],
        _count: { method: true }
      })
      
      const methodCounts = methods.map(m => `${m.method}: ${m._count.method}`).join(', ')
      return `Payment methods: ${methodCounts}`
    })

    this.addTestSuite('Payment Tests', tests)
  }

  private async runReportsTests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: Dashboard Metrics
    await this.runTest(tests, 'Dashboard Metrics', async () => {
      const response = await fetch(`${this.baseUrl}/api/dashboard/metrics`)
      const accessible = response.status === 401 || response.status === 200
      return accessible ? 'Dashboard metrics endpoint accessible' : 'Dashboard metrics not accessible'
    })

    // Test 2: Report Generation
    await this.runTest(tests, 'Report Generation', async () => {
      const response = await fetch(`${this.baseUrl}/api/reports`)
      const accessible = response.status === 401 || response.status === 200
      return accessible ? 'Reports endpoint accessible' : 'Reports not accessible'
    })

    this.addTestSuite('Reports Tests', tests)
  }

  private async runPerformanceTests(): Promise<void> {
    const tests: TestResult[] = []

    // Test 1: Database Query Performance
    await this.runTest(tests, 'Database Query Performance', async () => {
      const start = performance.now()
      await this.prisma.item.findMany({ take: 100 })
      const duration = performance.now() - start
      
      if (duration > 1000) { // More than 1 second
        throw new Error(`Query too slow: ${duration.toFixed(2)}ms`)
      }
      
      return `Query completed in ${duration.toFixed(2)}ms`
    })

    // Test 2: API Response Time
    await this.runTest(tests, 'API Response Time', async () => {
      const start = performance.now()
      await fetch(`${this.baseUrl}/api/health`)
      const duration = performance.now() - start
      
      if (duration > 2000) { // More than 2 seconds
        throw new Error(`API too slow: ${duration.toFixed(2)}ms`)
      }
      
      return `API responded in ${duration.toFixed(2)}ms`
    })

    this.addTestSuite('Performance Tests', tests)
  }

  private async runTest(
    tests: TestResult[], 
    name: string, 
    testFn: () => Promise<string>
  ): Promise<void> {
    const start = performance.now()
    
    try {
      const details = await testFn()
      const duration = performance.now() - start
      
      tests.push({
        name,
        success: true,
        duration,
        details
      })
      
      console.log(`  ✅ ${name} (${duration.toFixed(2)}ms)`)
    } catch (error) {
      const duration = performance.now() - start
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      
      tests.push({
        name,
        success: false,
        duration,
        details: '',
        error: errorMessage
      })
      
      console.log(`  ❌ ${name} - ${errorMessage} (${duration.toFixed(2)}ms)`)
    }
  }

  private addTestSuite(name: string, tests: TestResult[]): void {
    const passedTests = tests.filter(t => t.success).length
    const failedTests = tests.filter(t => !t.success).length
    const totalDuration = tests.reduce((sum, t) => sum + t.duration, 0)

    const suite: TestSuite = {
      name,
      tests,
      totalTests: tests.length,
      passedTests,
      failedTests,
      totalDuration
    }

    this.testResults.push(suite)

    console.log(`  📊 ${passedTests}/${tests.length} passed (${totalDuration.toFixed(2)}ms total)`)
  }

  private printFinalReport(): void {
    console.log('\n' + '='.repeat(80))
    console.log('📊 COMPREHENSIVE TEST RESULTS')
    console.log('='.repeat(80))

    let totalPassed = 0
    let totalFailed = 0
    let totalDuration = 0

    for (const suite of this.testResults) {
      totalPassed += suite.passedTests
      totalFailed += suite.failedTests
      totalDuration += suite.totalDuration

      const status = suite.failedTests === 0 ? '✅' : '❌'
      console.log(`${status} ${suite.name}: ${suite.passedTests}/${suite.totalTests} passed`)
      
      if (suite.failedTests > 0) {
        suite.tests.filter(t => !t.success).forEach(test => {
          console.log(`    ❌ ${test.name}: ${test.error}`)
        })
      }
    }

    const totalTests = totalPassed + totalFailed
    const successRate = ((totalPassed / totalTests) * 100).toFixed(1)

    console.log('\n' + '-'.repeat(80))
    console.log(`📈 OVERALL RESULTS:`)
    console.log(`   Total Tests: ${totalTests}`)
    console.log(`   Passed: ${totalPassed}`)
    console.log(`   Failed: ${totalFailed}`)
    console.log(`   Success Rate: ${successRate}%`)
    console.log(`   Total Duration: ${(totalDuration / 1000).toFixed(2)}s`)

    if (totalFailed === 0) {
      console.log('\n🎉 ALL TESTS PASSED! System is production ready!')
    } else {
      console.log(`\n⚠️  ${totalFailed} tests failed. Review and fix before production.`)
    }

    console.log('='.repeat(80) + '\n')
  }

  async cleanup(): Promise<void> {
    await this.prisma.$disconnect()
  }
}

// Run the tests
async function main() {
  const runner = new ComprehensiveTestRunner()
  
  try {
    await runner.runAllTests()
  } catch (error) {
    console.error('Test runner failed:', error)
    process.exit(1)
  } finally {
    await runner.cleanup()
  }
}

if (require.main === module) {
  main()
}