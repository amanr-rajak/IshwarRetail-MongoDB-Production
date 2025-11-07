import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma, StoreStatus } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    // Note: Authentication handled by middleware

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const search = searchParams.get('search')
    const active = searchParams.get('active')
    const simple = searchParams.get('simple') === 'true' // For dropdown/simple lists

    const where: Prisma.StoreWhereInput = {
      ...(active === 'true' && { status: StoreStatus.ACTIVE }),
      ...(search && {
        OR: [
          { name: { contains: search } },
          { code: { contains: search } }
        ]
      })
    }

    // Simple mode for dropdowns - return just the array
    if (simple) {
      const stores = await prisma.store.findMany({
        where: { status: StoreStatus.ACTIVE },
        select: {
          id: true,
          code: true,
          name: true
        },
        orderBy: { name: 'asc' }
      })
      
      return NextResponse.json(stores)
    }

    // Full mode with pagination
    const stores = await prisma.store.findMany({
      where,
      select: {
        id: true,
        code: true,
        name: true,
        type: true,
        status: true,
        address: true,
        phone: true,
        email: true,
        gstNo: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    const total = await prisma.store.count({ where })

    return NextResponse.json({
      stores,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Stores fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}