import { PrismaClient, Store } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'
import { parse } from 'csv-parse/sync'

const prisma = new PrismaClient()

interface CSVRow {
  [key: string]: string
}

interface StoreMapping {
  code: string
  name: string
  type: 'OWNED' | 'FRANCHISE' | 'CONSIGNMENT'
  csvColumn: string
}

const STORE_MAPPINGS: StoreMapping[] = [
  {
    code: 'WAREHOUSE',
    name: 'Main Warehouse',
    type: 'OWNED',
    csvColumn: 'WHAREHOUSE '
  },
  {
    code: 'WH2',
    name: 'Warehouse 2',
    type: 'OWNED',
    csvColumn: 'WH2'
  },
  {
    code: 'HALDWANI',
    name: 'Haldwani Store',
    type: 'OWNED',
    csvColumn: 'HALDWANI'
  },
  {
    code: 'RUDRAPUR',
    name: 'Rudrapur Store',
    type: 'OWNED',
    csvColumn: 'RUDRAPUR'
  },
  {
    code: 'PINK',
    name: 'Pink Store',
    type: 'OWNED',
    csvColumn: 'PINK'
  },
  {
    code: 'SITARA',
    name: 'Sitara Store',
    type: 'OWNED',
    csvColumn: 'SITARA'
  }
]

async function mapStores() {
  console.log('🏪 Starting store mapping process...\n')

  try {
    // Step 1: Create all store records
    console.log('📍 Creating store records...')
    const stores = new Map<string, Store>()
    
    for (const storeMapping of STORE_MAPPINGS) {
      const store = await prisma.store.upsert({
        where: { code: storeMapping.code },
        update: {
          name: storeMapping.name,
          type: storeMapping.type,
          status: 'ACTIVE'
        },
        create: {
          code: storeMapping.code,
          name: storeMapping.name,
          type: storeMapping.type,
          status: 'ACTIVE',
          address: {
            city: storeMapping.name.includes('Haldwani') ? 'Haldwani' : 
                  storeMapping.name.includes('Rudrapur') ? 'Rudrapur' : 
                  'Main Location',
            state: 'Uttarakhand',
            country: 'India'
          }
        }
      })
      stores.set(storeMapping.code, store)
      console.log(`  ✅ ${store.name} (${store.code})`)
    }

    console.log(`\n✅ Created ${stores.size} stores\n`)

    // Step 2: Clear existing inventory (it was aggregated, we'll redistribute)
    console.log('🗑️  Clearing old aggregated inventory...')
    await prisma.inventory.deleteMany({})
    console.log('  ✅ Old inventory cleared\n')

    // Step 3: Read CSV and create store-specific inventory
    console.log('📊 Reading CSV and creating store-specific inventory...\n')
    
    const csvPath = path.join(process.cwd(), 'STORE WISE DATA.csv')
    const csvContent = fs.readFileSync(csvPath, 'utf-8')
    
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      from_line: 4, // Skip header rows
      relax_column_count: true
    }) as CSVRow[]

    let processed = 0
    let created = 0
    let skipped = 0
    const BATCH_SIZE = 100

    for (let i = 0; i < records.length; i += BATCH_SIZE) {
      const batch = records.slice(i, i + BATCH_SIZE)
      
      console.log(`📦 Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(records.length / BATCH_SIZE)}...`)

      for (const row of batch) {
        try {
          const barcode = row['BARCODE'] || null
          const sku = barcode || `ITEM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

          // Find the item by SKU
          const item = await prisma.item.findUnique({
            where: { sku }
          })

          if (!item) {
            skipped++
            continue
          }

          // Create inventory for each store with quantity > 0
          for (const storeMapping of STORE_MAPPINGS) {
            const store = stores.get(storeMapping.code)
            if (!store) continue
            
            const quantityStr = row[storeMapping.csvColumn] || '0'
            const quantity = parseFloat(quantityStr)

            if (quantity > 0) {
              await prisma.inventory.upsert({
                where: {
                  storeId_itemId_batchNo: {
                    storeId: store.id,
                    itemId: item.id,
                    batchNo: ''
                  }
                },
                update: {
                  quantity,
                  avgCost: item.costPrice,
                  lastCost: item.costPrice
                },
                create: {
                  storeId: store.id,
                  itemId: item.id,
                  quantity,
                  reservedQty: 0,
                  avgCost: item.costPrice,
                  lastCost: item.costPrice
                }
              })
              created++
            }
          }

          processed++
        } catch (error) {
          console.error(`  ❌ Error processing row:`, error)
          skipped++
        }
      }

      console.log(`  ✅ Progress: ${processed} items processed, ${created} inventory records created`)
    }

    console.log('\n🎉 Store mapping complete!')
    console.log(`\n📊 Final Statistics:`)
    console.log(`  • Stores created: ${stores.size}`)
    console.log(`  • Items processed: ${processed}`)
    console.log(`  • Inventory records created: ${created}`)
    console.log(`  • Skipped: ${skipped}`)

    // Show inventory summary per store
    console.log('\n📈 Inventory Summary by Store:')
    for (const [code, store] of stores.entries()) {
      const count = await prisma.inventory.count({
        where: { storeId: store.id }
      })
      const totalQty = await prisma.inventory.aggregate({
        where: { storeId: store.id },
        _sum: { quantity: true }
      })
      console.log(`  • ${store.name} (${code}): ${count} items, ${totalQty._sum.quantity || 0} total units`)
    }

  } catch (error) {
    console.error('❌ Error during store mapping:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

mapStores()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
