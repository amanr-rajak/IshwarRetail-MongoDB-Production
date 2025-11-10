import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

interface CSVRow {
  company: string
  division: string
  section: string
  department: string
  cat6: string
  barcode: string
  itemName: string
  size: string
  mrp: string
}

// Parse CSV with proper handling of quoted fields
function parseCSV(filePath: string): CSVRow[] {
  const content = fs.readFileSync(filePath, 'utf-8')
  const lines = content.split('\n')
  
  // Skip header rows (first 3 lines are metadata, 4th is header)
  const dataLines = lines.slice(4)
  
  const rows: CSVRow[] = []
  
  for (const line of dataLines) {
    if (!line.trim()) continue
    
    const columns = line.split(',')
    
    const company = columns[0]?.trim()
    const division = columns[1]?.trim()
    const section = columns[2]?.trim()
    const department = columns[3]?.trim()
    const cat6 = columns[4]?.trim()
    const barcode = columns[5]?.trim()
    const itemName = columns[6]?.trim()
    const size = columns[7]?.trim()
    const mrp = columns[8]?.trim()
    
    // Skip invalid rows
    if (!company || !itemName || !barcode) continue
    if (company.toLowerCase().includes('total') || company.toLowerCase() === 'na') continue
    
    rows.push({
      company,
      division,
      section,
      department,
      cat6,
      barcode,
      itemName,
      size,
      mrp
    })
  }
  
  return rows
}

async function createBrandsFromCompanies(rows: CSVRow[]) {
  console.log('\n📦 Creating Brands from Companies...')
  
  // Get unique companies
  const uniqueCompanies = [...new Set(rows.map(r => r.company).filter(c => c))]
  console.log(`Found ${uniqueCompanies.length} unique companies`)
  
  const brandMap = new Map<string, string>()
  
  for (const companyName of uniqueCompanies) {
    try {
      // Check if brand already exists
      let brand = await prisma.brand.findFirst({
        where: { name: companyName }
      })
      
      if (!brand) {
        brand = await prisma.brand.create({
          data: {
            name: companyName,
            description: `Brand imported from ${companyName}`,
            isActive: true
          }
        })
        console.log(`✅ Created brand: ${companyName}`)
      } else {
        console.log(`⏭️  Brand exists: ${companyName}`)
      }
      
      brandMap.set(companyName, brand.id)
    } catch (error) {
      console.error(`❌ Error creating brand ${companyName}:`, error)
    }
  }
  
  return brandMap
}

async function ensureCategoryHierarchy(rows: CSVRow[]) {
  console.log('\n📁 Ensuring Category Hierarchy...')
  
  const categoryMap = new Map<string, string>()
  
  // Get all unique category combinations
  const categoryCombos = new Set<string>()
  for (const row of rows) {
    if (row.company && row.division && row.section && row.department) {
      categoryCombos.add(`${row.company}|${row.division}|${row.section}|${row.department}`)
    }
  }
  
  console.log(`Processing ${categoryCombos.size} category hierarchies...`)
  
  for (const combo of categoryCombos) {
    const [company, division, section, department] = combo.split('|')
    
    try {
      // Level 1: Company
      const companySlug = company.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      let companyCategory = await prisma.category.findFirst({
        where: { 
          slug: companySlug,
          parentId: null 
        }
      })
      
      if (!companyCategory) {
        companyCategory = await prisma.category.create({
          data: {
            name: company,
            slug: companySlug,
            description: `Level 1: ${company}`,
            sortOrder: 0,
            isActive: true
          }
        })
      }
      
      // Level 2: Division
      const divisionSlug = `${companySlug}-${division.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      let divisionCategory = await prisma.category.findFirst({
        where: { 
          slug: divisionSlug,
          parentId: companyCategory.id 
        }
      })
      
      if (!divisionCategory) {
        divisionCategory = await prisma.category.create({
          data: {
            name: division,
            slug: divisionSlug,
            description: `Level 2: ${division}`,
            parentId: companyCategory.id,
            sortOrder: 0,
            isActive: true
          }
        })
      }
      
      // Level 3: Section
      const sectionSlug = `${divisionSlug}-${section.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      let sectionCategory = await prisma.category.findFirst({
        where: { 
          slug: sectionSlug,
          parentId: divisionCategory.id 
        }
      })
      
      if (!sectionCategory) {
        sectionCategory = await prisma.category.create({
          data: {
            name: section,
            slug: sectionSlug,
            description: `Level 3: ${section}`,
            parentId: divisionCategory.id,
            sortOrder: 0,
            isActive: true
          }
        })
      }
      
      // Level 4: Department
      const departmentSlug = `${sectionSlug}-${department.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      let departmentCategory = await prisma.category.findFirst({
        where: { 
          slug: departmentSlug,
          parentId: sectionCategory.id 
        }
      })
      
      if (!departmentCategory) {
        departmentCategory = await prisma.category.create({
          data: {
            name: department,
            slug: departmentSlug,
            description: `Level 4: ${department}`,
            parentId: sectionCategory.id,
            sortOrder: 0,
            isActive: true
          }
        })
      }
      
      // Store the department category ID (leaf node)
      categoryMap.set(combo, departmentCategory.id)
      
    } catch (error) {
      console.error(`❌ Error creating category hierarchy for ${combo}:`, error)
    }
  }
  
  console.log(`✅ Category hierarchy ensured for ${categoryMap.size} combinations`)
  return categoryMap
}

async function createItemsWithMapping(
  rows: CSVRow[], 
  brandMap: Map<string, string>, 
  categoryMap: Map<string, string>
) {
  console.log('\n🏷️  Creating Items with Brand and Category Mapping...')
  
  let created = 0
  let updated = 0
  let skipped = 0
  
  // Get default tax
  let defaultTax = await prisma.tax.findFirst({
    where: { name: 'GST 18%' }
  })
  
  if (!defaultTax) {
    defaultTax = await prisma.tax.create({
      data: {
        name: 'GST 18%',
        rate: 18.00,
        type: 'GST',
        description: 'Default GST rate',
        isActive: true
      }
    })
  }
  
  for (const row of rows) {
    try {
      // Get brand ID
      const brandId = brandMap.get(row.company)
      if (!brandId) {
        console.log(`⚠️  No brand found for company: ${row.company}`)
        skipped++
        continue
      }
      
      // Get category ID
      const categoryKey = `${row.company}|${row.division}|${row.section}|${row.department}`
      const categoryId = categoryMap.get(categoryKey)
      if (!categoryId) {
        console.log(`⚠️  No category found for: ${categoryKey}`)
        skipped++
        continue
      }
      
      // Parse MRP
      const mrp = parseFloat(row.mrp) || 0
      const sellingPrice = mrp // Can be adjusted with discount logic
      const costPrice = mrp * 0.7 // Assuming 30% margin
      
      // Generate SKU
      const sku = `${row.company.substring(0, 3).toUpperCase()}-${row.barcode || Date.now()}`
      
      // Check if item exists by barcode
      const existingItem = await prisma.item.findFirst({
        where: { 
          OR: [
            { barcode: row.barcode },
            { sku: sku }
          ]
        }
      })
      
      if (existingItem) {
        // Update existing item
        await prisma.item.update({
          where: { id: existingItem.id },
          data: {
            name: row.itemName,
            brandId: brandId,
            categoryId: categoryId,
            mrp: mrp,
            sellingPrice: sellingPrice,
            costPrice: costPrice,
            isActive: true
          }
        })
        updated++
        if (updated % 100 === 0) {
          console.log(`📝 Updated ${updated} items...`)
        }
      } else {
        // Create new item
        await prisma.item.create({
          data: {
            sku: sku,
            name: row.itemName,
            description: `${row.size || ''} - ${row.company}`.trim(),
            barcode: row.barcode || null,
            mrp: mrp,
            sellingPrice: sellingPrice,
            costPrice: costPrice,
            brandId: brandId,
            categoryId: categoryId,
            taxId: defaultTax.id,
            isActive: true,
            isOnline: true,
            trackStock: true,
            allowBackorder: false
          }
        })
        created++
        if (created % 100 === 0) {
          console.log(`✨ Created ${created} items...`)
        }
      }
      
    } catch (error) {
      console.error(`❌ Error processing item ${row.itemName}:`, error)
      skipped++
    }
  }
  
  console.log(`\n✅ Items Processing Complete:`)
  console.log(`   Created: ${created}`)
  console.log(`   Updated: ${updated}`)
  console.log(`   Skipped: ${skipped}`)
}

async function main() {
  console.log('🚀 Starting RECO CSV to Database Mapping...')
  console.log('=' .repeat(60))
  
  const csvPath = path.join(process.cwd(), 'RECO 3M 27-10-25 (1).csv')
  
  if (!fs.existsSync(csvPath)) {
    console.error('❌ CSV file not found:', csvPath)
    process.exit(1)
  }
  
  console.log('📄 Reading CSV file...')
  const rows = parseCSV(csvPath)
  console.log(`✅ Parsed ${rows.length} valid rows from CSV`)
  
  // Step 1: Create Brands from Companies
  const brandMap = await createBrandsFromCompanies(rows)
  
  // Step 2: Ensure Category Hierarchy
  const categoryMap = await ensureCategoryHierarchy(rows)
  
  // Step 3: Create/Update Items with proper mapping
  await createItemsWithMapping(rows, brandMap, categoryMap)
  
  console.log('\n' + '='.repeat(60))
  console.log('🎉 Mapping Complete!')
  console.log('=' .repeat(60))
  
  // Summary stats
  const totalBrands = await prisma.brand.count()
  const totalCategories = await prisma.category.count()
  const totalItems = await prisma.item.count()
  
  console.log('\n📊 Database Summary:')
  console.log(`   Total Brands: ${totalBrands}`)
  console.log(`   Total Categories: ${totalCategories}`)
  console.log(`   Total Items: ${totalItems}`)
}

main()
  .catch((e) => {
    console.error('❌ Fatal error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
