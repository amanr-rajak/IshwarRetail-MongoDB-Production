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

async function mapHsnToSkuFast() {
  try {
    console.log('📖 Reading CSV file...')
    
    const csvContent = fs.readFileSync('/home/kalki/Desktop/IshwarRetail/data.csv', 'utf-8')
    const results = parseCSV(csvContent)
    
    console.log(`✅ Processed ${results.length} CSV rows`)
    
    // Build HSN frequency map first
    const hsnFrequency = new Map<string, number>()
    for (const row of results) {
      const hsnCode = row.hsnCode.trim()
      if (hsnCode) {
        hsnFrequency.set(hsnCode, (hsnFrequency.get(hsnCode) || 0) + 1)
      }
    }
    
    console.log(`📊 Found ${hsnFrequency.size} unique HSN codes`)
    
    // Show top HSN codes by frequency
    console.log('\n📈 Top 10 HSN codes by frequency:')
    const sortedHsn = Array.from(hsnFrequency.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
    
    sortedHsn.forEach(([hsn, count]) => {
      console.log(`  ${hsn}: ${count} items`)
    })
    
    // Check existing items efficiently  
    console.log('\n🔍 Checking existing items in database...')
    const existingBarcodes = await prisma.item.findMany({
      select: { barcode: true, sku: true },
      where: { barcode: { not: null } }
    })
    
    console.log(`📦 Found ${existingBarcodes.length} items with barcodes in database`)
    
    const existingBarcodesMap = new Map<string, string>()
    existingBarcodes.forEach(item => {
      if (item.barcode) {
        existingBarcodesMap.set(item.barcode, item.sku)
      }
    })
    
    // Build mapping and updates
    const hsnSequences = new Map<string, number>()
    const updates: Array<{barcode: string, oldSku: string, newSku: string, hsnCode: string}> = []
    
    console.log('\n🔄 Building HSN-based SKU mappings...')
    
    for (const row of results) {
      const hsnCode = row.hsnCode.trim()
      const barcode = row.barcode.trim()
      
      if (hsnCode && barcode && existingBarcodesMap.has(barcode)) {
        // Get or initialize sequence for this HSN code
        const currentSequence = hsnSequences.get(hsnCode) || 0
        const nextSequence = currentSequence + 1
        hsnSequences.set(hsnCode, nextSequence)
        
        // Create unique SKU: HSN-{hsnCode} or HSN-{hsnCode}-{sequence}
        const uniqueSku = nextSequence === 1 
          ? `HSN-${hsnCode}` 
          : `HSN-${hsnCode}-${nextSequence.toString().padStart(3, '0')}`
        
        const oldSku = existingBarcodesMap.get(barcode) || 'Unknown'
        
        updates.push({
          barcode,
          oldSku,
          newSku: uniqueSku,
          hsnCode
        })
      }
    }
    
    console.log(`\n📋 Prepared ${updates.length} SKU updates`)
    
    // Show preview of updates
    console.log('\n👀 Update Preview (first 5):')
    updates.slice(0, 5).forEach((update, index) => {
      console.log(`  ${index + 1}. Barcode: ${update.barcode}`)
      console.log(`     Old SKU: ${update.oldSku}`)
      console.log(`     New SKU: ${update.newSku}`)
      console.log(`     HSN: ${update.hsnCode}`)
      console.log(`     ---`)
    })
    
    // Process updates in batches
    console.log('\n💾 Processing updates in batches...')
    const batchSize = 100
    let successCount = 0
    let errorCount = 0
    
    for (let i = 0; i < updates.length; i += batchSize) {
      const batch = updates.slice(i, i + batchSize)
      console.log(`   Processing batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(updates.length/batchSize)} (${batch.length} items)`)
      
      for (const update of batch) {
        try {
          await prisma.item.updateMany({
            where: { barcode: update.barcode },
            data: { sku: update.newSku }
          })
          successCount++
        } catch (error) {
          console.error(`   ❌ Error updating ${update.barcode}: ${error instanceof Error ? error.message : String(error)}`)
          errorCount++
        }
      }
    }
    
    console.log(`\n✅ Successfully updated ${successCount} items`)
    console.log(`❌ Failed to update ${errorCount} items`)
    
    // Create summary report
    const summary = {
      totalCsvRows: results.length,
      uniqueHsnCodes: hsnFrequency.size,
      existingItemsInDb: existingBarcodes.length,
      preparedUpdates: updates.length,
      successfulUpdates: successCount,
      failedUpdates: errorCount,
      topHsnCodes: sortedHsn,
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
    
  } catch (error) {
    console.error('❌ Error:', error)
    throw error
  }
}

// Run the mapping
mapHsnToSkuFast()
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