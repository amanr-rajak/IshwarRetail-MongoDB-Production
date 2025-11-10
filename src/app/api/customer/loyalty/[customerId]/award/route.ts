import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { LoyaltyManager } from '@/lib/loyalty-manager';

// Award bonus points to customer
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const { customerId } = await params;
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { points, description } = await request.json();

    if (!points || isNaN(Number(points))) {
      return NextResponse.json({ error: 'Invalid points value' }, { status: 400 });
    }

    await LoyaltyManager.awardPoints(
      customerId,
      Number(points),
      undefined,
      description || 'Manual bonus points award'
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Award points API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}