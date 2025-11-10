import { prisma } from '../src/lib/prisma'
import * as fs from 'fs'
import csv from 'csv-parser'

interface CSVRow {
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

interface UpdateStats {
  totalRows: number
  validRows: number
  updatedItems: number
  createdBrands: number
  errors: number
  errorDetails: string[]
}

async function mapHSNAndBrandsFromCSV() {
  console.log('🚀 Starting HSN and Brand mapping from CSV file...')
  
  const stats: UpdateStats = {
    totalRows: 0,
    validRows: 0,
    updatedItems: 0,
    createdBrands: 0,
    errors: 0,
    errorDetails: []
  }

  const brandCache = new Map<string, string>() // brandName -> brandId
  const processedBarcodes = new Set<string>()

  try {
    // First, get existing brands to populate cache
    const existingBrands = await prisma.brand.findMany({
      select: { id: true, name: true }
    })
    
    for (const brand of existingBrands) {
      brandCache.set(brand.name.toUpperCase(), brand.id)
    }
    
    console.log(`📋 Loaded ${existingBrands.length} existing brands into cache`)

    const csvData: CSVRow[] = []

    // Read and parse CSV file
    await new Promise<void>((resolve, reject) => {
      fs.createReadStream('/home/kalki/Desktop/IshwarRetail/data.csv')
        .pipe(csv())
        .on('data', (row: CSVRow) => {
          stats.totalRows++
          
          // Skip header rows and invalid data
          if (row.BARCODE && 
              row.BRAND && 
              row['HSN CODE'] && 
              row.BARCODE !== 'BARCODE' && 
              row.BARCODE.trim() !== '') {
            csvData.push(row)
            stats.validRows++
          }
        })
        .on('end', resolve)
        .on('error', reject)
    })

    console.log(`📊 Parsed CSV: ${stats.totalRows} total rows, ${stats.validRows} valid rows`)

    // Process data in batches
    const batchSize = 100
    const batches = []
    
    for (let i = 0; i < csvData.length; i += batchSize) {
      batches.push(csvData.slice(i, i + batchSize))
    }

    console.log(`📦 Processing ${batches.length} batches of ${batchSize} records each`)

    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex]
      console.log(`🔄 Processing batch ${batchIndex + 1}/${batches.length}`)

      for (const row of batch) {
        try {
          const barcode = row.BARCODE.trim()
          const brandName = row.BRAND.trim()
          const hsnCode = row['HSN CODE'].trim()

          // Skip if already processed this barcode
          if (processedBarcodes.has(barcode)) {
            continue
          }
          processedBarcodes.add(barcode)

          // Skip empty or invalid data
          if (!barcode || !brandName || !hsnCode) {
            continue
          }

          let brandId: string

          // Check if brand exists in cache
          const brandKey = brandName.toUpperCase()
          if (brandCache.has(brandKey)) {
            brandId = brandCache.get(brandKey)!
          } else {
            // Create new brand
            try {
              const newBrand = await prisma.brand.create({
                data: {
                  name: brandName,
                  description: `Brand imported from CSV data`,
                  isActive: true
                }
              })
              brandId = newBrand.id
              brandCache.set(brandKey, brandId)
              stats.createdBrands++
              console.log(`✨ Created new brand: ${brandName}`)
            } catch (brandError) {
              // Brand might already exist, try to find it
              const existingBrand = await prisma.brand.findFirst({
                where: { 
                  name: { equals: brandName, mode: 'insensitive' }
                }
              })
              
              if (existingBrand) {
                brandId = existingBrand.id
                brandCache.set(brandKey, brandId)
              } else {
                stats.errors++
                stats.errorDetails.push(`Failed to create/find brand: ${brandName}`)
                continue
              }
            }
          }

          // Find item by barcode and update
          const existingItem = await prisma.item.findUnique({
            where: { barcode: barcode }
          })

          if (existingItem) {
            // Update item with HSN code and brand
            const updateData: { brandId?: string; description?: string } = {}
            
            // Update brand if different
            if (existingItem.brandId !== brandId) {
              updateData.brandId = brandId
            }
            
            // Add HSN code to item (we'll store it in a JSON field or create HSN model)
            // For now, we'll add it to the item description or create a custom field
            const currentDescription = existingItem.description || ''
            if (!currentDescription.includes(`HSN: ${hsnCode}`)) {
              updateData.description = currentDescription + 
                (currentDescription ? ' | ' : '') + 
                `HSN: ${hsnCode}`
            }

            if (Object.keys(updateData).length > 0) {
              await prisma.item.update({
                where: { id: existingItem.id },
                data: updateData
              })
              stats.updatedItems++
            }
          } else {
            // Log items not found for reference
            console.log(`⚠️  Item not found for barcode: ${barcode} (${row['Item Name']})`)
          }

        } catch (error) {
          stats.errors++
          stats.errorDetails.push(`Error processing barcode ${row.BARCODE}: ${error}`)
          console.error(`❌ Error processing row:`, error)
        }
      }

      // Progress update every 10 batches
      if ((batchIndex + 1) % 10 === 0) {
        console.log(`📈 Progress: ${batchIndex + 1}/${batches.length} batches completed`)
        console.log(`   Updated items: ${stats.updatedItems}, Created brands: ${stats.createdBrands}`)
      }
    }

  } catch (error) {
    console.error('💥 Fatal error during processing:', error)
    throw error
  }

  return stats
}

async function createHSNModel() {
  console.log('🏗️  Creating HSN code tracking system...')
  
  // Since we can't modify the schema easily, we'll create a separate HSN table
  // This would require adding to the Prisma schema, but for now we'll store HSN in item description
  
  console.log('✅ HSN codes will be stored in item descriptions for now')
  console.log('💡 Consider adding HSN model to schema for better structure later')
}

async function generateMappingReport(stats: UpdateStats) {
  console.log('\n📊 === MAPPING REPORT ===')
  console.log(`📋 Total CSV rows processed: ${stats.totalRows.toLocaleString()}`)
  console.log(`✅ Valid data rows: ${stats.validRows.toLocaleString()}`)
  console.log(`🔄 Items updated: ${stats.updatedItems.toLocaleString()}`)
  console.log(`✨ New brands created: ${stats.createdBrands.toLocaleString()}`)
  console.log(`❌ Errors encountered: ${stats.errors.toLocaleString()}`)
  
  if (stats.errorDetails.length > 0) {
    console.log('\n🚨 Error Details (first 10):')
    stats.errorDetails.slice(0, 10).forEach((error, index) => {
      console.log(`   ${index + 1}. ${error}`)
    })
  }

  // Get updated brand count
  const totalBrands = await prisma.brand.count()
  console.log(`📊 Total brands in database: ${totalBrands}`)

  // Get items with HSN codes
  const itemsWithHSN = await prisma.item.count({
    where: {
      description: {
        contains: 'HSN:'
      }
    }
  })
  console.log(`🏷️  Items with HSN codes: ${itemsWithHSN}`)

  console.log('\n✅ Mapping process completed!')
}

async function main() {
  try {
    console.log('🎯 HSN and Brand Mapping Tool')
    console.log('================================')
    
    await createHSNModel()
    
    const stats = await mapHSNAndBrandsFromCSV()
    
    await generateMappingReport(stats)

  } catch (error) {
    console.error('💥 Mapping failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the mapping
main()