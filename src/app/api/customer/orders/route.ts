import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Sample order history for demo
    const orders = [
      {
        id: 'ord-1',
        orderNumber: 'ORD-2024-001',
        date: '2024-11-01',
        status: 'Delivered',
        total: 5500,
        items: [
          { name: 'iPhone 15 128GB', quantity: 1, price: 75900 },
          { name: 'Phone Case', quantity: 1, price: 1500 }
        ]
      },
      {
        id: 'ord-2',
        orderNumber: 'ORD-2024-002', 
        date: '2024-10-15',
        status: 'Delivered',
        total: 12000,
        items: [
          { name: 'Samsung Galaxy S24', quantity: 1, price: 65000 },
          { name: 'Wireless Charger', quantity: 1, price: 2500 }
        ]
      },
      {
        id: 'ord-3',
        orderNumber: 'ORD-2024-003',
        date: '2024-09-28', 
        status: 'Processing',
        total: 8500,
        items: [
          { name: 'Laptop Stand', quantity: 1, price: 3500 },
          { name: 'Bluetooth Mouse', quantity: 1, price: 2500 },
          { name: 'USB-C Hub', quantity: 1, price: 2500 }
        ]
      }
    ]

    return NextResponse.json(orders)

  } catch (error) {
    console.error('Customer orders error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}