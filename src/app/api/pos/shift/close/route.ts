import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// POST - Close current shift with comprehensive cash reconciliation
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { terminalId, actualCash, notes, cashBreakdown } = await request.json()

    if (!terminalId || actualCash === undefined) {
      return NextResponse.json({ error: 'Terminal ID and actual cash required' }, { status: 400 })
    }

    // Find active shift
    const activeShift = await prisma.pOSShift.findFirst({
      where: {
        terminalId,
        userId: session.user.id,
        status: 'OPEN'
      },
      include: {
        terminal: { select: { name: true, code: true } }
      }
    })

    if (!activeShift) {
      return NextResponse.json({ error: 'No active shift found' }, { status: 404 })
    }

    // Calculate expected cash from sales during shift
    const shiftStats = await prisma.$queryRaw<Array<{
      cashSales: number,
      totalSales: number,
      transactionCount: number
    }>>`
      SELECT 
        COALESCE(SUM(CASE WHEN payment_method = 'CASH' THEN total ELSE 0 END), 0) as cashSales,
        COALESCE(SUM(total), 0) as totalSales,
        COUNT(*) as transactionCount
      FROM sales s
      LEFT JOIN payments p ON s.id = p.sale_id
      WHERE s.created_at >= ${activeShift.openTime}
      AND s.created_at <= datetime('now')
      AND s.user_id = ${session.user.id}
    `

    const stats = shiftStats[0] || { cashSales: 0, totalSales: 0, transactionCount: 0 }
    const expectedCash = Number(activeShift.openingBalance) + Number(stats.cashSales)
    const actualCashFloat = parseFloat(actualCash)
    const variance = actualCashFloat - expectedCash

    // Update shift with closing information
    const closedShift = await prisma.pOSShift.update({
      where: { id: activeShift.id },
      data: {
        closeTime: new Date(),
        closingBalance: actualCashFloat,
        expectedCash,
        actualCash: actualCashFloat,
        variance,
        status: 'CLOSED',
        notes: notes || ''
      },
      include: {
        terminal: { select: { name: true, code: true } },
        user: { select: { name: true, email: true } }
      }
    })

    // Create shift summary
    const shiftSummary = {
      shiftId: closedShift.id,
      openTime: activeShift.openTime,
      closeTime: closedShift.closeTime,
      duration: Math.round((new Date(closedShift.closeTime!).getTime() - new Date(activeShift.openTime).getTime()) / 60000),
      openingBalance: Number(activeShift.openingBalance),
      closingBalance: actualCashFloat,
      expectedCash,
      actualCash: actualCashFloat,
      variance,
      totalSales: Number(stats.totalSales),
      cashSales: Number(stats.cashSales),
      transactionCount: Number(stats.transactionCount),
      cashBreakdown,
      terminal: activeShift.terminal.name,
      user: session.user.name
    }

    // Log shift closure
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'SHIFT_CLOSE',
        module: 'POS',
        description: `Closed shift on ${activeShift.terminal.name}. Variance: ${variance >= 0 ? '+' : ''}${variance.toFixed(2)}`,
        newData: shiftSummary
      }
    })

    return NextResponse.json({
      success: true,
      shift: closedShift,
      summary: shiftSummary,
      message: variance === 0 
        ? 'Shift closed successfully - perfect balance!' 
        : `Shift closed with ${variance > 0 ? 'surplus' : 'shortage'} of ₹${Math.abs(variance).toFixed(2)}`
    })
  } catch (error) {
    console.error('Shift close error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}