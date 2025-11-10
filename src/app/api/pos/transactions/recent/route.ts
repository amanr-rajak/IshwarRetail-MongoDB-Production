import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Get recent transactions for the store
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const storeId = session.user.store?.id;
    if (!storeId) {
      return NextResponse.json({ error: 'Store not found' }, { status: 400 });
    }

    const transactions = await prisma.sale.findMany({
      where: { 
        storeId,
        channel: 'POS'
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        saleNumber: true,
        saleDate: true,
        total: true,
        status: true
      }
    });

    return NextResponse.json({ transactions });
  } catch (error) {
    console.error('Recent transactions API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}