#!/usr/bin/env tsx
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const stores = await prisma.store.findMany({
    select: { id: true, code: true, name: true, status: true }
  })
  
  console.log('Existing stores:')
  console.log(JSON.stringify(stores, null, 2))
  
  // Get inventory count per store
  console.log('\n=== Inventory Count Per Store ===')
  for (const store of stores) {
    const count = await prisma.inventory.count({
      where: { storeId: store.id }
    })
    const totalQty = await prisma.inventory.aggregate({
      where: { storeId: store.id },
      _sum: { quantity: true }
    })
    console.log(`${store.code} (${store.name}): ${count} items, Total Qty: ${totalQty._sum.quantity || 0}`)
  }
  
  // Sample inventory from each store
  console.log('\n=== Sample Inventory From Each Store ===')
  for (const store of stores) {
    const sample = await prisma.inventory.findFirst({
      where: { storeId: store.id, quantity: { gt: 0 } },
      include: {
        item: { select: { sku: true, name: true } }
      }
    })
    if (sample) {
      console.log(`\n${store.code}: ${sample.item.name} (${sample.item.sku}) - Qty: ${sample.quantity}`)
    } else {
      console.log(`\n${store.code}: No inventory found`)
    }
  }
  
  await prisma.$disconnect()
}

main()
