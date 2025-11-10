import { prisma } from '../src/lib/prisma'
import * as fs from 'fs'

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
  totalTax: string
}

interface UpdateStats {
  totalRows: number
  validRows: number
  updatedItems: number
  createdBrands: number
  itemsNotFound: number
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
    itemsNotFound: 0,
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

    // Read CSV file manually to handle the malformed structure
    const csvContent = fs.readFileSync('/home/kalki/Desktop/IshwarRetail/data.csv', 'utf-8')
    const lines = csvContent.split('\n')
    
    // Find the header line (should contain "DIVISION,SECTION,DEPARTMENT...")
    let headerIndex = -1
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('DIVISION,SECTION,DEPARTMENT')) {
        headerIndex = i
        break
      }
    }

    if (headerIndex === -1) {
      throw new Error('Could not find header row in CSV file')
    }

    console.log(`📍 Found header at line ${headerIndex + 1}`)
    
    // Parse data rows starting after header
    const dataLines = lines.slice(headerIndex + 1)
    
    for (let i = 0; i < dataLines.length; i++) {
      const line = dataLines[i].trim()
      if (!line) continue
      
      stats.totalRows++
      
      // Split CSV line (handling commas in quoted fields)
      const fields = parseCSVLine(line)
      
      if (fields.length < 12) {
        continue // Skip malformed rows
      }

      const row: CSVRow = {
        division: fields[0] || '',
        section: fields[1] || '',
        department: fields[2] || '',
        receiveDate: fields[3] || '',
        grcNo: fields[4] || '',
        vendorName: fields[5] || '',
        brand: fields[6] || '',
        barcode: fields[7] || '',
        itemName: fields[8] || '',
        size: fields[9] || '',
        hsnCode: fields[10] || '',
        totalTax: fields[11] || ''
      }

      // Validate required fields
      if (!row.barcode || !row.brand || !row.hsnCode || 
          row.barcode === 'BARCODE' || row.barcode.trim() === '') {
        continue
      }

      stats.validRows++

      try {
        const barcode = row.barcode.trim()
        const brandName = row.brand.trim()
        const hsnCode = row.hsnCode.trim()

        // Skip if already processed this barcode
        if (processedBarcodes.has(barcode)) {
          continue
        }
        processedBarcodes.add(barcode)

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
                description: `Brand imported from GRC data on ${new Date().toISOString().split('T')[0]}`,
                isActive: true
              }
            })
            brandId = newBrand.id
            brandCache.set(brandKey, brandId)
            stats.createdBrands++
            console.log(`✨ Created new brand: ${brandName}`)
          } catch (error) {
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
              stats.errorDetails.push(`Failed to create/find brand: ${brandName} - ${error}`)
              continue
            }
          }
        }

        // Find item by barcode and update
        const existingItem = await prisma.item.findUnique({
          where: { barcode: barcode },
          select: { 
            id: true, 
            brandId: true, 
            description: true,
            name: true,
            sku: true
          }
        })

        if (existingItem) {
          // Update item with HSN code and brand
          const updateData: { brandId?: string; description?: string } = {}
          
          // Update brand if different or null
          if (!existingItem.brandId || existingItem.brandId !== brandId) {
            updateData.brandId = brandId
          }
          
          // Add HSN code to description if not already present
          const currentDescription = existingItem.description || ''
          const hsnTag = `HSN:${hsnCode}`
          if (!currentDescription.includes(hsnTag)) {
            updateData.description = currentDescription + 
              (currentDescription ? ' | ' : '') + hsnTag
          }

          if (Object.keys(updateData).length > 0) {
            await prisma.item.update({
              where: { id: existingItem.id },
              data: updateData
            })
            stats.updatedItems++
            
            if (stats.updatedItems % 100 === 0) {
              console.log(`📈 Updated ${stats.updatedItems} items so far...`)
            }
          }
        } else {
          stats.itemsNotFound++
          // Log some examples for debugging
          if (stats.itemsNotFound <= 10) {
            console.log(`⚠️  Item not found for barcode: ${barcode} (${row.itemName})`)
          }
        }

      } catch (error) {
        stats.errors++
        stats.errorDetails.push(`Error processing barcode ${row.barcode}: ${error}`)
        
        if (stats.errors <= 10) {
          console.error(`❌ Error processing row ${i}:`, error)
        }
      }

      // Progress update every 1000 rows
      if (stats.validRows % 1000 === 0) {
        console.log(`📊 Progress: ${stats.validRows} valid rows processed`)
        console.log(`   Updated items: ${stats.updatedItems}, Created brands: ${stats.createdBrands}`)
      }
    }

  } catch (error) {
    console.error('💥 Fatal error during processing:', error)
    throw error
  }

  return stats
}

function parseCSVLine(line: string): string[] {
  const fields = []
  let current = ''
  let inQuotes = false
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    
    if (char === '"') {
      inQuotes = !inQuotes
    } else if (char === ',' && !inQuotes) {
      fields.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  
  fields.push(current.trim())
  return fields
}

async function generateMappingReport(stats: UpdateStats) {
  console.log('\n📊 === HSN & BRAND MAPPING REPORT ===')
  console.log(`📋 Total CSV rows processed: ${stats.totalRows.toLocaleString()}`)
  console.log(`✅ Valid data rows: ${stats.validRows.toLocaleString()}`)
  console.log(`🔄 Items updated: ${stats.updatedItems.toLocaleString()}`)
  console.log(`✨ New brands created: ${stats.createdBrands.toLocaleString()}`)
  console.log(`❓ Items not found in DB: ${stats.itemsNotFound.toLocaleString()}`)
  console.log(`❌ Errors encountered: ${stats.errors.toLocaleString()}`)
  
  if (stats.errorDetails.length > 0) {
    console.log('\n🚨 Error Details (first 10):')
    stats.errorDetails.slice(0, 10).forEach((error, index) => {
      console.log(`   ${index + 1}. ${error}`)
    })
  }

  // Get updated statistics
  const totalBrands = await prisma.brand.count()
  console.log(`📊 Total brands in database: ${totalBrands}`)

  const itemsWithHSN = await prisma.item.count({
    where: {
      description: {
        contains: 'HSN:'
      }
    }
  })
  console.log(`🏷️  Items with HSN codes: ${itemsWithHSN}`)

  // Sample of brands created
  if (stats.createdBrands > 0) {
    const recentBrands = await prisma.brand.findMany({
      where: {
        description: {
          contains: 'imported from GRC data'
        }
      },
      select: { name: true },
      take: 10,
      orderBy: { createdAt: 'desc' }
    })
    
    console.log('\n🏷️  Sample of newly created brands:')
    recentBrands.forEach((brand, index) => {
      console.log(`   ${index + 1}. ${brand.name}`)
    })
  }

  // Success rate calculation
  const successRate = stats.validRows > 0 
    ? ((stats.updatedItems / stats.validRows) * 100).toFixed(1)
    : '0'
  
  console.log(`\n✅ Success Rate: ${successRate}% of valid rows resulted in item updates`)
  console.log('✅ HSN and Brand mapping process completed!')
}

async function main() {
  try {
    console.log('🎯 HSN and Brand Mapping Tool')
    console.log('================================')
    console.log('📁 Processing: /home/kalki/Desktop/IshwarRetail/data.csv')
    console.log('🎯 Mapping: HSN codes and brands to existing items using barcode reference')
    console.log('')
    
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