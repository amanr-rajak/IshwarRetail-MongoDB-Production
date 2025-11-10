/**
 * Payment Screen Component
 * 
 * Handles payment processing with multiple payment methods
 */

"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { formatCurrency } from "@/lib/utils"
import { 
  CreditCard, Banknote, Smartphone, Wallet, 
  Gift, Check, X, AlertCircle
} from "lucide-react"
import { toast } from "sonner"
import ReceiptManager from './receipt-manager'
import { ReceiptData } from '@/lib/receipt-generator'

interface PaymentMethod {
  type: 'CASH' | 'CARD' | 'UPI' | 'WALLET' | 'LOYALTY_POINTS'
  amount: number
  reference?: string
  cardType?: string
  cardLast4?: string
}

export interface PaymentScreenProps {
  total: number
  onPayment: (payments: PaymentMethod[]) => Promise<void>
  disabled?: boolean
  loading?: boolean
}

export default function PaymentScreen({ total, onPayment, disabled = false }: PaymentScreenProps) {
  const [payments, setPayments] = useState<PaymentMethod[]>([])
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod['type']>('CASH')
  const [amount, setAmount] = useState('')
  const [cashTendered, setCashTendered] = useState('')
  const [loading, setLoading] = useState(false)
  const [showReceiptManager, setShowReceiptManager] = useState(false)
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null)

  const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0)
  const remainingAmount = total - totalPaid
  const changeAmount = totalPaid > total ? totalPaid - total : 0

  const addPayment = (payment: PaymentMethod) => {
    if (payment.amount <= 0) {
      toast.error("Payment amount must be greater than 0")
      return
    }
    
    if (payment.amount > remainingAmount && payments.length > 0) {
      toast.error(`Amount exceeds remaining balance of ${formatCurrency(remainingAmount)}`)
      return
    }
    
    setPayments(prev => [...prev, payment])
    
    // Auto-complete if fully paid
    if (totalPaid + payment.amount >= total) {
      toast.success("Payment complete!")
    }
  }

  const removePayment = (index: number) => {
    setPayments(prev => prev.filter((_, i) => i !== index))
  }

  const handleQuickCash = (amount: number) => {
    const paymentAmount = Math.min(amount, remainingAmount)
    addPayment({
      type: 'CASH',
      amount: paymentAmount
    })
  }

  const handleExactCash = () => {
    if (remainingAmount > 0) {
      addPayment({
        type: 'CASH',
        amount: remainingAmount
      })
    }
  }

  const handleCustomCash = () => {
    const amount = parseFloat(cashTendered)
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid amount")
      return
    }
    
    addPayment({
      type: 'CASH',
      amount: Math.min(amount, remainingAmount)
    })
    setCashTendered('')
  }

  const handleCardPayment = async () => {
    setLoading(true)
    try {
      // Simulate card processing
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      addPayment({
        type: 'CARD',
        amount: remainingAmount,
        cardType: 'VISA',
        cardLast4: '4532',
        reference: `TXN${Date.now()}`
      })
      toast.success("Card payment successful")
    } catch (error) {
      toast.error("Card payment failed")
    } finally {
      setLoading(false)
    }
  }

  const handleUPIPayment = async () => {
    setLoading(true)
    try {
      // Simulate UPI processing
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      addPayment({
        type: 'UPI',
        amount: remainingAmount,
        reference: `UPI${Date.now()}`
      })
      toast.success("UPI payment successful")
    } catch (error) {
      toast.error("UPI payment failed")
    } finally {
      setLoading(false)
    }
  }

  const processPayment = async () => {
    if (remainingAmount > 0) {
      toast.error("Payment incomplete. Please add more payments.")
      return
    }

    setLoading(true)
    try {
      await onPayment(payments)
      
      // Create receipt data for successful payment
      const saleReceiptData: ReceiptData = {
        saleNumber: `POS-${Date.now()}`,
        saleDate: new Date(),
        terminalId: 'POS001',
        storeName: 'Sachdeva Electronics',
        storeAddress: '123 Main Street, Mumbai - 400001',
        storePhone: '+91-98765-43210',
        storeEmail: 'store@sachdeva.com',
        gstNo: '27AABCS1234E1Z5',
        cashierName: 'Current User',
        customer: {
          name: 'Walk-in Customer'
        },
        items: [], // Will be populated from cart
        subtotal: total,
        discountTotal: 0,
        taxTotal: 0,
        total: total,
        payments: payments.map(p => ({
          method: p.type,
          amount: p.amount,
          cardLast4: p.cardType ? '1234' : undefined,
          cardType: p.cardType,
          transactionId: p.reference
        })),
        cashTendered: cashTendered ? parseFloat(cashTendered) : undefined,
        changeGiven: changeAmount > 0 ? changeAmount : undefined,
        pointsEarned: Math.floor(total / 100),
        footerMessage: 'Thank you for shopping with us!'
      }
      
      setReceiptData(saleReceiptData)
      setShowReceiptManager(true)
      
      // Clear payment form
      setPayments([])
      setCashTendered('')
      
      toast.success("Payment processed successfully!")
    } catch (error) {
      toast.error("Failed to process payment")
      console.error('Payment processing error:', error)
    } finally {
      setLoading(false)
    }
  }

  const canProcessPayment = remainingAmount <= 0 && payments.length > 0

  return (
    <div className="p-4 space-y-4">
      {/* Payment Summary */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-lg font-semibold">
          <span>Total:</span>
          <span className="text-green-600">{formatCurrency(total)}</span>
        </div>
        
        {totalPaid > 0 && (
          <>
            <div className="flex justify-between text-sm text-gray-600">
              <span>Paid:</span>
              <span>{formatCurrency(totalPaid)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Remaining:</span>
              <span className={remainingAmount > 0 ? 'text-red-600' : 'text-green-600'}>
                {formatCurrency(remainingAmount)}
              </span>
            </div>
            {changeAmount > 0 && (
              <div className="flex justify-between text-sm text-orange-600">
                <span>Change:</span>
                <span>{formatCurrency(changeAmount)}</span>
              </div>
            )}
          </>
        )}
      </div>

      <Separator />

      {/* Payment Methods */}
      <div className="space-y-3">
        <h4 className="font-medium">Payment Methods</h4>
        
        {/* Cash Quick Actions */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Banknote className="h-4 w-4" />
            <span>Cash</span>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleExactCash}
              disabled={disabled || remainingAmount <= 0}
            >
              Exact: {formatCurrency(remainingAmount)}
            </Button>
            
            {[100, 500, 1000, 2000].map((amount) => (
              <Button
                key={amount}
                size="sm"
                variant="outline"
                onClick={() => handleQuickCash(amount)}
                disabled={disabled || remainingAmount <= 0}
              >
                {formatCurrency(amount)}
              </Button>
            ))}
          </div>
          
          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="Custom amount"
              value={cashTendered}
              onChange={(e) => setCashTendered(e.target.value)}
              disabled={disabled}
              className="flex-1"
            />
            <Button
              onClick={handleCustomCash}
              disabled={disabled || !cashTendered}
              size="sm"
            >
              Add
            </Button>
          </div>
        </div>

        <Separator />

        {/* Digital Payment Methods */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            onClick={handleCardPayment}
            disabled={disabled || remainingAmount <= 0 || loading}
            className="flex items-center gap-2"
          >
            <CreditCard className="h-4 w-4" />
            {loading ? 'Processing...' : 'Card'}
          </Button>
          
          <Button
            variant="outline"
            onClick={handleUPIPayment}
            disabled={disabled || remainingAmount <= 0 || loading}
            className="flex items-center gap-2"
          >
            <Smartphone className="h-4 w-4" />
            {loading ? 'Processing...' : 'UPI'}
          </Button>
        </div>
      </div>

      {/* Payment List */}
      {payments.length > 0 && (
        <>
          <Separator />
          <div className="space-y-2">
            <h4 className="font-medium">Payments Added</h4>
            {payments.map((payment, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 bg-gray-50 rounded"
              >
                <div className="flex items-center gap-2">
                  {payment.type === 'CASH' && <Banknote className="h-4 w-4" />}
                  {payment.type === 'CARD' && <CreditCard className="h-4 w-4" />}
                  {payment.type === 'UPI' && <Smartphone className="h-4 w-4" />}
                  {payment.type === 'WALLET' && <Wallet className="h-4 w-4" />}
                  {payment.type === 'LOYALTY_POINTS' && <Gift className="h-4 w-4" />}
                  
                  <div>
                    <div className="text-sm font-medium">{payment.type}</div>
                    {payment.reference && (
                      <div className="text-xs text-gray-500">{payment.reference}</div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className="font-medium">{formatCurrency(payment.amount)}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removePayment(index)}
                    disabled={disabled}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Separator />

      {/* Complete Payment Button */}
      <Button
        onClick={processPayment}
        disabled={!canProcessPayment || disabled || loading}
        className="w-full h-12 text-lg font-semibold"
        size="lg"
      >
        {loading ? (
          "Processing..."
        ) : canProcessPayment ? (
          <span className="flex items-center gap-2">
            <Check className="h-5 w-5" />
            Complete Sale
            {changeAmount > 0 && (
              <Badge variant="secondary" className="ml-2">
                Change: {formatCurrency(changeAmount)}
              </Badge>
            )}
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Add Payment ({formatCurrency(remainingAmount)} remaining)
          </span>
        )}
      </Button>

      {changeAmount > 0 && (
        <div className="p-3 bg-orange-50 border border-orange-200 rounded-md text-center">
          <div className="text-sm text-orange-800">
            <strong>Give Change: {formatCurrency(changeAmount)}</strong>
          </div>
        </div>
      )}
      
      {/* Receipt Manager Modal */}
      {showReceiptManager && receiptData && (
        <ReceiptManager
          saleData={receiptData}
          onClose={() => {
            setShowReceiptManager(false)
            setReceiptData(null)
          }}
        />
      )}
    </div>
  )
}