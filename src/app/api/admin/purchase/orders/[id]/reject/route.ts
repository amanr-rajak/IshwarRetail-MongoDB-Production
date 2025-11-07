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
    const { rejectionReason, rejectionNotes } = await request.json()

    if (!rejectionReason) {
      return NextResponse.json(
        { error: 'Rejection reason is required' },
        { status: 400 }
      )
    }

    // Check if user has approval permission
    const hasApprovalPermission = session.user.permissions?.includes('purchase:approve')
    if (!hasApprovalPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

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

    if (purchaseOrder.status !== 'SUBMITTED') {
      return NextResponse.json(
        { error: 'Only submitted purchase orders can be rejected' },
        { status: 400 }
      )
    }

    // Update PO status to DRAFT (so it can be modified and resubmitted)
    const updatedPO = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: 'DRAFT',
        rejectedAt: new Date(),
        rejectedBy: session.user.id,
        rejectionReason,
        rejectionNotes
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
        action: 'REJECT',
        module: 'PURCHASE_ORDER',
        description: `Rejected purchase order ${purchaseOrder.poNumber}: ${rejectionReason}`,
        oldData: { status: 'SUBMITTED' },
        newData: { 
          status: 'DRAFT', 
          rejectedBy: session.user.id, 
          rejectionReason,
          rejectionNotes 
        }
      }
    })

    // TODO: Send notification to creator about rejection with reason

    return NextResponse.json({
      message: 'Purchase order rejected successfully',
      purchaseOrder: updatedPO
    })

  } catch (error) {
    console.error('Error rejecting purchase order:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}