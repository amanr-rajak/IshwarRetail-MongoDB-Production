import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AdvancedInventoryManager } from '@/lib/advanced-inventory-manager';

// Get expiring items for a store
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId') || session.user.store?.id;
    const daysAhead = parseInt(searchParams.get('days') || '30');

    if (!storeId) {
      return NextResponse.json({ error: 'Store ID required' }, { status: 400 });
    }

    const expiringItems = await AdvancedInventoryManager.getExpiringItems(storeId, daysAhead);
    return NextResponse.json({ expiringItems });
  } catch (error) {
    console.error('Expiring items API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}