import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkBrandMapping() {
  console.log('🔍 Checking brand mapping status...')
  
  try {
    // Get total items count
    const totalItems = await prisma.item.count()
    console.log(`📦 Total items in database: ${totalItems}`)
    
    // Get items with brands
    const itemsWithBrands = await prisma.item.count({
      where: {
        brandId: {
          not: null
        }
      }
    })
    console.log(`🏷️  Items with brands assigned: ${itemsWithBrands}`)
    
    // Get items without brands
    const itemsWithoutBrands = await prisma.item.count({
      where: {
        brandId: null
      }
    })
    console.log(`❌ Items without brands: ${itemsWithoutBrands}`)
    
    // Calculate percentage
    const brandedPercentage = ((itemsWithBrands / totalItems) * 100).toFixed(2)
    console.log(`📊 Brand mapping coverage: ${brandedPercentage}%`)
    
    // Get top brands by item count
    console.log('\n🏆 Top brands by item count:')
    const topBrands = await prisma.brand.findMany({
      include: {
        _count: {
          select: { items: true }
        }
      },
      orderBy: {
        items: {
          _count: 'desc'
        }
      },
      take: 10
    })
    
    topBrands.forEach((brand, index) => {
      console.log(`${index + 1}. ${brand.name}: ${brand._count.items} items`)
    })
    
    // Check HSN codes in descriptions
    console.log('\n🔢 Checking HSN code status...')
    const itemsWithHSN = await prisma.item.count({
      where: {
        description: {
          contains: /\d{8}/.source // Contains 8-digit number
        }
      }
    })
    console.log(`📋 Items with HSN codes in description: ${itemsWithHSN}`)
    
    // Sample of items without brands for analysis
    console.log('\n📝 Sample items without brand assignment:')
    const sampleUnbrandedItems = await prisma.item.findMany({
      where: {
        brandId: null
      },
      select: {
        id: true,
        name: true,
        description: true,
        barcode: true
      },
      take: 10
    })
    
    sampleUnbrandedItems.forEach((item, index) => {
      const hsnCode = item.description?.match(/\d{8}/)?.[0]
      console.log(`${index + 1}. ${item.name}`)
      console.log(`   Barcode: ${item.barcode || 'None'}`)
      console.log(`   HSN: ${hsnCode || 'None'}`)
      console.log(`   Description: ${item.description?.substring(0, 50)}...`)
      console.log('')
    })
    
  } catch (error) {
    console.error('❌ Error checking brand mapping:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkBrandMapping()