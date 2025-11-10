import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { items, storeId } = await request.json()

    if (!Array.isArray(items) || !storeId) {
      return NextResponse.json({ error: 'Invalid validation request' }, { status: 400 })
    }

    // Validate stock for each item
    const validationResults = await Promise.all(
      items.map(async (item: { itemId: string; quantity: number }) => {
        const inventory = await prisma.inventory.findFirst({
          where: { itemId: item.itemId, storeId },
          include: { item: { select: { name: true, barcode: true, description: true, brand: { select: { id: true, name: true } } } } }
        })

        if (!inventory) {
          return {
            itemId: item.itemId,
            valid: false,
            reason: 'Item not found in inventory',
            availableQuantity: 0,
            requestedQuantity: item.quantity
          }
        }

        // Get active reservations
        const activeReservations = await prisma.$queryRaw<Array<{ totalReserved: number }>>`
          SELECT COALESCE(SUM(quantity), 0) as totalReserved
          FROM stock_reservations 
          WHERE item_id = ${item.itemId}
          AND store_id = ${storeId}
          AND status = 'ACTIVE'
          AND expires_at > NOW()
        `

        const totalReserved = Number(activeReservations[0]?.totalReserved || 0)
        const availableQuantity = Number(inventory.quantity) - totalReserved

        const isValid = availableQuantity >= item.quantity

        return {
          itemId: item.itemId,
          itemName: inventory.item.name,
          barcode: inventory.item.barcode,
          brandName: inventory.item.brand?.name,
          valid: isValid,
          reason: isValid ? null : 'Insufficient stock',
          availableQuantity,
          requestedQuantity: item.quantity,
          totalStock: Number(inventory.quantity),
          reservedQuantity: totalReserved
        }
      })
    )

    const allValid = validationResults.every(result => result.valid)

    return NextResponse.json({
      valid: allValid,
      items: validationResults,
      summary: {
        totalItems: items.length,
        validItems: validationResults.filter(r => r.valid).length,
        invalidItems: validationResults.filter(r => !r.valid).length
      }
    })
  } catch (error) {
    console.error('Inventory validation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// GET endpoint for checking single item stock
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const itemId = searchParams.get('itemId')
    const storeId = searchParams.get('storeId')

    if (!itemId || !storeId) {
      return NextResponse.json({ error: 'Missing itemId or storeId' }, { status: 400 })
    }

    const inventory = await prisma.inventory.findFirst({
      where: { itemId, storeId },
      include: { 
        item: { 
          select: { 
            name: true, 
            barcode: true,
            description: true,
            sellingPrice: true,
            mrp: true,
            trackStock: true,
            allowBackorder: true,
            brand: { select: { id: true, name: true } }
          } 
        } 
      }
    })

    if (!inventory) {
      return NextResponse.json({ error: 'Item not found in inventory' }, { status: 404 })
    }

    // Get active reservations
    const activeReservations = await prisma.$queryRaw<Array<{ totalReserved: number }>>`
      SELECT COALESCE(SUM(quantity), 0) as totalReserved
      FROM stock_reservations 
      WHERE item_id = ${itemId}
      AND store_id = ${storeId}
      AND status = 'ACTIVE'
      AND expires_at > NOW()
    `

    const totalReserved = Number(activeReservations[0]?.totalReserved || 0)
    const availableQuantity = Number(inventory.quantity) - totalReserved

    return NextResponse.json({
      itemId,
      itemName: inventory.item.name,
      barcode: inventory.item.barcode,
      brandName: inventory.item.brand?.name,
      hsnCode: inventory.item.description?.match(/\d{8}/)?.[0] || null,
      sellingPrice: inventory.item.sellingPrice,
      mrp: inventory.item.mrp,
      totalStock: Number(inventory.quantity),
      reservedQuantity: totalReserved,
      availableQuantity,
      trackStock: inventory.item.trackStock,
      allowBackorder: inventory.item.allowBackorder,
      inStock: availableQuantity > 0,
      lowStock: availableQuantity < 5 // Alert threshold
    })
  } catch (error) {
    console.error('Stock check error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}