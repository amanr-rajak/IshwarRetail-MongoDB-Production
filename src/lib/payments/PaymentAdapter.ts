/**
 * Payment Gateway Adapter Interface
 * All payment providers must implement this interface
 */

export interface PaymentConfig {
  apiKey: string
  apiSecret: string
  webhookSecret?: string
  isTest: boolean
  extraConfig?: Record<string, unknown>
}

export interface PaymentSessionRequest {
  amount: number
  currency: string
  orderId: string
  customerEmail?: string
  customerPhone?: string
  customerName?: string
  metadata?: Record<string, unknown>
  returnUrl?: string
  cancelUrl?: string
}

export interface PaymentSessionResponse {
  sessionId: string
  clientSecret?: string
  paymentUrl?: string
  status: 'created' | 'requires_action' | 'failed'
  expiresAt?: Date
}

export interface RefundRequest {
  transactionId: string
  amount: number
  reason?: string
}

export interface RefundResponse {
  refundId: string
  status: 'pending' | 'succeeded' | 'failed'
  amount: number
}

export interface WebhookVerificationResult {
  isValid: boolean
  eventType?: string
  data?: unknown
}

export abstract class PaymentAdapter {
  protected config: PaymentConfig

  constructor(config: PaymentConfig) {
    this.config = config
  }

  /**
   * Test connection to payment gateway
   */
  abstract testConnection(): Promise<{ success: boolean; message: string }>

  /**
   * Create a payment session/intent
   */
  abstract createPaymentSession(request: PaymentSessionRequest): Promise<PaymentSessionResponse>

  /**
   * Retrieve payment status
   */
  abstract getPaymentStatus(sessionId: string): Promise<{
    status: 'pending' | 'succeeded' | 'failed' | 'cancelled'
    amount?: number
    transactionId?: string
  }>

  /**
   * Process refund
   */
  abstract refund(request: RefundRequest): Promise<RefundResponse>

  /**
   * Verify webhook signature
   */
  abstract verifyWebhook(payload: string, signature: string): Promise<WebhookVerificationResult>

  /**
   * Get provider name
   */
  abstract getProviderName(): string
}
