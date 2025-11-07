import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const customer = await prisma.customer.findUnique({
      where: { id }
    })

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    }

    return NextResponse.json(customer)
  } catch (error) {
    console.error('Error fetching customer:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const data = await request.json()

    // Check if customer exists
    const existingCustomer = await prisma.customer.findUnique({
      where: { id }
    })

    if (!existingCustomer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    }

    // Check if new customer code conflicts with another customer
    if (data.code && data.code !== existingCustomer.code) {
      const codeConflict = await prisma.customer.findUnique({
        where: { code: data.code }
      })

      if (codeConflict) {
        return NextResponse.json({ 
          error: 'Customer code already exists' 
        }, { status: 400 })
      }
    }

    // Prepare update data
    const updateData = {
      code: data.code || existingCustomer.code,
      name: data.name || existingCustomer.name,
      phone: data.phone !== undefined ? data.phone : existingCustomer.phone,
      email: data.email !== undefined ? data.email : existingCustomer.email,
      loyaltyPoints: data.loyaltyPoints !== undefined ? data.loyaltyPoints : existingCustomer.loyaltyPoints,
      loyaltyTier: data.loyaltyTier || existingCustomer.loyaltyTier,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : existingCustomer.dateOfBirth,
      anniversary: data.anniversary ? new Date(data.anniversary) : existingCustomer.anniversary,
      gender: data.gender !== undefined ? data.gender : existingCustomer.gender,
      addresses: data.addresses !== undefined ? data.addresses : existingCustomer.addresses,
      gstNo: data.gstNo !== undefined ? data.gstNo : existingCustomer.gstNo,
      creditLimit: data.creditLimit !== undefined ? data.creditLimit : existingCustomer.creditLimit,
      creditTerms: data.creditTerms !== undefined ? data.creditTerms : existingCustomer.creditTerms,
      isActive: data.isActive !== undefined ? data.isActive : existingCustomer.isActive
    }

    const customer = await prisma.customer.update({
      where: { id },
      data: updateData
    })

    return NextResponse.json(customer)
  } catch (error) {
    console.error('Error updating customer:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Check if customer exists
    const existingCustomer = await prisma.customer.findUnique({
      where: { id },
      include: {
        sales: { take: 1 },
        loyaltyTransactions: { take: 1 }
      }
    })

    if (!existingCustomer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    }

    // Check if customer has any sales or transactions
    if (existingCustomer.sales.length > 0 || existingCustomer.loyaltyTransactions.length > 0) {
      // Soft delete - deactivate instead of actual deletion
      await prisma.customer.update({
        where: { id },
        data: { 
          isActive: false,
          // Optionally add deleted timestamp or flag
        }
      })

      return NextResponse.json({ 
        message: 'Customer deactivated due to existing transactions' 
      })
    }

    // Hard delete if no transactions
    await prisma.customer.delete({
      where: { id }
    })

    return NextResponse.json({ 
      message: 'Customer deleted successfully' 
    })
  } catch (error) {
    console.error('Error deleting customer:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}