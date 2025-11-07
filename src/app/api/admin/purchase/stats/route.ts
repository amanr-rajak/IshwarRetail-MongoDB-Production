import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('purchase:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get purchase order statistics
    const [
      totalOrders,
      totalValueResult,
      pendingOrders,
      overdueOrders,
    ] = await Promise.all([
      prisma.purchaseOrder.count(),
      
      prisma.purchaseOrder.aggregate({
        _sum: {
          total: true
        }
      }),
      
      prisma.purchaseOrder.count({
        where: {
          status: {
            in: ['DRAFT', 'SUBMITTED', 'APPROVED']
          }
        }
      }),
      
      prisma.purchaseOrder.count({
        where: {
          AND: [
            { status: { in: ['APPROVED', 'PARTIALLY_RECEIVED'] } },
            { expectedDate: { lt: new Date() } }
          ]
        }
      })
    ])

    const stats = {
      totalOrders,
      totalValue: Number(totalValueResult._sum.total) || 0,
      pendingOrders,
      overdueOrders
    }

    return NextResponse.json(stats)

  } catch (error) {
    console.error('Purchase stats error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}