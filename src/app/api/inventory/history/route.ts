import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AdvancedInventoryManager } from '@/lib/advanced-inventory-manager';

// Get stock movement history for an item
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get('itemId');
    const storeId = searchParams.get('storeId') || session.user.store?.id;
    const limit = parseInt(searchParams.get('limit') || '50');

    if (!itemId) {
      return NextResponse.json({ error: 'Item ID required' }, { status: 400 });
    }

    const history = await AdvancedInventoryManager.getStockMovementHistory(itemId, storeId, limit);
    return NextResponse.json({ history });
  } catch (error) {
    console.error('Stock history API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}