import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'
import { parse } from 'csv-parse/sync'

const prisma = new PrismaClient()

interface CSVRow {
  [key: string]: string
}

async function migrateData() {
  console.log('🚀 Starting CSV data migration...')

  try {
    // Read CSV file
    const csvPath = path.join(process.cwd(), 'STORE WISE DATA.csv')
    const fileContent = fs.readFileSync(csvPath, 'utf-8')
    
    // Parse CSV - skip first 3 header rows
    const records: CSVRow[] = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      from_line: 4 // Start from line 4 (skip report headers)
    })

    console.log(`📊 Found ${records.length} records in CSV`)

    // Get or create default store
    let store = await prisma.store.findFirst({
      where: { code: 'MAIN' }
    })

    if (!store) {
      store = await prisma.store.create({
        data: {
          code: 'MAIN',
          name: 'Main Store',
          type: 'OWNED',
          status: 'ACTIVE',
          address: {
            line1: '123 Main Street',
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400001',
            country: 'India'
          }
        }
      })
      console.log('✅ Created default store')
    }

    // Get or create default category
    let category = await prisma.category.findFirst({
      where: { slug: 'general' }
    })

    if (!category) {
      category = await prisma.category.create({
        data: {
          name: 'General',
          slug: 'general',
          description: 'General products',
          isActive: true
        }
      })
      console.log('✅ Created default category')
    }

    // Get or create default tax
    let tax = await prisma.tax.findFirst({
      where: { name: 'GST 18%' }
    })

    if (!tax) {
      tax = await prisma.tax.create({
        data: {
          name: 'GST 18%',
          rate: 18.00,
          type: 'GST',
          description: 'Goods and Services Tax 18%',
          isActive: true
        }
      })
      console.log('✅ Created default tax')
    }

    // Process records in batches
    const batchSize = 100
    let imported = 0
    let skipped = 0
    let errors = 0

    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize)
      
      console.log(`\n📦 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(records.length / batchSize)}...`)

      for (const row of batch) {
        try {
          // Extract data from CSV based on actual column names
          const barcode = row['BARCODE'] || null
          const name = row['Item Name CHECK DUPLICATE'] || row['Item Name'] || 'Unnamed Item'
          const sku = barcode || `ITEM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
          const mrp = parseFloat(row['MRP/RSP'] || '0')
          const sellingPrice = mrp
          const costPrice = mrp * 0.7 // Assume 30% margin
          
          // Stock quantities from different stores
          const warehouse = parseFloat(row['WHAREHOUSE '] || row['WHAREHOUSE'] || '0')
          const wh2 = parseFloat(row['WH2'] || '0')
          const haldwani = parseFloat(row['HALDWANI'] || '0')
          const rudrapur = parseFloat(row['RUDRAPUR'] || '0')
          const pink = parseFloat(row['PINK'] || '0')
          const sitara = parseFloat(row['SITARA'] || '0')
          
          const quantity = warehouse + wh2 + haldwani + rudrapur + pink + sitara

          // Category and brand info
          const categoryName = row['Department'] || row['Section'] || row['Division'] || 'General'
          const brandName = row['Company Name'] || null

          // Skip if invalid data
          if (!name || name.trim() === '') {
            skipped++
            continue
          }

          // Look up or create category
          let category = await prisma.category.findFirst({
            where: { name: categoryName }
          })
          
          if (!category) {
            category = await prisma.category.create({
              data: {
                name: categoryName,
                slug: categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                isActive: true
              }
            })
          }
          
          // Look up or create brand (if provided)
          let brand = null
          if (brandName) {
            brand = await prisma.brand.findFirst({
              where: { name: brandName }
            })
            
            if (!brand) {
              brand = await prisma.brand.create({
                data: {
                  name: brandName,
                  isActive: true
                }
              })
            }
          }

          // Check if item already exists
          const existingItem = await prisma.item.findUnique({
            where: { sku }
          })

          let item
          if (existingItem) {
            // Update existing item
            item = await prisma.item.update({
              where: { sku },
              data: {
                name,
                mrp,
                sellingPrice,
                costPrice,
                barcode,
                categoryId: category.id,
                brandId: brand?.id || null,
                taxId: tax.id,
                isActive: true,
                trackStock: true
              }
            })
          } else {
            // Create new item
            item = await prisma.item.create({
              data: {
                sku,
                name,
                mrp,
                sellingPrice,
                costPrice,
                barcode,
                categoryId: category.id,
                brandId: brand?.id || null,
                taxId: tax.id,
                isActive: true,
                trackStock: true
              }
            })
          }

          // Create or update inventory
          const existingInventory = await prisma.inventory.findFirst({
            where: {
              storeId: store.id,
              itemId: item.id
            }
          })

          if (existingInventory) {
            await prisma.inventory.update({
              where: { id: existingInventory.id },
              data: {
                quantity,
                avgCost: costPrice,
                lastCost: costPrice
              }
            })
          } else {
            await prisma.inventory.create({
              data: {
                storeId: store.id,
                itemId: item.id,
                quantity,
                reservedQty: 0,
                avgCost: costPrice,
                lastCost: costPrice
              }
            })
          }

          imported++
        } catch (error) {
          errors++
          console.error(`❌ Error processing row ${i + batch.indexOf(row) + 1}:`, error)
        }
      }

      // Progress update
      console.log(`✅ Batch complete. Progress: ${imported} imported, ${skipped} skipped, ${errors} errors`)
    }

    console.log('\n🎉 Migration complete!')
    console.log(`✅ Imported: ${imported}`)
    console.log(`⏭️  Skipped: ${skipped}`)
    console.log(`❌ Errors: ${errors}`)

  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Run migration
migrateData()
