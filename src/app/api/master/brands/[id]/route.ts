import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest, 
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const brand = await prisma.brand.findUnique({
      where: { id }
    })

    if (!brand) {
      return NextResponse.json({ error: 'Brand not found' }, { status: 404 })
    }

    return NextResponse.json(brand)
  } catch (error) {
    console.error('Brand fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest, 
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const data = await request.json()

    // Validate required fields
    if (!data.name) {
      return NextResponse.json({ error: 'Brand name is required' }, { status: 400 })
    }

    // Check if another brand with the same name exists (excluding current brand)
    const existingBrand = await prisma.brand.findFirst({
      where: {
        name: data.name,
        id: { not: id }
      }
    })

    if (existingBrand) {
      return NextResponse.json({ error: 'Brand name already exists' }, { status: 400 })
    }

    const brand = await prisma.brand.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description || null,
        logo: data.logo || null,
        website: data.website || null,
        isActive: data.isActive ?? true
      }
    })

    return NextResponse.json(brand)
  } catch (error) {
    console.error('Brand update error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest, 
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Check if brand exists
    const brand = await prisma.brand.findUnique({
      where: { id }
    })

    if (!brand) {
      return NextResponse.json({ error: 'Brand not found' }, { status: 404 })
    }

    // Check if brand is used by any items
    const itemCount = await prisma.item.count({
      where: { brandId: id }
    })

    if (itemCount > 0) {
      // Soft delete by setting isActive to false
      await prisma.brand.update({
        where: { id },
        data: { isActive: false }
      })
      
      return NextResponse.json({ 
        message: 'Brand deactivated (has associated items)',
        deactivated: true 
      })
    } else {
      // Hard delete if no items are associated
      await prisma.brand.delete({
        where: { id }
      })
      
      return NextResponse.json({ 
        message: 'Brand deleted successfully',
        deleted: true 
      })
    }
  } catch (error) {
    console.error('Brand deletion error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}