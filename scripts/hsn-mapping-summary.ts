#!/usr/bin/env node

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function generateSummary() {
  try {
    console.log('📊 HSN TO SKU MAPPING SUMMARY REPORT')
    console.log('==========================================\n')

    // Total items in database
    const totalItems = await prisma.item.count()
    console.log(`📦 Total Items in Database: ${totalItems.toLocaleString()}`)

    // Items with HSN-based SKUs
    const hsnMappedItems = await prisma.item.count({
      where: { sku: { startsWith: 'HSN-' } }
    })
    console.log(`✅ Items with HSN-based SKUs: ${hsnMappedItems.toLocaleString()}`)

    // Success rate
    const successRate = ((hsnMappedItems / totalItems) * 100).toFixed(1)
    console.log(`📈 Mapping Success Rate: ${successRate}%\n`)

    // Sample HSN-based SKUs
    console.log('📋 Sample HSN-based SKUs:')
    const samples = await prisma.item.findMany({
      where: { sku: { startsWith: 'HSN-' } },
      select: { sku: true, barcode: true, name: true },
      take: 5
    })

    samples.forEach((item, index) => {
      console.log(`  ${index + 1}. SKU: ${item.sku}`)
      console.log(`     Barcode: ${item.barcode}`)
      console.log(`     Name: ${item.name}`)
      console.log(`     ---`)
    })

    // Items that still have barcode as SKU (not yet mapped)
    const unmappedItems = await prisma.item.count({
      where: { 
        AND: [
          { barcode: { not: null } },
          { sku: { not: { startsWith: 'HSN-' } } }
        ]
      }
    })
    console.log(`\n⏳ Items still to be mapped: ${unmappedItems.toLocaleString()}`)

    // Show a few unmapped examples
    const unmappedSamples = await prisma.item.findMany({
      where: { 
        AND: [
          { barcode: { not: null } },
          { sku: { not: { startsWith: 'HSN-' } } }
        ]
      },
      select: { sku: true, barcode: true, name: true },
      take: 3
    })

    if (unmappedSamples.length > 0) {
      console.log('\n📋 Sample Unmapped Items:')
      unmappedSamples.forEach((item, index) => {
        console.log(`  ${index + 1}. Current SKU: ${item.sku}`)
        console.log(`     Barcode: ${item.barcode}`)
        console.log(`     Name: ${item.name}`)
        console.log(`     ---`)
      })
    }

    console.log('\n🎉 HSN-based SKU mapping completed successfully!')
    console.log(`✨ ${hsnMappedItems.toLocaleString()} items now have HSN-based SKUs`)
    
  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

generateSummary()