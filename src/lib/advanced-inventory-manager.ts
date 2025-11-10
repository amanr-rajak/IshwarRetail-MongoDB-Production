import { prisma } from '@/lib/prisma';

export interface StockAlert {
  id: string;
  itemId: string;
  storeId: string;
  item: {
    sku: string;
    name: string;
  };
  store: {
    name: string;
    code: string;
  };
  currentQty: number;
  reorderLevel: number;
  urgency: 'low' | 'medium' | 'high' | 'critical';
}

export interface BatchInfo {
  batchNo: string;
  quantity: number;
  expiryDate?: Date;
  unitCost: number;
  receivedDate: Date;
  isExpired: boolean;
  daysToExpiry?: number;
}

export interface StockMovementEntry {
  id: string;
  type: 'IN' | 'OUT' | 'TRANSFER' | 'ADJUSTMENT';
  itemId: string;
  quantity: number;
  fromStoreId?: string;
  toStoreId?: string;
  referenceType?: string;
  referenceId?: string;
  reason?: string;
  notes?: string;
  createdAt: Date;
  createdBy?: string;
}

export interface StockLevel {
  itemId: string;
  sku: string;
  name: string;
  sellingPrice: number;
  currentQty: number;
  reservedQty: number;
  availableQty: number;
  avgCost: number;
  lastCost: number;
  reorderLevel: number;
  needsReorder: boolean;
  batchNo?: string;
  expiryDate?: Date;
}

export class AdvancedInventoryManager {
  /**
   * Get all low stock alerts for a store
   */
  static async getLowStockAlerts(storeId: string): Promise<StockAlert[]> {
    try {
      const inventory = await prisma.inventory.findMany({
        where: {
          storeId,
          item: { trackStock: true, isActive: true }
        },
        include: {
          item: {
            select: {
              id: true,
              sku: true,
              name: true
            }
          },
          store: {
            select: {
              name: true,
              code: true
            }
          }
        }
      });

      const alerts: StockAlert[] = [];

      for (const inv of inventory) {
        const reorderLevel = 10; // TODO: Get from StockThreshold table
        const currentQty = Number(inv.quantity) - Number(inv.reservedQty);

        if (currentQty <= reorderLevel) {
          let urgency: 'low' | 'medium' | 'high' | 'critical' = 'low';
          
          if (currentQty <= 0) urgency = 'critical';
          else if (currentQty <= reorderLevel * 0.25) urgency = 'high';
          else if (currentQty <= reorderLevel * 0.5) urgency = 'medium';

          alerts.push({
            id: inv.id,
            itemId: inv.itemId,
            storeId: inv.storeId,
            item: inv.item,
            store: inv.store,
            currentQty,
            reorderLevel,
            urgency
          });
        }
      }

      return alerts.sort((a, b) => {
        const urgencyOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return urgencyOrder[b.urgency] - urgencyOrder[a.urgency];
      });
    } catch (error) {
      console.error('Error getting low stock alerts:', error);
      return [];
    }
  }

  /**
   * Get expiring items (within specified days)
   */
  static async getExpiringItems(storeId: string, daysAhead: number = 30): Promise<BatchInfo[]> {
    try {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + daysAhead);

      const expiringBatches = await prisma.inventory.findMany({
        where: {
          storeId,
          expiryDate: {
            lte: futureDate,
            gte: new Date() // Not already expired
          },
          quantity: { gt: 0 }
        },
        include: {
          item: {
            select: { sku: true, name: true }
          }
        },
        orderBy: { expiryDate: 'asc' }
      });

      return expiringBatches.map(batch => {
        const expiryDate = new Date(batch.expiryDate!);
        const daysToExpiry = Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

        return {
          batchNo: batch.batchNo!,
          quantity: Number(batch.quantity),
          expiryDate,
          unitCost: Number(batch.avgCost),
          receivedDate: batch.updatedAt,
          isExpired: false,
          daysToExpiry
        };
      });
    } catch (error) {
      console.error('Error getting expiring items:', error);
      return [];
    }
  }

  /**
   * Get current stock levels for all items in a store
   */
  static async getCurrentStockLevels(storeId: string): Promise<StockLevel[]> {
    try {
      const inventory = await prisma.inventory.findMany({
        where: { storeId },
        include: {
          item: {
            select: {
              id: true,
              sku: true,
              name: true,
              sellingPrice: true,
              isActive: true
            }
          }
        },
        orderBy: {
          item: { name: 'asc' }
        }
      });

      return inventory.map(inv => ({
        itemId: inv.itemId,
        sku: inv.item.sku,
        name: inv.item.name,
        sellingPrice: Number(inv.item.sellingPrice),
        currentQty: Number(inv.quantity),
        reservedQty: Number(inv.reservedQty),
        availableQty: Number(inv.quantity) - Number(inv.reservedQty),
        avgCost: Number(inv.avgCost),
        lastCost: Number(inv.lastCost),
        reorderLevel: 10, // TODO: Get from StockThreshold table
        needsReorder: (Number(inv.quantity) - Number(inv.reservedQty)) <= 10,
        batchNo: inv.batchNo || undefined,
        expiryDate: inv.expiryDate || undefined
      }));
    } catch (error) {
      console.error('Error getting current stock levels:', error);
      return [];
    }
  }

  /**
   * Update inventory with real-time stock changes
   */
  static async updateStock(
    itemId: string,
    storeId: string,
    quantity: number,
    type: 'IN' | 'OUT' | 'TRANSFER' | 'ADJUSTMENT',
    options?: {
      batchNo?: string;
      unitCost?: number;
      referenceType?: string;
      referenceId?: string;
      reason?: string;
      notes?: string;
      userId?: string;
    }
  ): Promise<boolean> {
    try {
      return await prisma.$transaction(async (tx) => {
        // Find or create inventory record
        let inventory = await tx.inventory.findFirst({
          where: {
            itemId,
            storeId,
            batchNo: options?.batchNo || null
          }
        });

        if (!inventory) {
          // Create new inventory record
          inventory = await tx.inventory.create({
            data: {
              itemId,
              storeId,
              batchNo: options?.batchNo || null,
              quantity: type === 'IN' ? quantity : 0,
              reservedQty: 0,
              avgCost: options?.unitCost || 0,
              lastCost: options?.unitCost || 0
            }
          });
        } else {
          // Update existing inventory
          const newQuantity = type === 'IN' 
            ? Number(inventory.quantity) + quantity
            : Number(inventory.quantity) - quantity;

          // Prevent negative stock for OUT operations
          if (type === 'OUT' && newQuantity < 0) {
            throw new Error('Insufficient stock');
          }

          await tx.inventory.update({
            where: { id: inventory.id },
            data: {
              quantity: newQuantity,
              lastCost: options?.unitCost || Number(inventory.lastCost),
              // Update average cost for IN operations
              avgCost: type === 'IN' && options?.unitCost
                ? ((Number(inventory.avgCost) * Number(inventory.quantity)) + (options.unitCost * quantity)) / 
                  (Number(inventory.quantity) + quantity)
                : Number(inventory.avgCost)
            }
          });
        }

        // Create stock movement record
        await tx.stockMovement.create({
          data: {
            type,
            itemId,
            quantity,
            unitCost: options?.unitCost || 0,
            toStoreId: type === 'IN' ? storeId : undefined,
            fromStoreId: type === 'OUT' ? storeId : undefined,
            referenceType: options?.referenceType,
            referenceId: options?.referenceId,
            reason: options?.reason,
            notes: options?.notes,
            createdBy: options?.userId
          }
        });

        return true;
      });
    } catch (error) {
      console.error('Error updating stock:', error);
      return false;
    }
  }

  /**
   * Get stock movement history for an item
   */
  static async getStockMovementHistory(
    itemId: string, 
    storeId?: string, 
    limit: number = 50
  ): Promise<StockMovementEntry[]> {
    try {
      const movements = await prisma.stockMovement.findMany({
        where: {
          itemId,
          ...(storeId ? { 
            OR: [
              { fromStoreId: storeId },
              { toStoreId: storeId }
            ]
          } : {})
        },
        orderBy: { createdAt: 'desc' },
        take: limit
      });

      return movements.map(movement => ({
        id: movement.id,
        type: movement.type as 'IN' | 'OUT' | 'TRANSFER' | 'ADJUSTMENT',
        itemId: movement.itemId,
        quantity: Number(movement.quantity),
        fromStoreId: movement.fromStoreId || undefined,
        toStoreId: movement.toStoreId || undefined,
        referenceType: movement.referenceType || undefined,
        referenceId: movement.referenceId || undefined,
        reason: movement.reason || undefined,
        notes: movement.notes || undefined,
        createdAt: movement.createdAt,
        createdBy: movement.createdBy || undefined
      }));
    } catch (error) {
      console.error('Error getting stock movement history:', error);
      return [];
    }
  }
}