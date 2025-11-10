#!/usr/bin/env npx tsx

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkMissingModules() {
  console.log('🔍 Checking Missing Modules and Issues...\n')

  try {
    // 1. Check POS Terminals
    console.log('1️⃣ Checking POS Terminals:')
    const posTerminals = await prisma.pOSTerminal.findMany()
    console.log(`   Found ${posTerminals.length} POS terminals`)
    
    if (posTerminals.length === 0) {
      console.log('   ❌ NO POS TERMINALS FOUND - This is causing the foreign key error!')
    } else {
      posTerminals.forEach(terminal => {
        console.log(`   ✅ Terminal: ${terminal.code} - ${terminal.name} (${terminal.status})`)
      })
    }

    // 2. Check Users
    console.log('\n2️⃣ Checking Users:')
    const users = await prisma.user.findMany({
      include: {
        role: true,
        store: true
      }
    })
    console.log(`   Found ${users.length} users`)
    users.forEach(user => {
      console.log(`   👤 ${user.name} (${user.email}) - Role: ${user.role?.name || 'No Role'} - Store: ${user.store?.name || 'No Store'}`)
    })

    // 3. Check Payment Gateways
    console.log('\n3️⃣ Checking Payment Gateways:')
    const paymentGateways = await prisma.paymentGatewayConfig.findMany()
    console.log(`   Found ${paymentGateways.length} payment gateways`)
    paymentGateways.forEach(gateway => {
      console.log(`   💳 ${gateway.name} (${gateway.provider}) - Active: ${gateway.isActive}`)
    })

    // 4. Check Stores
    console.log('\n4️⃣ Checking Stores:')
    const stores = await prisma.store.findMany()
    console.log(`   Found ${stores.length} stores`)
    stores.forEach(store => {
      console.log(`   🏪 ${store.code} - ${store.name} (${store.status})`)
    })

    // 5. Check Recent Errors from API
    console.log('\n5️⃣ Checking for Common Issues:')
    
    // Check if there are any open shifts
    const openShifts = await prisma.pOSShift.findMany({
      where: { status: 'OPEN' }
    })
    console.log(`   Open POS Shifts: ${openShifts.length}`)

    // Check database integrity
    console.log('\n6️⃣ Database Integrity Check:')
    const itemCount = await prisma.item.count()
    const categoryCount = await prisma.category.count()
    const customerCount = await prisma.customer.count()
    const vendorCount = await prisma.vendor.count()
    
    console.log(`   Items: ${itemCount}`)
    console.log(`   Categories: ${categoryCount}`)
    console.log(`   Customers: ${customerCount}`)
    console.log(`   Vendors: ${vendorCount}`)

  } catch (error) {
    console.error('❌ Error checking modules:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkMissingModules()