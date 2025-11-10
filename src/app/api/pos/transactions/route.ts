import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { transactionEngine, TransactionData } from '@/lib/pos-transaction'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check POS permissions
    if (!session.user.permissions?.includes('pos:access')) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const transactionData: TransactionData = await request.json()

    console.log('🔄 Processing POS transaction:', {
      storeId: transactionData.storeId,
      itemCount: transactionData.cartItems?.length || 0,
      total: transactionData.total,
      userId: session.user.id
    })

    // Validate required fields
    if (!transactionData.storeId) {
      return NextResponse.json({ error: 'Store ID is required' }, { status: 400 })
    }

    if (!transactionData.cartItems || transactionData.cartItems.length === 0) {
      return NextResponse.json({ error: 'Cart items are required' }, { status: 400 })
    }

    if (!transactionData.paymentMethods || transactionData.paymentMethods.length === 0) {
      return NextResponse.json({ error: 'Payment methods are required' }, { status: 400 })
    }

    // Process the transaction
    const result = await transactionEngine.processTransaction(
      transactionData,
      session.user.id
    )

    if (result.success) {
      return NextResponse.json({
        success: true,
        saleId: result.saleId,
        saleNumber: result.saleNumber,
        receiptData: result.receiptData
      })
    } else {
      return NextResponse.json({
        success: false,
        error: result.error,
        validationErrors: result.validationErrors
      }, { status: 400 })
    }

  } catch (error) {
    console.error('Transaction API error:', error)
    return NextResponse.json({ 
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

// GET endpoint to retrieve transaction details
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const saleId = searchParams.get('saleId')
    const saleNumber = searchParams.get('saleNumber')

    if (!saleId && !saleNumber) {
      return NextResponse.json({ error: 'Sale ID or Sale Number is required' }, { status: 400 })
    }

    // Find the sale
    const sale = await prisma.sale.findFirst({
      where: saleId ? { id: saleId } : { saleNumber: saleNumber! },
      include: {
        store: {
          select: {
            name: true,
            code: true
          }
        },
        customer: {
          select: {
            name: true,
            phone: true,
            loyaltyPoints: true
          }
        },
        user: {
          select: {
            name: true
          }
        },
        items: {
          include: {
            item: {
              select: {
                name: true,
                barcode: true,
                description: true,
                brand: { select: { id: true, name: true } }
              }
            }
          }
        },
        payments: true
      }
    })

    if (!sale) {
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 })
    }

    return NextResponse.json({ sale })

  } catch (error) {
    console.error('Get transaction error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}