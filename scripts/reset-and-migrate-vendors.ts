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

function parseCSV(csvContent: string): VendorCSVRow[] {
  const lines = csvContent.trim().split('\n')
  // Skip header line
  const vendors: VendorCSVRow[] = []
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]
    
    // Properly parse CSV line handling quoted fields
    const values: string[] = []
    let currentValue = ''
    let insideQuotes = false
    
    for (let j = 0; j < line.length; j++) {
      const char = line[j]
      
      if (char === '"') {
        insideQuotes = !insideQuotes
      } else if (char === ',' && !insideQuotes) {
        values.push(currentValue.trim())
        currentValue = ''
      } else {
        currentValue += char
      }
    }
    values.push(currentValue.trim()) // Push the last value
    
    const row: VendorCSVRow = {
      GST: values[0] || '',
      NAME: values[1] || '',
      TYPE: values[2] || '',
      'STATE NAME': values[3] || '',
      ADDRESS: values[4] || '',
      STATE: values[5] || '',
      'LEDGER TYPE': values[6] || '',
      indexkey: values[7] || '',
      verify: values[8] || '',
      tempfield: values[9] || ''
    }
    
    vendors.push(row)
  }
  
  return vendors
}

interface AddressStructure {
  line1: string
  line2: string
  city: string
  state: string
  pincode: string
  country: string
  siteName?: string
  stateName?: string
  type?: string
}

function parseAddress(
  addressStr: string | undefined, 
  state: string | undefined, 
  stateName: string | undefined,
  siteName?: string,
  vendorType?: string
): AddressStructure {
  if (!addressStr || addressStr.trim() === '') {
    // No address provided, use state information if available
    return {
      line1: '',
      line2: '',
      city: '',
      state: stateName || state || '',
      pincode: '',
      country: 'India',
      siteName: siteName,
      stateName: stateName,
      type: vendorType
    }
  }

  // Split address by comma
  const parts = addressStr.split(',').map(p => p.trim())
  
  let line1 = ''
  let line2 = ''
  let city = ''
  let stateValue = stateName || state || ''
  let pincode = ''
  
  // Extract pincode using regex (6 digits)
  const pincodeMatch = addressStr.match(/\b\d{6}\b/)
  if (pincodeMatch) {
    pincode = pincodeMatch[0]
    // Remove pincode from parts
    const pincodeIndex = parts.findIndex(p => p.includes(pincode))
    if (pincodeIndex !== -1) {
      parts.splice(pincodeIndex, 1)
    }
  }
  
  // Assign parts to address fields
  if (parts.length >= 1) {
    line1 = parts[0]
  }
  if (parts.length >= 2) {
    line2 = parts[1]
  }
  if (parts.length >= 3) {
    city = parts[2]
  }
  // If there are 4+ parts, the last 2 are typically city and state
  if (parts.length >= 4) {
    city = parts[parts.length - 2]
    // Only override state if the last part looks like a state name (not a code)
    const lastPart = parts[parts.length - 1]
    if (lastPart.length > 3 && !lastPart.startsWith('DEF')) {
      stateValue = lastPart
    }
  }
  
  return {
    line1,
    line2,
    city,
    state: stateValue,
    pincode,
    country: 'India',
    siteName: siteName,
    stateName: stateName,
    type: vendorType
  }
}

function generateVendorCode(name: string, index: number): string {
  // Generate vendor code from name (first 3-4 letters) + index
  const cleanName = name.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  const prefix = cleanName.substring(0, 4).padEnd(4, 'X')
  return `VND${prefix}${String(index).padStart(4, '0')}`
}

async function resetAndMigrateVendors() {
  console.log('🗑️  Starting vendor reset and migration...')
  
  try {
    // Step 1: Delete related records first (to avoid foreign key constraints)
    console.log('🗑️  Deleting related records...')
    
    // Delete goods receipt items first (references GoodsReceipt)
    const deletedGRItems = await prisma.goodsReceiptItem.deleteMany({})
    console.log(`  ✅ Deleted ${deletedGRItems.count} goods receipt items`)
    
    // Delete goods receipts (references PurchaseOrder)
    const deletedGRs = await prisma.goodsReceipt.deleteMany({})
    console.log(`  ✅ Deleted ${deletedGRs.count} goods receipts`)
    
    // Delete purchase order items
    const deletedPOItems = await prisma.purchaseOrderItem.deleteMany({})
    console.log(`  ✅ Deleted ${deletedPOItems.count} purchase order items`)
    
    // Delete purchase orders
    const deletedPOs = await prisma.purchaseOrder.deleteMany({})
    console.log(`  ✅ Deleted ${deletedPOs.count} purchase orders`)
    
    // Delete purchase invoice items
    const deletedInvoiceItems = await prisma.purchaseInvoiceItem.deleteMany({})
    console.log(`  ✅ Deleted ${deletedInvoiceItems.count} purchase invoice items`)
    
    // Delete purchase invoices
    const deletedInvoices = await prisma.purchaseInvoice.deleteMany({})
    console.log(`  ✅ Deleted ${deletedInvoices.count} purchase invoices`)
    
    // Now delete all vendors
    console.log('\n🗑️  Deleting all vendors...')
    const deleteResult = await prisma.vendor.deleteMany({})
    console.log(`✅ Deleted ${deleteResult.count} vendors`)
    
    // Step 2: Read CSV file
    const csvPath = path.join(process.cwd(), 'PARTYGSTMASTER_7BL084XTQ.csv')
    const csvContent = fs.readFileSync(csvPath, 'utf-8')
    
    const vendors = parseCSV(csvContent)
    console.log(`\n📊 Found ${vendors.length} vendors in CSV`)
    
    let created = 0
    let skipped = 0
    let errors = 0
    
    // Step 3: Create all vendors with parsed addresses
    console.log('🚀 Creating vendors with parsed addresses...\n')
    
    for (let i = 0; i < vendors.length; i++) {
      const vendor = vendors[i]
      
      // Skip if no name
      if (!vendor.NAME || vendor.NAME.trim() === '') {
        skipped++
        continue
      }
      
      try {
        // Generate unique vendor code
        const code = generateVendorCode(vendor.NAME, i + 1)
        
        // Parse and break down address with site name, state name, and type
        const parsedAddress = parseAddress(
          vendor.ADDRESS, 
          vendor.STATE, 
          vendor['STATE NAME'],
          vendor.NAME,
          vendor.TYPE
        )
        
        // Prepare address JSON with all available data
        const addressObj = {
          ...parsedAddress,
          // Additional CSV fields - keeping original column names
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
          console.log(`✅ Created ${created} vendors...`)
        }
      } catch (error: unknown) {
        console.error(`❌ Error creating vendor ${vendor.NAME}:`, error instanceof Error ? error.message : 'Unknown error')
        errors++
      }
    }
    
    console.log('\n📊 Migration Summary:')
    console.log(`✅ Created: ${created}`)
    console.log(`⚠️  Skipped: ${skipped}`)
    console.log(`❌ Errors: ${errors}`)
    console.log(`📈 Total processed: ${vendors.length}`)
    console.log(`\n🎉 All vendors now have properly parsed addresses!`)
    
  } catch (error) {
    console.error('❌ Reset and migration failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run reset and migration
resetAndMigrateVendors()
  .then(() => {
    console.log('\n✅ Vendor reset and migration completed successfully!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Process failed:', error)
    process.exit(1)
  })
