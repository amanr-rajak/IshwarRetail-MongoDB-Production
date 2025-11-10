import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Open a new shift
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { openingBalance, terminalId } = await request.json();

    // Check if user already has an open shift
    const existingShift = await prisma.pOSShift.findFirst({
      where: {
        userId: session.user.id,
        status: 'OPEN'
      }
    });

    if (existingShift) {
      return NextResponse.json({ error: 'User already has an open shift' }, { status: 400 });
    }

    // Get the terminal ID by code if not provided
    let finalTerminalId = terminalId;
    if (!finalTerminalId) {
      const terminal = await prisma.pOSTerminal.findFirst({
        where: { code: 'POS001' }
      });
      finalTerminalId = terminal?.id;
    }

    if (!finalTerminalId) {
      return NextResponse.json({ error: 'No POS terminal found' }, { status: 400 });
    }

    // Create new shift
    const shift = await prisma.pOSShift.create({
      data: {
        userId: session.user.id,
        terminalId: finalTerminalId,
        openingBalance: parseFloat(openingBalance),
        status: 'OPEN'
      }
    });

    return NextResponse.json({ success: true, shift });
  } catch (error) {
    console.error('Open shift API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}