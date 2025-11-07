import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { paymentManager } from '@/lib/payments/manager'
import { z } from 'zod'

const paymentCreateSchema = z.object({
  saleId: z.string(),
  amount: z.number().min(0.01),
  method: z.enum(['CASH', 'CARD', 'UPI', 'WALLET', 'BANK_TRANSFER']),
  gatewayId: z.string().optional(),
  customerId: z.string().optional(),
  description: z.string().optional(),
  // Cash payment fields
  cashTendered: z.number().optional(),
  changeGiven: z.number().optional(),
  // Card payment fields
  cardLast4: z.string().optional(),
  cardType: z.string().optional(),
  // Metadata
  metadata: z.record(z.string(), z.string()).optional(),
})

/**
 * GET /api/admin/payments
 * List payments with filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('sales:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const saleId = searchParams.get('saleId')
    const method = searchParams.get('method')
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: Record<string, unknown> = {}

    if (saleId) {
      where.saleId = saleId
    }

    if (method && method !== 'all') {
      where.method = method
    }

    if (status && status !== 'all') {
      where.status = status
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          sale: {
            select: {
              id: true,
              saleNumber: true,
              total: true,
              customer: {
                select: {
                  name: true,
                  phone: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.payment.count({ where })
    ])

    return NextResponse.json({
      payments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Payments fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/admin/payments
 * Create a new payment
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('sales:create')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const data = paymentCreateSchema.parse(body)

    // Get sale information
    const sale = await prisma.sale.findUnique({
      where: { id: data.saleId },
      include: {
        payments: true,
        customer: {
          select: { id: true, name: true, phone: true }
        }
      }
    })

    if (!sale) {
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 })
    }

    // Calculate existing payment amount
    const existingAmount = sale.payments.reduce((sum, p) => sum + Number(p.amount), 0)
    const remainingAmount = Number(sale.total) - existingAmount

    if (data.amount > remainingAmount) {
      return NextResponse.json({ 
        error: 'Payment amount exceeds remaining balance',
        remaining: remainingAmount
      }, { status: 400 })
    }

    let paymentResult = null
    let gatewayTransactionId = null

    // Process payment based on method
    if (data.method !== 'CASH' && data.gatewayId) {
      try {
        paymentResult = await paymentManager.createPayment({
          amount: data.amount,
          currency: 'INR',
          description: data.description || `Payment for Sale ${sale.saleNumber}`,
          customerId: data.customerId,
          metadata: data.metadata || {}
        }, {
          gatewayId: data.gatewayId
        })

        gatewayTransactionId = paymentResult.transactionId
      } catch (error) {
        console.error('Payment processing error:', error)
        return NextResponse.json({
          error: 'Payment processing failed',
          details: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 400 })
      }
    }

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        saleId: data.saleId,
        amount: data.amount,
        method: data.method,
        gateway: data.gatewayId,
        transactionId: gatewayTransactionId,
        gatewayResponse: paymentResult ? JSON.parse(JSON.stringify(paymentResult)) : {},
        status: paymentResult?.status === 'completed' ? 'PAID' : 'PENDING',
        cashTendered: data.cashTendered,
        changeGiven: data.changeGiven,
        cardLast4: data.cardLast4,
        cardType: data.cardType,
        createdAt: new Date()
      },
      include: {
        sale: {
          select: {
            id: true,
            saleNumber: true,
            total: true
          }
        }
      }
    })

    // Update sale payment status
    const totalPaid = existingAmount + data.amount
    const newPaymentStatus = totalPaid >= Number(sale.total) ? 'PAID' : 
                           totalPaid > 0 ? 'PARTIAL' : 'PENDING'

    await prisma.sale.update({
      where: { id: data.saleId },
      data: { paymentStatus: newPaymentStatus }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'PAYMENTS',
        description: `Created ${data.method} payment of ₹${data.amount} for sale ${sale.saleNumber}`,
        newData: payment
      }
    })

    return NextResponse.json(payment, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Payment creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}