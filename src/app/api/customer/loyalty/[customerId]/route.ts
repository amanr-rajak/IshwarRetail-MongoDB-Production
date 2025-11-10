import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { LoyaltyManager } from '@/lib/loyalty-manager';

// Get customer loyalty summary
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { customerId } = await params;
    const summary = await LoyaltyManager.getCustomerSummary(customerId);

    return NextResponse.json(summary);
  } catch (error) {
    console.error('Loyalty summary API error:', error);
    if (error instanceof Error && error.message === 'Customer not found') {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}