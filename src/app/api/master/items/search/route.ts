import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Search items by barcode, name, or description
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')

    if (!query) {
      return NextResponse.json({ error: 'Search query required' }, { status: 400 })
    }

    console.log('Searching for:', query)

    // Try exact barcode match first
    let item = await prisma.item.findFirst({
      where: {
        barcode: query,
        isActive: true
      },
      select: {
        id: true,
        name: true,
        barcode: true,
        description: true,
        mrp: true,
        costPrice: true,
        sellingPrice: true,
        brand: { select: { id: true, name: true } }
      }
    })

    // If not found by barcode, try partial matching on all fields
    if (!item) {
      item = await prisma.item.findFirst({
        where: {
          OR: [
            { barcode: { contains: query } },
            { name: { contains: query } },
            { description: { contains: query } }
          ],
          isActive: true
        },
        select: {
          id: true,
          name: true,
          barcode: true,
          description: true,
          mrp: true,
          costPrice: true,
          sellingPrice: true,
          brand: { select: { id: true, name: true } }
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
