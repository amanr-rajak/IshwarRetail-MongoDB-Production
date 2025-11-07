import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const search = searchParams.get('search')

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { code: { contains: search, mode: 'insensitive' as const } },
            { phone: { contains: search } },
            { email: { contains: search, mode: 'insensitive' as const } }
          ]
        }
      : {}

    const customers = await prisma.customer.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.customer.count({ where })

    return NextResponse.json({
      customers,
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
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    // Validate required fields
    if (!data.name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    // Generate customer code if not provided
    if (!data.code) {
      const customerCount = await prisma.customer.count()
      data.code = `CUST${String(customerCount + 1).padStart(6, '0')}`
    }

    // Check if customer code already exists
    const existingCustomer = await prisma.customer.findUnique({
      where: { code: data.code }
    })

    if (existingCustomer) {
      return NextResponse.json({ error: 'Customer code already exists' }, { status: 400 })
    }

    const customer = await prisma.customer.create({
      data: {
        code: data.code,
        name: data.name,
        phone: data.phone,
        email: data.email,
        loyaltyPoints: 0,
        loyaltyTier: 'BRONZE',
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        anniversary: data.anniversary ? new Date(data.anniversary) : null,
        gender: data.gender,
        addresses: data.addresses,
        gstNo: data.gstNo,
        creditLimit: data.creditLimit,
        creditTerms: data.creditTerms,
        isActive: data.isActive ?? true
      }
    })

    return NextResponse.json(customer, { status: 201 })
  } catch (error) {
    console.error('Customer creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}