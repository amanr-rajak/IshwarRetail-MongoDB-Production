import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

interface VendorCSVRow {
  GST: string
  NAME: string
  TYPE: string
  'STATE NAME': string
  ADDRESS: string
  STATE: string
  'LEDGER TYPE': string
  indexkey: string
  verify: string
  tempfield: string
  [key: string]: string
}

function parseCSV(content: string): VendorCSVRow[] {
  const lines = content.split('\n')
  const headers = lines[0].split(',')
  
  const records: VendorCSVRow[] = []
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    
    const values = line.split(',')
    const record = {} as VendorCSVRow
    
    headers.forEach((header, index) => {
      (record as Record<string, string>)[header] = values[index] || ''
    })
    
    records.push(record)
  }
  
  return records
}

function parseAddress(addressStr: string, stateName: string, state: string) {
  if (!addressStr || addressStr.trim() === '') {
    return {
      line1: '',
      line2: '',
      city: '',
      state: stateName || state || '',
      pincode: '',
      country: 'India'
    }
  }

  // Split address by comma
  const parts = addressStr.split(',').map(p => p.trim())
  
  let line1 = ''
  let line2 = ''
  let city = ''
  let pincode = ''
  let addressState = stateName || state || ''

  if (parts.length >= 1) line1 = parts[0]
  if (parts.length >= 2) line2 = parts[1]
  
  // Try to extract city and state from last parts
  if (parts.length >= 3) {
    // Last part might be state (UP, Delhi, etc)
    const lastPart = parts[parts.length - 1]
    if (lastPart.length <= 3) {
      addressState = lastPart
    }
    
    // Second to last might be city
    if (parts.length >= 4) {
      city = parts[parts.length - 2]
    } else if (parts.length === 3) {
      city = parts[2]
    }
  }

  // Extract pincode (6 digits)
  const pincodeMatch = addressStr.match(/\b\d{6}\b/)
  if (pincodeMatch) {
    pincode = pincodeMatch[0]
  }

  return {
    line1,
    line2,
    city,
    state: addressState,
    pincode,
    country: 'India'
  }
}

function generateVendorCode(name: string, index: number): string {
  // Generate vendor code from name (first 3-4 letters) + index
  const cleanName = name.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  const prefix = cleanName.substring(0, 4).padEnd(4, 'X')
  return `VND${prefix}${String(index).padStart(4, '0')}`
}

async function migrateVendors() {
  console.log('🚀 Starting vendor migration...')
  
  try {
    // Read CSV file
    const csvPath = path.join(process.cwd(), 'PARTYGSTMASTER_7BL084XTQ.csv')
    const csvContent = fs.readFileSync(csvPath, 'utf-8')
    
    const vendors = parseCSV(csvContent)
    console.log(`📊 Found ${vendors.length} vendors in CSV`)
    
    let created = 0
    let skipped = 0
    let errors = 0
    
    for (let i = 0; i < vendors.length; i++) {
      const vendor = vendors[i]
      
      // Skip if no name
      if (!vendor.NAME || vendor.NAME.trim() === '') {
        skipped++
        continue
      }
      
      try {
        // Check if vendor already exists by GST or name
        const existing = await prisma.vendor.findFirst({
          where: {
            OR: [
              { gstNo: vendor.GST },
              { name: vendor.NAME.trim() }
            ]
          }
        })
        
        if (existing) {
          console.log(`⚠️  Vendor already exists: ${vendor.NAME}`)
          skipped++
          continue
        }
        
        // Generate unique vendor code
        const code = generateVendorCode(vendor.NAME, i + 1)
        
        // Parse and break down address
        const parsedAddress = parseAddress(vendor.ADDRESS, vendor['STATE NAME'], vendor.STATE)
        
        // Prepare address JSON with all available data
        const addressObj = {
          ...parsedAddress,
          // Additional CSV fields
          type: vendor.TYPE || '',
          ledgerType: vendor['LEDGER TYPE'] || '',
          indexkey: vendor.indexkey || '',
          verify: vendor.verify || '',
          tempfield: vendor.tempfield || ''
        }
        
        // Create vendor
        await prisma.vendor.create({
          data: {
            code: code,
            name: vendor.NAME.trim(),
            gstNo: vendor.GST || null,
            address: addressObj,
            isActive: true,
            // Default values
            paymentTerms: 30,
            creditLimit: 0
          }
        })
        
        created++
        
        if (created % 50 === 0) {
          console.log(`✅ Migrated ${created} vendors...`)
        }
      } catch (error: unknown) {
        console.error(`❌ Error migrating vendor ${vendor.NAME}:`, error instanceof Error ? error.message : 'Unknown error')
        errors++
      }
    }
    
    console.log('\n📊 Migration Summary:')
    console.log(`✅ Created: ${created}`)
    console.log(`⚠️  Skipped: ${skipped}`)
    console.log(`❌ Errors: ${errors}`)
    console.log(`📈 Total processed: ${vendors.length}`)
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run migration
migrateVendors()
  .then(() => {
    console.log('✅ Vendor migration completed successfully!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  })
