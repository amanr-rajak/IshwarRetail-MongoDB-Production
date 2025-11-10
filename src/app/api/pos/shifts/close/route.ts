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
    const { terminalId, ...closingData } = body;
    
    const shift = await posShiftManager.closeShift(terminalId, closingData);
    
    return NextResponse.json({ 
      success: true, 
      shift,
      message: 'Shift closed successfully' 
    });
  } catch (error) {
    console.error('Error closing shift:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to close shift';
    return NextResponse.json({ 
      error: errorMessage 
    }, { status: 400 });
  }
}