import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    // Note: Authentication handled by middleware

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const search = searchParams.get('search')
    const simple = searchParams.get('simple') === 'true' // For dropdown/simple lists

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { code: { contains: search, mode: 'insensitive' as const } },
            { phone: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
            { gstNo: { contains: search, mode: 'insensitive' as const } }
          ],
          isActive: true
        }
      : { isActive: true }

    // Simple mode for dropdowns - return just the array
    if (simple) {
      const vendors = await prisma.vendor.findMany({
        where,
        select: {
          id: true,
          code: true,
          name: true
        },
        orderBy: { name: 'asc' }
      })
      
      return NextResponse.json(vendors)
    }

    // Full mode with pagination
    const vendors = await prisma.vendor.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        _count: {
          select: {
            purchaseOrders: true
          }
        }
      }
    })

    const total = await prisma.vendor.count({ where })

    return NextResponse.json({
      vendors,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Vendors fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Note: Authentication handled by middleware

    const data = await request.json()

    // Validate required fields
    if (!data.name) {
      return NextResponse.json({ error: 'Vendor name is required' }, { status: 400 })
    }

    // Auto-generate vendor code if not provided
    if (!data.code) {
      const lastVendor = await prisma.vendor.findFirst({
        where: { code: { startsWith: 'VEN' } },
        orderBy: { code: 'desc' }
      })
      
      let nextNumber = 1
      if (lastVendor && lastVendor.code) {
        const match = lastVendor.code.match(/VEN(\d+)/)
        if (match) {
          nextNumber = parseInt(match[1]) + 1
        }
      }
      
      data.code = `VEN${nextNumber.toString().padStart(3, '0')}`
    }

    // Check if vendor code already exists
    const existingVendor = await prisma.vendor.findUnique({
      where: { code: data.code }
    })

    if (existingVendor) {
      return NextResponse.json({ error: 'Vendor code already exists' }, { status: 400 })
    }

    // Check for duplicate phone/email if provided
    if (data.phone) {
      const phoneExists = await prisma.vendor.findFirst({
        where: { phone: data.phone }
      })
      if (phoneExists) {
        return NextResponse.json({ error: 'Phone number already exists' }, { status: 400 })
      }
    }

    if (data.email) {
      const emailExists = await prisma.vendor.findFirst({
        where: { email: data.email }
      })
      if (emailExists) {
        return NextResponse.json({ error: 'Email already exists' }, { status: 400 })
      }
    }

    const vendor = await prisma.vendor.create({
      data: {
        code: data.code,
        name: data.name,
        phone: data.phone || null,
        email: data.email || null,
        website: data.website || null,
        gstNo: data.gstNo || null,
        panNo: data.panNo || null,
        address: data.address || null,
        paymentTerms: data.paymentTerms ? parseInt(data.paymentTerms) : null,
        creditLimit: data.creditLimit ? parseFloat(data.creditLimit) : null,
        bankDetails: data.bankDetails || null,
        isActive: data.isActive ?? true
      },
      include: {
        _count: {
          select: {
            purchaseOrders: true
          }
        }
      }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: 'system', // TODO: Get from middleware
        action: 'CREATE',
        module: 'VENDORS',
        description: `Created vendor: ${vendor.name}`,
        newData: vendor
      }
    })

    return NextResponse.json(vendor, { status: 201 })
  } catch (error) {
    console.error('Vendor creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}