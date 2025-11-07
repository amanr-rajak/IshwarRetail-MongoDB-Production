#!/usr/bin/env tsx
import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function validateImport() {
  const csvPath = path.resolve(process.cwd(), 'RECO 3M 27-10-25 (1).csv')
  
  // Parse CSV
  const raw = fs.readFileSync(csvPath, 'utf8')
  const lines = raw.split(/\r?\n/)
  
  // Find header line
  const headerLineIndex = lines.findIndex((l) => /\bCompany Name\b/.test(l) && /\bBARCODE\b/.test(l))
  console.log(`Header found at line: ${headerLineIndex + 1}`)
  
  const headerRow = parse(lines[headerLineIndex], { relax_column_count: true })[0]
  const dataText = lines.slice(headerLineIndex + 1).join('\n')
  const records = parse(dataText, { relax_column_count: true, skip_empty_lines: true })
  
  console.log(`\nTotal CSV data rows: ${records.length}`)
  
  // Get header indices
  const barcodeIdx = headerRow.findIndex((h: string) => String(h).trim() === 'BARCODE')
  const nameIdx = headerRow.findIndex((h: string) => String(h).trim().includes('Item Name'))
  const mrpIdx = headerRow.findIndex((h: string) => String(h).trim() === 'MRP/RSP')
  const companyIdx = headerRow.findIndex((h: string) => String(h).trim() === 'Company Name')
  const closingIdx = headerRow.findIndex((h: string) => String(h).trim() === 'Closing')
  
  console.log(`\nHeader Indices:`)
  console.log(`- BARCODE: ${barcodeIdx}`)
  console.log(`- Item Name: ${nameIdx}`)
  console.log(`- MRP/RSP: ${mrpIdx}`)
  console.log(`- Company Name: ${companyIdx}`)
  console.log(`- Closing: ${closingIdx}`)
  
  // Sample 5 random rows from CSV
  console.log(`\n=== Sample CSV Rows ===`)
  const sampleIndices = [0, 1, 2, Math.floor(records.length / 2), records.length - 1]
  
  for (const idx of sampleIndices) {
    if (idx < records.length) {
      const rec = records[idx]
      const barcode = rec[barcodeIdx]
      const name = rec[nameIdx]
      const mrp = rec[mrpIdx]
      const company = rec[companyIdx]
      const closing = rec[closingIdx]
      
      console.log(`\nCSV Row ${idx + 1}:`)
      console.log(`  Barcode: ${barcode}`)
      console.log(`  Name: ${name}`)
      console.log(`  Company: ${company}`)
      console.log(`  MRP: ${mrp}`)
      console.log(`  Closing: ${closing}`)
      
      // Find in database
      const dbItem = await prisma.item.findFirst({
        where: { sku: String(barcode).trim() },
        include: {
          brand: { select: { name: true } },
          inventory: {
            include: {
              store: { select: { code: true } }
            }
          }
        }
      })
      
      if (dbItem) {
        console.log(`  ✅ Found in DB:`)
        console.log(`     SKU: ${dbItem.sku}`)
        console.log(`     Name: ${dbItem.name}`)
        console.log(`     Brand: ${dbItem.brand?.name}`)
        console.log(`     MRP: ${dbItem.mrp}`)
        console.log(`     Inventory:`)
        for (const inv of dbItem.inventory) {
          console.log(`       ${inv.store.code}: ${inv.quantity} units`)
        }
      } else {
        console.log(`  ❌ NOT FOUND in database`)
      }
    }
  }
  
  // Check database totals
  console.log(`\n=== Database Statistics ===`)
  const totalItems = await prisma.item.count()
  const totalBrands = await prisma.brand.count()
  const totalCategories = await prisma.category.count()
  
  console.log(`Total Items: ${totalItems}`)
  console.log(`Total Brands: ${totalBrands}`)
  console.log(`Total Categories: ${totalCategories}`)
  
  // Check inventory per store
  const stores = await prisma.store.findMany()
  console.log(`\n=== Inventory Per Store ===`)
  for (const store of stores) {
    const invCount = await prisma.inventory.count({ where: { storeId: store.id } })
    const totalQty = await prisma.inventory.aggregate({
      where: { storeId: store.id },
      _sum: { quantity: true }
    })
    console.log(`${store.code}: ${invCount} items, ${totalQty._sum.quantity || 0} total units`)
  }
  
  await prisma.$disconnect()
}

validateImport()
