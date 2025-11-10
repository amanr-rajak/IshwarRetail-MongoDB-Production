import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get current shift for the user's store/terminal
    const storeId = session.user.store?.id;
    if (!storeId) {
      return NextResponse.json({ error: 'No store assigned' }, { status: 400 });
    }

    // Find active terminals for the store
    const terminals = await prisma.pOSTerminal.findMany({
      where: { storeId, status: 'ACTIVE' },
      include: {
        shifts: {
          where: { status: 'OPEN' },
          include: {
            user: { select: { name: true, email: true } },
            terminal: { select: { code: true, name: true } }
          }
        }
      }
    });

    const currentShift = terminals
      .flatMap(t => t.shifts)
      .find(shift => shift.userId === session.user.id);

    return NextResponse.json({ 
      shift: currentShift || null,
      terminals: terminals.map(t => ({
        id: t.id,
        code: t.code,
        name: t.name,
        hasOpenShift: t.shifts.length > 0
      }))
    });
  } catch (error) {
    console.error('Error fetching current shift:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}