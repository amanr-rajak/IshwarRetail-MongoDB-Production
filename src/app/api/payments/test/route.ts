import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { PaymentGatewayFactory } from '@/lib/payments/PaymentGatewayFactory'
import { PaymentConfig } from '@/lib/payments/PaymentAdapter'

/**
 * POST /api/payments/test
 * Test payment gateway connection
 * Body: { provider: string, apiKey: string, apiSecret: string, isTest: boolean }
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions || !session.user.permissions.includes('settings:manage')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const { provider, apiKey, apiSecret, isTest, extraConfig } = data

    if (!provider || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'Provider, apiKey, and apiSecret are required' },
        { status: 400 }
      )
    }

    // Validate provider
    const supportedProviders = PaymentGatewayFactory.getSupportedProviders()
    if (!supportedProviders.includes(provider.toLowerCase())) {
      return NextResponse.json(
        { error: `Unsupported provider. Supported: ${supportedProviders.join(', ')}` },
        { status: 400 }
      )
    }

    // Create adapter configuration
    const config: PaymentConfig = {
      apiKey,
      apiSecret,
      isTest: isTest ?? true,
      extraConfig: extraConfig || {}
    }

    // Create adapter instance
    const adapter = PaymentGatewayFactory.createAdapter(provider.toLowerCase(), config)

    // Test connection
    const startTime = Date.now()
    const result = await adapter.testConnection()
    const duration = Date.now() - startTime

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: `Successfully connected to ${PaymentGatewayFactory.getProviderDisplayName(provider)}`,
        provider: provider.toLowerCase(),
        isTest: isTest ?? true,
        duration,
        details: result.message
      })
    } else {
      return NextResponse.json({
        success: false,
        message: `Failed to connect to ${PaymentGatewayFactory.getProviderDisplayName(provider)}`,
        provider: provider.toLowerCase(),
        error: result.message,
        duration
      }, { status: 400 })
    }
  } catch (error) {
    console.error('Payment gateway test error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    }, { status: 500 })
  }
}
