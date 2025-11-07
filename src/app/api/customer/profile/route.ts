import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // For demo purposes, create a sample customer profile
    // In a real app, you'd link this to the user's customer record
    const customerProfile = {
      id: 'cust-' + session.user.id,
      name: session.user.name || 'Customer',
      phone: '+91-98765-43210',
      email: session.user.email,
      loyaltyPoints: 150,
      loyaltyTier: 'Gold',
      totalOrders: 5,
      totalSpent: 25000,
      joinDate: '2024-01-15',
      addresses: [
        {
          type: 'Home',
          line1: '123 Main Street',
          line2: 'Apartment 4B',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001'
        },
        {
          type: 'Office',
          line1: '456 Business District',
          city: 'Mumbai', 
          state: 'Maharashtra',
          pincode: '400002'
        }
      ]
    }

    return NextResponse.json(customerProfile)

  } catch (error) {
    console.error('Customer profile error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await request.json()
    
    // Update customer profile logic would go here
    // For now, just return success
    
    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Customer profile update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}