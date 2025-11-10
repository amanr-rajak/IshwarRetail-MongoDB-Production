import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { posShiftManager } from '@/lib/pos-shift-manager';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    
    const shift = await posShiftManager.openShift(body);
    
    return NextResponse.json({ 
      success: true, 
      shift,
      message: 'Shift opened successfully' 
    });
  } catch (error: any) {
    console.error('Error opening shift:', error);
    return NextResponse.json({ 
      error: error.message || 'Failed to open shift' 
    }, { status: 400 });
  }
}