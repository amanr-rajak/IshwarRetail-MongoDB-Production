import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const invoice = await prisma.purchaseInvoice.findUnique({
      where: { id },
      include: {
        vendor: true,
        items: {
          include: {
            item: true,
            store: true
          }
        }
      }
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // Fetch brands separately
    const itemsWithBrands = await Promise.all(
      invoice.items.map(async (item) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const itemData = item as any // Type cast to access new fields not yet in generated types
        const brand = itemData.brandId 
          ? await prisma.brand.findUnique({ where: { id: itemData.brandId } })
          : null
        
        return {
          id: item.id,
          item: item.item,
          store: item.store,
          brand: brand ? { name: brand.name } : null,
          size: itemData.size,
          quantity: Number(item.quantity),
          rate: Number(item.rate),
          mrp: Number(item.mrp),
          discount1: Number(item.discount1),
          discount1Type: item.discount1Type,
          discount2: Number(item.discount2),
          discount2Type: item.discount2Type,
          discount3: Number(item.discount3),
          discount3Type: item.discount3Type,
          discount4: Number(item.discount4),
          discount4Type: item.discount4Type,
          taxPercent: Number(item.taxPercent),
          taxAmount: Number(item.taxAmount),
          total: Number(item.total)
        }
      })
    )

    const formattedInvoice = {
      id: invoice.id,
      vendorInvoiceNo: invoice.vendorInvoiceNo,
      myInvoiceNo: invoice.invoiceNo,
      invoiceDate: invoice.invoiceDate,
      purchaseDate: invoice.purchaseDate,
      vendor: {
        id: invoice.vendor.id,
        code: invoice.vendor.code,
        name: invoice.vendor.name,
        gstNo: invoice.vendor.gstNo,
        phone: invoice.vendor.phone,
        email: invoice.vendor.email
      },
      items: itemsWithBrands,
      subtotal: Number(invoice.subtotal),
      totalDiscount: Number(invoice.discountTotal),
      totalTax: Number(invoice.taxTotal),
      grandTotal: Number(invoice.total),
      createdAt: invoice.createdAt,
      createdBy: null
    }

    return NextResponse.json(formattedInvoice)
  } catch (error) {
    console.error('Error fetching invoice:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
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

    // Check if invoice exists
    const existingInvoice = await prisma.purchaseInvoice.findUnique({
      where: { id },
      include: { items: true }
    })

    if (!existingInvoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // Update invoice within a transaction
    const updatedInvoice = await prisma.$transaction(async (tx) => {
      // Delete existing items
      await tx.purchaseInvoiceItem.deleteMany({
        where: { purchaseInvoiceId: id }
      })

      // Reverse inventory changes from old items
      for (const oldItem of existingInvoice.items) {
        await tx.inventory.updateMany({
          where: {
            storeId: oldItem.storeId,
            itemId: oldItem.itemId
          },
          data: {
            quantity: {
              decrement: oldItem.quantity
            }
          }
        })

        // Create stock movement for reversal
        await tx.stockMovement.create({
          data: {
            type: 'OUT',
            itemId: oldItem.itemId,
            fromStoreId: oldItem.storeId,
            quantity: oldItem.quantity,
            unitCost: oldItem.rate,
            referenceType: 'PURCHASE_UPDATE_REVERSAL',
            referenceId: id,
            reason: `Reversal for invoice update: ${myInvoiceNo}`,
            createdBy: session.user.id
          }
        })
      }

      // Update the invoice
      const invoice = await tx.purchaseInvoice.update({
        where: { id },
        data: {
          vendorId,
          vendorInvoiceNo,
          invoiceNo: myInvoiceNo,
          invoiceDate: new Date(invoiceDate),
          purchaseDate: new Date(purchaseDate),
          subtotal: Number(subtotal),
          discountTotal: Number(totalDiscount),
          taxTotal: Number(totalTax),
          total: Number(grandTotal)
        }
      })

      // Create new items
      for (const item of items) {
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
            discount1Type: item.discount1Type || 'PERCENT',
            discount2: Number(item.discount2 || 0),
            discount2Type: item.discount2Type || 'PERCENT',
            discount3: Number(item.discount3 || 0),
            discount3Type: item.discount3Type || 'PERCENT',
            discount4: Number(item.discount4 || 0),
            discount4Type: item.discount4Type || 'PERCENT',
            taxPercent: Number(item.taxPercent),
            taxAmount: Number(item.taxAmount),
            total: Number(item.total)
          }
        })

        // Update inventory
        const inventoryRecord = await tx.inventory.findFirst({
          where: {
            storeId: item.storeId,
            itemId: item.itemId
          }
        })

        if (inventoryRecord) {
          await tx.inventory.update({
            where: { id: inventoryRecord.id },
            data: {
              quantity: {
                increment: item.quantity
              },
              lastCost: item.rate,
              avgCost: item.rate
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

        // Create stock movement
        await tx.stockMovement.create({
          data: {
            type: 'IN',
            itemId: item.itemId,
            toStoreId: item.storeId,
            quantity: item.quantity,
            unitCost: item.rate,
            referenceType: 'PURCHASE_UPDATE',
            referenceId: invoice.id,
            reason: `Updated purchase invoice: ${invoice.invoiceNo}`,
            createdBy: session.user.id
          }
        })
      }

      return invoice
    })

    return NextResponse.json({
      message: 'Invoice updated successfully',
      invoice: updatedInvoice
    })
  } catch (error) {
    console.error('Error updating invoice:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
