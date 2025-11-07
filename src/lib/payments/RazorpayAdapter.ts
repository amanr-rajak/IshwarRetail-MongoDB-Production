import {
  PaymentAdapter,
  PaymentConfig,
  PaymentSessionRequest,
  PaymentSessionResponse,
  RefundRequest,
  RefundResponse,
  WebhookVerificationResult
} from './PaymentAdapter'
import crypto from 'crypto'

// Razorpay types (since SDK might not be installed yet)
interface RazorpayOrder {
  id: string
  entity: string
  amount: number
  amount_paid: number
  amount_due: number
  currency: string
  status: string
  receipt?: string
}

interface RazorpayPayment {
  id: string
  entity: string
  amount: number
  currency: string
  status: string
  order_id: string
  method: string
}

export class RazorpayAdapter extends PaymentAdapter {
  private baseUrl: string

  constructor(config: PaymentConfig) {
    super(config)
    this.baseUrl = config.isTest 
      ? 'https://api.razorpay.com/v1'
      : 'https://api.razorpay.com/v1'
  }

  getProviderName(): string {
    return 'razorpay'
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      // Test by creating a test order (1 INR)
      const response = await fetch(`${this.baseUrl}/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.config.apiKey}:${this.config.apiSecret}`).toString('base64')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: 100, // 1 INR in paise
          currency: 'INR',
          receipt: 'test_connection'
        })
      })

      if (response.ok) {
        return {
          success: true,
          message: 'Successfully connected to Razorpay'
        }
      } else {
        const error = await response.json()
        return {
          success: false,
          message: error.error?.description || 'Connection failed'
        }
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
      const response = await fetch(`${this.baseUrl}/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.config.apiKey}:${this.config.apiSecret}`).toString('base64')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: Math.round(request.amount * 100), // Convert to paise
          currency: request.currency,
          receipt: request.orderId,
          notes: request.metadata
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.description || 'Failed to create order')
      }

      const order: RazorpayOrder = await response.json()

      return {
        sessionId: order.id,
        status: 'created',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
      }
    } catch (error) {
      throw new Error(`Razorpay order creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async getPaymentStatus(sessionId: string): Promise<{
    status: 'pending' | 'succeeded' | 'failed' | 'cancelled'
    amount?: number
    transactionId?: string
  }> {
    try {
      // Fetch order details
      const response = await fetch(`${this.baseUrl}/orders/${sessionId}`, {
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.config.apiKey}:${this.config.apiSecret}`).toString('base64')}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to fetch order status')
      }

      const order: RazorpayOrder = await response.json()

      return {
        status: this.mapRazorpayStatus(order.status),
        amount: order.amount / 100,
        transactionId: order.id
      }
    } catch (error) {
      throw new Error(`Failed to retrieve payment status: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async refund(request: RefundRequest): Promise<RefundResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/payments/${request.transactionId}/refund`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.config.apiKey}:${this.config.apiSecret}`).toString('base64')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: Math.round(request.amount * 100), // Convert to paise
          notes: {
            reason: request.reason || 'Refund requested'
          }
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.description || 'Refund failed')
      }

      const refund = await response.json()

      return {
        refundId: refund.id,
        status: refund.status === 'processed' ? 'succeeded' : 'pending',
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

      // Razorpay uses HMAC SHA256 for webhook verification
      const expectedSignature = crypto
        .createHmac('sha256', this.config.webhookSecret)
        .update(payload)
        .digest('hex')

      const isValid = expectedSignature === signature

      if (isValid) {
        const event = JSON.parse(payload)
        return {
          isValid: true,
          eventType: event.event,
          data: event.payload
        }
      }

      return { isValid: false }
    } catch {
      return { isValid: false }
    }
  }

  private mapRazorpayStatus(status: string): 'pending' | 'succeeded' | 'failed' | 'cancelled' {
    switch (status) {
      case 'paid':
        return 'succeeded'
      case 'created':
      case 'attempted':
        return 'pending'
      default:
        return 'failed'
    }
  }
}
