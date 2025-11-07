import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('pos:access')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const storeId = searchParams.get('storeId') || session.user.store?.id
    const limit = parseInt(searchParams.get('limit') || '1000')

    // Build where clause
    const where: Record<string, unknown> = {
      isActive: true
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { barcode: { contains: search, mode: 'insensitive' } }
      ]
    }

    const items = await prisma.item.findMany({
      where,
      select: {
        id: true,
        sku: true,
        name: true,
        sellingPrice: true,
        barcode: true,
        category: {
          select: { name: true }
        },
        brand: {
          select: { name: true }
        },
        // Get inventory for the specific store
        inventory: storeId ? {
          where: { storeId },
          select: {
            quantity: true,
            reservedQty: true
          }
        } : false
      },
      orderBy: { name: 'asc' },
      take: limit
    })

    // Transform data for POS usage
    const posItems = items.map(item => ({
      id: item.id,
      sku: item.sku,
      name: item.name,
      sellingPrice: Number(item.sellingPrice),
      barcode: item.barcode,
      category: item.category,
      brand: item.brand,
      inventory: item.inventory?.[0] ? {
        quantity: Number(item.inventory[0].quantity),
        reservedQty: Number(item.inventory[0].reservedQty)
      } : { quantity: 0, reservedQty: 0 }
    }))

    return NextResponse.json({ items: posItems })

  } catch (error) {
    console.error('POS items fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}