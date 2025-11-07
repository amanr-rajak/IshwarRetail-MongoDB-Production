import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { PERMISSIONS, hasPermission } from '@/lib/permissions'
import { z } from 'zod'

const addressSchema = z.object({
  type: z.enum(['HOME', 'WORK', 'BILLING', 'SHIPPING']),
  line1: z.string().min(1, 'Address line 1 is required'),
  line2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  pincode: z.string().min(1, 'Pincode is required'),
  country: z.string().default('India'),
  isDefault: z.boolean().default(false)
})

const customerSchema = z.object({
  code: z.string().optional(), // Auto-generated if not provided
  name: z.string().min(1, 'Name is required'),
  phone: z.string().regex(/^[\+]?[1-9][\d]{0,15}$/, 'Invalid phone number'),
  email: z.string().email('Invalid email').optional(),
  dateOfBirth: z.string().datetime().optional(),
  anniversary: z.string().datetime().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  addresses: z.array(addressSchema).optional().default([]),
  gstNo: z.string().optional(),
  creditLimit: z.number().optional(),
  creditTerms: z.number().optional(), // Days
  loyaltyTier: z.enum(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM']).default('BRONZE'),
  isActive: z.boolean().default(true),
  notes: z.string().optional(),
  preferences: z.object({
    communicationChannel: z.enum(['EMAIL', 'SMS', 'WHATSAPP', 'PHONE']).optional(),
    language: z.string().default('en'),
    receivePromotions: z.boolean().default(true),
    receiveTransactional: z.boolean().default(true)
  }).optional()
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions || !hasPermission(session.user.permissions, PERMISSIONS.ITEMS_VIEW)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const search = searchParams.get('search')
    const tier = searchParams.get('tier')
    const status = searchParams.get('status')
    const sortBy = searchParams.get('sortBy') || 'createdAt'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } }
      ]
    }

    if (tier) {
      where.loyaltyTier = tier
    }

    if (status === 'active') {
      where.isActive = true
    } else if (status === 'inactive') {
      where.isActive = false
    }

    const customers = await prisma.customer.findMany({
      where,
      include: {
        sales: {
          select: {
            total: true,
            saleDate: true
          },
          take: 5,
          orderBy: { saleDate: 'desc' }
        },
        loyaltyTransactions: {
          select: {
            points: true,
            type: true,
            createdAt: true
          },
          take: 5,
          orderBy: { createdAt: 'desc' }
        },
        _count: {
          select: {
            sales: true,
            loyaltyTransactions: true
          }
        }
      },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.customer.count({ where })

    // Calculate customer analytics
    const customersWithAnalytics = customers.map(customer => {
      const totalSpent = customer.sales.reduce((sum, sale) => sum + Number(sale.total), 0)
      const lastPurchase = customer.sales[0]?.saleDate || null
      
      return {
        ...customer,
        analytics: {
          totalSpent,
          lastPurchase,
          averageOrderValue: customer._count.sales > 0 ? totalSpent / customer._count.sales : 0,
          totalOrders: customer._count.sales,
          lifetimeValue: totalSpent // Can be enhanced with predictive analytics
        }
      }
    })

    return NextResponse.json({
      customers: customersWithAnalytics,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Customers fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions || !hasPermission(session.user.permissions, PERMISSIONS.ITEMS_CREATE)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = customerSchema.parse(body)

    // Generate customer code if not provided
    if (!validatedData.code) {
      const lastCustomer = await prisma.customer.findFirst({
        orderBy: { createdAt: 'desc' },
        select: { code: true }
      })
      
      const lastNumber = lastCustomer?.code ? parseInt(lastCustomer.code.replace('CUST', '')) : 0
      validatedData.code = `CUST${String(lastNumber + 1).padStart(6, '0')}`
    }

    // Check if customer code already exists
    const existingCustomer = await prisma.customer.findUnique({
      where: { code: validatedData.code }
    })

    if (existingCustomer) {
      return NextResponse.json({ error: 'Customer code already exists' }, { status: 400 })
    }

    // Check if phone already exists
    const existingPhone = await prisma.customer.findFirst({
      where: { phone: validatedData.phone }
    })

    if (existingPhone) {
      return NextResponse.json({ error: 'Phone number already exists' }, { status: 400 })
    }

    // Check if email already exists (if provided)
    if (validatedData.email) {
      const existingEmail = await prisma.customer.findFirst({
        where: { email: validatedData.email }
      })

      if (existingEmail) {
        return NextResponse.json({ error: 'Email already exists' }, { status: 400 })
      }
    }

    const customer = await prisma.$transaction(async (tx) => {
      const newCustomer = await tx.customer.create({
        data: {
          code: validatedData.code!,
          name: validatedData.name,
          phone: validatedData.phone,
          email: validatedData.email,
          dateOfBirth: validatedData.dateOfBirth ? new Date(validatedData.dateOfBirth) : null,
          anniversary: validatedData.anniversary ? new Date(validatedData.anniversary) : null,
          gender: validatedData.gender,
          addresses: validatedData.addresses,
          gstNo: validatedData.gstNo,
          creditLimit: validatedData.creditLimit,
          creditTerms: validatedData.creditTerms,
          loyaltyTier: validatedData.loyaltyTier,
          isActive: validatedData.isActive
        },
        include: {
          _count: {
            select: {
              sales: true,
              loyaltyTransactions: true
            }
          }
        }
      })

      // Create welcome loyalty points if configured
      const loyaltySettings = await tx.companySetting.findUnique({
        where: { key: 'loyalty_welcome_points' }
      })

      const welcomePoints = loyaltySettings?.value as number || 0
      if (welcomePoints > 0) {
        await tx.loyaltyTransaction.create({
          data: {
            customerId: newCustomer.id,
            type: 'EARNED',
            points: welcomePoints,
            description: 'Welcome bonus points'
          }
        })

        // Update customer loyalty points
        await tx.customer.update({
          where: { id: newCustomer.id },
          data: { loyaltyPoints: welcomePoints }
        })
      }

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: 'CREATE',
          module: 'CUSTOMERS',
          description: `Created customer: ${newCustomer.name}`,
          newData: newCustomer
        }
      })

      return newCustomer
    })

    return NextResponse.json(customer, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: 'Validation failed',
        details: error.issues 
      }, { status: 400 })
    }

    console.error('Customer creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}