import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET - Get current shift status with detailed statistics
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const terminalId = searchParams.get('terminalId') || 'POS001'

    // Find active shift for this terminal and user
    const activeShift = await prisma.pOSShift.findFirst({
      where: {
        terminalId,
        userId: session.user.id,
        status: 'OPEN'
      },
      include: {
        terminal: { select: { name: true, code: true } },
        user: { select: { name: true, email: true } }
      },
      orderBy: { openTime: 'desc' }
    })

    if (!activeShift) {
      return NextResponse.json({
        hasActiveShift: false,
        message: 'No active shift found'
      })
    }

    // Calculate shift statistics
    const shiftStats = await prisma.$queryRaw<Array<{
      totalSales: number,
      totalAmount: number,
      cashAmount: number,
      cardAmount: number,
      transactionCount: number
    }>>`
      SELECT 
        COUNT(*) as totalSales,
        COALESCE(SUM(total), 0) as totalAmount,
        COALESCE(SUM(CASE WHEN payment_method = 'CASH' THEN total ELSE 0 END), 0) as cashAmount,
        COALESCE(SUM(CASE WHEN payment_method IN ('CARD', 'UPI') THEN total ELSE 0 END), 0) as cardAmount,
        COUNT(*) as transactionCount
      FROM sales s
      LEFT JOIN payments p ON s.id = p.sale_id
      WHERE s.created_at >= ${activeShift.openTime}
      AND s.created_at <= COALESCE(${activeShift.closeTime}, datetime('now'))
      AND s.user_id = ${session.user.id}
    `

    const stats = shiftStats[0] || {
      totalSales: 0,
      totalAmount: 0,
      cashAmount: 0,
      cardAmount: 0,
      transactionCount: 0
    }

    return NextResponse.json({
      hasActiveShift: true,
      isOpen: true,
      shift: {
        id: activeShift.id,
        openTime: activeShift.openTime,
        openingBalance: activeShift.openingBalance,
        terminal: activeShift.terminal,
        user: activeShift.user,
        statistics: {
          totalSales: Number(stats.totalSales),
          totalAmount: Number(stats.totalAmount),
          cashAmount: Number(stats.cashAmount),
          cardAmount: Number(stats.cardAmount),
          transactionCount: Number(stats.transactionCount),
          expectedCash: Number(activeShift.openingBalance) + Number(stats.cashAmount)
        }
      }
    })
  } catch (error) {
    console.error('Shift status error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}