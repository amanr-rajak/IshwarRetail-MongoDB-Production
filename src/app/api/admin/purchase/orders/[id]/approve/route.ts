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
    const { approvalNotes } = await request.json()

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
        { error: 'Only submitted purchase orders can be approved' },
        { status: 400 }
      )
    }

    // Update PO status to APPROVED
    const updatedPO = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: 'APPROVED',
        approvedAt: new Date(),
        approvedBy: session.user.id,
        approvalNotes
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
        action: 'APPROVE',
        module: 'PURCHASE_ORDER',
        description: `Approved purchase order ${purchaseOrder.poNumber}`,
        oldData: { status: 'SUBMITTED' },
        newData: { status: 'APPROVED', approvedBy: session.user.id, approvalNotes }
      }
    })

    // TODO: Send notification to vendor about approval
    // TODO: Send notification to warehouse for receiving preparation

    return NextResponse.json({
      message: 'Purchase order approved successfully',
      purchaseOrder: updatedPO
    })

  } catch (error) {
    console.error('Error approving purchase order:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}