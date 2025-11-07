import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Validation schemas
const createGatewaySchema = z.object({
  name: z.string().min(1, 'Gateway name is required'),
  provider: z.enum(['stripe', 'razorpay', 'mock']),
  apiKey: z.string().min(1, 'API key is required'),
  apiSecret: z.string().min(1, 'API secret is required'),
  webhookSecret: z.string().optional(),
  isActive: z.boolean().default(false),
  isTest: z.boolean().default(true),
  allowedChannels: z.array(z.enum(['POS', 'ONLINE', 'WHOLESALE'])).default(['POS', 'ONLINE']),
  extraConfig: z.record(z.string(), z.any()).optional()
})

/**
 * GET /api/admin/settings/payment-gateways
 * List all payment gateway configurations
 */
export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url)
    const storeId = searchParams.get('storeId')

    const where = storeId ? { storeId } : {}

    const gateways = await prisma.paymentGatewayConfig.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        provider: true,
        isActive: true,
        isTest: true,
        allowedChannels: true,
        storeId: true,
        createdAt: true,
        updatedAt: true,
        // Don't return sensitive data
        apiKey: false,
        apiSecret: false,
        webhookSecret: false
      }
    })

    return NextResponse.json(gateways)
  } catch (error) {
    console.error('Payment gateways fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch payment gateways' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/admin/settings/payment-gateways
 * Create a new payment gateway configuration
 */
export async function POST(request: NextRequest) {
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

    const data = await request.json()
    const validatedData = createGatewaySchema.parse(data)

    // Check for duplicate gateway name
    const existingGateway = await prisma.paymentGatewayConfig.findFirst({
      where: { 
        name: validatedData.name,
        storeId: data.storeId || null
      }
    })

    if (existingGateway) {
      return NextResponse.json(
        { error: 'Gateway with this name already exists' },
        { status: 400 }
      )
    }

    const gateway = await prisma.paymentGatewayConfig.create({
      data: {
        ...validatedData,
        storeId: data.storeId || null
      },
      select: {
        id: true,
        name: true,
        provider: true,
        isActive: true,
        isTest: true,
        allowedChannels: true,
        storeId: true,
        createdAt: true
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        module: 'PAYMENT_GATEWAYS',
        description: `Created payment gateway: ${gateway.name}`,
        newData: gateway
      }
    })

    return NextResponse.json(gateway, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Payment gateway creation error:', error)
    return NextResponse.json(
      { error: 'Failed to create payment gateway' },
      { status: 500 }
    )
  }
}