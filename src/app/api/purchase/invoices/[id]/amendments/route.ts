import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { Decimal } from '@prisma/client/runtime/library'

// Get all amendments for a purchase invoice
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

    const amendments = await prisma.purchaseInvoiceAmendment.findMany({
      where: { purchaseInvoiceId: id },
      orderBy: { amendmentNo: 'asc' }
    })

    return NextResponse.json(amendments)
  } catch (error) {
    console.error('Error fetching amendments:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Create new amendment
export async function POST(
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
      amendmentType,
      reason,
      description,
      originalData,
      amendedData,
      originalTotal,
      amendedTotal
    } = body

    // Validate required fields
    if (!amendmentType || !reason || !originalData || !amendedData) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get the current invoice to verify it exists
    const invoice = await prisma.purchaseInvoice.findUnique({
      where: { id }
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // Get the next amendment number
    const lastAmendment = await prisma.purchaseInvoiceAmendment.findFirst({
      where: { purchaseInvoiceId: id },
      orderBy: { amendmentNo: 'desc' }
    })

    const nextAmendmentNo = lastAmendment ? lastAmendment.amendmentNo + 1 : 1

    // Calculate amount difference
    const amountDifference = new Decimal(amendedTotal).minus(new Decimal(originalTotal))

    // Create amendment
    const amendment = await prisma.purchaseInvoiceAmendment.create({
      data: {
        purchaseInvoiceId: id,
        amendmentNo: nextAmendmentNo,
        amendmentType,
        reason,
        description,
        originalData,
        amendedData,
        originalTotal: new Decimal(originalTotal),
        amendedTotal: new Decimal(amendedTotal),
        amountDifference,
        requestedBy: session.user.id,
        status: 'DRAFT'
      }
    })

    return NextResponse.json(amendment, { status: 201 })
  } catch (error) {
    console.error('Error creating amendment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}