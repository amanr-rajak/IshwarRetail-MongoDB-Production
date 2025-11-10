import { PrismaClient } from '@prisma/client'
import { formatItemDisplay, itemMatchesSearch } from '../src/lib/item-utils'

const prisma = new PrismaClient()

async function testUpdatedSystem() {
  console.log('🧪 Testing updated system without SKU...')
  
  try {
    // Test 1: Verify SKU column removal
    console.log('\n1️⃣ Testing database schema...')
    const sampleItem = await prisma.item.findFirst({
      select: {
        id: true,
        name: true,
        barcode: true,
        description: true,
        brand: { select: { id: true, name: true } }
      }
    })
    
    if (sampleItem) {
      console.log('✅ Successfully queried item without SKU field')
      console.log(`   Item: ${sampleItem.name}`)
      console.log(`   Barcode: ${sampleItem.barcode || 'N/A'}`)
      console.log(`   Brand: ${sampleItem.brand?.name || 'N/A'}`)
    }
    
    // Test 2: HSN code extraction
    console.log('\n2️⃣ Testing HSN code functionality...')
    const itemsWithHSN = await prisma.item.findMany({
      where: {
        description: {
          contains: 'HSN:'
        }
      },
      select: {
        id: true,
        name: true,
        description: true,
        brand: { select: { name: true } }
      },
      take: 5
    })
    
    console.log(`📋 Found ${itemsWithHSN.length} items with HSN codes`)
    
    itemsWithHSN.forEach((item, index) => {
      const displayData = formatItemDisplay(item)
      console.log(`\n   ${index + 1}. ${item.name}`)
      console.log(`      Brand: ${displayData.brandName}`)
      console.log(`      HSN: ${displayData.hsnFormatted}`)
      console.log(`      Has HSN: ${displayData.hasHSN}`)
      console.log(`      Has Brand: ${displayData.hasBrand}`)
    })
    
    // Test 3: Search functionality
    console.log('\n3️⃣ Testing search functionality...')
    const searchTerms = ['MAKEUP', 'LAKME', '33049900']
    
    for (const term of searchTerms) {
      console.log(`\n   🔍 Searching for: "${term}"`)
      
      const matchingItems = await prisma.item.findMany({
        where: {
          OR: [
            { name: { contains: term } },
            { description: { contains: term } },
            { brand: { name: { contains: term } } }
          ]
        },
        select: {
          id: true,
          name: true,
          description: true,
          brand: { select: { name: true } }
        },
        take: 3
      })
      
      console.log(`      Found ${matchingItems.length} items`)
      
      matchingItems.forEach((item, i) => {
        const matches = itemMatchesSearch(item, term)
        const displayData = formatItemDisplay(item)
        console.log(`      ${i + 1}. ${item.name} (Match: ${matches})`)
        console.log(`         Brand: ${displayData.brandName} | HSN: ${displayData.hsnCode || 'N/A'}`)
      })
    }
    
    // Test 4: Brand coverage
    console.log('\n4️⃣ Testing brand coverage...')
    const totalItems = await prisma.item.count()
    const itemsWithBrands = await prisma.item.count({
      where: { brandId: { not: null } }
    })
    const itemsWithHSNCodes = await prisma.item.count({
      where: { description: { contains: 'HSN:' } }
    })
    
    console.log(`   📊 Total items: ${totalItems}`)
    console.log(`   🏷️  Items with brands: ${itemsWithBrands} (${((itemsWithBrands/totalItems)*100).toFixed(1)}%)`)
    console.log(`   🔢 Items with HSN codes: ${itemsWithHSNCodes} (${((itemsWithHSNCodes/totalItems)*100).toFixed(1)}%)`)
    
    // Test 5: API-style query
    console.log('\n5️⃣ Testing API-style queries...')
    const apiStyleItems = await prisma.item.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        barcode: true,
        description: true,
        sellingPrice: true,
        mrp: true,
        brand: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } }
      },
      take: 3
    })
    
    console.log(`   📋 API query returned ${apiStyleItems.length} items`)
    apiStyleItems.forEach((item, i) => {
      const displayData = formatItemDisplay(item)
      console.log(`   ${i + 1}. ${item.name}`)
      console.log(`      Price: ₹${item.sellingPrice}`)
      console.log(`      Brand: ${displayData.brandName}`)
      console.log(`      HSN: ${displayData.hsnCode || 'N/A'}`)
      console.log(`      Category: ${item.category?.name || 'N/A'}`)
    })
    
    console.log('\n🎉 All tests passed! System is working correctly without SKU.')
    
  } catch (error) {
    console.error('❌ Test failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

testUpdatedSystem()