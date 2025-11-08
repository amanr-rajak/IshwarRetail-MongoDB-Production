import { PrismaClient } from '@prisma/client'
import { parse } from 'csv-parse/sync'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

interface CategoryHierarchy {
  company: string
  division: string
  section: string
  department: string
  cat6: string
}

interface CSVRow {
  'Company Name': string
  'Division': string
  'Section': string
  'Department': string
  'Cat6': string
  'BARCODE': string
  'Item Name CHECK DUPLICATE': string
  [key: string]: string
}

async function main() {
  console.log('🏗️  Starting Category Hierarchy Migration...\n')

  // Read CSV file
  const csvPath = path.join(process.cwd(), 'RECO 3M 27-10-25 (1).csv')
  const fileContent = fs.readFileSync(csvPath, 'utf-8')

  // Parse CSV (skip first 3 report header lines)
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    from_line: 4,
    relax_column_count: true,
    trim: true
  }) as CSVRow[]

  console.log(`📊 Found ${records.length} rows in CSV\n`)

  // Build unique category hierarchies
  const hierarchies = new Map<string, CategoryHierarchy>()

  for (const row of records) {
    const company = row['Company Name']?.trim() || ''
    const division = row['Division']?.trim() || ''
    const section = row['Section']?.trim() || ''
    const department = row['Department']?.trim() || ''
    const cat6 = row['Cat6']?.trim() || ''

    if (!company) continue

    const key = `${company}|${division}|${section}|${department}|${cat6}`
    
    if (!hierarchies.has(key)) {
      hierarchies.set(key, {
        company,
        division,
        section,
        department,
        cat6
      })
    }
  }

  console.log(`🔍 Found ${hierarchies.size} unique category hierarchies\n`)

  // Create/update categories with hierarchy
  const categoryCache = new Map<string, string>() // slug -> categoryId
  let companiesCreated = 0
  let divisionsCreated = 0
  let sectionsCreated = 0
  let departmentsCreated = 0
  let cat6Created = 0

  for (const hierarchy of hierarchies.values()) {
    let parentId: string | null = null

    // Level 1: Company (root level)
    if (hierarchy.company) {
      const companySlug = createSlug(hierarchy.company)
      
      if (!categoryCache.has(companySlug)) {
        const company = await prisma.category.upsert({
          where: { slug: companySlug },
          update: { name: hierarchy.company },
          create: {
            name: hierarchy.company,
            slug: companySlug,
            description: `Brand: ${hierarchy.company}`,
            parentId: null,
            sortOrder: 0,
            isActive: true
          }
        })
        categoryCache.set(companySlug, company.id)
        companiesCreated++
      }
      parentId = categoryCache.get(companySlug)!
    }

    // Level 2: Division (under Company)
    if (hierarchy.division && parentId) {
      const divisionSlug = createSlug(`${hierarchy.company}-${hierarchy.division}`)
      
      if (!categoryCache.has(divisionSlug)) {
        const division = await prisma.category.upsert({
          where: { slug: divisionSlug },
          update: { name: hierarchy.division, parentId },
          create: {
            name: hierarchy.division,
            slug: divisionSlug,
            description: `Division under ${hierarchy.company}`,
            parentId,
            sortOrder: 0,
            isActive: true
          }
        })
        categoryCache.set(divisionSlug, division.id)
        divisionsCreated++
      }
      parentId = categoryCache.get(divisionSlug)!
    }

    // Level 3: Section (under Division)
    if (hierarchy.section && parentId) {
      const sectionSlug = createSlug(`${hierarchy.company}-${hierarchy.division}-${hierarchy.section}`)
      
      if (!categoryCache.has(sectionSlug)) {
        const section = await prisma.category.upsert({
          where: { slug: sectionSlug },
          update: { name: hierarchy.section, parentId },
          create: {
            name: hierarchy.section,
            slug: sectionSlug,
            description: `Section under ${hierarchy.division}`,
            parentId,
            sortOrder: 0,
            isActive: true
          }
        })
        categoryCache.set(sectionSlug, section.id)
        sectionsCreated++
      }
      parentId = categoryCache.get(sectionSlug)!
    }

    // Level 4: Department (under Section)
    if (hierarchy.department && parentId) {
      const departmentSlug = createSlug(`${hierarchy.company}-${hierarchy.division}-${hierarchy.section}-${hierarchy.department}`)
      
      if (!categoryCache.has(departmentSlug)) {
        const department = await prisma.category.upsert({
          where: { slug: departmentSlug },
          update: { name: hierarchy.department, parentId },
          create: {
            name: hierarchy.department,
            slug: departmentSlug,
            description: `Department under ${hierarchy.section}`,
            parentId,
            sortOrder: 0,
            isActive: true
          }
        })
        categoryCache.set(departmentSlug, department.id)
        departmentsCreated++
      }
      parentId = categoryCache.get(departmentSlug)!
    }

    // Level 5: Cat6 (under Department)
    if (hierarchy.cat6 && parentId) {
      const cat6Slug = createSlug(`${hierarchy.company}-${hierarchy.division}-${hierarchy.section}-${hierarchy.department}-${hierarchy.cat6}`)
      
      if (!categoryCache.has(cat6Slug)) {
        const cat6 = await prisma.category.upsert({
          where: { slug: cat6Slug },
          update: { name: hierarchy.cat6, parentId },
          create: {
            name: hierarchy.cat6,
            slug: cat6Slug,
            description: `Category under ${hierarchy.department}`,
            parentId,
            sortOrder: 0,
            isActive: true
          }
        })
        categoryCache.set(cat6Slug, cat6.id)
        cat6Created++
      }
    }
  }

  console.log('\n✅ Category Migration Complete!\n')
  console.log('📊 Summary:')
  console.log(`   Companies (Level 1): ${companiesCreated}`)
  console.log(`   Divisions (Level 2): ${divisionsCreated}`)
  console.log(`   Sections (Level 3): ${sectionsCreated}`)
  console.log(`   Departments (Level 4): ${departmentsCreated}`)
  console.log(`   Cat6 (Level 5): ${cat6Created}`)
  console.log(`   Total Categories: ${categoryCache.size}`)

  // Now update items with correct category assignment (leaf level)
  console.log('\n🔄 Updating item categories...')
  
  let itemsUpdated = 0
  let itemsSkipped = 0

  for (const row of records) {
    const barcode = row['BARCODE']?.trim()
    if (!barcode) {
      itemsSkipped++
      continue
    }

    // Find the leaf category (most specific level available)
    const company = row['Company Name']?.trim() || ''
    const division = row['Division']?.trim() || ''
    const section = row['Section']?.trim() || ''
    const department = row['Department']?.trim() || ''
    const cat6 = row['Cat6']?.trim() || ''

    let leafSlug = ''
    
    // Determine the most specific category available
    if (cat6 && department && section && division && company) {
      leafSlug = createSlug(`${company}-${division}-${section}-${department}-${cat6}`)
    } else if (department && section && division && company) {
      leafSlug = createSlug(`${company}-${division}-${section}-${department}`)
    } else if (section && division && company) {
      leafSlug = createSlug(`${company}-${division}-${section}`)
    } else if (division && company) {
      leafSlug = createSlug(`${company}-${division}`)
    } else if (company) {
      leafSlug = createSlug(company)
    }

    const categoryId = categoryCache.get(leafSlug)

    if (categoryId) {
      await prisma.item.updateMany({
        where: { barcode },
        data: { categoryId }
      })
      itemsUpdated++
    } else {
      itemsSkipped++
    }

    if (itemsUpdated % 1000 === 0) {
      console.log(`   Updated ${itemsUpdated} items...`)
    }
  }

  console.log(`\n✅ Item Category Update Complete!`)
  console.log(`   Items Updated: ${itemsUpdated}`)
  console.log(`   Items Skipped: ${itemsSkipped}`)

  // Verify results
  const categoryCount = await prisma.category.count()
  const categoriesWithParent = await prisma.category.count({
    where: { parentId: { not: null } }
  })
  const rootCategories = await prisma.category.count({
    where: { parentId: null }
  })

  console.log('\n📈 Database Verification:')
  console.log(`   Total Categories: ${categoryCount}`)
  console.log(`   Root Categories: ${rootCategories}`)
  console.log(`   Child Categories: ${categoriesWithParent}`)

  // Sample hierarchy check
  const sampleCategory = await prisma.category.findFirst({
    where: { parentId: { not: null } },
    include: {
      parent: {
        include: {
          parent: {
            include: {
              parent: {
                include: { parent: true }
              }
            }
          }
        }
      }
    }
  })

  if (sampleCategory) {
    console.log('\n🌲 Sample Category Path:')
    const path = buildCategoryPath(sampleCategory)
    console.log(`   ${path}`)
  }
}

function createSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 100)
}

interface CategoryWithParent {
  name: string
  parent?: CategoryWithParent | null
}

function buildCategoryPath(category: CategoryWithParent): string {
  const path: string[] = [category.name]
  let current = category.parent
  
  while (current) {
    path.unshift(current.name)
    current = current.parent
  }
  
  return path.join(' → ')
}

main()
  .catch((e) => {
    console.error('❌ Migration failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
