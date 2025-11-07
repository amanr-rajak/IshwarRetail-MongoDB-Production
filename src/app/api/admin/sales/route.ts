import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''

    // Build where clause
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {}

    if (search) {
      where.OR = [
        { saleNumber: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
        { customer: { phone: { contains: search, mode: 'insensitive' } } }
      ]
    }

    if (status) {
      where.status = status
    }

    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          customer: {
            select: { id: true, name: true, phone: true, email: true }
          },
          store: {
            select: { id: true, name: true, code: true }
          },
          user: {
            select: { id: true, name: true, email: true }
          },
          items: {
            include: {
              item: {
                select: { id: true, name: true, sku: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.sale.count({ where })
    ])

    return NextResponse.json({
      sales,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Sales fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    // Validate required fields
    if (!data.items || data.items.length === 0) {
      return NextResponse.json({ error: 'At least one item is required' }, { status: 400 })
    }

    if (!data.storeId) {
      return NextResponse.json({ error: 'Store is required' }, { status: 400 })
    }

    // Generate sale number
    const saleCount = await prisma.sale.count()
    const saleNumber = `SALE-${String(saleCount + 1).padStart(6, '0')}`

    // Calculate totals
    let subtotal = 0
    let taxTotal = 0

    for (const item of data.items) {
      if (!item.itemId || item.quantity <= 0 || item.unitPrice <= 0) {
        return NextResponse.json({ error: 'Invalid item data' }, { status: 400 })
      }

      const itemTotal = item.quantity * item.unitPrice
      const itemDiscount = (itemTotal * (item.discountPercent || 0)) / 100
      const netAmount = itemTotal - itemDiscount
      
      subtotal += netAmount
      taxTotal += item.taxAmount || 0
    }

    const total = subtotal + taxTotal - (data.discountAmount || 0)

    // Create sale with transaction
    const sale = await prisma.$transaction(async (tx) => {
      // Create the sale
      const newSale = await tx.sale.create({
        data: {
          saleNumber,
          channel: data.channel || 'ADMIN',
          storeId: data.storeId,
          customerId: data.customerId || null,
          userId: session.user.id,
          status: data.status || 'CONFIRMED',
          subtotal,
          taxTotal,
          discountTotal: data.discountAmount || 0,
          total,
          paymentStatus: data.paymentStatus || 'PENDING',
          notes: data.notes,
          items: {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            create: data.items.map((item: any) => ({
              itemId: item.itemId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              discountPercent: item.discountPercent || 0,
              discountAmount: (item.quantity * item.unitPrice * (item.discountPercent || 0)) / 100,
              taxAmount: item.taxAmount || 0,
              total: (item.quantity * item.unitPrice) - ((item.quantity * item.unitPrice * (item.discountPercent || 0)) / 100) + (item.taxAmount || 0)
            }))
          }
        },
        include: {
          customer: {
            select: { id: true, name: true, phone: true, email: true }
          },
          store: {
            select: { id: true, name: true, code: true }
          },
          items: {
            include: {
              item: {
                select: { id: true, name: true, sku: true }
              }
            }
          }
        }
      })

      // Update inventory for each item
      for (const item of data.items) {
        const inventory = await tx.inventory.findFirst({
          where: {
            itemId: item.itemId,
            storeId: data.storeId
          }
        })

        if (inventory) {
          // Check if sufficient stock
          if (inventory.quantity < item.quantity) {
            throw new Error(`Insufficient stock for item ${item.itemId}`)
          }

          // Update inventory
          await tx.inventory.update({
            where: { id: inventory.id },
            data: {
              quantity: { decrement: item.quantity }
            }
          })

          // Create stock movement
          await tx.stockMovement.create({
            data: {
              type: 'OUT',
              itemId: item.itemId,
              fromStoreId: data.storeId,
              quantity: item.quantity,
              unitCost: item.unitPrice,
              referenceType: 'SALE',
              referenceId: newSale.id,
              createdBy: session.user.id
            }
          })
        } else {
          throw new Error(`No inventory found for item ${item.itemId}`)
        }
      }

      return newSale
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'SALES',
        description: `Created sale: ${sale.saleNumber}`,
        newData: sale
      }
    })

    return NextResponse.json(sale, { status: 201 })
  } catch (error) {
    console.error('Sale creation error:', error)
    const message = error instanceof Error ? error.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
