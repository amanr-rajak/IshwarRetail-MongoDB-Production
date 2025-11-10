import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()

interface RecoCategoryRow {
  company: string
  division: string
  section: string
  department: string
}

function parseCSV(csvContent: string): RecoCategoryRow[] {
  const lines = csvContent.trim().split('\n')
  
  // Skip first 4 header lines
  const dataLines = lines.slice(4)
  
  const categories: RecoCategoryRow[] = []
  const seen = new Set<string>()
  
  for (const line of dataLines) {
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
    values.push(currentValue.trim())
    
    const company = values[0] || ''
    const division = values[1] || ''
    const section = values[2] || ''
    const department = values[3] || ''
    
    // Skip if any required field is empty or contains only spaces/special chars
    if (!company.trim() || !division.trim() || !section.trim() || !department.trim()) {
      continue
    }
    
    // Skip if company name looks like a placeholder or invalid data
    const invalidPatterns = /^(General|Total|NA|NULL|-)$/i
    if (invalidPatterns.test(company.trim())) {
      continue
    }
    
    // Create unique key
    const key = `${company}|${division}|${section}|${department}`
    
    if (!seen.has(key)) {
      seen.add(key)
      categories.push({
        company,
        division,
        section,
        department
      })
    }
  }
  
  return categories
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function migrateRecoCategories() {
  console.log('🚀 Starting RECO category migration...\n')
  
  try {
    // Step 1: Read CSV file
    const csvPath = path.join(process.cwd(), 'RECO 3M 27-10-25 (1).csv')
    
    if (!fs.existsSync(csvPath)) {
      throw new Error(`CSV file not found: ${csvPath}`)
    }
    
    const csvContent = fs.readFileSync(csvPath, 'utf-8')
    const categories = parseCSV(csvContent)
    
    console.log(`📊 Found ${categories.length} unique category combinations\n`)
    
    // Step 2: Group by hierarchy levels
    const companies = new Map<string, Set<string>>()
    const divisions = new Map<string, Set<string>>()
    const sections = new Map<string, Set<string>>()
    
    for (const cat of categories) {
      // Track companies
      if (!companies.has(cat.company)) {
        companies.set(cat.company, new Set())
      }
      companies.get(cat.company)!.add(cat.division)
      
      // Track divisions
      const divKey = `${cat.company}|${cat.division}`
      if (!divisions.has(divKey)) {
        divisions.set(divKey, new Set())
      }
      divisions.get(divKey)!.add(cat.section)
      
      // Track sections
      const secKey = `${cat.company}|${cat.division}|${cat.section}`
      if (!sections.has(secKey)) {
        sections.set(secKey, new Set())
      }
      sections.get(secKey)!.add(cat.department)
    }
    
    console.log(`📈 Hierarchy Summary:`)
    console.log(`   Companies: ${companies.size}`)
    console.log(`   Divisions: ${divisions.size}`)
    console.log(`   Sections: ${sections.size}`)
    console.log(`   Departments: ${categories.length}\n`)
    
    // Step 3: Create categories in hierarchy
    console.log('🔨 Creating category hierarchy...\n')
    
    let companyCount = 0
    let divisionCount = 0
    let sectionCount = 0
    let departmentCount = 0
    
    const categoryMap = new Map<string, string>() // slug -> id
    
    // Create companies (Level 1 - no parent)
    for (const [company] of companies) {
      const slug = slugify(company)
      
      const existingCategory = await prisma.category.findUnique({
        where: { slug }
      })
      
      if (!existingCategory) {
        const category = await prisma.category.create({
          data: {
            name: company,
            slug,
            description: `Company: ${company}`,
            sortOrder: companyCount,
            isActive: true
          }
        })
        categoryMap.set(slug, category.id)
        companyCount++
      } else {
        categoryMap.set(slug, existingCategory.id)
      }
    }
    
    console.log(`✅ Created ${companyCount} companies`)
    
    // Create divisions (Level 2 - parent = company)
    for (const [divKey] of divisions) {
      const [company, division] = divKey.split('|')
      const companySlug = slugify(company)
      const divisionSlug = slugify(`${company}-${division}`)
      
      const parentId = categoryMap.get(companySlug)
      
      if (!parentId) {
        console.log(`⚠️  Parent not found for division: ${division} (company: ${company})`)
        continue
      }
      
      const existingCategory = await prisma.category.findUnique({
        where: { slug: divisionSlug }
      })
      
      if (!existingCategory) {
        const category = await prisma.category.create({
          data: {
            name: division,
            slug: divisionSlug,
            description: `Division: ${division} under ${company}`,
            parentId,
            sortOrder: divisionCount,
            isActive: true
          }
        })
        categoryMap.set(divisionSlug, category.id)
        divisionCount++
      } else {
        categoryMap.set(divisionSlug, existingCategory.id)
      }
    }
    
    console.log(`✅ Created ${divisionCount} divisions`)
    
    // Create sections (Level 3 - parent = division)
    for (const [secKey] of sections) {
      const [company, division, section] = secKey.split('|')
      const divisionSlug = slugify(`${company}-${division}`)
      const sectionSlug = slugify(`${company}-${division}-${section}`)
      
      const parentId = categoryMap.get(divisionSlug)
      
      if (!parentId) {
        console.log(`⚠️  Parent not found for section: ${section}`)
        continue
      }
      
      const existingCategory = await prisma.category.findUnique({
        where: { slug: sectionSlug }
      })
      
      if (!existingCategory) {
        const category = await prisma.category.create({
          data: {
            name: section,
            slug: sectionSlug,
            description: `Section: ${section} under ${division}`,
            parentId,
            sortOrder: sectionCount,
            isActive: true
          }
        })
        categoryMap.set(sectionSlug, category.id)
        sectionCount++
      } else {
        categoryMap.set(sectionSlug, existingCategory.id)
      }
    }
    
    console.log(`✅ Created ${sectionCount} sections`)
    
    // Create departments (Level 4 - parent = section)
    for (const cat of categories) {
      const sectionSlug = slugify(`${cat.company}-${cat.division}-${cat.section}`)
      const departmentSlug = slugify(`${cat.company}-${cat.division}-${cat.section}-${cat.department}`)
      
      const parentId = categoryMap.get(sectionSlug)
      
      if (!parentId) {
        console.log(`⚠️  Parent not found for department: ${cat.department}`)
        continue
      }
      
      const existingCategory = await prisma.category.findUnique({
        where: { slug: departmentSlug }
      })
      
      if (!existingCategory) {
        await prisma.category.create({
          data: {
            name: cat.department,
            slug: departmentSlug,
            description: `Department: ${cat.department} under ${cat.section}`,
            parentId,
            sortOrder: departmentCount,
            isActive: true
          }
        })
        departmentCount++
      }
    }
    
    console.log(`✅ Created ${departmentCount} departments\n`)
    
    // Summary
    console.log('📊 Migration Summary:')
    console.log(`✅ Companies: ${companyCount}`)
    console.log(`✅ Divisions: ${divisionCount}`)
    console.log(`✅ Sections: ${sectionCount}`)
    console.log(`✅ Departments: ${departmentCount}`)
    console.log(`📈 Total categories created: ${companyCount + divisionCount + sectionCount + departmentCount}\n`)
    
    console.log('🎉 RECO category migration completed successfully!')
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run migration
migrateRecoCategories()
  .catch((error) => {
    console.error('❌ Process failed:', error)
    process.exit(1)
  })
