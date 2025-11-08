import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { PaymentGatewayFactory } from '@/lib/payments/PaymentGatewayFactory'
import { PaymentConfig } from '@/lib/payments/PaymentAdapter'

/**
 * POST /api/payments/webhook
 * Handle payment gateway webhooks
 * This endpoint should be configured in each payment provider's dashboard
 */
export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const provider = searchParams.get('provider')

    if (!provider) {
      return NextResponse.json(
        { error: 'Provider parameter is required' },
        { status: 400 }
      )
    }

    // Validate provider
    const supportedProviders = PaymentGatewayFactory.getSupportedProviders()
    if (!supportedProviders.includes(provider.toLowerCase())) {
      return NextResponse.json(
        { error: `Unsupported provider: ${provider}` },
        { status: 400 }
      )
    }

    // Get raw body for signature verification
    const rawBody = await request.text()
    const signature = request.headers.get('stripe-signature') || 
                      request.headers.get('x-razorpay-signature') || 
                      ''

    // Find active gateway config for this provider
    const gatewayConfig = await prisma.paymentGatewayConfig.findFirst({
      where: {
        provider: provider.toLowerCase(),
        isActive: true
      }
    })

    if (!gatewayConfig) {
      console.error(`No active gateway config found for provider: ${provider}`)
      return NextResponse.json(
        { error: 'Gateway configuration not found' },
        { status: 404 }
      )
    }

    // Create adapter configuration
    const config: PaymentConfig = {
      apiKey: gatewayConfig.apiKey,
      apiSecret: gatewayConfig.apiSecret,
      webhookSecret: gatewayConfig.webhookSecret || undefined,
      isTest: gatewayConfig.isTest,
      extraConfig: gatewayConfig.extraConfig as Record<string, unknown> || {}
    }

    // Create adapter instance
    const adapter = PaymentGatewayFactory.createAdapter(provider.toLowerCase(), config)

    // Verify webhook signature
    const verificationResult = await adapter.verifyWebhook(rawBody, signature)

    if (!verificationResult.isValid) {
      console.error('Webhook verification failed for provider:', provider)
      return NextResponse.json(
        { error: 'Webhook verification failed' },
        { status: 401 }
      )
    }

    // Process the webhook event
    const eventData = verificationResult.data as { type?: string; id?: string; [key: string]: unknown }
    console.log('Processing webhook event:', eventData.type, eventData.id)

    // Find the related payment in our database
    // This is a simplified version - you should expand based on your needs
    if (eventData.type?.includes('payment')) {
      // Extract payment ID based on provider
      let paymentId: string | undefined
      if (provider.toLowerCase() === 'stripe') {
        paymentId = (eventData as { data?: { object?: { id?: string } } }).data?.object?.id
      } else if (provider.toLowerCase() === 'razorpay') {
        paymentId = (eventData as { payload?: { payment?: { entity?: { id?: string } } } }).payload?.payment?.entity?.id
      }

      if (paymentId) {
        // Update payment status in your database
        // This is where you'd update the Payment model based on the webhook
        await prisma.auditLog.create({
          data: {
            action: 'WEBHOOK',
            module: 'PAYMENTS',
            description: `Received ${provider} webhook: ${eventData.type}`,
            newData: JSON.parse(JSON.stringify({
              provider,
              eventType: eventData.type,
              paymentId,
              timestamp: new Date()
            }))
          }
        })
      }
    }

    // Return success to acknowledge receipt
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook processing error:', error)
    // Still return 200 to prevent webhook retries for errors we can't handle
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 200 }
    )
  }
}

// Note: For Next.js App Router, body parsing configuration is handled differently
// Raw body access is available via request.arrayBuffer() or request.text()
