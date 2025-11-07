import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const { items, customerId, paymentMethod, amountTendered, subtotal, taxTotal, total } = data

    // Validate required fields
    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'No items in cart' }, { status: 400 })
    }

    if (!paymentMethod) {
      return NextResponse.json({ error: 'Payment method required' }, { status: 400 })
    }

    // Generate sale number
    const saleCount = await prisma.sale.count()
    const saleNumber = `POS-${String(saleCount + 1).padStart(6, '0')}`

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create the sale
      const sale = await tx.sale.create({
        data: {
          saleNumber,
          channel: 'POS',
          storeId: session.user.store?.id || '',
          customerId,
          userId: session.user.id,
          status: 'CONFIRMED',
          subtotal,
          taxTotal,
          total,
          paymentStatus: 'PAID',
          saleDate: new Date()
        }
      })

      // Create sale items and update inventory
      for (const item of items) {
        // Create sale item
        await tx.saleItem.create({
          data: {
            saleId: sale.id,
            itemId: item.itemId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.total
          }
        })

        // Update inventory - reduce stock
        const inventory = await tx.inventory.findFirst({
          where: {
            itemId: item.itemId,
            storeId: session.user.store?.id || ''
          }
        })

        if (inventory) {
          await tx.inventory.update({
            where: { id: inventory.id },
            data: {
              quantity: {
                decrement: item.quantity
              }
            }
          })
        }

        // Create stock movement record
        await tx.stockMovement.create({
          data: {
            type: 'OUT',
            itemId: item.itemId,
            fromStoreId: session.user.store?.id || '',
            quantity: item.quantity,
            unitCost: item.unitPrice,
            referenceType: 'SALE',
            referenceId: sale.id,
            reason: `POS Sale ${saleNumber}`,
            createdBy: session.user.id
          }
        })
      }

      // Create payment record
      await tx.payment.create({
        data: {
          saleId: sale.id,
          amount: total,
          method: paymentMethod.toUpperCase(),
          status: 'PAID',
          cashTendered: paymentMethod === 'cash' ? amountTendered : null,
          changeGiven: paymentMethod === 'cash' ? (amountTendered - total) : null,
          processedAt: new Date()
        }
      })

      return sale
    })

    return NextResponse.json({
      success: true,
      saleId: result.id,
      saleNumber: result.saleNumber,
      total: result.total
    })

  } catch (error) {
    console.error('POS sale processing error:', error)
    return NextResponse.json(
      { error: 'Failed to process sale' },
      { status: 500 }
    )
  }
}