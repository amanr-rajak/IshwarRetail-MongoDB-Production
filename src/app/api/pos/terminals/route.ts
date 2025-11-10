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

    const storeId = session.user.store?.id;
    if (!storeId) {
      return NextResponse.json({ error: 'No store assigned' }, { status: 400 });
    }

    const terminals = await prisma.pOSTerminal.findMany({
      where: { 
        storeId,
        status: 'ACTIVE'
      },
      select: {
        id: true,
        code: true,
        name: true,
        status: true
      }
    });

    return NextResponse.json({ terminals });
  } catch (error) {
    console.error('Error fetching terminals:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}