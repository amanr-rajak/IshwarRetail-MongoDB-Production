import { prisma } from './prisma';
import { Decimal } from '@prisma/client/runtime/library';

export interface CashCount {
  denomination2000: number;
  denomination500: number;
  denomination200: number;
  denomination100: number;
  denomination50: number;
  denomination20: number;
  denomination10: number;
  denomination5: number;
  denomination2: number;
  denomination1: number;
  coins: number;
  total: number;
}

export interface ShiftData {
  terminalId: string;
  userId: string;
  openingBalance: number;
  initialCashCount: CashCount;
  notes?: string;
}

export interface ShiftClosingData {
  closingBalance: number;
  finalCashCount: CashCount;
  expectedCash: number;
  actualCash: number;
  variance: number;
  notes?: string;
}

export class POSShiftManager {
  private static instance: POSShiftManager;
  
  static getInstance(): POSShiftManager {
    if (!POSShiftManager.instance) {
      POSShiftManager.instance = new POSShiftManager();
    }
    return POSShiftManager.instance;
  }

  async getCurrentShift(terminalId: string) {
    return await prisma.pOSShift.findFirst({
      where: { terminalId, status: 'OPEN' },
      include: {
        terminal: { select: { code: true, name: true } },
        user: { select: { name: true, email: true } }
      }
    });
  }

  async isShiftOpen(terminalId: string): Promise<boolean> {
    const shift = await this.getCurrentShift(terminalId);
    return !!shift;
  }

  async openShift(shiftData: ShiftData) {
    const existingShift = await this.getCurrentShift(shiftData.terminalId);
    if (existingShift) {
      throw new Error('A shift is already open for this terminal');
    }

    const terminal = await prisma.pOSTerminal.findFirst({
      where: { id: shiftData.terminalId, status: 'ACTIVE' }
    });

    if (!terminal) {
      throw new Error('Terminal not found or inactive');
    }

    return await prisma.pOSShift.create({
      data: {
        terminalId: shiftData.terminalId,
        userId: shiftData.userId,
        openTime: new Date(),
        openingBalance: new Decimal(shiftData.openingBalance),
        status: 'OPEN',
        notes: shiftData.notes
      }
    });
  }

  async closeShift(terminalId: string, closingData: ShiftClosingData) {
    const shift = await this.getCurrentShift(terminalId);
    if (!shift) {
      throw new Error('No open shift found for this terminal');
    }

    return await prisma.pOSShift.update({
      where: { id: shift.id },
      data: {
        closeTime: new Date(),
        closingBalance: new Decimal(closingData.closingBalance),
        expectedCash: new Decimal(closingData.expectedCash),
        actualCash: new Decimal(closingData.actualCash),
        variance: new Decimal(closingData.variance),
        status: 'CLOSED',
        notes: closingData.notes ? 
          `${shift.notes || ''}\nClosing: ${closingData.notes}` : 
          shift.notes
      }
    });
  }

  calculateCashTotal(cashCount: CashCount): number {
    return (
      cashCount.denomination2000 * 2000 +
      cashCount.denomination500 * 500 +
      cashCount.denomination200 * 200 +
      cashCount.denomination100 * 100 +
      cashCount.denomination50 * 50 +
      cashCount.denomination20 * 20 +
      cashCount.denomination10 * 10 +
      cashCount.denomination5 * 5 +
      cashCount.denomination2 * 2 +
      cashCount.denomination1 * 1 +
      cashCount.coins
    );
  }
}

export const posShiftManager = POSShiftManager.getInstance();