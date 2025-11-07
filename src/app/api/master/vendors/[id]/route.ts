import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface RouteParams {
  params: Promise<{
    id: string
  }>
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Note: Authentication handled by middleware
    const { id } = await params
    const vendor = await prisma.vendor.findUnique({
      where: { id },
      include: {
        purchaseOrders: {
          select: {
            id: true,
            poNumber: true,
            status: true,
            total: true,
            orderDate: true
          },
          orderBy: { orderDate: 'desc' },
          take: 10
        },
        _count: {
          select: {
            purchaseOrders: true
          }
        }
      }
    })

    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    return NextResponse.json(vendor)
  } catch (error) {
    console.error('Vendor fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Note: Authentication handled by middleware
    const { id } = await params
    const data = await request.json()

    // Validate required fields
    if (!data.name) {
      return NextResponse.json({ error: 'Vendor name is required' }, { status: 400 })
    }

    // Get existing vendor
    const existingVendor = await prisma.vendor.findUnique({
      where: { id }
    })

    if (!existingVendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    // Check for conflicts only if values are changing
    if (data.code && data.code !== existingVendor.code) {
      const codeExists = await prisma.vendor.findFirst({
        where: { 
          code: data.code,
          id: { not: id }
        }
      })
      if (codeExists) {
        return NextResponse.json({ error: 'Vendor code already exists' }, { status: 400 })
      }
    }

    if (data.phone && data.phone !== existingVendor.phone) {
      const phoneExists = await prisma.vendor.findFirst({
        where: { 
          phone: data.phone,
          id: { not: id }
        }
      })
      if (phoneExists) {
        return NextResponse.json({ error: 'Phone number already exists' }, { status: 400 })
      }
    }

    if (data.email && data.email !== existingVendor.email) {
      const emailExists = await prisma.vendor.findFirst({
        where: { 
          email: data.email,
          id: { not: id }
        }
      })
      if (emailExists) {
        return NextResponse.json({ error: 'Email already exists' }, { status: 400 })
      }
    }

    const updatedVendor = await prisma.vendor.update({
      where: { id },
      data: {
        code: data.code || existingVendor.code,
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
        isActive: data.isActive ?? existingVendor.isActive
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
        action: 'UPDATE',
        module: 'VENDORS',
        description: `Updated vendor: ${updatedVendor.name}`,
        oldData: existingVendor,
        newData: updatedVendor
      }
    })

    return NextResponse.json(updatedVendor)
  } catch (error) {
    console.error('Vendor update error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Note: Authentication handled by middleware
    const { id } = await params
    const vendor = await prisma.vendor.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            purchaseOrders: true
          }
        }
      }
    })

    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    // Check if vendor has purchase orders
    if (vendor._count.purchaseOrders > 0) {
      return NextResponse.json({ 
        error: 'Cannot delete vendor with existing purchase orders. Deactivate instead.' 
      }, { status: 400 })
    }

    await prisma.vendor.delete({
      where: { id }
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: 'system',
        action: 'DELETE',
        module: 'VENDORS',
        description: `Deleted vendor: ${vendor.name}`,
        oldData: vendor
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Vendor deletion error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}