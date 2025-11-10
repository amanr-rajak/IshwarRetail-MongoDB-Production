"use client"

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { 
  Gift, 
  Star, 
  Trophy, 
  Crown,
  TrendingUp,
  Calendar,
  Award,
  Coins,
  ShoppingBag,
  User,
  Plus
} from "lucide-react";
import { toast } from "sonner";

interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  loyaltyPoints: number;
  loyaltyTier: string;
}

interface LoyaltyTier {
  id: string;
  name: string;
  minPoints: number;
  pointsMultiplier: number;
  color: string;
  benefits: TierBenefit[];
}

interface TierBenefit {
  type: string;
  value: number;
  description: string;
}

interface RedemptionOption {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  rewardValue: number;
  rewardType: string;
  minTier?: string;
}

interface LoyaltyTransaction {
  id: string;
  type: 'EARNED' | 'REDEEMED';
  points: number;
  description: string;
  createdAt: string;
}

interface LoyaltySummary {
  customer: Customer;
  currentTier: LoyaltyTier;
  nextTier?: LoyaltyTier;
  pointsNeeded: number;
  yearlyStats: {
    pointsEarned: number;
    pointsRedeemed: number;
  };
  recentTransactions: LoyaltyTransaction[];
}

interface LoyaltyManagerProps {
  customerId?: string;
}

const tierIcons = {
  bronze: Award,
  silver: Star,
  gold: Trophy,
  platinum: Crown
};



export default function LoyaltyManager({ customerId }: LoyaltyManagerProps) {
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [loyaltySummary, setLoyaltySummary] = useState<LoyaltySummary | null>(null);
  const [availableRedemptions, setAvailableRedemptions] = useState<RedemptionOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedRedemption, setSelectedRedemption] = useState<string>('');
  const [isRedemptionDialogOpen, setIsRedemptionDialogOpen] = useState(false);

  useEffect(() => {
    loadCustomers();
    if (customerId) {
      loadCustomerLoyalty(customerId);
    }
  }, [customerId]);

  const loadCustomers = async () => {
    try {
      const response = await fetch('/api/customer/loyalty/customers');
      if (response.ok) {
        const data = await response.json();
        setCustomers(data.customers || []);
      }
    } catch (error) {
      console.error('Failed to load customers:', error);
      toast.error('Failed to load customers');
    }
  };

  const loadCustomerLoyalty = async (custId: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/customer/loyalty/${custId}`);
      if (response.ok) {
        const data = await response.json();
        setLoyaltySummary(data);
        setSelectedCustomer(data.customer);
        
        // Load available redemptions
        const redemptionsResponse = await fetch(`/api/customer/loyalty/${custId}/redemptions`);
        if (redemptionsResponse.ok) {
          const redemptionsData = await redemptionsResponse.json();
          setAvailableRedemptions(redemptionsData.redemptions || []);
        }
      } else {
        toast.error('Failed to load loyalty information');
      }
    } catch (error) {
      console.error('Failed to load loyalty data:', error);
      toast.error('Failed to load loyalty data');
    } finally {
      setLoading(false);
    }
  };

  const processRedemption = async () => {
    if (!selectedCustomer || !selectedRedemption) return;

    try {
      const response = await fetch(`/api/customer/loyalty/${selectedCustomer.id}/redeem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ redemptionId: selectedRedemption })
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        toast.success(`Redemption successful! Discount: ₹${data.discountAmount}`);
        setIsRedemptionDialogOpen(false);
        setSelectedRedemption('');
        // Reload loyalty data
        loadCustomerLoyalty(selectedCustomer.id);
      } else {
        toast.error(data.error || 'Redemption failed');
      }
    } catch (error) {
      console.error('Redemption error:', error);
      toast.error('Redemption failed');
    }
  };

  const awardBonusPoints = async () => {
    if (!selectedCustomer) return;

    const points = prompt('Enter bonus points to award:');
    if (!points || isNaN(Number(points))) return;

    try {
      const response = await fetch(`/api/customer/loyalty/${selectedCustomer.id}/award`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          points: Number(points),
          description: 'Manual bonus points award'
        })
      });

      if (response.ok) {
        toast.success(`Awarded ${points} bonus points!`);
        loadCustomerLoyalty(selectedCustomer.id);
      } else {
        toast.error('Failed to award points');
      }
    } catch (error) {
      console.error('Award points error:', error);
      toast.error('Failed to award points');
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone?.includes(searchTerm) ||
    customer.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderTierBadge = (tier: LoyaltyTier) => {
    const TierIcon = tierIcons[tier.id as keyof typeof tierIcons] || Star;
    return (
      <Badge 
        style={{ backgroundColor: tier.color, color: '#fff' }}
        className="flex items-center space-x-1"
      >
        <TierIcon className="h-3 w-3" />
        <span>{tier.name}</span>
      </Badge>
    );
  };

  const renderCustomerSearch = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <User className="h-5 w-5" />
          <span>Select Customer</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Input
            placeholder="Search by name, phone, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          
          <div className="max-h-64 overflow-y-auto space-y-2">
            {filteredCustomers.map(customer => (
              <div
                key={customer.id}
                className="p-3 border rounded-lg cursor-pointer hover:bg-gray-50 flex justify-between items-center"
                onClick={() => loadCustomerLoyalty(customer.id)}
              >
                <div>
                  <div className="font-medium">{customer.name}</div>
                  <div className="text-sm text-gray-600">
                    {customer.phone} • {customer.email}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium">{customer.loyaltyPoints} points</div>
                  <div className="text-xs text-gray-500">{customer.loyaltyTier}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderLoyaltySummary = () => {
    if (!loyaltySummary) return null;

    const { customer, currentTier, nextTier, pointsNeeded, yearlyStats } = loyaltySummary;
    const progressPercentage = nextTier 
      ? ((customer.loyaltyPoints - currentTier.minPoints) / (nextTier.minPoints - currentTier.minPoints)) * 100
      : 100;

    return (
      <div className="space-y-6">
        {/* Customer Header */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-xl">{customer.name}</CardTitle>
                <p className="text-gray-600">{customer.phone} • {customer.email}</p>
              </div>
              <div className="text-right">
                {renderTierBadge(currentTier)}
                <div className="mt-2">
                  <span className="text-2xl font-bold text-blue-600">{customer.loyaltyPoints}</span>
                  <span className="text-sm text-gray-500 ml-1">points</span>
                </div>
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            {nextTier && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Progress to {nextTier.name}</span>
                  <span>{pointsNeeded} points needed</span>
                </div>
                <Progress value={Math.min(progressPercentage, 100)} className="h-2" />
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <TrendingUp className="h-6 w-6 text-green-600 mx-auto mb-1" />
                <div className="text-lg font-semibold text-green-700">{yearlyStats.pointsEarned}</div>
                <div className="text-xs text-green-600">Earned This Year</div>
              </div>
              <div className="text-center p-3 bg-orange-50 rounded-lg">
                <ShoppingBag className="h-6 w-6 text-orange-600 mx-auto mb-1" />
                <div className="text-lg font-semibold text-orange-700">{yearlyStats.pointsRedeemed}</div>
                <div className="text-xs text-orange-600">Redeemed This Year</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tier Benefits */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Gift className="h-5 w-5" />
              <span>Current Tier Benefits</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {currentTier.benefits.map((benefit, index) => (
                <div key={index} className="flex items-center space-x-2 p-2 bg-gray-50 rounded">
                  <Star className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm">{benefit.description}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex space-x-4">
          <Dialog open={isRedemptionDialogOpen} onOpenChange={setIsRedemptionDialogOpen}>
            <DialogTrigger asChild>
              <Button className="flex-1">
                <Coins className="h-4 w-4 mr-2" />
                Redeem Points
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Redeem Loyalty Points</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="text-sm text-gray-600">
                  Available Points: <span className="font-semibold">{customer.loyaltyPoints}</span>
                </div>
                
                <div className="space-y-3">
                  {availableRedemptions.map(redemption => (
                    <div
                      key={redemption.id}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedRedemption === redemption.id 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedRedemption(redemption.id)}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">{redemption.name}</div>
                          <div className="text-sm text-gray-600">{redemption.description}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-blue-600">{redemption.pointsCost} pts</div>
                          <div className="text-sm text-gray-500">₹{redemption.rewardValue}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {availableRedemptions.length === 0 && (
                  <Alert>
                    <AlertDescription>
                      No redemption options available. Earn more points to unlock rewards!
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setIsRedemptionDialogOpen(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={processRedemption}
                    disabled={!selectedRedemption}
                    className="flex-1"
                  >
                    Redeem Points
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Button variant="outline" onClick={awardBonusPoints}>
            <Plus className="h-4 w-4 mr-2" />
            Award Bonus
          </Button>
        </div>
      </div>
    );
  };

  const renderTransactionHistory = () => {
    if (!loyaltySummary?.recentTransactions) return null;

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="h-5 w-5" />
            <span>Recent Activity</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {loyaltySummary.recentTransactions.map(transaction => (
              <div key={transaction.id} className="flex justify-between items-center p-3 border rounded-lg">
                <div>
                  <div className="text-sm font-medium">{transaction.description}</div>
                  <div className="text-xs text-gray-500">
                    {new Date(transaction.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className={`text-sm font-semibold ${
                  transaction.type === 'EARNED' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {transaction.type === 'EARNED' ? '+' : ''}{transaction.points} pts
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <div className="text-sm text-gray-600">Loading loyalty information...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Customer Loyalty Management</h2>
      </div>

      <Tabs defaultValue="customer" className="space-y-6">
        <TabsList>
          <TabsTrigger value="customer">Customer Loyalty</TabsTrigger>
          <TabsTrigger value="history">Transaction History</TabsTrigger>
        </TabsList>

        <TabsContent value="customer">
          {!selectedCustomer ? (
            renderCustomerSearch()
          ) : (
            <div className="space-y-6">
              <Button 
                variant="outline" 
                onClick={() => {
                  setSelectedCustomer(null);
                  setLoyaltySummary(null);
                  setAvailableRedemptions([]);
                }}
              >
                ← Back to Customer Search
              </Button>
              {renderLoyaltySummary()}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history">
          {loyaltySummary ? renderTransactionHistory() : (
            <Alert>
              <AlertDescription>
                Select a customer to view their transaction history.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}