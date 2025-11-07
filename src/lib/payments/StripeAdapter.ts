import Stripe from 'stripe'
import {
  PaymentAdapter,
  PaymentConfig,
  PaymentSessionRequest,
  PaymentSessionResponse,
  RefundRequest,
  RefundResponse,
  WebhookVerificationResult
} from './PaymentAdapter'

export class StripeAdapter extends PaymentAdapter {
  private stripe: Stripe

  constructor(config: PaymentConfig) {
    super(config)
    this.stripe = new Stripe(config.apiKey, {
      apiVersion: '2025-10-29.clover',
      typescript: true,
    })
  }

  getProviderName(): string {
    return 'stripe'
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      // Try to retrieve account information
      const account = await this.stripe.accounts.retrieve()
      return {
        success: true,
        message: `Connected to Stripe account: ${account.id}`
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  async createPaymentSession(request: PaymentSessionRequest): Promise<PaymentSessionResponse> {
    try {
      // Create a PaymentIntent
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(request.amount * 100), // Stripe uses cents
        currency: request.currency.toLowerCase(),
        metadata: {
          orderId: request.orderId,
          ...request.metadata
        },
        receipt_email: request.customerEmail,
        description: `Order ${request.orderId}`
      })

      return {
        sessionId: paymentIntent.id,
        clientSecret: paymentIntent.client_secret || undefined,
        status: this.mapStripeStatus(paymentIntent.status),
        expiresAt: paymentIntent.created 
          ? new Date(paymentIntent.created * 1000 + 24 * 60 * 60 * 1000) // 24h expiry
          : undefined
      }
    } catch (error) {
      throw new Error(`Stripe session creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async getPaymentStatus(sessionId: string): Promise<{
    status: 'pending' | 'succeeded' | 'failed' | 'cancelled'
    amount?: number
    transactionId?: string
  }> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(sessionId)
      
      return {
        status: this.mapStripeStatusToGeneric(paymentIntent.status),
        amount: paymentIntent.amount / 100, // Convert from cents
        transactionId: paymentIntent.id
      }
    } catch (error) {
      throw new Error(`Failed to retrieve payment status: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async refund(request: RefundRequest): Promise<RefundResponse> {
    try {
      const refund = await this.stripe.refunds.create({
        payment_intent: request.transactionId,
        amount: Math.round(request.amount * 100), // Convert to cents
        reason: request.reason as Stripe.RefundCreateParams.Reason || 'requested_by_customer'
      })

      return {
        refundId: refund.id,
        status: refund.status === 'succeeded' ? 'succeeded' : 
                refund.status === 'pending' ? 'pending' : 'failed',
        amount: refund.amount / 100
      }
    } catch (error) {
      throw new Error(`Refund failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async verifyWebhook(payload: string, signature: string): Promise<WebhookVerificationResult> {
    try {
      if (!this.config.webhookSecret) {
        return { isValid: false }
      }

      const event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        this.config.webhookSecret
      )

      return {
        isValid: true,
        eventType: event.type,
        data: event.data.object
      }
    } catch {
      return {
        isValid: false
      }
    }
  }

  private mapStripeStatus(status: string): 'created' | 'requires_action' | 'failed' {
    switch (status) {
      case 'requires_payment_method':
      case 'requires_confirmation':
        return 'created'
      case 'requires_action':
      case 'processing':
        return 'requires_action'
      case 'canceled':
      case 'succeeded':
        return 'created'
      default:
        return 'failed'
    }
  }

  private mapStripeStatusToGeneric(status: string): 'pending' | 'succeeded' | 'failed' | 'cancelled' {
    switch (status) {
      case 'succeeded':
        return 'succeeded'
      case 'canceled':
        return 'cancelled'
      case 'processing':
      case 'requires_payment_method':
      case 'requires_confirmation':
      case 'requires_action':
        return 'pending'
      default:
        return 'failed'
    }
  }
}
