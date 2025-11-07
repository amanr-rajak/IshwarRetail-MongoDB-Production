import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateGatewaySchema = z.object({
  name: z.string().min(1).optional(),
  provider: z.enum(['stripe', 'razorpay', 'mock']).optional(),
  apiKey: z.string().min(1).optional(),
  apiSecret: z.string().min(1).optional(),
  webhookSecret: z.string().optional(),
  isActive: z.boolean().optional(),
  isTest: z.boolean().optional(),
  allowedChannels: z.array(z.enum(['POS', 'ONLINE', 'WHOLESALE'])).optional(),
  extraConfig: z.record(z.string(), z.any()).optional()
})

/**
 * GET /api/admin/settings/payment-gateways/[id]
 * Get a specific payment gateway configuration
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const hasPermission = session.user.permissions?.includes('settings:manage')
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const resolvedParams = await params
    const gateway = await prisma.paymentGatewayConfig.findUnique({
      where: { id: resolvedParams.id },
      select: {
        id: true,
        name: true,
        provider: true,
        isActive: true,
        isTest: true,
        allowedChannels: true,
        storeId: true,
        extraConfig: true,
        createdAt: true,
        updatedAt: true,
        // Include partial API key for identification (masked)
        apiKey: true,
        apiSecret: false,
        webhookSecret: false
      }
    })

    if (!gateway) {
      return NextResponse.json(
        { error: 'Payment gateway not found' },
        { status: 404 }
      )
    }

    // Mask the API key for security
    if (gateway.apiKey) {
      const key = gateway.apiKey
      gateway.apiKey = `${key.substring(0, 8)}${'*'.repeat(Math.max(0, key.length - 12))}${key.slice(-4)}`
    }

    return NextResponse.json(gateway)
  } catch (error) {
    console.error('Payment gateway fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch payment gateway' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/admin/settings/payment-gateways/[id]
 * Update a payment gateway configuration
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const hasPermission = session.user.permissions?.includes('settings:manage')
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const data = await request.json()
    const validatedData = updateGatewaySchema.parse(data)

    const resolvedParams = await params
    const existingGateway = await prisma.paymentGatewayConfig.findUnique({
      where: { id: resolvedParams.id }
    })

    if (!existingGateway) {
      return NextResponse.json(
        { error: 'Payment gateway not found' },
        { status: 404 }
      )
    }

    const updatedGateway = await prisma.paymentGatewayConfig.update({
      where: { id: resolvedParams.id },
      data: validatedData,
      select: {
        id: true,
        name: true,
        provider: true,
        isActive: true,
        isTest: true,
        allowedChannels: true,
        storeId: true,
        updatedAt: true
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        module: 'PAYMENT_GATEWAYS',
        description: `Updated payment gateway: ${updatedGateway.name}`,
        oldData: existingGateway,
        newData: updatedGateway
      }
    })

    return NextResponse.json(updatedGateway)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Payment gateway update error:', error)
    return NextResponse.json(
      { error: 'Failed to update payment gateway' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/admin/settings/payment-gateways/[id]
 * Delete a payment gateway configuration
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const hasPermission = session.user.permissions?.includes('settings:manage')
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const resolvedParams = await params
    const existingGateway = await prisma.paymentGatewayConfig.findUnique({
      where: { id: resolvedParams.id }
    })

    if (!existingGateway) {
      return NextResponse.json(
        { error: 'Payment gateway not found' },
        { status: 404 }
      )
    }

    // Check if gateway is being used
    const paymentCount = await prisma.payment.count({
      where: { gateway: existingGateway.provider }
    })

    if (paymentCount > 0) {
      return NextResponse.json(
        { 
          error: 'Cannot delete gateway that has been used for payments',
          details: `${paymentCount} payments found using this gateway`
        },
        { status: 400 }
      )
    }

    await prisma.paymentGatewayConfig.delete({
      where: { id: resolvedParams.id }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'DELETE',
        module: 'PAYMENT_GATEWAYS',
        description: `Deleted payment gateway: ${existingGateway.name}`,
        oldData: existingGateway
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Payment gateway deletion error:', error)
    return NextResponse.json(
      { error: 'Failed to delete payment gateway' },
      { status: 500 }
    )
  }
}