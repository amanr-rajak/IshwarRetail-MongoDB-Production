"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ShoppingCart, CreditCard, Receipt, Users, Package, Settings, History } from 'lucide-react';
import { SyncStatusIndicator } from '@/components/pos/sync-status-indicator';
import { useAuth } from '@/hooks/use-auth';

interface POSItem {
  id: string;
  barcode?: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
  brandName?: string;
  hsnCode?: string;
}

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  loyaltyPoints: number;
  loyaltyTier: string;
}

interface Payment {
  method: 'cash' | 'card' | 'upi' | 'loyalty';
  amount: number;
  tendered?: number;
  change?: number;
  transactionId?: string;
}

interface StockLevel {
  itemId: string;
  barcode?: string;
  name: string;
  brandName?: string;
  hsnCode?: string;
  sellingPrice: number;
  availableQty: number;
}

interface TransactionRecord {
  id: string;
  saleNumber: string;
  saleDate: string;
  total: number;
  status: string;
}

export default function UnifiedPOSWorkflow() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('sales');
  const [isShiftOpen, setIsShiftOpen] = useState(false);
  
  // Sales state
  const [cart, setCart] = useState<POSItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [availableItems, setAvailableItems] = useState<StockLevel[]>([]);
  
  // Transaction state
  const [transactionHistory, setTransactionHistory] = useState<TransactionRecord[]>([]);
  
  // UI state
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showCustomerDialog, setShowCustomerDialog] = useState(false);
  const [showShiftDialog, setShowShiftDialog] = useState(false);
  
  // Hardware state would be managed here

  const loadInitialData = async () => {
    try {
      // Load available items for sale
      const response = await fetch(`/api/inventory/levels?storeId=${user?.store?.id}`);
      const data = await response.json();
      setAvailableItems(data.stockLevels || []);
      
      // Load recent transactions
      loadTransactionHistory();
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  const checkShiftStatus = async () => {
    try {
      const response = await fetch('/api/pos/shift/status');
      const data = await response.json();
      setIsShiftOpen(data.isOpen || false);
    } catch (error) {
      console.error('Error checking shift status:', error);
    }
  };

  const loadTransactionHistory = async () => {
    try {
      const response = await fetch('/api/pos/transactions/recent');
      const data = await response.json();
      setTransactionHistory(data.transactions || []);
    } catch (error) {
      console.error('Error loading transaction history:', error);
    }
  };

  useEffect(() => {
    loadInitialData();
    checkShiftStatus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Cart operations
  const addToCart = (item: StockLevel) => {
    const existingItem = cart.find(cartItem => cartItem.id === item.itemId);
    
    if (existingItem) {
      setCart(cart.map(cartItem => 
        cartItem.id === item.itemId 
          ? { ...cartItem, quantity: cartItem.quantity + 1, subtotal: (cartItem.quantity + 1) * cartItem.price }
          : cartItem
      ));
    } else {
      const newItem: POSItem = {
        id: item.itemId,
        barcode: item.barcode,
        name: item.name,
        brandName: item.brandName,
        hsnCode: item.hsnCode,
        price: item.sellingPrice,
        quantity: 1,
        subtotal: item.sellingPrice
      };
      setCart([...cart, newItem]);
    }
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    
    setCart(cart.map(item => 
      item.id === itemId 
        ? { ...item, quantity, subtotal: quantity * item.price }
        : item
    ));
  };

  // Payment operations would be implemented here

  const getTotalAmount = () => {
    return cart.reduce((total, item) => total + item.subtotal, 0);
  };

  const getPaidAmount = () => {
    return payments.reduce((total, payment) => total + payment.amount, 0);
  };

  const getRemainingAmount = () => {
    return getTotalAmount() - getPaidAmount();
  };

  // Transaction operations
  const processTransaction = async () => {
    if (getRemainingAmount() > 0) {
      alert('Payment incomplete');
      return;
    }

    try {
      const transactionData = {
        items: cart,
        customer: selectedCustomer,
        payments: payments,
        total: getTotalAmount(),
        storeId: user?.store?.id,
        userId: user?.id
      };

      const response = await fetch('/api/pos/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(transactionData)
      });

      if (response.ok) {
        const result = await response.json();
        
        // Print receipt
        await printReceipt(result.transaction);
        
        // Clear cart and reset
        clearTransaction();
        
        // Reload data
        loadInitialData();
        loadTransactionHistory();
        
        alert('Transaction completed successfully!');
      }
    } catch (error) {
      console.error('Error processing transaction:', error);
      alert('Transaction failed. Please try again.');
    }
  };

  const clearTransaction = () => {
    setCart([]);
    setSelectedCustomer(null);
    setPayments([]);
            // Transaction cleared
    setShowPaymentDialog(false);
  };

  const printReceipt = async (transaction: { id: string }) => {
    try {
      await fetch('/api/pos/receipt/print', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId: transaction.id })
      });
    } catch (error) {
      console.error('Error printing receipt:', error);
    }
  };

  // Shift operations
  const openShift = async (openingBalance: number) => {
    try {
      const response = await fetch('/api/pos/shift/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          openingBalance,
          userId: user?.id,
          terminalId: 'POS001' // This should come from terminal config
        })
      });

      if (response.ok) {
        setIsShiftOpen(true);
        setShowShiftDialog(false);
        alert('Shift opened successfully');
      }
    } catch (error) {
      console.error('Error opening shift:', error);
    }
  };

  const closeShift = async (closingBalance: number) => {
    try {
      const response = await fetch('/api/pos/shift/close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ closingBalance })
      });

      if (response.ok) {
        setIsShiftOpen(false);
        alert('Shift closed successfully');
      }
    } catch (error) {
      console.error('Error closing shift:', error);
    }
  };

  // Search and filter items
  const filteredItems = availableItems.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.barcode && item.barcode.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (item.brandName && item.brandName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (!isShiftOpen) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <Card className="w-96">
          <CardHeader>
            <CardTitle className="text-center">Open Shift</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-center text-gray-600">
              Please open your shift to start using the POS system
            </p>
            <Button 
              className="w-full" 
              onClick={() => setShowShiftDialog(true)}
            >
              Open Shift
            </Button>
          </CardContent>
        </Card>

        <Dialog open={showShiftDialog} onOpenChange={setShowShiftDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Open Shift</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Opening Cash Balance</label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Enter opening balance"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const value = parseFloat((e.target as HTMLInputElement).value);
                      if (value >= 0) openShift(value);
                    }
                  }}
                />
              </div>
              <Button 
                className="w-full"
                onClick={() => {
                  const input = document.querySelector('input[type="number"]') as HTMLInputElement;
                  const value = parseFloat(input.value || '0');
                  openShift(value);
                }}
              >
                Open Shift
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold">POS Terminal</h1>
            <SyncStatusIndicator />
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant="outline">Store: {user?.store?.name}</Badge>
            <Badge variant="outline">User: {user?.name}</Badge>
            <Badge variant="default">Shift Open</Badge>
            <Button variant="outline" onClick={() => closeShift(0)}>
              Close Shift
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Main Content */}
        <div className="flex-1 p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="sales">
                <ShoppingCart className="w-4 h-4 mr-2" />
                Sales
              </TabsTrigger>
              <TabsTrigger value="customers">
                <Users className="w-4 h-4 mr-2" />
                Customers
              </TabsTrigger>
              <TabsTrigger value="inventory">
                <Package className="w-4 h-4 mr-2" />
                Inventory
              </TabsTrigger>
              <TabsTrigger value="hardware">
                <Settings className="w-4 h-4 mr-2" />
                Hardware
              </TabsTrigger>
              <TabsTrigger value="history">
                <History className="w-4 h-4 mr-2" />
                History
              </TabsTrigger>
            </TabsList>

            <TabsContent value="sales" className="flex-1 mt-6">
              <div className="grid grid-cols-3 gap-6 h-full">
                {/* Product Search & Selection */}
                <div className="col-span-2 space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Product Search</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Input
                        placeholder="Search by name, brand, or scan barcode..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="mb-4"
                      />
                      <div className="grid grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                        {filteredItems.map((item) => (
                          <Card 
                            key={item.itemId} 
                            className="cursor-pointer hover:bg-gray-50"
                            onClick={() => addToCart(item)}
                          >
                            <CardContent className="p-4">
                              <p className="font-medium">{item.name}</p>
                              {item.barcode && (
                                <p className="text-sm text-gray-500">Barcode: {item.barcode}</p>
                              )}
                              {item.brandName && (
                                <p className="text-sm text-blue-600">Brand: {item.brandName}</p>
                              )}
                              {item.hsnCode && (
                                <p className="text-xs text-green-600 font-mono">HSN: {item.hsnCode}</p>
                              )}
                              <p className="text-lg font-bold text-green-600">
                                ₹{item.sellingPrice.toFixed(2)}
                              </p>
                              <p className="text-xs text-gray-500">
                                Stock: {item.availableQty}
                              </p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Cart & Payment */}
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex justify-between items-center">
                        Shopping Cart
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setShowCustomerDialog(true)}
                        >
                          {selectedCustomer ? selectedCustomer.name : 'Select Customer'}
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {cart.length === 0 ? (
                        <p className="text-gray-500 text-center py-8">Cart is empty</p>
                      ) : (
                        <div className="space-y-3">
                          {cart.map((item) => (
                            <div key={item.id} className="flex items-center justify-between p-2 border rounded">
                              <div className="flex-1">
                                <p className="font-medium text-sm">{item.name}</p>
                                <p className="text-xs text-gray-500">₹{item.price.toFixed(2)} x {item.quantity}</p>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                >
                                  -
                                </Button>
                                <span className="w-8 text-center">{item.quantity}</span>
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                >
                                  +
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="destructive"
                                  onClick={() => removeFromCart(item.id)}
                                >
                                  ×
                                </Button>
                              </div>
                            </div>
                          ))}
                          
                          <div className="border-t pt-3">
                            <div className="flex justify-between text-lg font-bold">
                              <span>Total:</span>
                              <span>₹{getTotalAmount().toFixed(2)}</span>
                            </div>
                            {payments.length > 0 && (
                              <>
                                <div className="flex justify-between text-sm text-green-600">
                                  <span>Paid:</span>
                                  <span>₹{getPaidAmount().toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm text-red-600">
                                  <span>Remaining:</span>
                                  <span>₹{getRemainingAmount().toFixed(2)}</span>
                                </div>
                              </>
                            )}
                          </div>
                          
                          <div className="space-y-2">
                            <Button 
                              className="w-full" 
                              onClick={() => setShowPaymentDialog(true)}
                              disabled={cart.length === 0}
                            >
                              <CreditCard className="w-4 h-4 mr-2" />
                              Payment
                            </Button>
                            {getRemainingAmount() <= 0 && payments.length > 0 && (
                              <Button 
                                className="w-full" 
                                variant="default"
                                onClick={processTransaction}
                              >
                                <Receipt className="w-4 h-4 mr-2" />
                                Complete & Print
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="customers" className="flex-1 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Customer Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-500 text-center py-8">
                    Customer loyalty management interface will be integrated here
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="inventory" className="flex-1 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Inventory Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-500 text-center py-8">
                    Advanced inventory features will be integrated here
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="hardware" className="flex-1 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Hardware Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-500 text-center py-8">
                    Hardware management interface will be integrated here
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="flex-1 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {transactionHistory.map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between p-3 border rounded">
                        <div>
                          <p className="font-medium">#{transaction.saleNumber}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(transaction.saleDate).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">₹{transaction.total.toFixed(2)}</p>
                          <Badge variant={transaction.status === 'CONFIRMED' ? 'default' : 'secondary'}>
                            {transaction.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Payment Dialog - Implementation would go here */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Process Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>Payment processing interface would be implemented here</p>
            <Button onClick={() => setShowPaymentDialog(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Customer Selection Dialog - Implementation would go here */}
      <Dialog open={showCustomerDialog} onOpenChange={setShowCustomerDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select Customer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>Customer selection interface would be implemented here</p>
            <Button onClick={() => setShowCustomerDialog(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}