import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AdvancedInventoryManager } from '@/lib/advanced-inventory-manager';

// Make stock adjustments
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { itemId, storeId, adjustmentType, quantity, reason, notes } = body;

    if (!itemId || !storeId || !adjustmentType || !quantity) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Determine adjustment type for stock update
    
    const success = await AdvancedInventoryManager.updateStock(
      itemId,
      storeId,
      parseInt(quantity),
      'ADJUSTMENT',
      {
        reason: reason || 'Manual adjustment',
        notes,
        userId: session.user.id
      }
    );

    if (!success) {
      return NextResponse.json({ error: 'Failed to update stock' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Stock adjustment API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}