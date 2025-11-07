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

    const taxes = await prisma.tax.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        rate: true,
        type: true,
        description: true,
        isActive: true
      }
    })

    return NextResponse.json(taxes)
  } catch (error) {
    console.error('Taxes fetch error:', error)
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
    if (!data.name || data.rate === undefined || !data.type) {
      return NextResponse.json({ error: 'Name, rate, and type are required' }, { status: 400 })
    }

    const tax = await prisma.tax.create({
      data: {
        name: data.name,
        rate: parseFloat(data.rate),
        type: data.type,
        description: data.description || null,
        isActive: data.isActive ?? true
      }
    })

    return NextResponse.json(tax, { status: 201 })
  } catch (error) {
    console.error('Tax creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}