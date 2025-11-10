import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { LoyaltyManager } from '@/lib/loyalty-manager';
import { prisma } from '@/lib/prisma';

// Get available redemption options for customer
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
    
    // Get customer details
    const customer = await prisma.customer.findUnique({
      where: { id: customerId }
    });

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Get current tier
    const currentTier = LoyaltyManager.getTierByPoints(customer.loyaltyPoints);
    
    // Get available redemptions
    const redemptions = LoyaltyManager.getAvailableRedemptions(
      customer.loyaltyPoints,
      currentTier.id
    );

    return NextResponse.json({ redemptions });
  } catch (error) {
    console.error('Redemptions API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}