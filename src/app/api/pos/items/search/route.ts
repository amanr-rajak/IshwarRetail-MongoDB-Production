import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')

    if (!query || query.length < 2) {
      return NextResponse.json([])
    }

    // Search items by name, SKU, or barcode
    const items = await prisma.item.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: query } },
          { sku: { contains: query } },
          { barcode: { contains: query } }
        ]
      },
      take: 10
    })

    // Get inventory for each item
    const posItems = await Promise.all(
      items.map(async (item) => {
        const inventory = await prisma.inventory.findFirst({
          where: {
            itemId: item.id,
            storeId: session.user.store?.id || ''
          }
        })

        return {
          id: item.id,
          name: item.name,
          sku: item.sku,
          price: Number(item.sellingPrice),
          stock: inventory ? Number(inventory.quantity) : 0,
          barcode: item.barcode
        }
      })
    )

    return NextResponse.json(posItems)

  } catch (error) {
    console.error('POS items search error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}