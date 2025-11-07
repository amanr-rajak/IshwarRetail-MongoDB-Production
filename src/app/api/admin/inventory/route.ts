import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { emitInventoryUpdate } from '@/lib/socket-server'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const storeId = searchParams.get('storeId')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '100')

    const where: {
      storeId?: string
      item?: {
        OR?: Array<{
          name?: { contains: string }
          sku?: { contains: string }
          barcode?: { contains: string }
        }>
      }
    } = {}
    
    if (storeId) {
      where.storeId = storeId
    }

    if (search) {
      where.item = {
        OR: [
          { name: { contains: search } },
          { sku: { contains: search } },
          { barcode: { contains: search } }
        ]
      }
    }

    const inventory = await prisma.inventory.findMany({
      where,
      include: {
        item: {
          select: {
            id: true,
            sku: true,
            name: true,
            sellingPrice: true,
            isActive: true,
            category: {
              select: {
                name: true
              }
            },
            brand: {
              select: {
                name: true
              }
            }
          }
        },
        store: {
          select: {
            id: true,
            name: true,
            code: true
          }
        }
      },
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    // Calculate total quantity across all stores for each item
    const inventoryWithTotals = await Promise.all(
      inventory.map(async (inv) => {
        const totalQty = await prisma.inventory.aggregate({
          where: { itemId: inv.itemId },
          _sum: { quantity: true }
        })
        
        return {
          ...inv,
          totalQuantity: Number(totalQty._sum.quantity || 0)
        }
      })
    )

    const total = await prisma.inventory.count({ where })

    return NextResponse.json({
      data: inventoryWithTotals,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Inventory fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Create or update inventory
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { itemId, storeId, quantity, batchNo, expiryDate } = body

    if (!itemId || !storeId || quantity === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check if inventory exists
    const existingInventory = await prisma.inventory.findFirst({
      where: {
        itemId,
        storeId,
        batchNo: batchNo || null
      }
    })

    let inventory

    if (existingInventory) {
      // Update existing inventory
      inventory = await prisma.inventory.update({
        where: { id: existingInventory.id },
        data: {
          quantity: Number(quantity),
          expiryDate: expiryDate ? new Date(expiryDate) : null
        },
        include: {
          item: {
            select: {
              id: true,
              name: true,
              sku: true
            }
          },
          store: true
        }
      })

      // Emit real-time update
      emitInventoryUpdate({
        action: 'update',
        inventory: {
          id: inventory.id,
          itemId: inventory.itemId,
          storeId: inventory.storeId,
          quantity: Number(inventory.quantity),
          item: inventory.item
        },
        storeId: inventory.storeId
      })
    } else {
      // Create new inventory record
      inventory = await prisma.inventory.create({
        data: {
          itemId,
          storeId,
          quantity: Number(quantity),
          reservedQty: 0,
          avgCost: 0,
          lastCost: 0,
          batchNo: batchNo || null,
          expiryDate: expiryDate ? new Date(expiryDate) : null
        },
        include: {
          item: {
            select: {
              id: true,
              name: true,
              sku: true
            }
          },
          store: true
        }
      })

      // Emit real-time update
      emitInventoryUpdate({
        action: 'create',
        inventory: {
          id: inventory.id,
          itemId: inventory.itemId,
          storeId: inventory.storeId,
          quantity: Number(inventory.quantity),
          item: inventory.item
        },
        storeId: inventory.storeId
      })
    }

    // Calculate total quantity across all stores
    const totalQty = await prisma.inventory.aggregate({
      where: { itemId: inventory.itemId },
      _sum: { quantity: true }
    })

    return NextResponse.json({
      ...inventory,
      totalQuantity: Number(totalQty._sum.quantity || 0)
    }, { status: existingInventory ? 200 : 201 })

  } catch (error) {
    console.error('Inventory create/update error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Adjust inventory (for stock adjustments)
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { id, adjustmentQty, reason } = body

    if (!id || adjustmentQty === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const existingInventory = await prisma.inventory.findUnique({
      where: { id },
      include: {
        item: {
          select: {
            id: true,
            name: true,
            sku: true
          }
        },
        store: true
      }
    })

    if (!existingInventory) {
      return NextResponse.json({ error: 'Inventory not found' }, { status: 404 })
    }

    // Calculate new quantity
    const newQuantity = Number(existingInventory.quantity) + Number(adjustmentQty)

    if (newQuantity < 0) {
      return NextResponse.json({ error: 'Adjustment would result in negative inventory' }, { status: 400 })
    }

    // Update inventory
    const inventory = await prisma.inventory.update({
      where: { id },
      data: {
        quantity: newQuantity
      },
      include: {
        item: {
          select: {
            id: true,
            name: true,
            sku: true
          }
        },
        store: true
      }
    })

    // Create stock movement record
    await prisma.stockMovement.create({
      data: {
        type: 'ADJUSTMENT',
        itemId: inventory.itemId,
        toStoreId: inventory.storeId,
        quantity: Math.abs(Number(adjustmentQty)),
        unitCost: Number(inventory.lastCost),
        referenceType: 'ADJUSTMENT',
        reason: reason || 'Manual adjustment',
        createdBy: session.user.id
      }
    })

    // Emit real-time update
    emitInventoryUpdate({
      action: 'adjust',
      inventory: {
        id: inventory.id,
        itemId: inventory.itemId,
        storeId: inventory.storeId,
        quantity: Number(inventory.quantity),
        item: inventory.item
      },
      storeId: inventory.storeId
    })

    // Calculate total quantity
    const totalQty = await prisma.inventory.aggregate({
      where: { itemId: inventory.itemId },
      _sum: { quantity: true }
    })

    return NextResponse.json({
      ...inventory,
      totalQuantity: Number(totalQty._sum.quantity || 0)
    })

  } catch (error) {
    console.error('Inventory adjustment error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
