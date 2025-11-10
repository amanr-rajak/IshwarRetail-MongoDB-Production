import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { LoyaltyManager } from '@/lib/loyalty-manager';

// Get customers for loyalty management
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const customers = await prisma.customer.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        loyaltyPoints: true,
        loyaltyTier: true
      },
      orderBy: { loyaltyPoints: 'desc' },
      take: 100 // Limit to 100 customers for performance
    });

    // Enrich with current tier info
    const enrichedCustomers = customers.map(customer => {
      const tier = LoyaltyManager.getTierByPoints(customer.loyaltyPoints);
      return {
        ...customer,
        loyaltyTier: tier.name
      };
    });

    return NextResponse.json({ customers: enrichedCustomers });
  } catch (error) {
    console.error('Customers API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}