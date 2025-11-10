"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Package, Calendar, TrendingDown, Plus, History } from 'lucide-react';
import { StockAlert, BatchInfo, StockLevel, StockMovementEntry } from '@/lib/advanced-inventory-manager';

interface AdvancedInventoryProps {
  storeId: string;
  onStockUpdate?: () => void;
}

export function AdvancedInventory({ storeId, onStockUpdate }: AdvancedInventoryProps) {
  const [stockAlerts, setStockAlerts] = useState<StockAlert[]>([]);
  const [expiringItems, setExpiringItems] = useState<BatchInfo[]>([]);
  const [stockLevels, setStockLevels] = useState<StockLevel[]>([]);
  const [stockHistory, setStockHistory] = useState<StockMovementEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [adjustmentDialog, setAdjustmentDialog] = useState(false);
  const [historyDialog, setHistoryDialog] = useState(false);

  // Stock adjustment form
  const [adjustmentForm, setAdjustmentForm] = useState({
    itemId: '',
    adjustmentType: 'INCREASE' as 'INCREASE' | 'DECREASE',
    quantity: '',
    reason: '',
    notes: ''
  });

  useEffect(() => {
    loadInventoryData();
  }, [storeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadInventoryData = async () => {
    try {
      setLoading(true);
      
      // Fetch stock levels
      const stockResponse = await fetch(`/api/inventory/levels?storeId=${storeId}`);
      const stockData = await stockResponse.json();
      
      // Fetch expiring items  
      const expiringResponse = await fetch(`/api/inventory/expiring?storeId=${storeId}`);
      const expiringData = await expiringResponse.json();
      
      // Create mock low stock alerts based on stock levels
      const mockAlerts = stockData.stockLevels?.filter((item: StockLevel) => item.needsReorder)
        .map((item: StockLevel) => ({
          id: item.itemId,
          itemId: item.itemId,
          storeId: storeId,
          item: {
            sku: item.sku,
            name: item.name,
            reorderLevel: item.reorderLevel
          },
          store: {
            name: 'Current Store',
            code: 'STORE'
          },
          currentQty: item.availableQty,
          reorderLevel: item.reorderLevel,
          urgency: item.availableQty <= 0 ? 'critical' : 
                   item.availableQty <= item.reorderLevel * 0.25 ? 'high' : 
                   item.availableQty <= item.reorderLevel * 0.5 ? 'medium' : 'low'
        })) || [];

      setStockAlerts(mockAlerts);
      setExpiringItems(expiringData.expiringItems || []);
      setStockLevels(stockData.stockLevels || []);
    } catch (error) {
      console.error('Error loading inventory data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStockHistory = async (itemId: string) => {
    try {
      const response = await fetch(`/api/inventory/history?itemId=${itemId}&storeId=${storeId}`);
      const data = await response.json();
      setStockHistory(data.history || []);
      // Set selected item for history display
      setHistoryDialog(true);
    } catch (error) {
      console.error('Error loading stock history:', error);
    }
  };

  const handleStockAdjustment = async () => {
    try {
      const quantity = parseInt(adjustmentForm.quantity);
      if (!quantity || quantity <= 0) return;

      const response = await fetch('/api/inventory/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: adjustmentForm.itemId,
          storeId: storeId,
          adjustmentType: adjustmentForm.adjustmentType,
          quantity: quantity,
          reason: adjustmentForm.reason || 'Manual adjustment',
          notes: adjustmentForm.notes
        })
      });

      if (response.ok) {
        setAdjustmentDialog(false);
        setAdjustmentForm({
          itemId: '',
          adjustmentType: 'INCREASE',
          quantity: '',
          reason: '',
          notes: ''
        });
        loadInventoryData();
        onStockUpdate?.();
      }
    } catch (error) {
      console.error('Error making stock adjustment:', error);
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getExpiryUrgency = (daysToExpiry?: number) => {
    if (!daysToExpiry) return 'outline';
    if (daysToExpiry <= 3) return 'destructive';
    if (daysToExpiry <= 7) return 'secondary';
    return 'outline';
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="alerts" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="alerts">
            <AlertTriangle className="w-4 h-4 mr-2" />
            Low Stock ({stockAlerts.length})
          </TabsTrigger>
          <TabsTrigger value="expiry">
            <Calendar className="w-4 h-4 mr-2" />
            Expiring ({expiringItems.length})
          </TabsTrigger>
          <TabsTrigger value="levels">
            <Package className="w-4 h-4 mr-2" />
            Stock Levels
          </TabsTrigger>
          <TabsTrigger value="adjustments">
            <TrendingDown className="w-4 h-4 mr-2" />
            Adjustments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Low Stock Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              {stockAlerts.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No low stock alerts</p>
              ) : (
                <div className="space-y-3">
                  {stockAlerts.map((alert) => (
                    <div key={alert.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <Badge variant={getUrgencyColor(alert.urgency)}>
                            {alert.urgency.toUpperCase()}
                          </Badge>
                          <div>
                            <p className="font-medium">{alert.item.name}</p>
                            <p className="text-sm text-gray-500">SKU: {alert.item.sku}</p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{alert.currentQty} units</p>
                        <p className="text-sm text-gray-500">Reorder at {alert.reorderLevel}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setAdjustmentForm({ ...adjustmentForm, itemId: alert.itemId });
                          setAdjustmentDialog(true);
                        }}
                      >
                        Adjust
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expiry" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Expiring Items (Next 30 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              {expiringItems.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No expiring items</p>
              ) : (
                <div className="space-y-3">
                  {expiringItems.map((item) => (
                    <div key={item.batchNo} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <Badge variant={getExpiryUrgency(item.daysToExpiry)}>
                            {item.daysToExpiry} days
                          </Badge>
                          <div>
                            <p className="font-medium">Batch: {item.batchNo}</p>
                            <p className="text-sm text-gray-500">
                              Expires: {item.expiryDate?.toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{item.quantity} units</p>
                        <p className="text-sm text-gray-500">₹{item.unitCost.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="levels" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Current Stock Levels</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stockLevels.map((item) => (
                  <div key={item.itemId} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-gray-500">SKU: {item.sku}</p>
                      {item.batchNo && (
                        <p className="text-xs text-blue-600">Batch: {item.batchNo}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2">
                        <div>
                          <p className="font-medium">{item.availableQty} available</p>
                          <p className="text-sm text-gray-500">
                            {item.currentQty} total ({item.reservedQty} reserved)
                          </p>
                        </div>
                        {item.needsReorder && (
                          <Badge variant="destructive">Reorder</Badge>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => loadStockHistory(item.itemId)}
                    >
                      <History className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="adjustments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Stock Adjustments
                <Dialog open={adjustmentDialog} onOpenChange={setAdjustmentDialog}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="w-4 h-4 mr-2" />
                      New Adjustment
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Stock Adjustment</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="item-select">Item</Label>
                        <Select 
                          value={adjustmentForm.itemId} 
                          onValueChange={(value) => setAdjustmentForm({...adjustmentForm, itemId: value})}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select item" />
                          </SelectTrigger>
                          <SelectContent>
                            {stockLevels.map((item) => (
                              <SelectItem key={item.itemId} value={item.itemId}>
                                {item.name} (SKU: {item.sku})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="adjustment-type">Adjustment Type</Label>
                        <Select 
                          value={adjustmentForm.adjustmentType} 
                          onValueChange={(value) => setAdjustmentForm({...adjustmentForm, adjustmentType: value as 'INCREASE' | 'DECREASE'})}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="INCREASE">Increase Stock</SelectItem>
                            <SelectItem value="DECREASE">Decrease Stock</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="quantity">Quantity</Label>
                        <Input
                          id="quantity"
                          type="number"
                          value={adjustmentForm.quantity}
                          onChange={(e) => setAdjustmentForm({...adjustmentForm, quantity: e.target.value})}
                          placeholder="Enter quantity"
                        />
                      </div>

                      <div>
                        <Label htmlFor="reason">Reason</Label>
                        <Input
                          id="reason"
                          value={adjustmentForm.reason}
                          onChange={(e) => setAdjustmentForm({...adjustmentForm, reason: e.target.value})}
                          placeholder="Reason for adjustment"
                        />
                      </div>

                      <div>
                        <Label htmlFor="notes">Notes</Label>
                        <Input
                          id="notes"
                          value={adjustmentForm.notes}
                          onChange={(e) => setAdjustmentForm({...adjustmentForm, notes: e.target.value})}
                          placeholder="Additional notes"
                        />
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={() => setAdjustmentDialog(false)}>
                          Cancel
                        </Button>
                        <Button onClick={handleStockAdjustment}>
                          Apply Adjustment
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-500 text-center py-8">
                Use the &quot;New Adjustment&quot; button to make stock adjustments
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Stock History Dialog */}
      <Dialog open={historyDialog} onOpenChange={setHistoryDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Stock Movement History</DialogTitle>
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto">
            <div className="space-y-2">
              {stockHistory.map((movement) => (
                <div key={movement.id} className="flex items-center justify-between p-3 border rounded">
                  <div className="flex items-center gap-3">
                    <Badge variant={
                      movement.type === 'IN' ? 'default' : 
                      movement.type === 'OUT' ? 'destructive' : 
                      'secondary'
                    }>
                      {movement.type}
                    </Badge>
                    <div>
                      <p className="font-medium">{movement.quantity} units</p>
                      <p className="text-sm text-gray-500">
                        {movement.createdAt.toLocaleDateString()} {movement.createdAt.toLocaleTimeString()}
                      </p>
                      {movement.reason && (
                        <p className="text-xs text-gray-600">{movement.reason}</p>
                      )}
                    </div>
                  </div>
                  {movement.referenceType && (
                    <Badge variant="outline">
                      {movement.referenceType}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}