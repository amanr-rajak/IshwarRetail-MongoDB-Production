import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { PaymentMethod, PaymentStatus } from '@prisma/client'

interface SyncPayment {
  localId: string
  saleLocalId: string
  amount: number
  method: 'CASH' | 'CARD' | 'UPI' | 'WALLET'
  cashTendered?: number
  changeGiven?: number
  cardLast4?: string
  cardType?: string
  transactionId?: string
  status: 'PENDING' | 'COMPLETED' | 'FAILED'
  createdAt: string
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payment = await request.json() as SyncPayment

    // Find the sale by localId in notes
    const sale = await prisma.sale.findFirst({
      where: {
        notes: {
          contains: `[Offline Sale: ${payment.saleLocalId}]`
        }
      }
    })

    if (!sale) {
      return NextResponse.json(
        { error: 'Sale not found. Please sync sales first.' },
        { status: 404 }
      )
    }

    // Check if payment already exists
    const existingPayment = await prisma.payment.findFirst({
      where: {
        saleId: sale.id,
        method: payment.method as PaymentMethod,
        amount: payment.amount
      }
    })

    if (existingPayment) {
      return NextResponse.json({ 
        success: true,
        paymentId: existingPayment.id,
        message: 'Payment already synced'
      })
    }

    // Create the payment
    const createdPayment = await prisma.payment.create({
      data: {
        saleId: sale.id,
        amount: payment.amount,
        method: payment.method as PaymentMethod,
        cashTendered: payment.cashTendered,
        changeGiven: payment.changeGiven,
        cardLast4: payment.cardLast4,
        cardType: payment.cardType,
        transactionId: payment.transactionId,
        status: payment.status === 'COMPLETED' ? 'PAID' as PaymentStatus : 'PENDING' as PaymentStatus,
        processedAt: payment.status === 'COMPLETED' ? new Date(payment.createdAt) : null
      }
    })

    // Update sale payment status
    const salePayments = await prisma.payment.findMany({
      where: { saleId: sale.id }
    })

    const totalPaid = salePayments.reduce(
      (sum, p) => sum + Number(p.amount),
      0
    )

    let paymentStatus: PaymentStatus = 'PENDING'
    if (totalPaid >= Number(sale.total)) {
      paymentStatus = 'PAID'
    } else if (totalPaid > 0) {
      paymentStatus = 'PARTIAL'
    }

    await prisma.sale.update({
      where: { id: sale.id },
      data: { paymentStatus }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'SYNC',
        module: 'PAYMENTS',
        description: `Synced offline payment for sale ${sale.saleNumber}`,
        newData: { ...createdPayment, localId: payment.localId }
      }
    })

    return NextResponse.json({
      success: true,
      paymentId: createdPayment.id
    })

  } catch (error) {
    console.error('Payment sync error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
