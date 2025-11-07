import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Get current PO
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        vendor: true,
        items: {
          include: {
            item: true
          }
        }
      }
    })

    if (!purchaseOrder) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    if (purchaseOrder.status !== 'DRAFT') {
      return NextResponse.json(
        { error: 'Only draft purchase orders can be submitted' },
        { status: 400 }
      )
    }

    // Validate PO has items
    if (purchaseOrder.items.length === 0) {
      return NextResponse.json(
        { error: 'Purchase order must have at least one item' },
        { status: 400 }
      )
    }

    // Update PO status to SUBMITTED
    const updatedPO = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: 'SUBMITTED',
        submittedAt: new Date(),
        submittedBy: session.user.id
      },
      include: {
        vendor: true,
        items: {
          include: {
            item: true
          }
        }
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'SUBMIT',
        module: 'PURCHASE_ORDER',
        description: `Submitted purchase order ${purchaseOrder.poNumber} for approval`,
        oldData: { status: 'DRAFT' },
        newData: { status: 'SUBMITTED', submittedBy: session.user.id }
      }
    })

    // TODO: Send notification to approvers

    return NextResponse.json({
      message: 'Purchase order submitted for approval',
      purchaseOrder: updatedPO
    })

  } catch (error) {
    console.error('Error submitting purchase order:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}