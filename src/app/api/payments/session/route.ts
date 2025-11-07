import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { PaymentGatewayFactory } from '@/lib/payments/PaymentGatewayFactory'
import { PaymentConfig, PaymentSessionRequest } from '@/lib/payments/PaymentAdapter'

/**
 * POST /api/payments/session
 * Create a payment session/intent
 * Body: { gatewayId: string, amount: number, currency: string, orderId?: string, customerId?: string, metadata?: object }
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const { gatewayId, amount, currency, orderId, metadata } = data

    if (!gatewayId || !amount || !currency) {
      return NextResponse.json(
        { error: 'Gateway ID, amount, and currency are required' },
        { status: 400 }
      )
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be greater than zero' },
        { status: 400 }
      )
    }

    // Fetch gateway configuration from database
    const gatewayConfig = await prisma.paymentGatewayConfig.findUnique({
      where: { id: gatewayId }
    })

    if (!gatewayConfig) {
      return NextResponse.json(
        { error: 'Payment gateway not found' },
        { status: 404 }
      )
    }

    if (!gatewayConfig.isActive) {
      return NextResponse.json(
        { error: 'Payment gateway is not active' },
        { status: 400 }
      )
    }

    // Create adapter configuration
    const config: PaymentConfig = {
      apiKey: gatewayConfig.apiKey,
      apiSecret: gatewayConfig.apiSecret,
      isTest: gatewayConfig.isTest,
      extraConfig: gatewayConfig.extraConfig as Record<string, unknown> || {}
    }

    // Create adapter instance
    const adapter = PaymentGatewayFactory.createAdapter(gatewayConfig.provider, config)

    // Prepare payment session request
    const sessionRequest: PaymentSessionRequest = {
      amount,
      currency,
      orderId: orderId || `ORDER-${Date.now()}`,
      customerEmail: metadata?.email as string,
      customerPhone: metadata?.phone as string,
      customerName: metadata?.name as string,
      metadata: {
        ...metadata,
        userId: session.user.id,
        storeId: session.user.store?.id,
        createdAt: new Date().toISOString()
      }
    }

    // Create payment session
    const paymentSession = await adapter.createPaymentSession(sessionRequest)

    if (paymentSession.status === 'failed') {
      return NextResponse.json({
        success: false,
        error: 'Failed to create payment session'
      }, { status: 400 })
    }

    // Log payment session creation
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'PAYMENTS',
        description: `Created payment session: ${paymentSession.sessionId} for ${currency} ${amount}`,
        newData: JSON.parse(JSON.stringify({
          sessionId: paymentSession.sessionId,
          amount,
          currency,
          provider: gatewayConfig.provider,
          orderId
        }))
      }
    })

    return NextResponse.json({
      success: true,
      sessionId: paymentSession.sessionId,
      clientSecret: paymentSession.clientSecret,
      amount,
      currency,
      provider: gatewayConfig.provider,
      expiresAt: paymentSession.expiresAt
    })
  } catch (error) {
    console.error('Payment session creation error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    }, { status: 500 })
  }
}
