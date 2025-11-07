

export interface PaymentRequest {
  amount: number
  currency?: string
  description?: string
  metadata?: Record<string, string>
  customerId?: string
  orderId?: string
}

export interface PaymentResponse {
  id: string
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
  amount: number
  currency: string
  paymentMethod?: string
  transactionId?: string
  gatewayResponse?: Record<string, unknown>
  redirectUrl?: string
  qrCode?: string
  error?: string
}

export interface PaymentGatewayConfig {
  id: string
  name: string
  provider: string
  isActive: boolean
  isTest: boolean
  apiKey: string
  apiSecret: string
  webhookSecret?: string
  allowedChannels: ('POS' | 'ONLINE' | 'WHOLESALE')[]
  supportedMethods: ('CARD' | 'UPI' | 'WALLET' | 'NET_BANKING' | 'EMI')[]
  extraConfig?: Record<string, unknown>
}

export abstract class BasePaymentGateway {
  protected config: PaymentGatewayConfig

  constructor(config: PaymentGatewayConfig) {
    this.config = config
  }

  // Abstract methods that each gateway must implement
  abstract createPayment(request: PaymentRequest): Promise<PaymentResponse>
  abstract verifyPayment(paymentId: string): Promise<PaymentResponse>
  abstract cancelPayment(paymentId: string): Promise<PaymentResponse>
  abstract refundPayment(paymentId: string, amount?: number): Promise<PaymentResponse>
  abstract handleWebhook(payload: unknown, signature: string): Promise<PaymentResponse | null>
  abstract verifyWebhook(payload: string, signature: string): Promise<unknown>

  // Common utility methods
  protected generateOrderId(): string {
    return `ord_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  protected validateAmount(amount: number): boolean {
    return amount > 0 && amount <= 1000000 // Max 10 lakh
  }

  protected formatAmount(amount: number): number {
    return Math.round(amount * 100) / 100 // Round to 2 decimal places
  }

  getName(): string {
    return this.config.name
  }

  getProvider(): string {
    return this.config.provider
  }

  getId(): string {
    return this.config.id
  }

  isActive(): boolean {
    return this.config.isActive
  }

  getSupportedMethods(): readonly string[] {
    return this.config.supportedMethods
  }

  supportsChannel(channel: string): boolean {
    return this.config.allowedChannels.includes(channel as 'POS' | 'ONLINE' | 'WHOLESALE')
  }

  supportsMethod(method: string): boolean {
    return this.config.supportedMethods.includes(method as 'CARD' | 'UPI' | 'WALLET' | 'NET_BANKING' | 'EMI')
  }
}

// Mock Payment Gateway (for testing)
export class MockPaymentGateway extends BasePaymentGateway {
  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    if (!this.validateAmount(request.amount)) {
      throw new Error('Invalid amount')
    }

    const paymentId = `mock_${this.generateOrderId()}`
    
    // Simulate different scenarios based on amount
    if (request.amount === 1) {
      return {
        id: paymentId,
        status: 'failed',
        amount: request.amount,
        currency: request.currency || 'INR',
        error: 'Insufficient funds'
      }
    }

    if (request.amount === 2) {
      return {
        id: paymentId,
        status: 'pending',
        amount: request.amount,
        currency: request.currency || 'INR',
        redirectUrl: 'https://mock-gateway.com/pay'
      }
    }

    // Default success
    return {
      id: paymentId,
      status: 'completed',
      amount: request.amount,
      currency: request.currency || 'INR',
      paymentMethod: 'CARD',
      transactionId: `txn_${Date.now()}`
    }
  }

  async verifyPayment(paymentId: string): Promise<PaymentResponse> {
    // Mock verification
    return {
      id: paymentId,
      status: 'completed',
      amount: 100,
      currency: 'INR',
      paymentMethod: 'CARD',
      transactionId: `txn_${Date.now()}`
    }
  }

  async cancelPayment(paymentId: string): Promise<PaymentResponse> {
    return {
      id: paymentId,
      status: 'cancelled',
      amount: 0,
      currency: 'INR'
    }
  }

  async refundPayment(paymentId: string, amount?: number): Promise<PaymentResponse> {
    return {
      id: `rfnd_${paymentId}`,
      status: 'completed',
      amount: amount || 100,
      currency: 'INR',
      transactionId: `rfnd_${Date.now()}`
    }
  }

  async handleWebhook(payload: unknown, signature: string): Promise<PaymentResponse | null> {
    console.log('Mock webhook received:', { payload, signature })
    return null
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async verifyWebhook(payload: string, _signature: string): Promise<unknown> {
    // Mock webhook verification - always succeeds in test mode
    return { type: 'payment.completed', data: JSON.parse(payload) }
  }
}

// Stripe Gateway Implementation
export class StripeGateway extends BasePaymentGateway {
  private stripe: unknown

  constructor(config: PaymentGatewayConfig) {
    super(config)
    // Initialize Stripe (would import in real implementation)
    // this.stripe = new Stripe(config.apiSecret)
  }

  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      // Mock Stripe payment intent creation
      const paymentIntent = {
        id: `pi_${this.generateOrderId()}`,
        status: 'requires_payment_method',
        amount: Math.round(request.amount * 100), // Stripe uses cents
        currency: request.currency?.toLowerCase() || 'inr',
        client_secret: 'pi_test_client_secret'
      }

      return {
        id: paymentIntent.id,
        status: 'pending',
        amount: request.amount,
        currency: request.currency || 'INR',
        gatewayResponse: paymentIntent
      }
    } catch (error) {
      throw new Error(`Stripe payment failed: ${error}`)
    }
  }

  async verifyPayment(paymentId: string): Promise<PaymentResponse> {
    try {
      // Mock Stripe payment verification
      return {
        id: paymentId,
        status: 'completed',
        amount: 100,
        currency: 'INR',
        paymentMethod: 'CARD',
        transactionId: paymentId
      }
    } catch (error) {
      throw new Error(`Stripe verification failed: ${error}`)
    }
  }

  async cancelPayment(paymentId: string): Promise<PaymentResponse> {
    // Implement Stripe payment cancellation
    return {
      id: paymentId,
      status: 'cancelled',
      amount: 0,
      currency: 'INR'
    }
  }

  async refundPayment(paymentId: string, amount?: number): Promise<PaymentResponse> {
    // Implement Stripe refund
    return {
      id: `re_${paymentId}`,
      status: 'completed',
      amount: amount || 100,
      currency: 'INR'
    }
  }

  async handleWebhook(payload: unknown, signature: string): Promise<PaymentResponse | null> {
    // Implement Stripe webhook handling
    console.log('Stripe webhook:', { payload, signature })
    return null
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async verifyWebhook(payload: string, _signature: string): Promise<unknown> {
    // Mock Stripe webhook verification
    // In real implementation: return this.stripe.webhooks.constructEvent(payload, signature, webhookSecret)
    return { type: 'payment_intent.succeeded', data: JSON.parse(payload) }
  }
}

// Razorpay Gateway Implementation
export class RazorpayGateway extends BasePaymentGateway {
  private razorpay: unknown

  constructor(config: PaymentGatewayConfig) {
    super(config)
    // Initialize Razorpay (would import in real implementation)
    // this.razorpay = new Razorpay({ key_id: config.apiKey, key_secret: config.apiSecret })
  }

  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      // Mock Razorpay order creation
      const order = {
        id: `order_${this.generateOrderId()}`,
        amount: Math.round(request.amount * 100), // Razorpay uses paise
        currency: request.currency || 'INR',
        status: 'created'
      }

      return {
        id: order.id,
        status: 'pending',
        amount: request.amount,
        currency: request.currency || 'INR',
        gatewayResponse: order
      }
    } catch (error) {
      throw new Error(`Razorpay payment failed: ${error}`)
    }
  }

  async verifyPayment(paymentId: string): Promise<PaymentResponse> {
    try {
      // Mock Razorpay payment verification
      return {
        id: paymentId,
        status: 'completed',
        amount: 100,
        currency: 'INR',
        paymentMethod: 'UPI',
        transactionId: paymentId
      }
    } catch (error) {
      throw new Error(`Razorpay verification failed: ${error}`)
    }
  }

  async cancelPayment(paymentId: string): Promise<PaymentResponse> {
    return {
      id: paymentId,
      status: 'cancelled',
      amount: 0,
      currency: 'INR'
    }
  }

  async refundPayment(paymentId: string, amount?: number): Promise<PaymentResponse> {
    return {
      id: `rfnd_${paymentId}`,
      status: 'completed',
      amount: amount || 100,
      currency: 'INR'
    }
  }

  async handleWebhook(payload: unknown, signature: string): Promise<PaymentResponse | null> {
    console.log('Razorpay webhook:', { payload, signature })
    return null
  }

  async verifyWebhook(payload: string, signature: string): Promise<unknown> {
    // Mock Razorpay webhook verification
    // In real implementation: verify using crypto.createHmac with webhook secret
    console.log('Verifying Razorpay webhook with signature:', signature)
    return { event: 'payment.captured', payload: JSON.parse(payload) }
  }
}

// Payment Gateway Factory
export class PaymentGatewayFactory {
  private static gateways = new Map<string, typeof BasePaymentGateway>()

  static register(provider: string, gatewayClass: typeof BasePaymentGateway): void {
    this.gateways.set(provider, gatewayClass)
  }

  static create(config: PaymentGatewayConfig): BasePaymentGateway {
    const GatewayClass = this.gateways.get(config.provider)
    
    if (!GatewayClass) {
      throw new Error(`Unknown payment gateway provider: ${config.provider}`)
    }

    return new (GatewayClass as new (config: PaymentGatewayConfig) => BasePaymentGateway)(config)
  }

  static getSupportedProviders(): string[] {
    return Array.from(this.gateways.keys())
  }
}

// Register built-in gateways
PaymentGatewayFactory.register('mock', MockPaymentGateway)
PaymentGatewayFactory.register('stripe', StripeGateway)
PaymentGatewayFactory.register('razorpay', RazorpayGateway)

export { PaymentGatewayFactory as default }