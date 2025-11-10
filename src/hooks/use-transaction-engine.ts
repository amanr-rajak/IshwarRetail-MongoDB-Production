import { useState, useCallback } from 'react'
import { TransactionData, TransactionResult, POSTransactionEngine, CartItem } from '@/lib/pos-transaction'

interface UseTransactionEngineReturn {
  processTransaction: (transactionData: TransactionData) => Promise<TransactionResult>
  isProcessing: boolean
  lastResult: TransactionResult | null
  error: string | null
  clearError: () => void
  calculateTotals: (cartItems: CartItem[]) => {
    subtotal: number
    taxTotal: number
    discountTotal: number
    total: number
  }
}

export function useTransactionEngine(): UseTransactionEngineReturn {
  const [isProcessing, setIsProcessing] = useState(false)
  const [lastResult, setLastResult] = useState<TransactionResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const processTransaction = useCallback(async (transactionData: TransactionData): Promise<TransactionResult> => {
    setIsProcessing(true)
    setError(null)

    try {
      console.log('🛒 Initiating transaction processing...')
      
      const response = await fetch('/api/pos/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(transactionData)
      })

      const result = await response.json()

      if (!response.ok) {
        const errorResult: TransactionResult = {
          success: false,
          error: result.error || 'Transaction failed',
          validationErrors: result.validationErrors
        }
        setLastResult(errorResult)
        setError(errorResult.error!)
        return errorResult
      }

      const successResult: TransactionResult = {
        success: true,
        saleId: result.saleId,
        saleNumber: result.saleNumber,
        receiptData: result.receiptData
      }

      setLastResult(successResult)
      console.log('✅ Transaction completed successfully:', result.saleNumber)
      
      return successResult

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred'
      const errorResult: TransactionResult = {
        success: false,
        error: errorMessage
      }
      
      setLastResult(errorResult)
      setError(errorMessage)
      console.error('❌ Transaction processing failed:', err)
      
      return errorResult

    } finally {
      setIsProcessing(false)
    }
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  const calculateTotals = useCallback((cartItems: CartItem[]) => {
    return POSTransactionEngine.calculateTotals(cartItems)
  }, [])

  return {
    processTransaction,
    isProcessing,
    lastResult,
    error,
    clearError,
    calculateTotals
  }
}

// Hook for retrieving transaction details
// Define transaction type
interface TransactionDetails {
  id: string
  saleNumber: string
  total: number
  status: string
  createdAt: string
  store: { name: string; code: string }
  customer?: { name: string; phone?: string }
  user: { name: string }
  items: Array<{
    quantity: number
    unitPrice: number
    total: number
    item: { name: string; sku: string }
  }>
  payments: Array<{
    method: string
    amount: number
    status: string
  }>
}

export function useTransactionDetails() {
  const [isLoading, setIsLoading] = useState(false)
  const [transaction, setTransaction] = useState<TransactionDetails | null>(null)
  const [error, setError] = useState<string | null>(null)

  const getTransaction = useCallback(async (saleId?: string, saleNumber?: string) => {
    if (!saleId && !saleNumber) {
      setError('Sale ID or Sale Number is required')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (saleId) params.append('saleId', saleId)
      if (saleNumber) params.append('saleNumber', saleNumber)

      const response = await fetch(`/api/pos/transactions?${params}`)
      const result = await response.json()

      if (!response.ok) {
        setError(result.error || 'Failed to fetch transaction')
        return
      }

      setTransaction(result.sale)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const clearTransaction = useCallback(() => {
    setTransaction(null)
    setError(null)
  }, [])

  return {
    getTransaction,
    clearTransaction,
    transaction,
    isLoading,
    error
  }
}