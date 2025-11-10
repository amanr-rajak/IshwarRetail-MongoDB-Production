import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function addHSNCodesByCategory() {
  console.log('🏷️  Adding HSN codes based on brands and categories...')
  
  try {
    // HSN mapping based on brand names and product types
    const hsnMappings = [
      // Cosmetics and Makeup
      { patterns: ['MAKEUP', 'COLORBAR', 'LAKME', 'NYKAA', 'MYGLAMM', 'FACES'], hsn: '33049900' },
      
      // Lingerie and Clothing
      { patterns: ['LINGERIE', 'AMANTE', 'JOCKEY', 'SUKANYA', 'ENAMOR'], hsn: '61082100' },
      
      // Jewelry
      { patterns: ['JEWELLERY', 'ARIHANT'], hsn: '71131900' },
      
      // Electronics/Mobile
      { patterns: ['MOBILE', 'PHONE', 'ELECTRONICS', 'IPHONE', 'SAMSUNG'], hsn: '85171200' },
      
      // General Clothing
      { patterns: ['NIGHTY', 'NIGHT', 'SUTE', 'CLOTHING', 'APPAREL'], hsn: '62046200' },
      
      // Accessories
      { patterns: ['ACCESSORIES', 'BAG', 'BELT', 'WATCH'], hsn: '42021290' },
      
      // Personal Care
      { patterns: ['CARE', 'BEAUTY', 'COSMETIC', 'LOTION'], hsn: '33049900' },
    ]
    
    let totalUpdated = 0
    
    for (const mapping of hsnMappings) {
      console.log(`\n🔍 Processing items for HSN: ${mapping.hsn}`)
      console.log(`   Patterns: ${mapping.patterns.join(', ')}`)
      
      // Build OR conditions for all patterns
      const whereConditions = mapping.patterns.flatMap(pattern => [
        { name: { contains: pattern } },
        { description: { contains: pattern } },
        { brand: { name: { contains: pattern } } }
      ])
      
      // Find items matching any of the patterns
      const matchingItems = await prisma.item.findMany({
        where: {
          AND: [
            { OR: whereConditions },
            { 
              OR: [
                { description: null },
                { description: { not: { contains: mapping.hsn } } }
              ]
            }
          ]
        },
        select: {
          id: true,
          name: true,
          description: true,
          brand: { select: { name: true } }
        },
        take: 1000 // Process in batches
      })
      
      console.log(`   📦 Found ${matchingItems.length} items to update`)
      
      if (matchingItems.length > 0) {
        // Update items with HSN codes
        const updates = matchingItems.map(item => {
          const currentDesc = item.description || item.name
          const newDescription = `${currentDesc} - HSN: ${mapping.hsn}`
          
          return prisma.item.update({
            where: { id: item.id },
            data: { description: newDescription }
          })
        })
        
        // Execute in smaller batches
        const batchSize = 100
        for (let i = 0; i < updates.length; i += batchSize) {
          const batch = updates.slice(i, i + batchSize)
          await prisma.$transaction(batch)
          console.log(`   ✅ Updated batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(updates.length/batchSize)}`)
        }
        
        totalUpdated += matchingItems.length
        console.log(`   ✨ Updated ${matchingItems.length} items with HSN: ${mapping.hsn}`)
      }
    }
    
    console.log(`\n🎉 Total items updated with HSN codes: ${totalUpdated}`)
    
    // Verify results
    console.log('\n📊 Verification:')
    const itemsWithHSN = await prisma.item.count({
      where: {
        description: {
          contains: 'HSN:'
        }
      }
    })
    
    console.log(`📋 Items now with HSN codes: ${itemsWithHSN}`)
    
    // Show sample results
    console.log('\n📝 Sample updated items:')
    const sampleItems = await prisma.item.findMany({
      where: {
        description: {
          contains: 'HSN:'
        }
      },
      select: {
        name: true,
        description: true,
        brand: { select: { name: true } }
      },
      take: 5
    })
    
    sampleItems.forEach((item, index) => {
      const hsnMatch = item.description?.match(/HSN: (\d{8})/)
      console.log(`${index + 1}. ${item.name}`)
      console.log(`   Brand: ${item.brand?.name || 'N/A'}`)
      console.log(`   HSN: ${hsnMatch?.[1] || 'N/A'}`)
      console.log('')
    })
    
  } catch (error) {
    console.error('❌ Error adding HSN codes:', error)
  } finally {
    await prisma.$disconnect()
  }
}

addHSNCodesByCategory()