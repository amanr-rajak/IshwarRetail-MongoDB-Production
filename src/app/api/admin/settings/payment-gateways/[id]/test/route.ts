import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { PaymentManager } from '@/lib/payments/manager'

/**
 * POST /api/admin/settings/payment-gateways/[id]/test
 * Test payment gateway connectivity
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

    // Check admin permissions
    const hasPermission = session.user.permissions?.includes('settings:manage')
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const resolvedParams = await params
    const gatewayId = resolvedParams.id

    // Get gateway configuration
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

    // Initialize payment manager and test the gateway
    const paymentManager = new PaymentManager()
    
    try {
      // Create a test payment of ₹1 (will not be charged in test mode)
      const testPaymentRequest = {
        amount: 1.00,
        currency: 'INR',
        orderId: `test_${Date.now()}`,
        customerEmail: 'test@example.com',
        customerName: 'Test User',
        description: 'Gateway connectivity test',
        returnUrl: 'http://localhost:3000/admin/settings/payment-gateways'
      }

      const testResult = await paymentManager.createPayment(
        testPaymentRequest,
        {
          gatewayId: gatewayId,
          channel: 'POS'
        }
      )

      if (testResult.status === 'completed' || testResult.status === 'pending') {
        // Log successful test
        await prisma.auditLog.create({
          data: {
            userId: session.user.id,
            action: 'TEST',
            module: 'PAYMENT_GATEWAYS',
            description: `Successfully tested payment gateway: ${gatewayConfig.name}`,
            newData: {
              gatewayId,
              testResult: {
              paymentId: testResult.id,
              transactionId: testResult.transactionId,
              status: testResult.status
            }
            }
          }
        })

        return NextResponse.json({
          success: true,
          message: 'Gateway connectivity test successful',
          testResult: {
            paymentId: testResult.id,
            transactionId: testResult.transactionId,
            status: testResult.status,
            testedAt: new Date().toISOString()
          }
        })
      } else {
        // Log failed test
        await prisma.auditLog.create({
          data: {
            userId: session.user.id,
            action: 'TEST_FAILED',
            module: 'PAYMENT_GATEWAYS',
            description: `Payment gateway test failed: ${gatewayConfig.name}`,
            newData: {
              gatewayId,
              error: 'Payment status: ' + testResult.status,
              testedAt: new Date().toISOString()
            }
          }
        })

        return NextResponse.json({
          success: false,
          error: 'Gateway connectivity test failed',
          details: 'Payment status: ' + testResult.status
        }, { status: 400 })
      }
    } catch (gatewayError) {
      // Log gateway error
      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: 'TEST_ERROR',
          module: 'PAYMENT_GATEWAYS',
          description: `Payment gateway test error: ${gatewayConfig.name}`,
          newData: {
            gatewayId,
            error: gatewayError instanceof Error ? gatewayError.message : 'Unknown error',
            testedAt: new Date().toISOString()
          }
        }
      })

      return NextResponse.json({
        success: false,
        error: 'Gateway connectivity test failed',
        details: gatewayError instanceof Error ? gatewayError.message : 'Unknown error'
      }, { status: 500 })
    }
  } catch (error) {
    console.error('Gateway test error:', error)
    return NextResponse.json(
      { error: 'Failed to test payment gateway' },
      { status: 500 }
    )
  }
}