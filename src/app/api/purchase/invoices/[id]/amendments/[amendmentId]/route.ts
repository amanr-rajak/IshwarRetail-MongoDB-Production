import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { Decimal } from '@prisma/client/runtime/library'

// Get specific amendment
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; amendmentId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { amendmentId } = await params

    const amendment = await prisma.purchaseInvoiceAmendment.findUnique({
      where: { id: amendmentId },
      include: {
        purchaseInvoice: {
          include: {
            vendor: true
          }
        }
      }
    })

    if (!amendment) {
      return NextResponse.json({ error: 'Amendment not found' }, { status: 404 })
    }

    return NextResponse.json(amendment)
  } catch (error) {
    console.error('Error fetching amendment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Update amendment (approve, reject, apply, etc.)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; amendmentId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { amendmentId } = await params
    const body = await request.json()
    const { action, reason } = body

    // Get amendment
    const amendment = await prisma.purchaseInvoiceAmendment.findUnique({
      where: { id: amendmentId },
      include: {
        purchaseInvoice: {
          include: {
            items: true
          }
        }
      }
    })

    if (!amendment) {
      return NextResponse.json({ error: 'Amendment not found' }, { status: 404 })
    }

    let updateData: any = {}

    switch (action) {
      case 'submit':
        if (amendment.status !== 'DRAFT') {
          return NextResponse.json({ error: 'Amendment must be in draft status' }, { status: 400 })
        }
        updateData = { status: 'SUBMITTED' }
        break

      case 'approve':
        if (amendment.status !== 'SUBMITTED') {
          return NextResponse.json({ error: 'Amendment must be submitted for approval' }, { status: 400 })
        }
        updateData = {
          status: 'APPROVED',
          approvedBy: session.user.id,
          approvedAt: new Date()
        }
        break

      case 'reject':
        if (amendment.status !== 'SUBMITTED') {
          return NextResponse.json({ error: 'Amendment must be submitted for rejection' }, { status: 400 })
        }
        updateData = {
          status: 'REJECTED',
          rejectedBy: session.user.id,
          rejectedAt: new Date(),
          rejectionReason: reason
        }
        break

      case 'apply':
        if (amendment.status !== 'APPROVED') {
          return NextResponse.json({ error: 'Amendment must be approved before applying' }, { status: 400 })
        }

        // Apply the amendment to the original invoice
        const result = await prisma.$transaction(async (tx) => {
          // Update amendment status
          const updatedAmendment = await tx.purchaseInvoiceAmendment.update({
            where: { id: amendmentId },
            data: { status: 'APPLIED' }
          })

          // Apply changes to the invoice based on amendment data
          const amendedData = amendment.amendedData as any

          // Update the main invoice
          await tx.purchaseInvoice.update({
            where: { id: amendment.purchaseInvoiceId },
            data: {
              subtotal: amendedData.subtotal ? new Decimal(amendedData.subtotal) : undefined,
              taxTotal: amendedData.taxTotal ? new Decimal(amendedData.taxTotal) : undefined,
              discountTotal: amendedData.discountTotal ? new Decimal(amendedData.discountTotal) : undefined,
              total: amendment.amendedTotal,
              vendorInvoiceNo: amendedData.vendorInvoiceNo || undefined,
              invoiceDate: amendedData.invoiceDate ? new Date(amendedData.invoiceDate) : undefined,
              purchaseDate: amendedData.purchaseDate ? new Date(amendedData.purchaseDate) : undefined,
              notes: amendedData.notes || undefined
            }
          })

          // Update items if they were modified
          if (amendedData.items) {
            for (const itemUpdate of amendedData.items) {
              await tx.purchaseInvoiceItem.update({
                where: { id: itemUpdate.id },
                data: {
                  quantity: itemUpdate.quantity ? new Decimal(itemUpdate.quantity) : undefined,
                  rate: itemUpdate.rate ? new Decimal(itemUpdate.rate) : undefined,
                  mrp: itemUpdate.mrp ? new Decimal(itemUpdate.mrp) : undefined,
                  discount1: itemUpdate.discount1 ? new Decimal(itemUpdate.discount1) : undefined,
                  discount2: itemUpdate.discount2 ? new Decimal(itemUpdate.discount2) : undefined,
                  discount3: itemUpdate.discount3 ? new Decimal(itemUpdate.discount3) : undefined,
                  discount4: itemUpdate.discount4 ? new Decimal(itemUpdate.discount4) : undefined,
                  taxPercent: itemUpdate.taxPercent ? new Decimal(itemUpdate.taxPercent) : undefined,
                  taxAmount: itemUpdate.taxAmount ? new Decimal(itemUpdate.taxAmount) : undefined,
                  total: itemUpdate.total ? new Decimal(itemUpdate.total) : undefined
                }
              })
            }
          }

          return updatedAmendment
        })

        return NextResponse.json(result)

      case 'cancel':
        if (!['DRAFT', 'SUBMITTED'].includes(amendment.status)) {
          return NextResponse.json({ error: 'Cannot cancel processed amendment' }, { status: 400 })
        }
        updateData = { status: 'CANCELLED' }
        break

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const updatedAmendment = await prisma.purchaseInvoiceAmendment.update({
      where: { id: amendmentId },
      data: updateData
    })

    return NextResponse.json(updatedAmendment)
  } catch (error) {
    console.error('Error updating amendment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Delete amendment (only drafts)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; amendmentId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { amendmentId } = await params

    const amendment = await prisma.purchaseInvoiceAmendment.findUnique({
      where: { id: amendmentId }
    })

    if (!amendment) {
      return NextResponse.json({ error: 'Amendment not found' }, { status: 404 })
    }

    if (amendment.status !== 'DRAFT') {
      return NextResponse.json({ error: 'Can only delete draft amendments' }, { status: 400 })
    }

    await prisma.purchaseInvoiceAmendment.delete({
      where: { id: amendmentId }
    })

    return NextResponse.json({ message: 'Amendment deleted successfully' })
  } catch (error) {
    console.error('Error deleting amendment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}