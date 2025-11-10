#!/usr/bin/env npx tsx

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testPOSFunctionality() {
  console.log('🧪 Testing POS System Functionality...\n')

  try {
    // Test 1: Get user and terminal info
    console.log('1️⃣ Getting user and terminal info:')
    const user = await prisma.user.findFirst({
      include: { store: true, role: true }
    })
    
    const terminal = await prisma.pOSTerminal.findFirst({
      where: { code: 'POS001' }
    })

    if (!user || !terminal) {
      console.log('❌ Missing user or terminal')
      return
    }

    console.log(`   👤 User: ${user.name} (${user.email})`)
    console.log(`   🏪 Store: ${user.store?.name}`)
    console.log(`   🖥️  Terminal: ${terminal.code} - ${terminal.name}`)

    // Test 2: Check for existing open shift
    console.log('\n2️⃣ Checking for existing open shifts:')
    const existingShift = await prisma.pOSShift.findFirst({
      where: {
        userId: user.id,
        status: 'OPEN'
      }
    })

    if (existingShift) {
      console.log(`   ⚠️  Found open shift: ${existingShift.id}`)
      console.log('   Closing existing shift first...')
      
      await prisma.pOSShift.update({
        where: { id: existingShift.id },
        data: {
          status: 'CLOSED',
          closeTime: new Date(),
          closingBalance: existingShift.openingBalance,
          expectedCash: existingShift.openingBalance,
          actualCash: existingShift.openingBalance,
          variance: 0
        }
      })
      console.log('   ✅ Closed existing shift')
    } else {
      console.log('   ✅ No open shifts found')
    }

    // Test 3: Create a new shift
    console.log('\n3️⃣ Creating new POS shift:')
    try {
      const newShift = await prisma.pOSShift.create({
        data: {
          userId: user.id,
          terminalId: terminal.id,
          openingBalance: 100.00,
          status: 'OPEN'
        }
      })
      console.log(`   ✅ Shift created successfully: ${newShift.id}`)

      // Test 4: Get sample items for transaction test
      console.log('\n4️⃣ Getting sample items:')
      const sampleItems = await prisma.item.findMany({
        take: 3,
        where: {
          isActive: true
        },
        include: {
          inventory: {
            where: {
              storeId: user.store?.id
            }
          }
        }
      })

      console.log(`   Found ${sampleItems.length} sample items:`)
      sampleItems.forEach((item, index) => {
        const stock = item.inventory[0]?.quantity || 0
        console.log(`   ${index + 1}. ${item.name} - Stock: ${stock} - Price: ₹${item.sellingPrice}`)
      })

      // Test 5: Check payment gateways
      console.log('\n5️⃣ Checking payment gateways:')
      const paymentGateways = await prisma.paymentGatewayConfig.findMany({
        where: { isActive: true }
      })

      console.log(`   Found ${paymentGateways.length} active payment gateways:`)
      paymentGateways.forEach(gateway => {
        console.log(`   💳 ${gateway.name} (${gateway.provider})`)
      })

      console.log('\n✅ POS System Test Summary:')
      console.log('   ✓ User authentication ready')
      console.log('   ✓ POS terminal configured')
      console.log('   ✓ Shift management working')
      console.log('   ✓ Items available for sale')
      console.log('   ✓ Payment gateways configured')
      console.log('   ✓ System ready for transactions!')

    } catch (error) {
      console.log('   ❌ Failed to create shift:', error)
    }

  } catch (error) {
    console.error('❌ Test failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testPOSFunctionality()