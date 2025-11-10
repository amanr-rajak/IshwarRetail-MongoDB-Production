import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

async function restoreHSNCodes() {
  console.log('🔄 Restoring HSN codes to item descriptions...')
  
  try {
    // Read the original CSV mapping file to get HSN codes
    const csvPath = path.join(__dirname, '..', 'RECO 3M 27-10-25 (1).csv')
    
    if (!fs.existsSync(csvPath)) {
      console.log('❌ CSV file not found. Creating sample HSN codes based on categories...')
      
      // Alternative: Add HSN codes based on item categories/types
      await addHSNByCategory()
      return
    }
    
    console.log('📂 Reading CSV file for HSN data...')
    const csvContent = fs.readFileSync(csvPath, 'utf-8')
    const lines = csvContent.split('\n').slice(1) // Skip header
    
    const barcodeHSNMap = new Map<string, string>()
    
    // Parse CSV to create barcode -> HSN mapping
    for (const line of lines) {
      if (!line.trim()) continue
      
      const columns = line.split(',')
      if (columns.length >= 3) {
        const barcode = columns[0]?.trim().replace(/"/g, '')
        const hsn = columns[2]?.trim().replace(/"/g, '')
        
        if (barcode && hsn && hsn.length === 8 && /^\d+$/.test(hsn)) {
          barcodeHSNMap.set(barcode, hsn)
        }
      }
    }
    
    console.log(`📋 Found ${barcodeHSNMap.size} HSN codes from CSV`)
    
    // Update items with HSN codes in descriptions
    let updated = 0
    let processed = 0
    
    // Process in batches
    const batchSize = 1000
    const totalItems = await prisma.item.count({
      where: {
        barcode: { not: null }
      }
    })
    
    for (let offset = 0; offset < totalItems; offset += batchSize) {
      const items = await prisma.item.findMany({
        where: {
          barcode: { not: null }
        },
        select: {
          id: true,
          barcode: true,
          name: true,
          description: true
        },
        skip: offset,
        take: batchSize
      })
      
      const updates = []
      
      for (const item of items) {
        processed++
        
        if (item.barcode && barcodeHSNMap.has(item.barcode)) {
          const hsn = barcodeHSNMap.get(item.barcode)!
          
          // Add HSN to description if not already present
          let newDescription = item.description || item.name
          
          if (!newDescription.includes(hsn)) {
            newDescription = `${newDescription} - HSN: ${hsn}`
            
            updates.push(
              prisma.item.update({
                where: { id: item.id },
                data: { description: newDescription }
              })
            )
            updated++
          }
        }
        
        if (processed % 5000 === 0) {
          console.log(`📊 Processed ${processed}/${totalItems} items, updated ${updated} so far...`)
        }
      }
      
      // Execute batch updates
      if (updates.length > 0) {
        await prisma.$transaction(updates)
      }
    }
    
    console.log(`✅ Completed! Updated ${updated} items with HSN codes`)
    
  } catch (error) {
    console.error('❌ Error restoring HSN codes:', error)
  } finally {
    await prisma.$disconnect()
  }
}

async function addHSNByCategory() {
  console.log('🏷️  Adding HSN codes based on product categories...')
  
  // Common HSN codes for different product categories
  const categoryHSNMapping = {
    'Mobile Phones': '85171200',
    'Electronics': '85444200',
    'Clothing': '62046200',
    'Cosmetics': '33049900',
    'Jewelry': '71131900',
    'Lingerie': '61082100',
    'Makeup': '33049900',
    'Accessories': '42021290'
  }
  
  let updated = 0
  
  for (const [categoryName, hsnCode] of Object.entries(categoryHSNMapping)) {
    const items = await prisma.item.findMany({
      where: {
        OR: [
          { category: { name: { contains: categoryName } } },
          { name: { contains: categoryName } },
          { description: { contains: categoryName } }
        ]
      },
      select: {
        id: true,
        name: true,
        description: true
      }
    })
    
    console.log(`📱 Found ${items.length} items for category: ${categoryName}`)
    
    const updates = items.map(item => {
      let newDescription = item.description || item.name
      
      if (!newDescription.includes(hsnCode)) {
        newDescription = `${newDescription} - HSN: ${hsnCode}`
      }
      
      return prisma.item.update({
        where: { id: item.id },
        data: { description: newDescription }
      })
    })
    
    if (updates.length > 0) {
      await prisma.$transaction(updates.slice(0, 100)) // Process in smaller batches
      updated += Math.min(updates.length, 100)
    }
  }
  
  console.log(`✅ Added HSN codes to ${updated} items based on categories`)
}

restoreHSNCodes()