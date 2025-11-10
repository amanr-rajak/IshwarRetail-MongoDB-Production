/**
 * Customer Loyalty Management System
 * 
 * Handles loyalty points calculation, tier management, and reward processing
 * Integrates with POS sales and customer management systems
 */

import { prisma } from '@/lib/prisma';
// Types are imported from Prisma for reference

export interface LoyaltyRule {
  id: string;
  name: string;
  description: string;
  pointsPerRupee: number;
  minPurchaseAmount: number;
  maxPointsPerTransaction?: number;
  categoryMultipliers?: Record<string, number>;
  isActive: boolean;
  validFrom: Date;
  validTo?: Date;
}

export interface LoyaltyTier {
  id: string;
  name: string;
  minPoints: number;
  benefits: TierBenefit[];
  pointsMultiplier: number;
  color: string;
  icon?: string;
}

export interface TierBenefit {
  type: BenefitType;
  value: number;
  description: string;
}

export enum BenefitType {
  DISCOUNT_PERCENTAGE = 'DISCOUNT_PERCENTAGE',
  DISCOUNT_AMOUNT = 'DISCOUNT_AMOUNT',
  FREE_SHIPPING = 'FREE_SHIPPING',
  EARLY_ACCESS = 'EARLY_ACCESS',
  BIRTHDAY_BONUS = 'BIRTHDAY_BONUS',
  EXCLUSIVE_OFFERS = 'EXCLUSIVE_OFFERS'
}

export interface PointsCalculation {
  basePoints: number;
  tierMultiplier: number;
  categoryBonuses: number;
  totalPoints: number;
  appliedRules: string[];
}

export interface RedemptionOption {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  rewardType: RewardType;
  rewardValue: number;
  isActive: boolean;
  minTier?: string;
}

export enum RewardType {
  CASH_DISCOUNT = 'CASH_DISCOUNT',
  PERCENTAGE_DISCOUNT = 'PERCENTAGE_DISCOUNT',
  FREE_PRODUCT = 'FREE_PRODUCT',
  GIFT_VOUCHER = 'GIFT_VOUCHER',
  CASHBACK = 'CASHBACK'
}

export class LoyaltyManager {
  // Default loyalty tiers
  private static readonly DEFAULT_TIERS: LoyaltyTier[] = [
    {
      id: 'bronze',
      name: 'Bronze',
      minPoints: 0,
      pointsMultiplier: 1.0,
      color: '#CD7F32',
      benefits: [
        { type: BenefitType.BIRTHDAY_BONUS, value: 100, description: '100 bonus points on birthday' }
      ]
    },
    {
      id: 'silver',
      name: 'Silver', 
      minPoints: 1000,
      pointsMultiplier: 1.2,
      color: '#C0C0C0',
      benefits: [
        { type: BenefitType.DISCOUNT_PERCENTAGE, value: 5, description: '5% discount on all purchases' },
        { type: BenefitType.BIRTHDAY_BONUS, value: 200, description: '200 bonus points on birthday' }
      ]
    },
    {
      id: 'gold',
      name: 'Gold',
      minPoints: 5000, 
      pointsMultiplier: 1.5,
      color: '#FFD700',
      benefits: [
        { type: BenefitType.DISCOUNT_PERCENTAGE, value: 10, description: '10% discount on all purchases' },
        { type: BenefitType.FREE_SHIPPING, value: 1, description: 'Free shipping on all orders' },
        { type: BenefitType.BIRTHDAY_BONUS, value: 500, description: '500 bonus points on birthday' }
      ]
    },
    {
      id: 'platinum',
      name: 'Platinum',
      minPoints: 15000,
      pointsMultiplier: 2.0,
      color: '#E5E4E2',
      benefits: [
        { type: BenefitType.DISCOUNT_PERCENTAGE, value: 15, description: '15% discount on all purchases' },
        { type: BenefitType.FREE_SHIPPING, value: 1, description: 'Free shipping on all orders' },
        { type: BenefitType.EARLY_ACCESS, value: 1, description: 'Early access to new products' },
        { type: BenefitType.BIRTHDAY_BONUS, value: 1000, description: '1000 bonus points on birthday' },
        { type: BenefitType.EXCLUSIVE_OFFERS, value: 1, description: 'Exclusive member-only offers' }
      ]
    }
  ];

  // Default loyalty rules
  private static readonly DEFAULT_RULES: LoyaltyRule[] = [
    {
      id: 'basic_earning',
      name: 'Basic Points Earning',
      description: 'Earn 1 point for every ₹10 spent',
      pointsPerRupee: 0.1,
      minPurchaseAmount: 100,
      isActive: true,
      validFrom: new Date('2024-01-01')
    },
    {
      id: 'electronics_bonus',
      name: 'Electronics Category Bonus',
      description: 'Double points on electronics purchases',
      pointsPerRupee: 0.1,
      minPurchaseAmount: 100,
      categoryMultipliers: { 'electronics': 2.0 },
      isActive: true,
      validFrom: new Date('2024-01-01')
    }
  ];

  // Default redemption options
  private static readonly DEFAULT_REDEMPTIONS: RedemptionOption[] = [
    {
      id: 'cash_50',
      name: '₹50 Cash Discount',
      description: 'Get ₹50 off your purchase',
      pointsCost: 500,
      rewardType: RewardType.CASH_DISCOUNT,
      rewardValue: 50,
      isActive: true
    },
    {
      id: 'cash_100',
      name: '₹100 Cash Discount',
      description: 'Get ₹100 off your purchase',
      pointsCost: 1000,
      rewardType: RewardType.CASH_DISCOUNT,
      rewardValue: 100,
      isActive: true
    },
    {
      id: 'percentage_5',
      name: '5% Discount',
      description: 'Get 5% off your entire purchase',
      pointsCost: 750,
      rewardType: RewardType.PERCENTAGE_DISCOUNT,
      rewardValue: 5,
      isActive: true,
      minTier: 'silver'
    },
    {
      id: 'voucher_500',
      name: '₹500 Gift Voucher',
      description: 'Get a ₹500 gift voucher for future purchases',
      pointsCost: 4500,
      rewardType: RewardType.GIFT_VOUCHER,
      rewardValue: 500,
      isActive: true,
      minTier: 'gold'
    }
  ];

  /**
   * Calculate loyalty points for a sale
   */
  static async calculatePoints(
    customerId: string,
    saleAmount: number,
    categoryBreakdown?: Record<string, number>
  ): Promise<PointsCalculation> {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId }
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    const tier = this.getTierByPoints(customer.loyaltyPoints);
    const rules = this.DEFAULT_RULES.filter(rule => rule.isActive);
    
    let totalPoints = 0;
    let basePoints = 0;
    let categoryBonuses = 0;
    const appliedRules: string[] = [];

    for (const rule of rules) {
      if (saleAmount >= rule.minPurchaseAmount) {
        // Calculate base points
        const rulePoints = saleAmount * rule.pointsPerRupee;
        basePoints += rulePoints;
        appliedRules.push(rule.name);

        // Apply category multipliers if available
        if (rule.categoryMultipliers && categoryBreakdown) {
          for (const [category, amount] of Object.entries(categoryBreakdown)) {
            const multiplier = rule.categoryMultipliers[category] || 1;
            if (multiplier > 1) {
              const bonus = (amount * rule.pointsPerRupee * (multiplier - 1));
              categoryBonuses += bonus;
              appliedRules.push(`${rule.name} - ${category} bonus`);
            }
          }
        }

        // Apply max points limit if set
        if (rule.maxPointsPerTransaction) {
          const ruleTotal = basePoints + categoryBonuses;
          if (ruleTotal > rule.maxPointsPerTransaction) {
            const excess = ruleTotal - rule.maxPointsPerTransaction;
            if (categoryBonuses >= excess) {
              categoryBonuses -= excess;
            } else {
              basePoints -= (excess - categoryBonuses);
              categoryBonuses = 0;
            }
          }
        }
      }
    }

    // Apply tier multiplier
    const subtotal = basePoints + categoryBonuses;
    totalPoints = Math.floor(subtotal * tier.pointsMultiplier);

    return {
      basePoints: Math.floor(basePoints),
      tierMultiplier: tier.pointsMultiplier,
      categoryBonuses: Math.floor(categoryBonuses),
      totalPoints,
      appliedRules
    };
  }

  /**
   * Award points to customer
   */
  static async awardPoints(
    customerId: string,
    points: number,
    saleId?: string,
    description?: string
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      // Update customer points
      await tx.customer.update({
        where: { id: customerId },
        data: {
          loyaltyPoints: {
            increment: points
          }
        }
      });

      // Create loyalty transaction record
      await tx.loyaltyTransaction.create({
        data: {
          customerId,
          type: 'EARNED',
          points,
          saleId,
          description: description || 'Points earned from purchase',
          expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year from now
        }
      });
    });
  }

  /**
   * Redeem points for reward
   */
  static async redeemPoints(
    customerId: string,
    redemptionId: string,
    saleId?: string
  ): Promise<{ success: boolean; discountAmount?: number; error?: string }> {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId }
    });

    if (!customer) {
      return { success: false, error: 'Customer not found' };
    }

    const redemption = this.DEFAULT_REDEMPTIONS.find(r => r.id === redemptionId);
    if (!redemption || !redemption.isActive) {
      return { success: false, error: 'Invalid redemption option' };
    }

    // Check if customer has enough points
    if (customer.loyaltyPoints < redemption.pointsCost) {
      return { 
        success: false, 
        error: `Insufficient points. Required: ${redemption.pointsCost}, Available: ${customer.loyaltyPoints}` 
      };
    }

    // Check tier requirement
    if (redemption.minTier) {
      // Check tier requirement for this redemption
      const requiredTier = this.DEFAULT_TIERS.find(t => t.id === redemption.minTier);
      if (requiredTier && customer.loyaltyPoints < requiredTier.minPoints) {
        return { 
          success: false, 
          error: `Minimum tier required: ${requiredTier.name}` 
        };
      }
    }

    // Process redemption
    await prisma.$transaction(async (tx) => {
      // Deduct points from customer
      await tx.customer.update({
        where: { id: customerId },
        data: {
          loyaltyPoints: {
            decrement: redemption.pointsCost
          }
        }
      });

      // Create redemption transaction record
      await tx.loyaltyTransaction.create({
        data: {
          customerId,
          type: 'REDEEMED',
          points: -redemption.pointsCost,
          saleId,
          description: `Redeemed: ${redemption.name}`
        }
      });
    });

    return {
      success: true,
      discountAmount: redemption.rewardValue
    };
  }

  /**
   * Get customer's current tier
   */
  static getTierByPoints(points: number): LoyaltyTier {
    // Sort tiers by points in descending order and find the highest qualifying tier
    const sortedTiers = [...this.DEFAULT_TIERS].sort((a, b) => b.minPoints - a.minPoints);
    return sortedTiers.find(tier => points >= tier.minPoints) || this.DEFAULT_TIERS[0];
  }

  /**
   * Get next tier and points needed
   */
  static getNextTier(currentPoints: number): { nextTier: LoyaltyTier | null; pointsNeeded: number } {
    const currentTier = this.getTierByPoints(currentPoints);
    const sortedTiers = [...this.DEFAULT_TIERS].sort((a, b) => a.minPoints - b.minPoints);
    const currentIndex = sortedTiers.findIndex(tier => tier.id === currentTier.id);
    
    if (currentIndex === sortedTiers.length - 1) {
      return { nextTier: null, pointsNeeded: 0 }; // Already at highest tier
    }

    const nextTier = sortedTiers[currentIndex + 1];
    return {
      nextTier,
      pointsNeeded: nextTier.minPoints - currentPoints
    };
  }

  /**
   * Get customer loyalty summary
   */
  static async getCustomerSummary(customerId: string) {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        loyaltyTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    const currentTier = this.getTierByPoints(customer.loyaltyPoints);
    const { nextTier, pointsNeeded } = this.getNextTier(customer.loyaltyPoints);

    // Calculate points earned and redeemed this year
    const yearStart = new Date(new Date().getFullYear(), 0, 1);
    const yearlyTransactions = customer.loyaltyTransactions.filter(
      t => t.createdAt >= yearStart
    );
    
    const pointsEarnedThisYear = yearlyTransactions
      .filter(t => t.type === 'EARNED')
      .reduce((sum, t) => sum + t.points, 0);
    
    const pointsRedeemedThisYear = yearlyTransactions
      .filter(t => t.type === 'REDEEMED')
      .reduce((sum, t) => sum + Math.abs(t.points), 0);

    return {
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        totalPoints: customer.loyaltyPoints
      },
      currentTier,
      nextTier,
      pointsNeeded,
      yearlyStats: {
        pointsEarned: pointsEarnedThisYear,
        pointsRedeemed: pointsRedeemedThisYear
      },
      recentTransactions: customer.loyaltyTransactions
    };
  }

  /**
   * Get available redemption options for customer
   */
  static getAvailableRedemptions(customerPoints: number, customerTier: string): RedemptionOption[] {
    return this.DEFAULT_REDEMPTIONS.filter(redemption => {
      if (!redemption.isActive) return false;
      if (customerPoints < redemption.pointsCost) return false;
      if (redemption.minTier) {
        const tierOrder = ['bronze', 'silver', 'gold', 'platinum'];
        const customerTierIndex = tierOrder.indexOf(customerTier);
        const requiredTierIndex = tierOrder.indexOf(redemption.minTier);
        if (customerTierIndex < requiredTierIndex) return false;
      }
      return true;
    });
  }

  /**
   * Process birthday bonus
   */
  static async processBirthdayBonus(customerId: string): Promise<void> {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId }
    });

    if (!customer || !customer.dateOfBirth) {
      return;
    }

    const today = new Date();
    const birthday = new Date(customer.dateOfBirth);
    
    // Check if today is the customer's birthday
    if (today.getMonth() === birthday.getMonth() && today.getDate() === birthday.getDate()) {
      const tier = this.getTierByPoints(customer.loyaltyPoints);
      const birthdayBenefit = tier.benefits.find(b => b.type === BenefitType.BIRTHDAY_BONUS);
      
      if (birthdayBenefit) {
        // Check if bonus was already given this year
        const yearStart = new Date(today.getFullYear(), 0, 1);
        const existingBonus = await prisma.loyaltyTransaction.findFirst({
          where: {
            customerId,
            description: { contains: 'Birthday bonus' },
            createdAt: { gte: yearStart }
          }
        });

        if (!existingBonus) {
          await this.awardPoints(
            customerId,
            birthdayBenefit.value,
            undefined,
            `Birthday bonus - ${tier.name} tier`
          );
        }
      }
    }
  }

  /**
   * Get all tiers
   */
  static getTiers(): LoyaltyTier[] {
    return this.DEFAULT_TIERS;
  }

  /**
   * Get all active rules
   */
  static getRules(): LoyaltyRule[] {
    return this.DEFAULT_RULES.filter(rule => rule.isActive);
  }

  /**
   * Get all redemption options
   */
  static getRedemptions(): RedemptionOption[] {
    return this.DEFAULT_REDEMPTIONS.filter(r => r.isActive);
  }
}

// Helper function to integrate with sales
export async function processLoyaltyForSale(
  customerId: string,
  saleId: string,
  saleAmount: number,
  categoryBreakdown?: Record<string, number>
): Promise<PointsCalculation> {
  const pointsCalc = await LoyaltyManager.calculatePoints(customerId, saleAmount, categoryBreakdown);
  
  if (pointsCalc.totalPoints > 0) {
    await LoyaltyManager.awardPoints(
      customerId,
      pointsCalc.totalPoints,
      saleId,
      'Points earned from purchase'
    );
  }

  return pointsCalc;
}