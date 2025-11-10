#!/usr/bin/env node

import fs from 'fs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

interface CSVRow {
  division: string
  section: string
  department: string
  receiveDate: string
  grcNo: string
  vendorName: string
  brand: string
  barcode: string
  itemName: string
  size: string
  hsnCode: string
  totalTaxPercent: string
}

function parseCSV(csvContent: string): CSVRow[] {
  const lines = csvContent.split('\n')
  const results: CSVRow[] = []
  
  // Find header line (contains DIVISION,SECTION,DEPARTMENT...)
  let headerLineIndex = -1
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('DIVISION,SECTION,DEPARTMENT')) {
      headerLineIndex = i
      break
    }
  }
  
  if (headerLineIndex === -1) {
    throw new Error('Header line not found')
  }
  
  // Process data lines
  for (let i = headerLineIndex + 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    
    const columns = line.split(',')
    if (columns.length < 12) continue
    
    const row: CSVRow = {
      division: columns[0] || '',
      section: columns[1] || '',
      department: columns[2] || '',
      receiveDate: columns[3] || '',
      grcNo: columns[4] || '',
      vendorName: columns[5] || '',
      brand: columns[6] || '',
      barcode: columns[7] || '',
      itemName: columns[8] || '',
      size: columns[9] || '',
      hsnCode: columns[10] || '',
      totalTaxPercent: columns[11] || ''
    }
    
    // Skip rows without essential data
    if (row.division && row.hsnCode && row.barcode) {
      results.push(row)
    }
  }
  
  return results
}

async function mapHsnToSku() {
  try {
    console.log('📖 Reading CSV file...')
    
    const csvContent = fs.readFileSync('/home/kalki/Desktop/IshwarRetail/data.csv', 'utf-8')
    const results = parseCSV(csvContent)
    
    console.log(`✅ Processed ${results.length} rows`)
    
    const hsnToSkuMap = new Map<string, string>()
    
    // Build HSN to SKU mapping with sequence numbers for uniqueness
    const hsnSequences = new Map<string, number>()
    
    for (const row of results) {
      const hsnCode = row.hsnCode.trim()
      const barcode = row.barcode.trim()
      
      if (hsnCode && barcode) {
        // Get or initialize sequence for this HSN code
        const currentSequence = hsnSequences.get(hsnCode) || 0
        const nextSequence = currentSequence + 1
        hsnSequences.set(hsnCode, nextSequence)
        
        // Create unique SKU: HSN-{hsnCode}-{sequence}
        const uniqueSku = nextSequence === 1 
          ? `HSN-${hsnCode}` 
          : `HSN-${hsnCode}-${nextSequence.toString().padStart(3, '0')}`
        
        hsnToSkuMap.set(barcode, uniqueSku) // Map by barcode for uniqueness
      }
    }
    
    console.log(`📊 Found ${hsnToSkuMap.size} unique HSN codes`)
    
    // Show sample mappings
    console.log('\n📋 Barcode to HSN-SKU Mappings (first 10):')
    let count = 0
    for (const [barcode, sku] of hsnToSkuMap) {
      if (count >= 10) break
      console.log(`  ${barcode} → ${sku}`)
      count++
    }
    
    // Check existing items in database
    console.log('\n🔍 Checking existing items in database...')
    const existingItems = await prisma.item.findMany({
      select: { sku: true, barcode: true }
    })
    
    console.log(`📦 Found ${existingItems.length} existing items`)
    
    // Create update mapping
    const updates = []
    for (const row of results) {
      const hsnCode = row.hsnCode.trim()
      const barcode = row.barcode.trim()
      
      if (hsnCode && barcode) {
        const newSku = hsnToSkuMap.get(barcode) // Use barcode as key
        if (newSku) {
          const existingItem = existingItems.find(item => item.barcode === barcode)
          updates.push({
            barcode,
            oldSku: existingItem?.sku,
            newSku,
            hsnCode,
            itemName: row.itemName
          })
        }
      }
    }
    
    console.log(`\n🔄 Prepared ${updates.length} updates`)
    
    // Show preview of updates
    console.log('\n📋 Update Preview (first 5):')
    updates.slice(0, 5).forEach(update => {
      console.log(`  Barcode: ${update.barcode}`)
      console.log(`  Old SKU: ${update.oldSku || 'Not found'}`)
      console.log(`  New SKU: ${update.newSku}`)
      console.log(`  HSN: ${update.hsnCode}`)
      console.log(`  Item: ${update.itemName}`)
      console.log(`  ---`)
    })
    
    // Execute updates
    console.log('\n💾 Executing database updates...')
    let updatedCount = 0
    let notFoundCount = 0
    
    for (const update of updates) {
      try {
        const result = await prisma.item.updateMany({
          where: { barcode: update.barcode },
          data: { sku: update.newSku }
        })
        
        if (result.count > 0) {
          updatedCount += result.count
        } else {
          notFoundCount++
        }
      } catch (error) {
        console.error(`❌ Error updating ${update.barcode}:`, error)
      }
    }
    
    console.log(`\n✅ Successfully updated ${updatedCount} items`)
    console.log(`⚠️  ${notFoundCount} items not found in database`)
    
    // Create summary report
    const summary = {
      totalCsvRows: results.length,
      uniqueHsnCodes: hsnToSkuMap.size,
      preparedUpdates: updates.length,
      successfulUpdates: updatedCount,
      notFound: notFoundCount,
      timestamp: new Date().toISOString()
    }
    
    // Ensure tmp directory exists
    if (!fs.existsSync('/home/kalki/Desktop/IshwarRetail/tmp')) {
      fs.mkdirSync('/home/kalki/Desktop/IshwarRetail/tmp', { recursive: true })
    }
    
    fs.writeFileSync(
      '/home/kalki/Desktop/IshwarRetail/tmp/hsn-mapping-report.json',
      JSON.stringify(summary, null, 2)
    )
    
    console.log('\n📊 Summary Report saved to tmp/hsn-mapping-report.json')
    console.log(JSON.stringify(summary, null, 2))
    
  } catch (error) {
    console.error('❌ Error:', error)
    throw error
  }
}

// Run the mapping
mapHsnToSku()
  .then(() => {
    console.log('\n🎉 HSN to SKU mapping completed successfully!')
  })
  .catch((error) => {
    console.error('❌ Error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })