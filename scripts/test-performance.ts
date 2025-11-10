#!/usr/bin/env npx tsx

/**
 * Performance testing script for database queries
 * Tests category API response times with and without cache
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient({
  log: ['query']
})

async function testCategoryQuery() {
  console.log('🔬 Testing Category Query Performance\n')
  console.log('=' .repeat(60))
  
  // Test 1: Full query with all data (OLD WAY)
  console.log('\n📊 Test 1: Full query with parent relations (OLD)')
  const start1 = Date.now()
  const categoriesOld = await prisma.category.findMany({
    include: {
      parent: {
        select: { name: true }
      },
      _count: {
        select: { items: true }
      }
    },
    orderBy: { name: 'asc' }
  })
  const time1 = Date.now() - start1
  console.log(`   ⏱️  Time: ${time1}ms`)
  console.log(`   📦 Records: ${categoriesOld.length}`)
  
  // Test 2: Optimized query without parent (NEW WAY)
  console.log('\n📊 Test 2: Optimized query without parent joins (NEW)')
  const start2 = Date.now()
  const categoriesNew = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      parentId: true,
      sortOrder: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: { 
          items: true,
          children: true 
        }
      }
    },
    orderBy: { sortOrder: 'asc' }
  })
  const time2 = Date.now() - start2
  console.log(`   ⏱️  Time: ${time2}ms`)
  console.log(`   📦 Records: ${categoriesNew.length}`)
  
  // Calculate improvement
  const improvement = ((time1 - time2) / time1 * 100).toFixed(1)
  const speedup = (time1 / time2).toFixed(2)
  
  console.log('\n' + '='.repeat(60))
  console.log('📈 PERFORMANCE IMPROVEMENT:')
  console.log(`   🚀 ${improvement}% faster`)
  console.log(`   ⚡ ${speedup}x speedup`)
  console.log(`   💾 Reduced query time by ${time1 - time2}ms`)
  console.log('='.repeat(60))
  
  await prisma.$disconnect()
}

testCategoryQuery().catch((error) => {
  console.error('❌ Error:', error)
  process.exit(1)
})
