#!/usr/bin/env tsx
import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

function usage() {
  console.log('Usage: tsx scripts/import_reco_csv.ts --file <csv-path> [--limit N] [--apply]')
}

function parseArgs() {
  const args = process.argv.slice(2)
  const out: { file: string; limit: number; apply: boolean; createStores: boolean } = { file: '', limit: 20, apply: false, createStores: false }
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--file' && args[i + 1]) {
      out.file = args[i + 1]
      i++
    } else if (a === '--limit' && args[i + 1]) {
      out.limit = Number(args[i + 1])
      i++
    } else if (a === '--apply') {
      out.apply = true
    } else if (a === '--create-stores') {
      out.createStores = true
    } else if (a === '--help' || a === '-h') {
      usage()
      process.exit(0)
    }
  }
  return out
}

function findHeaderLine(lines: string[]) {
  return lines.findIndex((l) => /\bCompany Name\b/.test(l) && /\bBARCODE\b/.test(l) && /Item Name/.test(l))
}

function toNumber(v: any) {
  if (v == null || v === '') return 0
  const n = Number(String(v).replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? n : 0
}

function normalizeStoreCode(name: string) {
  if (!name) return ''
  // Uppercase, remove non-alphanumeric characters
  return name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
}

async function run() {
  const { file, limit, apply, createStores } = parseArgs()
  const csvPath = file || path.resolve(process.cwd(), 'RECO 3M 27-10-25 (1).csv')

  if (!fs.existsSync(csvPath)) {
    console.error('CSV file not found:', csvPath)
    usage()
    process.exit(1)
  }

  const raw = fs.readFileSync(csvPath, 'utf8')
  const lines = raw.split(/\r?\n/)
  const headerLineIndex = findHeaderLine(lines)
  if (headerLineIndex === -1) {
    console.error('Could not find header row (Company Name / BARCODE / Item Name).')
    process.exit(1)
  }

  // Parse header using csv-parse to handle quotes
  const headerRow = parse(lines[headerLineIndex], { relax_column_count: true })[0]
  const dataText = lines.slice(headerLineIndex + 1).join('\n')
  // The line above the header often contains the per-warehouse names (e.g. WAREHOUSE, HALDWANI...)
  const locationNamesLine = (headerLineIndex - 1 >= 0) ? lines[headerLineIndex - 1] : ''
  const rawLocationTokens = locationNamesLine.split(',').map(s => String(s || '').trim()).filter(Boolean)
  const records = parse(dataText, { relax_column_count: true, skip_empty_lines: true })

  // Build objects mapping header->value (preserve multiple 'Closing' occurrences by index)
  const headerToIndexes: Record<string, number[]> = {}
  headerRow.forEach((h: string, idx: number) => {
    const key = String(h).trim()
    if (!headerToIndexes[key]) headerToIndexes[key] = []
    headerToIndexes[key].push(idx)
  })

  const barcodeIdx = (headerToIndexes['BARCODE'] && headerToIndexes['BARCODE'][0]) ?? -1
  const nameCandidates = ['Item Name CHECK DUPLICATE', 'Item Name', 'Item Name ']
  let nameIdx = -1
  for (const k of nameCandidates) {
    if (headerToIndexes[k]) { nameIdx = headerToIndexes[k][0]; break }
  }
  const mrpIdx = (headerToIndexes['MRP/RSP'] && headerToIndexes['MRP/RSP'][0]) ?? -1
  
  // Category hierarchy fields
  const companyIdx = (headerToIndexes['Company Name'] && headerToIndexes['Company Name'][0]) ?? -1
  const divisionIdx = (headerToIndexes['Division'] && headerToIndexes['Division'][0]) ?? -1
  const sectionIdx = (headerToIndexes['Section'] && headerToIndexes['Section'][0]) ?? -1
  const departmentIdx = (headerToIndexes['Department'] && headerToIndexes['Department'][0]) ?? -1

  // Heuristic: take the first 'Closing' column as overall closing quantity
  const closingIdx = (headerToIndexes['Closing'] && headerToIndexes['Closing'][0]) ?? -1

  // Identify per-warehouse groups. Find the index where per-store groups begin.
  const possibleStart = headerRow.findIndex(h => String(h).trim() === 'WH Qty')
  const groupStartIdx = possibleStart >= 0 ? possibleStart : (closingIdx + 1)

  // Determine group size by finding the next occurrence of the same header value
  let groupSize = 0
  if (groupStartIdx >= 0 && groupStartIdx < headerRow.length) {
    const firstVal = headerRow[groupStartIdx]
    let nextIdx = -1
    for (let i = groupStartIdx + 1; i < headerRow.length; i++) {
      if (headerRow[i] === firstVal) { nextIdx = i; break }
    }
    groupSize = nextIdx > groupStartIdx ? (nextIdx - groupStartIdx) : 11 // fallback approx
  }

  // Build list of warehouse/location names by aligning rawLocationTokens to groups
  const locationNames: string[] = []
  if (groupSize > 0) {
    // Count how many groups we have
    const groupsCount = Math.floor((headerRow.length - groupStartIdx) / groupSize)
    // Take last tokens from rawLocationTokens as candidate names
    const candidates = rawLocationTokens.slice(-groupsCount)
    for (let i = 0; i < groupsCount; i++) {
      const name = candidates[i] || `STORE_${i + 1}`
      // normalize names (remove extra spaces)
      locationNames.push(String(name).replace(/\s+/g, ' ').trim())
    }
  }

  const outRows: any[] = []
  const uniqueBrands = new Set<string>()
  const uniqueCategories = new Map<string, { name: string, parent?: string }>()
  
  let rowNum = 0
  for (const rec of records) {
    rowNum++
    // guard short rows
    const barcode = barcodeIdx >= 0 ? String(rec[barcodeIdx] ?? '').trim() : ''
    const name = nameIdx >= 0 ? String(rec[nameIdx] ?? '').trim() : ''
    const mrp = mrpIdx >= 0 ? toNumber(rec[mrpIdx]) : 0
    const closing = closingIdx >= 0 ? toNumber(rec[closingIdx]) : 0
    
    // Extract category hierarchy
    const companyName = companyIdx >= 0 ? String(rec[companyIdx] ?? '').trim() : ''
    const division = divisionIdx >= 0 ? String(rec[divisionIdx] ?? '').trim() : ''
    const section = sectionIdx >= 0 ? String(rec[sectionIdx] ?? '').trim() : ''
    const department = departmentIdx >= 0 ? String(rec[departmentIdx] ?? '').trim() : ''
    
    // Collect brands (use company name as brand)
    if (companyName) uniqueBrands.add(companyName)
    
    // Build category hierarchy: Division > Section > Department
    if (division) {
      uniqueCategories.set(division, { name: division })
      if (section && section !== division) {
        uniqueCategories.set(section, { name: section, parent: division })
        if (department && department !== section) {
          uniqueCategories.set(department, { name: department, parent: section })
        }
      }
    }

    // skip empty rows (no name or barcode)
    if (!name && !barcode) continue

    const item = {
      row: rowNum,
      barcode: barcode || null,
      name: name || null,
      mrp,
      closingQty: closing,
      brand: companyName || null,
      category: department || section || division || null,
      perStore: {} as Record<string, number>
    }
    // extract per-store closing quantities
    if (groupSize > 0 && locationNames.length > 0) {
      for (let g = 0; g < locationNames.length; g++) {
        const baseIdx = groupStartIdx + g * groupSize
        // find index of 'Closing' within the group
        let closingPos = -1
        for (let k = 0; k < groupSize; k++) {
          if (String(headerRow[baseIdx + k]).trim() === 'Closing') { closingPos = baseIdx + k; break }
        }
        if (closingPos >= 0 && closingPos < rec.length) {
          const val = toNumber(rec[closingPos])
          item.perStore[locationNames[g]] = val
        } else {
          item.perStore[locationNames[g]] = 0
        }
      }
    }

    outRows.push(item)
    if (outRows.length >= (apply ? 1000000 : limit)) break
  }

  // Build mapping from CSV location names -> normalized store codes
  const storeMapping: Record<string, string> = {}
  for (const loc of locationNames) {
    storeMapping[loc] = normalizeStoreCode(loc)
  }

  const summary = {
    sourceFile: csvPath,
    totalRowsParsed: records.length,
    itemsFound: outRows.length,
    locationNames,
    groupStartIdx,
    groupSize,
    storeMapping,
    sample: outRows.slice(0, limit)
  }

  const tmpDir = path.resolve(process.cwd(), 'tmp')
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir)
  const previewPath = path.join(tmpDir, 'reco_dryrun_preview.json')
  fs.writeFileSync(previewPath, JSON.stringify(summary, null, 2), 'utf8')

  console.log(`Dry-run preview saved to: ${previewPath}`)
  console.log(`Total CSV rows: ${records.length}, parsed items: ${outRows.length}`)

  if (!apply) {
    const perstorePreviewPath = path.join(tmpDir, 'reco_perstore_preview.json')
    fs.writeFileSync(perstorePreviewPath, JSON.stringify(summary, null, 2), 'utf8')
    console.log(`Per-store dry-run preview saved to: ${perstorePreviewPath}`)
    console.log(`Total CSV rows: ${records.length}, parsed items: ${outRows.length}`)
    console.log('Sample (first', limit, 'rows):')
    console.log(JSON.stringify(summary.sample, null, 2))
    console.log('\nIf mapping looks good, re-run with --apply to write to DB (this will perform upserts).')
    await prisma.$disconnect()
    process.exit(0)
  }

  // APPLY MODE: create mapping to actual store IDs, optionally create missing stores
  const storeCodeToId: Record<string, string> = {}
  for (const [csvName, code] of Object.entries(summary.storeMapping || {})) {
    const store = await prisma.store.findFirst({ where: { code } })
    if (store) storeCodeToId[code] = store.id
    else if (createStores) {
      const created = await prisma.store.create({ data: { code, name: csvName, type: 'OWNED', status: 'ACTIVE' } })
      storeCodeToId[code] = created.id
      console.log('Created store for', csvName, 'code', code)
    } else {
      console.warn(`Store with code ${code} not found and --create-stores not specified; inventory for ${csvName} will be skipped`)
    }
  }

  // Upsert brands
  console.log(`\n🏷️ Upserting ${uniqueBrands.size} brands...`)
  const brandMap = new Map<string, string>() // brand name -> brand id
  let brandCount = 0
  for (const brandName of uniqueBrands) {
    const brand = await prisma.brand.upsert({
      where: { name: brandName },
      update: {},
      create: {
        name: brandName,
        isActive: true
      }
    })
    brandMap.set(brandName, brand.id)
    brandCount++
    if (brandCount % 10 === 0) {
      console.log(`  Brands processed: ${brandCount}/${uniqueBrands.size}`)
    }
  }
  console.log(`✅ Completed ${brandCount} brands`)
  
  // Upsert categories in hierarchy order
  console.log(`\n📂 Upserting ${uniqueCategories.size} categories...`)
  const categoryMap = new Map<string, string>() // category name -> category id
  
  // Helper to create slug from name
  const makeSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  
  // First pass: create top-level categories (no parent)
  for (const [catName, catInfo] of uniqueCategories) {
    if (!catInfo.parent) {
      const category = await prisma.category.upsert({
        where: { slug: makeSlug(catName) },
        update: {},
        create: {
          name: catName,
          slug: makeSlug(catName),
          isActive: true
        }
      })
      categoryMap.set(catName, category.id)
    }
  }
  
  // Second pass: create child categories
  for (const [catName, catInfo] of uniqueCategories) {
    if (catInfo.parent) {
      const parentId = categoryMap.get(catInfo.parent)
      const category = await prisma.category.upsert({
        where: { slug: makeSlug(catName) },
        update: {},
        create: {
          name: catName,
          slug: makeSlug(catName),
          parentId: parentId || null,
          isActive: true
        }
      })
      categoryMap.set(catName, category.id)
    }
  }
  console.log(`✅ Completed ${uniqueCategories.size} categories`)

  // Now upsert items with brand and category relationships
  console.log(`\n📦 Upserting ${outRows.length} items with relationships...`)
  let appliedRows = 0
  let skippedRows = 0

  for (let i = 0; i < outRows.length; i++) {
    const row = outRows[i]
    if (!row.barcode && !row.name) {
      skippedRows++
      continue
    }

    const sku = row.barcode || `ITEM-${row.row}`
    const brandId = row.brand ? brandMap.get(row.brand) : null
    const categoryId = row.category ? categoryMap.get(row.category) : null

    // Upsert item with brand and category
    await prisma.$transaction(async (tx) => {
      const item = await tx.item.upsert({
        where: { sku },
        update: {
          name: row.name || sku,
          mrp: row.mrp,
          sellingPrice: row.mrp,
          costPrice: row.mrp * 0.7, // estimate
          brandId,
          categoryId
        },
        create: {
          sku,
          name: row.name || sku,
          mrp: row.mrp,
          sellingPrice: row.mrp,
          costPrice: row.mrp * 0.7,
          brandId,
          categoryId,
          isActive: true,
          trackStock: true
        }
      })

      // Upsert per-store inventory
      for (const [storeCode, qty] of Object.entries(row.perStore)) {
        const storeId = storeCodeToId[storeCode]
        if (!storeId) continue
        
        const qtyNum = typeof qty === 'number' ? qty : Number(qty) || 0

        const existing = await tx.inventory.findFirst({
          where: { storeId, itemId: item.id, batchNo: null }
        })

        if (existing) {
          await tx.inventory.update({
            where: { id: existing.id },
            data: {
              quantity: qtyNum,
              avgCost: row.mrp * 0.7,
              lastCost: row.mrp * 0.7
            }
          })
        } else {
          await tx.inventory.create({
            data: {
              storeId,
              itemId: item.id,
              quantity: qtyNum,
              reservedQty: 0,
              avgCost: row.mrp * 0.7,
              lastCost: row.mrp * 0.7
            }
          })
        }
      }
    })

    appliedRows++
    if (appliedRows % 100 === 0) {
      console.log(`  Progress: ${appliedRows}/${outRows.length}`)
    }
  }

  console.log(`\n✅ Import complete!`)
  console.log(`   Brands: ${brandCount}`)
  console.log(`   Categories: ${uniqueCategories.size}`)
  console.log(`   Items applied: ${appliedRows}`)
  console.log(`   Skipped: ${skippedRows}`)
  
  await prisma.$disconnect()
}

run().catch((err) => {
  console.error('Fatal error:', err)
  process.exit(1)
})
