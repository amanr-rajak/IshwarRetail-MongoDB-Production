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

async function updateVendors() {
  console.log('🔄 Starting vendor data update...')
  
  try {
    // Read CSV file
    const csvPath = path.join(process.cwd(), 'PARTYGSTMASTER_7BL084XTQ.csv')
    const csvContent = fs.readFileSync(csvPath, 'utf-8')
    
    const vendors = parseCSV(csvContent)
    console.log(`📊 Found ${vendors.length} vendors in CSV`)
    
    let updated = 0
    let notFound = 0
    let errors = 0
    
    for (const vendor of vendors) {
      // Skip if no name
      if (!vendor.NAME || vendor.NAME.trim() === '') {
        continue
      }
      
      try {
        // Find existing vendor by GST or name
        const existing = await prisma.vendor.findFirst({
          where: {
            OR: [
              { gstNo: vendor.GST },
              { name: vendor.NAME.trim() }
            ]
          }
        })
        
        if (!existing) {
          notFound++
          continue
        }
        
        // Parse and break down address
        const parsedAddress = parseAddress(vendor.ADDRESS, vendor['STATE NAME'], vendor.STATE)
        
        // Prepare updated address JSON with all data
        const addressObj = {
          ...parsedAddress,
          // Additional CSV fields
          type: vendor.TYPE || '',
          ledgerType: vendor['LEDGER TYPE'] || '',
          indexkey: vendor.indexkey || '',
          verify: vendor.verify || '',
          tempfield: vendor.tempfield || ''
        }
        
        // Update vendor with complete data
        await prisma.vendor.update({
          where: { id: existing.id },
          data: {
            gstNo: vendor.GST || existing.gstNo,
            address: addressObj
          }
        })
        
        updated++
        
        if (updated % 50 === 0) {
          console.log(`✅ Updated ${updated} vendors...`)
        }
      } catch (error: unknown) {
        console.error(`❌ Error updating vendor ${vendor.NAME}:`, error instanceof Error ? error.message : 'Unknown error')
        errors++
      }
    }
    
    console.log('\n📊 Update Summary:')
    console.log(`✅ Updated: ${updated}`)
    console.log(`⚠️  Not found: ${notFound}`)
    console.log(`❌ Errors: ${errors}`)
    console.log(`📈 Total processed: ${vendors.length}`)
    
  } catch (error) {
    console.error('❌ Update failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run update
updateVendors()
  .then(() => {
    console.log('✅ Vendor update completed successfully!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Update failed:', error)
    process.exit(1)
  })
