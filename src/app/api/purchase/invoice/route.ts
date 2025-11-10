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

    const body = await request.json()
    
    const {
      vendorId,
      vendorInvoiceNo,
      myInvoiceNo,
      invoiceDate,
      purchaseDate,
      items,
      subtotal,
      totalDiscount,
      totalTax,
      grandTotal
    } = body

    // Validate required fields
    if (!vendorId || !vendorInvoiceNo || !items || items.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Create purchase invoice with items and update inventory in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create purchase invoice
      const invoice = await tx.purchaseInvoice.create({
        data: {
          invoiceNo: myInvoiceNo,
          vendorInvoiceNo,
          vendorId,
          invoiceDate: new Date(invoiceDate),
          purchaseDate: new Date(purchaseDate),
          subtotal: Number(subtotal),
          discountTotal: Number(totalDiscount),
          taxTotal: Number(totalTax),
          total: Number(grandTotal),
          status: 'RECEIVED',
          createdBy: session.user.id
        }
      })

      // Create invoice items and update inventory
      for (const item of items) {
        // Create invoice item
        await tx.purchaseInvoiceItem.create({
          data: {
            purchaseInvoiceId: invoice.id,
            itemId: item.itemId,
            storeId: item.storeId,
            brandId: item.brandId || null,
            quantity: Number(item.quantity),
            rate: Number(item.rate),
            mrp: Number(item.mrp),
            discount1: Number(item.discount1 || 0),
            discount1Type: item.discount1Type || 'percent',
            discount2: Number(item.discount2 || 0),
            discount2Type: item.discount2Type || 'percent',
            discount3: Number(item.discount3 || 0),
            discount3Type: item.discount3Type || 'percent',
            discount4: Number(item.discount4 || 0),
            discount4Type: item.discount4Type || 'percent',
            taxPercent: Number(item.taxPercent),
            taxAmount: Number(item.taxAmount),
            total: Number(item.total)
          }
        })

        // Update or create inventory
        const existingInventory = await tx.inventory.findFirst({
          where: {
            storeId: item.storeId,
            itemId: item.itemId,
            batchNo: null
          }
        })

        if (existingInventory) {
          const oldQuantity = Number(existingInventory.quantity)
          const oldAvgCost = Number(existingInventory.avgCost)
          const newQuantity = Number(item.quantity)
          const newRate = Number(item.rate)
          
          await tx.inventory.update({
            where: { id: existingInventory.id },
            data: {
              quantity: oldQuantity + newQuantity,
              lastCost: newRate,
              avgCost: (oldAvgCost * oldQuantity + newRate * newQuantity) / 
                       (oldQuantity + newQuantity)
            }
          })
        } else {
          await tx.inventory.create({
            data: {
              storeId: item.storeId,
              itemId: item.itemId,
              quantity: item.quantity,
              reservedQty: 0,
              avgCost: item.rate,
              lastCost: item.rate
            }
          })
        }

        // Create stock movement record
        await tx.stockMovement.create({
          data: {
            type: 'IN',
            itemId: item.itemId,
            toStoreId: item.storeId,
            quantity: item.quantity,
            unitCost: item.rate,
            referenceType: 'PURCHASE',
            referenceId: invoice.id,
            reason: `Purchase Invoice: ${invoice.invoiceNo}`
          }
        })
      }

      return invoice
    })

    return NextResponse.json({
      success: true,
      invoice: result
    })

  } catch (error) {
    console.error('Purchase invoice creation error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Failed to create purchase invoice'
    return NextResponse.json(
      { error: errorMessage, details: error },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const invoices = await prisma.purchaseInvoice.findMany({
      include: {
        vendor: {
          select: {
            code: true,
            name: true
          }
        },
        items: {
          include: {
            item: {
              select: {
                sku: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.purchaseInvoice.count()

    return NextResponse.json({
      invoices,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Purchase invoices fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
