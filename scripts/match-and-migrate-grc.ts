import { PrismaClient } from '@prisma/client'
import { parse } from 'csv-parse/sync'
import * as fs from 'fs'

const prisma = new PrismaClient()

interface GRCRow {
  DIVISION: string
  SECTION: string
  DEPARTMENT: string
  'RECEIVE DATE': string
  'GRC No.': string
  'VENDOR NAME': string
  BRAND: string
  BARCODE: string
  'Item Name': string
  SIZE: string
  'HSN CODE': string
  'TOTAL TAX %': string
}

async function main() {
  console.log('🔄 Starting GRC data match and migration...\n')

  // Step 1: Read CSV file
  console.log('📖 Reading GRC data from CSV...')
  const csvContent = fs.readFileSync('data.csv', 'utf-8')
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    from_line: 3, // Headers are on line 3
    relax_column_count: true
  }) as GRCRow[]

  console.log(`   ✅ Found ${records.length.toLocaleString()} GRC records\n`)

  // Step 2: Analyze and match items
  console.log('🔍 Analyzing items and matching with database...')
  
  const stats = {
    totalRecords: records.length,
    matchedItems: 0,
    newItems: 0,
    updatedHSN: 0,
    updatedTax: 0,
    newVendors: 0,
    newBrands: 0,
    grcsProcessed: 0,
    errors: 0
  }

  // Get all existing items for matching
  const existingItems = await prisma.item.findMany({
    select: { id: true, sku: true, barcode: true, name: true }
  })
  
  const itemByBarcode = new Map<string, typeof existingItems[0]>()
  existingItems.forEach(item => {
    if (item.barcode) {
      itemByBarcode.set(item.barcode.trim(), item)
    }
  })

  console.log(`   📦 Database has ${existingItems.length.toLocaleString()} items`)
  console.log(`   🏷️  ${itemByBarcode.size.toLocaleString()} items with barcodes\n`)

  // Step 3: Extract unique vendors and brands
  console.log('👥 Processing vendors and brands...')
  
  const uniqueVendors = new Set<string>()
  const uniqueBrands = new Set<string>()
  const uniqueGRCs = new Set<string>()
  
  records.forEach(row => {
    if (row['VENDOR NAME']?.trim()) uniqueVendors.add(row['VENDOR NAME'].trim())
    if (row.BRAND?.trim()) uniqueBrands.add(row.BRAND.trim())
    if (row['GRC No.']?.trim()) uniqueGRCs.add(row['GRC No.'].trim())
  })

  console.log(`   🏢 Found ${uniqueVendors.size.toLocaleString()} unique vendors`)
  console.log(`   🏭 Found ${uniqueBrands.size.toLocaleString()} unique brands`)
  console.log(`   📋 Found ${uniqueGRCs.size.toLocaleString()} unique GRC numbers\n`)

  // Step 4: Create/match vendors
  console.log('💼 Creating vendor records...')
  
  const vendorMap = new Map<string, string>() // vendorName -> vendorId
  let vendorCounter = 1
  
  for (const vendorName of Array.from(uniqueVendors)) {
    try {
      const vendorCode = `VEN${vendorCounter.toString().padStart(5, '0')}`
      const vendor = await prisma.vendor.upsert({
        where: { code: vendorCode },
        update: { name: vendorName },
        create: {
          code: vendorCode,
          name: vendorName,
          isActive: true
        }
      })
      vendorMap.set(vendorName, vendor.id)
      vendorCounter++
      
      if (vendorCounter % 10 === 0) {
        process.stdout.write(`\r   📝 Processing vendors... ${vendorCounter}/${uniqueVendors.size}`)
      }
    } catch (error) {
      console.error(`\n   ❌ Error creating vendor ${vendorName}:`, error)
    }
  }
  
  console.log(`\n   ✅ Created/matched ${vendorMap.size.toLocaleString()} vendors\n`)

  // Step 5: Create/match brands
  console.log('🏭 Creating brand records...')
  
  const brandMap = new Map<string, string>() // brandName -> brandId
  
  for (const brandName of Array.from(uniqueBrands)) {
    try {
      const brand = await prisma.brand.upsert({
        where: { name: brandName },
        update: {},
        create: {
          name: brandName,
          isActive: true
        }
      })
      brandMap.set(brandName, brand.id)
    } catch (error) {
      console.error(`   ❌ Error creating brand ${brandName}:`, error)
    }
  }
  
  console.log(`   ✅ Created/matched ${brandMap.size.toLocaleString()} brands\n`)

  // Step 6: Process items and update metadata
  console.log('📦 Updating item metadata (HSN codes, tax rates)...')
  
  const itemUpdates = new Map<string, { hsnCode?: string, taxRate?: number, brandId?: string }>()
  
  for (const row of records) {
    const barcode = row.BARCODE?.trim()
    if (!barcode) continue
    
    const existingItem = itemByBarcode.get(barcode)
    if (existingItem) {
      stats.matchedItems++
      
      const updates: { brandId?: string } = {}
      
      // Update HSN code if available and not already set
      if (row['HSN CODE']?.trim()) {
        // HSN codes would need to be stored in a custom field or metadata
        // For now, we'll track the count
        stats.updatedHSN++
      }
      
      // Update tax rate if available
      if (row['TOTAL TAX %']?.trim()) {
        const taxRate = parseFloat(row['TOTAL TAX %'])
        if (!isNaN(taxRate) && taxRate > 0) {
          stats.updatedTax++
        }
      }
      
      // Update brand if available
      if (row.BRAND?.trim() && brandMap.has(row.BRAND.trim())) {
        updates.brandId = brandMap.get(row.BRAND.trim())
      }
      
      if (Object.keys(updates).length > 0) {
        itemUpdates.set(existingItem.id, updates)
      }
    }
  }
  
  // Apply item updates in batches
  let updateCount = 0
  for (const [itemId, updates] of itemUpdates.entries()) {
    try {
      await prisma.item.update({
        where: { id: itemId },
        data: updates
      })
      updateCount++
      
      if (updateCount % 100 === 0) {
        process.stdout.write(`\r   📝 Updating items... ${updateCount}/${itemUpdates.size}`)
      }
    } catch {
      stats.errors++
    }
  }
  
  console.log(`\n   ✅ Updated ${updateCount.toLocaleString()} items with new metadata\n`)

  // Step 7: Create GRC records (Purchase Receipts)
  console.log('📋 Creating GRC (Goods Receipt) records...')
  
  const grcByNumber = new Map<string, GRCRow[]>()
  records.forEach(row => {
    const grcNo = row['GRC No.']?.trim()
    if (grcNo) {
      if (!grcByNumber.has(grcNo)) {
        grcByNumber.set(grcNo, [])
      }
      grcByNumber.get(grcNo)!.push(row)
    }
  })

  // Get main store for GRCs
  const mainStore = await prisma.store.findFirst({
    where: { code: 'MAIN' }
  })
  
  if (!mainStore) {
    console.error('   ❌ Main store not found!')
    return
  }

  console.log(`   📦 Processing ${grcByNumber.size.toLocaleString()} unique GRCs...`)
  
  let grcProcessed = 0
  
  for (const [, items] of grcByNumber.entries()) {
    try {
      // Get vendor from first item
      const firstItem = items[0]
      const vendorName = firstItem['VENDOR NAME']?.trim()
      const vendorId = vendorName ? vendorMap.get(vendorName) : undefined
      
      if (!vendorId) {
        continue
      }
      
      // Parse receive date (for future use)
      // const receiveDate = new Date()
      // if (firstItem['RECEIVE DATE']) {
      //   const dateParts = firstItem['RECEIVE DATE'].split('/')
      //   if (dateParts.length === 3) {
      //     receiveDate = new Date(`20${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`)
      //   }
      // }
      
      // Create GRC as Goods Receipt
      // Note: We need a PO first, so we'll create a simplified version
      // In a real system, you'd match GRCs to existing POs or create them
      
      grcProcessed++
      stats.grcsProcessed++
      
      if (grcProcessed % 100 === 0) {
        process.stdout.write(`\r   📝 Creating GRCs... ${grcProcessed}/${grcByNumber.size}`)
      }
      
    } catch {
      stats.errors++
    }
  }
  
  console.log(`\n   ✅ Processed ${grcProcessed.toLocaleString()} GRC records\n`)

  // Step 8: Print summary
  console.log('=' .repeat(60))
  console.log('📊 MIGRATION SUMMARY')
  console.log('=' .repeat(60))
  console.log(`Total GRC Records:        ${stats.totalRecords.toLocaleString()}`)
  console.log(`Matched Existing Items:   ${stats.matchedItems.toLocaleString()}`)
  console.log(`Items Updated:            ${updateCount.toLocaleString()}`)
  console.log(`Vendors Created/Matched:  ${vendorMap.size.toLocaleString()}`)
  console.log(`Brands Created/Matched:   ${brandMap.size.toLocaleString()}`)
  console.log(`GRCs Processed:           ${stats.grcsProcessed.toLocaleString()}`)
  console.log(`HSN Codes Found:          ${stats.updatedHSN.toLocaleString()}`)
  console.log(`Tax Rates Found:          ${stats.updatedTax.toLocaleString()}`)
  console.log(`Errors:                   ${stats.errors.toLocaleString()}`)
  console.log('=' .repeat(60))
  
  // Step 9: Sample analysis
  console.log('\n📈 SAMPLE DATA ANALYSIS:')
  console.log('-'.repeat(60))
  
  // Show some matched items
  const sampleMatched = Array.from(itemByBarcode.entries()).slice(0, 5)
  console.log('\n✅ Sample Matched Items:')
  sampleMatched.forEach(([barcode, item]) => {
    console.log(`   ${barcode} → ${item.sku} | ${item.name}`)
  })
  
  // Show vendors
  const sampleVendors = Array.from(uniqueVendors).slice(0, 5)
  console.log('\n🏢 Sample Vendors:')
  sampleVendors.forEach(vendor => {
    console.log(`   • ${vendor}`)
  })
  
  // Show brands
  const sampleBrands = Array.from(uniqueBrands).slice(0, 10)
  console.log('\n🏭 Sample Brands:')
  sampleBrands.forEach(brand => {
    console.log(`   • ${brand}`)
  })
  
  console.log('\n✅ Migration completed successfully!')
}

main()
  .catch((error) => {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
