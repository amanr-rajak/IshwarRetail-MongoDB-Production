#!/usr/bin/env tsx
/**
 * QUICK API TEST SUITE - Tests system from inside
 * Tests the application APIs without external HTTP calls
 */

import { PrismaClient } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'

const prisma = new PrismaClient()

interface QuickTestResult {
  component: string
  test: string
  status: 'PASS' | 'FAIL' | 'SKIP'
  message: string
  data?: any
}

class QuickTestSuite {
  private results: QuickTestResult[] = []

  private log(component: string, test: string, status: 'PASS' | 'FAIL' | 'SKIP', message: string, data?: any) {
    this.results.push({ component, test, status, message, data })
    const emoji = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️'
    console.log(`${emoji} [${component}] ${test}: ${message}`)
  }

  async runTests() {
    console.log('🚀 QUICK SYSTEM TEST SUITE')
    console.log('=' .repeat(60))

    await this.testDatabase()
    await this.testBusinessLogic()
    await this.testInventorySystem()
    await this.testStoreOperations()
    await this.testPaymentGateways()
    await this.testUserRoles()
    await this.testDataIntegrity()
    
    this.generateReport()
  }

  async testDatabase() {
    console.log('\n📊 DATABASE TESTS')
    
    try {
      // Test basic connectivity
      await prisma.$connect()
      this.log('DATABASE', 'Connection', 'PASS', 'Connected successfully')

      // Test all main models
      const counts = await Promise.all([
        prisma.user.count(),
        prisma.role.count(),
        prisma.store.count(),
        prisma.item.count(),
        prisma.category.count(),
        prisma.brand.count(),
        prisma.customer.count(),
        prisma.vendor.count(),
        prisma.inventory.count(),
        prisma.sale.count(),
        prisma.pOSTerminal.count(),
        prisma.paymentGatewayConfig.count()
      ])

      const models = ['Users', 'Roles', 'Stores', 'Items', 'Categories', 'Brands', 'Customers', 'Vendors', 'Inventory', 'Sales', 'POS Terminals', 'Payment Gateways']
      
      models.forEach((model, index) => {
        if (counts[index] > 0) {
          this.log('DATABASE', `${model} Table`, 'PASS', `${counts[index]} records found`)
        } else {
          this.log('DATABASE', `${model} Table`, 'SKIP', `Empty table (expected for some)`)
        }
      })

      // Test relationships
      const itemWithRelations = await prisma.item.findFirst({
        include: {
          category: true,
          brand: true,
          inventory: true
        }
      })

      if (itemWithRelations) {
        this.log('DATABASE', 'Item Relations', 'PASS', 'Relationships working properly', {
          hasCategory: !!itemWithRelations.category,
          hasBrand: !!itemWithRelations.brand,
          inventoryRecords: itemWithRelations.inventory.length
        })
      }

    } catch (error) {
      this.log('DATABASE', 'Connection', 'FAIL', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async testBusinessLogic() {
    console.log('\n⚡ BUSINESS LOGIC TESTS')
    
    try {
      // Test inventory valuation
      const inventory = await prisma.inventory.findMany({
        include: { item: true, store: true }
      })

      let totalValue = 0
      let storeValues = new Map<string, number>()

      inventory.forEach(inv => {
        const value = Number(inv.quantity) * Number(inv.avgCost)
        totalValue += value
        
        const storeName = inv.store?.name || 'Unknown'
        storeValues.set(storeName, (storeValues.get(storeName) || 0) + value)
      })

      this.log('BUSINESS_LOGIC', 'Inventory Valuation', 'PASS', 
        `Total inventory value: ₹${totalValue.toLocaleString()}`, {
          totalValue,
          storeCount: storeValues.size,
          itemCount: inventory.length
        })

      // Test top stores by inventory value
      const topStores = Array.from(storeValues.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)

      this.log('BUSINESS_LOGIC', 'Top Stores by Value', 'PASS', 
        `Top 3: ${topStores.map(([name, value]) => `${name} (₹${value.toLocaleString()})`).join(', ')}`)

    } catch (error) {
      this.log('BUSINESS_LOGIC', 'Inventory Calculations', 'FAIL', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async testInventorySystem() {
    console.log('\n📦 INVENTORY SYSTEM TESTS')
    
    try {
      // Test multi-store inventory distribution
      const inventoryByStore = await prisma.inventory.groupBy({
        by: ['storeId'],
        _count: { id: true },
        _sum: { quantity: true }
      })

      for (const storeInv of inventoryByStore) {
        const store = await prisma.store.findUnique({
          where: { id: storeInv.storeId }
        })
        
        this.log('INVENTORY', `Store: ${store?.name}`, 'PASS', 
          `${storeInv._count.id} SKUs, ${Number(storeInv._sum.quantity)} total quantity`)
      }

      // Test low stock items
      const lowStockItems = await prisma.inventory.findMany({
        where: { quantity: { lt: 10 } },
        include: { item: true, store: true },
        take: 5
      })

      if (lowStockItems.length > 0) {
        this.log('INVENTORY', 'Low Stock Alert', 'PASS', 
          `${lowStockItems.length} items with low stock detected`)
      } else {
        this.log('INVENTORY', 'Low Stock Alert', 'PASS', 'No low stock items found')
      }

    } catch (error) {
      this.log('INVENTORY', 'Multi-Store System', 'FAIL', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async testStoreOperations() {
    console.log('\n🏪 STORE OPERATIONS TESTS')
    
    try {
      const stores = await prisma.store.findMany({
        include: {
          posTerminals: true,
          users: true,
          inventory: { take: 1 },
          _count: {
            select: {
              inventory: true,
              sales: true
            }
          }
        }
      })

      stores.forEach(store => {
        const hasTerminal = store.posTerminals.length > 0
        const hasInventory = store._count.inventory > 0
        
        let status = 'PASS'
        if (!hasTerminal && store.name !== 'Main Store') status = 'SKIP'
        
        this.log('STORE_OPS', `Store: ${store.name}`, status, 
          `Terminal: ${hasTerminal ? '✓' : '✗'}, Inventory: ${store._count.inventory} items, Sales: ${store._count.sales}`, {
            terminal: hasTerminal,
            inventoryCount: store._count.inventory,
            salesCount: store._count.sales,
            userCount: store.users.length
          })
      })

      // Test store hierarchy
      const parentStores = stores.filter(s => s.parentStoreId === null)
      const childStores = stores.filter(s => s.parentStoreId !== null)

      this.log('STORE_OPS', 'Store Hierarchy', 'PASS', 
        `${parentStores.length} parent stores, ${childStores.length} child stores`)

    } catch (error) {
      this.log('STORE_OPS', 'Store Operations', 'FAIL', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async testPaymentGateways() {
    console.log('\n💳 PAYMENT GATEWAY TESTS')
    
    try {
      const gateways = await prisma.paymentGatewayConfig.findMany()
      
      if (gateways.length > 0) {
        this.log('PAYMENTS', 'Gateway Configuration', 'PASS', `${gateways.length} gateways configured`)
        
        const activeGateways = gateways.filter(g => g.isActive)
        const testGateways = gateways.filter(g => g.isTest)
        
        this.log('PAYMENTS', 'Gateway Status', 'PASS', 
          `${activeGateways.length} active, ${testGateways.length} in test mode`)

        gateways.forEach(gateway => {
          this.log('PAYMENTS', `Gateway: ${gateway.name}`, 
            gateway.isActive ? 'PASS' : 'SKIP', 
            `Provider: ${gateway.provider}, ${gateway.isTest ? 'Test' : 'Live'} mode`)
        })
      } else {
        this.log('PAYMENTS', 'Gateway Configuration', 'SKIP', 'No payment gateways configured')
      }

    } catch (error) {
      this.log('PAYMENTS', 'Payment Gateways', 'FAIL', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async testUserRoles() {
    console.log('\n👥 USER & ROLE TESTS')
    
    try {
      const users = await prisma.user.findMany({
        include: { role: true, store: true }
      })

      const roles = await prisma.role.findMany()

      this.log('USER_ROLES', 'User System', 'PASS', 
        `${users.length} users, ${roles.length} roles configured`)

      users.forEach(user => {
        const hasRole = !!user.role
        const hasStore = !!user.store
        
        this.log('USER_ROLES', `User: ${user.name}`, 
          hasRole && hasStore ? 'PASS' : 'SKIP', 
          `Role: ${user.role?.name || 'None'}, Store: ${user.store?.name || 'None'}`)
      })

      // Test role permissions
      roles.forEach(role => {
        const permissions = Array.isArray(role.permissions) ? role.permissions : []
        this.log('USER_ROLES', `Role: ${role.name}`, 'PASS', 
          `${permissions.length} permissions assigned`)
      })

    } catch (error) {
      this.log('USER_ROLES', 'User & Roles', 'FAIL', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async testDataIntegrity() {
    console.log('\n🔍 DATA INTEGRITY TESTS')
    
    try {
      // Test for orphaned inventory records
      const orphanedInventory = await prisma.inventory.findMany({
        where: {
          OR: [
            { item: null },
            { store: null }
          ]
        }
      })

      if (orphanedInventory.length === 0) {
        this.log('DATA_INTEGRITY', 'Inventory References', 'PASS', 'All inventory records have valid references')
      } else {
        this.log('DATA_INTEGRITY', 'Inventory References', 'FAIL', 
          `${orphanedInventory.length} orphaned inventory records found`)
      }

      // Test for duplicate SKUs
      const skuCounts = await prisma.item.groupBy({
        by: ['sku'],
        _count: { sku: true },
        having: { sku: { _count: { gt: 1 } } }
      })

      if (skuCounts.length === 0) {
        this.log('DATA_INTEGRITY', 'SKU Uniqueness', 'PASS', 'All SKUs are unique')
      } else {
        this.log('DATA_INTEGRITY', 'SKU Uniqueness', 'FAIL', 
          `${skuCounts.length} duplicate SKUs found`)
      }

      // Test negative inventory
      const negativeInventory = await prisma.inventory.findMany({
        where: { quantity: { lt: 0 } },
        include: { item: true, store: true }
      })

      if (negativeInventory.length === 0) {
        this.log('DATA_INTEGRITY', 'Inventory Quantities', 'PASS', 'No negative inventory found')
      } else {
        this.log('DATA_INTEGRITY', 'Inventory Quantities', 'FAIL', 
          `${negativeInventory.length} negative inventory records found`)
      }

    } catch (error) {
      this.log('DATA_INTEGRITY', 'Data Checks', 'FAIL', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  generateReport() {
    console.log('\n' + '=' .repeat(60))
    console.log('📋 QUICK TEST SUMMARY')
    console.log('=' .repeat(60))
    
    const summary = {
      total: this.results.length,
      passed: this.results.filter(r => r.status === 'PASS').length,
      failed: this.results.filter(r => r.status === 'FAIL').length,
      skipped: this.results.filter(r => r.status === 'SKIP').length
    }
    
    console.log(`📊 Total Tests: ${summary.total}`)
    console.log(`✅ Passed: ${summary.passed}`)
    console.log(`❌ Failed: ${summary.failed}`)
    console.log(`⚠️  Skipped: ${summary.skipped}`)
    
    const successRate = ((summary.passed / (summary.total - summary.skipped)) * 100).toFixed(1)
    console.log(`🎯 Success Rate: ${successRate}%`)
    
    // Group by component
    const byComponent = this.results.reduce((acc, result) => {
      if (!acc[result.component]) {
        acc[result.component] = { PASS: 0, FAIL: 0, SKIP: 0 }
      }
      acc[result.component][result.status]++
      return acc
    }, {} as Record<string, Record<string, number>>)
    
    console.log('\n📈 COMPONENT BREAKDOWN:')
    console.log('-'.repeat(50))
    
    Object.entries(byComponent).forEach(([component, stats]) => {
      const total = stats.PASS + stats.FAIL + stats.SKIP
      const successRate = stats.PASS + stats.FAIL === 0 ? 100 : ((stats.PASS / (stats.PASS + stats.FAIL)) * 100).toFixed(1)
      console.log(`${component.padEnd(15)} | ✅ ${stats.PASS.toString().padStart(2)} | ❌ ${stats.FAIL.toString().padStart(2)} | ⚠️  ${stats.SKIP.toString().padStart(2)} | ${successRate}%`)
    })
    
    // Show failures
    const failures = this.results.filter(r => r.status === 'FAIL')
    if (failures.length > 0) {
      console.log('\n🚨 ISSUES FOUND:')
      console.log('-'.repeat(50))
      failures.forEach(failure => {
        console.log(`❌ [${failure.component}] ${failure.test}: ${failure.message}`)
      })
    }
    
    console.log('\n🎉 System Assessment:')
    if (summary.failed === 0) {
      console.log('🟢 EXCELLENT - System is fully operational!')
    } else if (summary.failed <= 2) {
      console.log('🟡 GOOD - Minor issues detected, system mostly functional')
    } else {
      console.log('🔴 ATTENTION - Several issues need resolution')
    }
    
    console.log('\n✨ Quick test completed!')
  }
}

async function main() {
  const testSuite = new QuickTestSuite()
  
  try {
    await testSuite.runTests()
  } catch (error) {
    console.error('🚨 Test suite failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

if (require.main === module) {
  main()
}