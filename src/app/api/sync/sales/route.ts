import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

interface SyncSaleItem {
  itemId: string
  barcode?: string
  name: string
  quantity: number
  unitPrice: number
  discountPercent: number
  discountAmount: number
  taxAmount: number
  total: number
}

interface SyncSale {
  localId: string
  saleNumber?: string
  channel: 'POS'
  storeId: string
  customerId?: string
  items: SyncSaleItem[]
  subtotal: number
  taxTotal: number
  discountTotal: number
  total: number
  paymentMethod?: string
  paymentStatus: 'PENDING' | 'PAID'
  notes?: string
  createdAt: string
}

interface SyncResult {
  localId: string
  success: boolean
  saleId?: string
  saleNumber?: string
  error?: string
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { sales } = await request.json() as { sales: SyncSale[] }

    if (!Array.isArray(sales) || sales.length === 0) {
      return NextResponse.json({ error: 'Invalid request: sales array required' }, { status: 400 })
    }

    const results: SyncResult[] = []

    for (const sale of sales) {
      try {
        // Check if sale already exists (by localId stored in notes or saleNumber)
        const existingSale = sale.saleNumber 
          ? await prisma.sale.findUnique({ where: { saleNumber: sale.saleNumber } })
          : null

        if (existingSale) {
          results.push({
            localId: sale.localId,
            success: true,
            saleId: existingSale.id,
            saleNumber: existingSale.saleNumber
          })
          continue
        }

        // Generate sale number if not provided
        const saleNumber = sale.saleNumber || await generateSaleNumber()

        // Validate store exists
        const store = await prisma.store.findUnique({ where: { id: sale.storeId } })
        if (!store) {
          results.push({
            localId: sale.localId,
            success: false,
            error: 'Store not found'
          })
          continue
        }

        // Validate customer if provided
        if (sale.customerId) {
          const customer = await prisma.customer.findUnique({ where: { id: sale.customerId } })
          if (!customer) {
            results.push({
              localId: sale.localId,
              success: false,
              error: 'Customer not found'
            })
            continue
          }
        }

        // Create sale with items in a transaction
        const createdSale = await prisma.$transaction(async (tx) => {
          // Create the sale
          const newSale = await tx.sale.create({
            data: {
              saleNumber,
              channel: sale.channel,
              storeId: sale.storeId,
              customerId: sale.customerId,
              userId: session.user.id,
              status: 'CONFIRMED',
              subtotal: sale.subtotal,
              taxTotal: sale.taxTotal,
              discountTotal: sale.discountTotal,
              total: sale.total,
              paymentStatus: sale.paymentStatus === 'PAID' ? 'PAID' : 'PENDING',
              saleDate: new Date(sale.createdAt),
              notes: `${sale.notes || ''} [Offline Sale: ${sale.localId}]`.trim()
            }
          })

          // Create sale items and update inventory
          for (const item of sale.items) {
            // Validate item exists
            const dbItem = await tx.item.findUnique({ where: { id: item.itemId } })
            if (!dbItem) {
              throw new Error(`Item ${item.itemId} not found`)
            }

            // Create sale item
            await tx.saleItem.create({
              data: {
                saleId: newSale.id,
                itemId: item.itemId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                discountPercent: item.discountPercent,
                discountAmount: item.discountAmount,
                taxAmount: item.taxAmount,
                total: item.total
              }
            })

            // Update inventory
            const inventory = await tx.inventory.findFirst({
              where: {
                storeId: sale.storeId,
                itemId: item.itemId,
                batchNo: null
              }
            })

            if (inventory) {
              const newQuantity = Number(inventory.quantity) - item.quantity
              
              if (newQuantity < 0) {
                console.warn(`⚠️  Negative inventory for item ${item.barcode || item.itemId}: ${newQuantity}`)
              }

              await tx.inventory.update({
                where: { id: inventory.id },
                data: { quantity: newQuantity }
              })
            } else {
              console.warn(`⚠️  No inventory record found for item ${item.barcode || item.itemId} at store ${sale.storeId}`)
            }

            // Create stock movement
            await tx.stockMovement.create({
              data: {
                type: 'OUT',
                itemId: item.itemId,
                toStoreId: sale.storeId,
                quantity: item.quantity,
                unitCost: item.unitPrice,
                referenceType: 'SALE',
                referenceId: newSale.id,
                reason: 'POS Sale',
                createdBy: session.user.id
              }
            })
          }

          return newSale
        })

        // Create audit log
        await prisma.auditLog.create({
          data: {
            userId: session.user.id,
            action: 'SYNC',
            module: 'SALES',
            description: `Synced offline sale: ${createdSale.saleNumber} (local: ${sale.localId})`,
            newData: { ...createdSale, localId: sale.localId }
          }
        })

        results.push({
          localId: sale.localId,
          success: true,
          saleId: createdSale.id,
          saleNumber: createdSale.saleNumber
        })

      } catch (error) {
        console.error(`Failed to sync sale ${sale.localId}:`, error)
        results.push({
          localId: sale.localId,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return NextResponse.json({ results })

  } catch (error) {
    console.error('Sales sync error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function generateSaleNumber(): Promise<string> {
  const count = await prisma.sale.count()
  return `SO${(count + 1).toString().padStart(6, '0')}`
}
