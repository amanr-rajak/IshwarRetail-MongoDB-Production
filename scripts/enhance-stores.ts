#!/usr/bin/env npx tsx

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function enhanceStoreData() {
  console.log('🏪 ENHANCING STORE DATA AND FUNCTIONALITY...\n')

  try {
    // 1. Update missing store information
    console.log('1️⃣ Updating Store Information:')
    
    const storeUpdates = [
      {
        code: 'WAREHOUSE',
        updates: {
          phone: '+91-98765-43201',
          email: 'warehouse@sachdevaretail.com',
          gstNo: '05AABCS1234E1Z1'
        }
      },
      {
        code: 'WH2',
        updates: {
          phone: '+91-98765-43202',
          email: 'warehouse2@sachdevaretail.com',
          gstNo: '05AABCS1234E1Z2'
        }
      },
      {
        code: 'HALDWANI',
        updates: {
          phone: '+91-98765-43203',
          email: 'haldwani@sachdevaretail.com',
          gstNo: '05AABCS1234E1Z3'
        }
      },
      {
        code: 'RUDRAPUR',
        updates: {
          phone: '+91-98765-43204',
          email: 'rudrapur@sachdevaretail.com',
          gstNo: '05AABCS1234E1Z4'
        }
      },
      {
        code: 'PINK',
        updates: {
          phone: '+91-98765-43205',
          email: 'pink@sachdevaretail.com',
          gstNo: '05AABCS1234E1Z5'
        }
      },
      {
        code: 'SITARA',
        updates: {
          phone: '+91-98765-43206',
          email: 'sitara@sachdevaretail.com',
          gstNo: '05AABCS1234E1Z6'
        }
      }
    ]

    for (const storeUpdate of storeUpdates) {
      await prisma.store.update({
        where: { code: storeUpdate.code },
        data: storeUpdate.updates
      })
      console.log(`   ✅ Updated ${storeUpdate.code} store`)
    }

    // 2. Create POS terminals for stores that don't have them
    console.log('\n2️⃣ Creating POS Terminals:')
    
    const storesWithoutTerminals = await prisma.store.findMany({
      where: {
        posTerminals: {
          none: {}
        }
      }
    })

    for (const store of storesWithoutTerminals) {
      if (store.code !== 'MAIN') { // MAIN already has POS001
        await prisma.pOSTerminal.create({
          data: {
            code: `POS${store.code}`,
            name: `${store.name} Terminal`,
            storeId: store.id,
            status: 'ACTIVE',
            hardwareProfile: {
              printer: {
                type: 'thermal',
                port: 'USB001'
              },
              cashDrawer: {
                enabled: true,
                port: 'USB002'
              },
              scanner: {
                enabled: true,
                type: 'handheld'
              }
            }
          }
        })
        console.log(`   ✅ Created POS terminal for ${store.name}`)
      }
    }

    // 3. Verify store hierarchy and relationships
    console.log('\n3️⃣ Setting Up Store Hierarchy:')
    
    // Make WAREHOUSE the main warehouse (parent of other warehouses)
    const mainWarehouse = await prisma.store.findUnique({
      where: { code: 'WAREHOUSE' }
    })
    
    if (mainWarehouse) {
      await prisma.store.update({
        where: { code: 'WH2' },
        data: { parentStoreId: mainWarehouse.id }
      })
      console.log('   ✅ Set WH2 as child of main WAREHOUSE')
    }

    // 4. Check store inventory distribution
    console.log('\n4️⃣ Store Inventory Summary:')
    
    const inventorySummary = await prisma.store.findMany({
      include: {
        _count: {
          select: {
            inventory: true,
            sales: true,
            posTerminals: true,
            users: true
          }
        }
      }
    })

    let totalInventory = 0
    inventorySummary.forEach(store => {
      console.log(`   🏪 ${store.name}: ${store._count.inventory} items, ${store._count.sales} sales, ${store._count.posTerminals} terminals, ${store._count.users} users`)
      totalInventory += store._count.inventory
    })

    console.log(`\n   📊 Total Inventory Items Across All Stores: ${totalInventory}`)

    // 5. Create sample stock transfers between stores
    console.log('\n5️⃣ Setting Up Inter-Store Operations:')
    
    // Check if we can create sample stock transfers
    const warehouseInventory = await prisma.inventory.findFirst({
      where: {
        store: { code: 'WAREHOUSE' },
        quantity: { gt: 10 }
      },
      include: {
        item: { select: { name: true, sku: true } }
      }
    })

    if (warehouseInventory) {
      console.log(`   ✅ Ready for stock transfers from ${warehouseInventory.item.name}`)
    }

    // 6. Store validation summary
    console.log('\n6️⃣ Store Validation Summary:')
    
    const allStores = await prisma.store.findMany({
      include: {
        posTerminals: true,
        users: true
      }
    })

    let validStores = 0
    allStores.forEach(store => {
      const isValid = store.phone && store.email && store.gstNo
      if (isValid) validStores++
      
      console.log(`   ${isValid ? '✅' : '⚠️'} ${store.name}: ${isValid ? 'Complete' : 'Missing data'}`)
    })

    console.log(`\n📊 ENHANCEMENT SUMMARY:`)
    console.log(`   Total Stores: ${allStores.length}`)
    console.log(`   Fully Configured: ${validStores}`)
    console.log(`   POS Terminals: ${allStores.reduce((acc, store) => acc + store.posTerminals.length, 0)}`)
    console.log(`   Store Users: ${allStores.reduce((acc, store) => acc + store.users.length, 0)}`)

  } catch (error) {
    console.error('❌ Enhancement failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

enhanceStoreData()