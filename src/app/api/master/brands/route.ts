import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const brands = await prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        logo: true,
        website: true,
        isActive: true
      }
    })

    return NextResponse.json(brands)
  } catch (error) {
    console.error('Brands fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    // Validate required fields
    if (!data.name) {
      return NextResponse.json({ error: 'Brand name is required' }, { status: 400 })
    }

    // Check if brand name already exists
    const existingBrand = await prisma.brand.findUnique({
      where: { name: data.name }
    })

    if (existingBrand) {
      return NextResponse.json({ error: 'Brand name already exists' }, { status: 400 })
    }

    const brand = await prisma.brand.create({
      data: {
        name: data.name,
        description: data.description || null,
        logo: data.logo || null,
        website: data.website || null,
        isActive: data.isActive ?? true
      }
    })

    return NextResponse.json(brand, { status: 201 })
  } catch (error) {
    console.error('Brand creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}