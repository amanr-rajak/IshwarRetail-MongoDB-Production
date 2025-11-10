import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { LoyaltyManager } from '@/lib/loyalty-manager';

// Redeem loyalty points
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { customerId } = await params;
    const { redemptionId, saleId } = await request.json();

    const result = await LoyaltyManager.redeemPoints(customerId, redemptionId, saleId);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Loyalty redemption API error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}