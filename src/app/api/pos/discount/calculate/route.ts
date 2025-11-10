import { NextRequest, NextResponse } from 'next/server'
import { DiscountEngine } from '@/lib/discount-engine'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { cartItems, customerId, storeId, couponCode } = await request.json()

    if (!cartItems || !Array.isArray(cartItems)) {
      return NextResponse.json({ error: 'Cart items required' }, { status: 400 })
    }

    // Calculate discount
    const discountResult = await DiscountEngine.calculateBestDiscount(
      cartItems,
      customerId,
      storeId || session.user.store?.id,
      couponCode
    )

    return NextResponse.json(discountResult)
  } catch (error) {
    console.error('Discount calculation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}