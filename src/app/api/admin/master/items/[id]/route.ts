import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const itemUpdateSchema = z.object({
  sku: z.string().min(1, 'SKU is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  barcode: z.string().optional(),
  mrp: z.number().min(0, 'MRP must be positive'),
  sellingPrice: z.number().min(0, 'Selling price must be positive'),
  costPrice: z.number().min(0, 'Cost price must be positive'),
  categoryId: z.string().optional(),
  brandId: z.string().optional(),
  taxId: z.string().optional(),
  isActive: z.boolean().default(true),
  isOnline: z.boolean().default(true),
  trackStock: z.boolean().default(true)
})

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const item = await prisma.item.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        tax: { select: { id: true, name: true, rate: true } }
      }
    })

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    return NextResponse.json(item)
  } catch (error) {
    console.error('Item fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const validatedData = itemUpdateSchema.parse(body)

    // Check if item exists
    const existingItem = await prisma.item.findUnique({
      where: { id }
    })

    if (!existingItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    // Check if SKU already exists (if changed)
    if (validatedData.sku !== existingItem.sku) {
      const skuExists = await prisma.item.findUnique({
        where: { sku: validatedData.sku }
      })

      if (skuExists) {
        return NextResponse.json({ error: 'SKU already exists' }, { status: 400 })
      }
    }

    // Check if barcode already exists (if changed and provided)
    if (validatedData.barcode && validatedData.barcode !== existingItem.barcode) {
      const barcodeExists = await prisma.item.findUnique({
        where: { barcode: validatedData.barcode }
      })

      if (barcodeExists) {
        return NextResponse.json({ error: 'Barcode already exists' }, { status: 400 })
      }
    }

    const updatedItem = await prisma.item.update({
      where: { id },
      data: {
        ...validatedData,
        updatedBy: session.user.id
      },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        tax: { select: { id: true, name: true, rate: true } }
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        module: 'ITEMS',
        description: `Updated item: ${updatedItem.name}`,
        oldData: existingItem,
        newData: updatedItem
      }
    })

    return NextResponse.json(updatedItem)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Item update error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    // Check if item exists
    const existingItem = await prisma.item.findUnique({
      where: { id }
    })

    if (!existingItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    // Check if item is used in any transactions (prevent deletion if in use)
    const [saleItemCount, purchaseOrderItemCount] = await Promise.all([
      prisma.saleItem.count({ where: { itemId: id } }),
      prisma.purchaseOrderItem.count({ where: { itemId: id } })
    ])

    if (saleItemCount > 0 || purchaseOrderItemCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete item that has been used in transactions. Consider deactivating instead.' },
        { status: 400 }
      )
    }

    // Soft delete by setting isActive to false instead of hard delete
    const deletedItem = await prisma.item.update({
      where: { id },
      data: {
        isActive: false,
        updatedBy: session.user.id
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'DELETE',
        module: 'ITEMS',
        description: `Deleted item: ${existingItem.name}`,
        oldData: existingItem
      }
    })

    return NextResponse.json({ message: 'Item deleted successfully', item: deletedItem })
  } catch (error) {
    console.error('Item deletion error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}