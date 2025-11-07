import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Search items by barcode or SKU
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')

    if (!query) {
      return NextResponse.json({ error: 'Search query required' }, { status: 400 })
    }

    console.log('Searching for:', query)

    // Try exact SKU match first (since most items in your DB have SKU, not barcode)
    let item = await prisma.item.findFirst({
      where: {
        sku: query,
        isActive: true
      },
      select: {
        id: true,
        sku: true,
        name: true,
        barcode: true,
        mrp: true,
        costPrice: true,
        sellingPrice: true
      }
    })

    // If not found by SKU, try exact barcode match
    if (!item) {
      item = await prisma.item.findFirst({
        where: {
          barcode: query,
          isActive: true
        },
        select: {
          id: true,
          sku: true,
          name: true,
          barcode: true,
          mrp: true,
          costPrice: true,
          sellingPrice: true
        }
      })
    }

    // If still not found, try partial matching on all fields
    if (!item) {
      item = await prisma.item.findFirst({
        where: {
          OR: [
            { sku: { contains: query } },
            { barcode: { contains: query } },
            { name: { contains: query } }
          ],
          isActive: true
        },
        select: {
          id: true,
          sku: true,
          name: true,
          barcode: true,
          mrp: true,
          costPrice: true,
          sellingPrice: true
        }
      })
    }

    if (!item) {
      console.log('Item not found for query:', query)
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    console.log('Found item:', item)
    return NextResponse.json(item)
  } catch (error) {
    console.error('Item search error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
