import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { PaymentManager } from '@/lib/payments/manager'
import { z } from 'zod'
import { PaymentStatus } from '@prisma/client'

const refundSchema = z.object({
  amount: z.number().positive().optional(),
  reason: z.string().min(1, 'Refund reason is required')
})

/**
 * POST /api/admin/payments/[id]/refund
 * Process a payment refund
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check refund permissions
    const hasPermission = session.user.permissions?.includes('sales:refund')
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const resolvedParams = await params
    const paymentId = resolvedParams.id
    const data = await request.json()
    const { amount, reason } = refundSchema.parse(data)

    // Get payment details
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        sale: {
          select: {
            id: true,
            saleNumber: true,
            total: true,
            customer: {
              select: {
                name: true,
                email: true
              }
            }
          }
        }
      }
    })

    if (!payment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      )
    }

    if (payment.status !== PaymentStatus.PAID) {
      return NextResponse.json(
        { error: 'Can only refund paid payments' },
        { status: 400 }
      )
    }

    // Check refund amount
    const refundAmount = amount || Number(payment.amount)
    const maxRefund = Number(payment.amount)

    if (refundAmount > maxRefund) {
      return NextResponse.json(
        { 
          error: 'Refund amount cannot exceed payment amount',
          details: {
            paymentAmount: maxRefund,
            requestedAmount: refundAmount
          }
        },
        { status: 400 }
      )
    }

    // Check if already refunded
    const existingRefunds = await prisma.payment.findMany({
      where: {
        saleId: payment.saleId,
        status: PaymentStatus.REFUNDED,
        method: payment.method
      }
    })

    const totalRefunded = existingRefunds.reduce(
      (sum, refund) => sum + Number(refund.amount), 
      0
    )

    if (totalRefunded + refundAmount > maxRefund) {
      return NextResponse.json(
        {
          error: 'Total refund amount would exceed payment amount',
          details: {
            paymentAmount: maxRefund,
            alreadyRefunded: totalRefunded,
            requestedAmount: refundAmount,
            availableForRefund: maxRefund - totalRefunded
          }
        },
        { status: 400 }
      )
    }

    // Process refund through payment gateway
    const paymentManager = new PaymentManager()
    let refundResult

    try {
      if (payment.gateway && payment.transactionId && payment.method !== 'CASH') {
        // Process gateway refund for card/UPI payments
        refundResult = await paymentManager.refundPayment(
          payment.transactionId,
          payment.gateway,
          refundAmount
        )

        if (refundResult.status !== 'completed') {
          return NextResponse.json(
            { 
              error: 'Gateway refund failed',
              details: refundResult
            },
            { status: 400 }
          )
        }
      }

      // Create refund payment record
      const refundPayment = await prisma.payment.create({
        data: {
          saleId: payment.saleId,
          amount: -refundAmount, // Negative amount for refund
          method: payment.method,
          gateway: payment.gateway,
          transactionId: refundResult?.transactionId || `refund_${Date.now()}`,
          status: PaymentStatus.REFUNDED,
          gatewayResponse: refundResult ? JSON.parse(JSON.stringify(refundResult)) : null,
          processedAt: new Date()
        }
      })

      // Update original payment status if fully refunded
      if (refundAmount === maxRefund) {
        await prisma.payment.update({
          where: { id: paymentId },
          data: { status: PaymentStatus.REFUNDED }
        })
      }

      // Update sale payment status
      const salePayments = await prisma.payment.findMany({
        where: { saleId: payment.saleId }
      })

      const totalPaid = salePayments
        .filter(p => p.status === PaymentStatus.PAID && Number(p.amount) > 0)
        .reduce((sum, p) => sum + Number(p.amount), 0)

      const totalRefunded = salePayments
        .filter(p => p.status === PaymentStatus.REFUNDED && Number(p.amount) < 0)
        .reduce((sum, p) => sum + Math.abs(Number(p.amount)), 0)

      let salePaymentStatus: PaymentStatus = PaymentStatus.PAID
      if (totalRefunded >= totalPaid) {
        salePaymentStatus = PaymentStatus.REFUNDED
      } else if (totalRefunded > 0) {
        salePaymentStatus = PaymentStatus.PARTIAL
      }

      await prisma.sale.update({
        where: { id: payment.saleId },
        data: { paymentStatus: salePaymentStatus }
      })

      // Create audit log
      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: 'REFUND',
          module: 'PAYMENTS',
          description: `Processed refund of ₹${refundAmount} for payment ${payment.id}. Reason: ${reason}`,
          oldData: { paymentId, originalAmount: Number(payment.amount) },
          newData: { 
            refundPaymentId: refundPayment.id,
            refundAmount,
            reason,
            gatewayResponse: refundResult ? JSON.parse(JSON.stringify(refundResult)) : null
          }
        }
      })

      return NextResponse.json({
        success: true,
        refund: {
          id: refundPayment.id,
          amount: refundAmount,
          transactionId: refundPayment.transactionId,
          status: refundPayment.status,
          processedAt: refundPayment.processedAt,
          reason
        },
        sale: {
          id: payment.sale.id,
          saleNumber: payment.sale.saleNumber,
          paymentStatus: salePaymentStatus
        }
      }, { status: 201 })

    } catch (gatewayError) {
      console.error('Refund processing error:', gatewayError)
      
      // Log refund failure
      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: 'REFUND_FAILED',
          module: 'PAYMENTS',
          description: `Refund failed for payment ${payment.id}. Error: ${gatewayError}`,
          oldData: { paymentId, amount: refundAmount, reason },
          newData: { error: gatewayError instanceof Error ? gatewayError.message : 'Unknown error' }
        }
      })

      return NextResponse.json(
        { 
          error: 'Refund processing failed',
          details: gatewayError instanceof Error ? gatewayError.message : 'Gateway error'
        },
        { status: 500 }
      )
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Refund API error:', error)
    return NextResponse.json(
      { error: 'Failed to process refund' },
      { status: 500 }
    )
  }
}