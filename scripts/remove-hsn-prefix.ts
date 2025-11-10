import { prisma } from '../src/lib/prisma'

async function removeHSNPrefix() {
  console.log('🧹 Starting HSN prefix removal process...')
  
  try {
    // Find all items that have HSN: prefix in their description
    const itemsWithHSN = await prisma.item.findMany({
      where: {
        description: {
          contains: 'HSN:'
        }
      },
      select: {
        id: true,
        name: true,
        sku: true,
        description: true
      }
    })

    console.log(`📋 Found ${itemsWithHSN.length} items with HSN prefix`)

    let updatedCount = 0
    let errorCount = 0

    // Process items in batches
    const batchSize = 100
    for (let i = 0; i < itemsWithHSN.length; i += batchSize) {
      const batch = itemsWithHSN.slice(i, i + batchSize)
      
      for (const item of batch) {
        try {
          if (item.description && item.description.includes('HSN:')) {
            // Remove HSN: prefix and clean up the description
            let newDescription = item.description
              .replace(/HSN:/g, '') // Remove HSN: prefix
              .replace(/\s+\|\s+/g, ' | ') // Clean up pipe separators
              .replace(/^\s*\|\s*/, '') // Remove leading pipe
              .replace(/\s*\|\s*$/, '') // Remove trailing pipe
              .trim()

            // If description becomes empty after cleanup, set to null
            if (!newDescription) {
              newDescription = null
            }

            await prisma.item.update({
              where: { id: item.id },
              data: {
                description: newDescription
              }
            })

            updatedCount++
          }
        } catch (error) {
          console.error(`❌ Error updating item ${item.sku}:`, error)
          errorCount++
        }
      }

      // Progress update
      if ((i + batchSize) % 1000 === 0 || i + batchSize >= itemsWithHSN.length) {
        console.log(`📈 Processed ${Math.min(i + batchSize, itemsWithHSN.length)} / ${itemsWithHSN.length} items`)
      }
    }

    // Generate report
    console.log('\n📊 === HSN PREFIX REMOVAL REPORT ===')
    console.log(`📋 Total items processed: ${itemsWithHSN.length}`)
    console.log(`✅ Items updated: ${updatedCount}`)
    console.log(`❌ Errors encountered: ${errorCount}`)

    // Verify the cleanup
    const remainingHSNItems = await prisma.item.count({
      where: {
        description: {
          contains: 'HSN:'
        }
      }
    })

    console.log(`🔍 Remaining items with HSN prefix: ${remainingHSNItems}`)

    if (remainingHSNItems === 0) {
      console.log('✅ All HSN prefixes successfully removed!')
    }

    // Show sample of updated items
    const sampleUpdatedItems = await prisma.item.findMany({
      where: {
        description: {
          not: null
        }
      },
      select: {
        sku: true,
        name: true,
        description: true
      },
      take: 5
    })

    console.log('\n📋 Sample of updated items:')
    sampleUpdatedItems.forEach((item, index) => {
      console.log(`   ${index + 1}. ${item.sku} - ${item.name}`)
      console.log(`      Description: ${item.description || 'null'}`)
    })

    console.log('\n✅ HSN prefix removal completed!')

  } catch (error) {
    console.error('💥 Fatal error during HSN prefix removal:', error)
    throw error
  }
}

async function main() {
  try {
    console.log('🎯 HSN Prefix Removal Tool')
    console.log('===========================')
    console.log('🎯 Removing "HSN:" prefix from all item descriptions')
    console.log('')
    
    await removeHSNPrefix()

  } catch (error) {
    console.error('💥 Process failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the cleanup
main()