import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { DiscountEngine } from '@/lib/discount-engine'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { couponCode, customerId } = await request.json()

    if (!couponCode) {
      return NextResponse.json({ error: 'Coupon code required' }, { status: 400 })
    }

    const validationResult = await DiscountEngine.validateCoupon(couponCode, customerId)
    
    return NextResponse.json(validationResult)
  } catch (error) {
    console.error('Coupon validation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}