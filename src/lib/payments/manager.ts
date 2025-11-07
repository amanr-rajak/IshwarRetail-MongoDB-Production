import { prisma } from '@/lib/prisma'
import PaymentGatewayFactory, { BasePaymentGateway, PaymentRequest, PaymentResponse, PaymentGatewayConfig } from './gateway'

export class PaymentManager {
  private gateways = new Map<string, BasePaymentGateway>()
  private defaultGateway: string | null = null

  async initialize(): Promise<void> {
    // Load payment gateway configurations from database
    const configs = await prisma.paymentGatewayConfig.findMany({
      where: { isActive: true }
    })

    // Initialize gateways
    for (const config of configs) {
      try {
        const gatewayConfig: PaymentGatewayConfig = {
          id: config.id,
          name: config.name,
          provider: config.provider,
          isActive: config.isActive,
          isTest: config.isTest,
          apiKey: config.apiKey,
          apiSecret: config.apiSecret,
          webhookSecret: config.webhookSecret || undefined,
          allowedChannels: (config.allowedChannels as string[]).filter((ch): ch is 'POS' | 'ONLINE' | 'WHOLESALE' => 
            ['POS', 'ONLINE', 'WHOLESALE'].includes(ch)
          ),
          supportedMethods: ['CARD', 'UPI', 'WALLET', 'NET_BANKING', 'EMI'] as const,
          extraConfig: config.extraConfig as Record<string, unknown> || {}
        }

        const gateway = PaymentGatewayFactory.create(gatewayConfig)
        this.gateways.set(config.id, gateway)

        // Set first active gateway as default
        if (!this.defaultGateway) {
          this.defaultGateway = config.id
        }

        console.log(`Initialized payment gateway: ${config.name} (${config.provider})`)
      } catch (error) {
        console.error(`Failed to initialize gateway ${config.name}:`, error)
      }
    }

    console.log(`Payment manager initialized with ${this.gateways.size} gateways`)
  }

  async createPayment(
    request: PaymentRequest,
    options?: {
      gatewayId?: string
      channel?: string
      paymentMethod?: string
    }
  ): Promise<PaymentResponse & { gatewayId: string }> {
    const gateway = this.selectGateway(options?.gatewayId, options?.channel, options?.paymentMethod)
    
    if (!gateway) {
      throw new Error('No suitable payment gateway available')
    }

    const response = await gateway.createPayment(request)
    
    return {
      ...response,
      gatewayId: gateway.getId()
    }
  }

  async verifyPayment(paymentId: string, gatewayId: string): Promise<PaymentResponse> {
    const gateway = this.gateways.get(gatewayId)
    
    if (!gateway) {
      throw new Error(`Payment gateway not found: ${gatewayId}`)
    }

    return gateway.verifyPayment(paymentId)
  }

  async cancelPayment(paymentId: string, gatewayId: string): Promise<PaymentResponse> {
    const gateway = this.gateways.get(gatewayId)
    
    if (!gateway) {
      throw new Error(`Payment gateway not found: ${gatewayId}`)
    }

    return gateway.cancelPayment(paymentId)
  }

  async refundPayment(paymentId: string, gatewayId: string, amount?: number): Promise<PaymentResponse> {
    const gateway = this.gateways.get(gatewayId)
    
    if (!gateway) {
      throw new Error(`Payment gateway not found: ${gatewayId}`)
    }

    return gateway.refundPayment(paymentId, amount)
  }

  async handleWebhook(
    gatewayId: string, 
    payload: unknown, 
    signature: string
  ): Promise<PaymentResponse | null> {
    const gateway = this.gateways.get(gatewayId)
    
    if (!gateway) {
      throw new Error(`Payment gateway not found: ${gatewayId}`)
    }

    return gateway.handleWebhook(payload, signature)
  }

  /**
   * Verify webhook signature from payment gateway
   */
  async verifyWebhook(
    gatewayId: string,
    payload: string,
    signature: string
  ): Promise<unknown> {
    const gateway = this.gateways.get(gatewayId)
    
    if (!gateway) {
      throw new Error(`Payment gateway not found: ${gatewayId}`)
    }

    return gateway.handleWebhook(payload, signature)
  }

  private selectGateway(
    preferredGatewayId?: string,
    channel?: string,
    paymentMethod?: string
  ): BasePaymentGateway | null {
    // If specific gateway requested, use it
    if (preferredGatewayId) {
      const gateway = this.gateways.get(preferredGatewayId)
      if (gateway && this.isGatewaySuitable(gateway, channel, paymentMethod)) {
        return gateway
      }
    }

    // Find first suitable gateway
    for (const gateway of this.gateways.values()) {
      if (this.isGatewaySuitable(gateway, channel, paymentMethod)) {
        return gateway
      }
    }

    // Fallback to default gateway
    if (this.defaultGateway) {
      return this.gateways.get(this.defaultGateway) || null
    }

    return null
  }

  private isGatewaySuitable(
    gateway: BasePaymentGateway,
    channel?: string,
    paymentMethod?: string
  ): boolean {
    if (!gateway.isActive()) {
      return false
    }

    if (channel && !gateway.supportsChannel(channel)) {
      return false
    }

    if (paymentMethod && !gateway.supportsMethod(paymentMethod)) {
      return false
    }

    return true
  }

  getAvailableGateways(channel?: string, paymentMethod?: string): Array<{
    id: string
    name: string
    provider: string
    supportedMethods: string[]
  }> {
    const available: Array<{
      id: string
      name: string
      provider: string
      supportedMethods: string[]
    }> = []

    for (const gateway of this.gateways.values()) {
      if (this.isGatewaySuitable(gateway, channel, paymentMethod)) {
        available.push({
          id: gateway.getId(),
          name: gateway.getName(),
          provider: gateway.getProvider(),
          supportedMethods: [...gateway.getSupportedMethods()]
        })
      }
    }

    return available
  }

  async reload(): Promise<void> {
    // Clear existing gateways
    this.gateways.clear()
    this.defaultGateway = null

    // Reinitialize
    await this.initialize()
  }

  getGatewayCount(): number {
    return this.gateways.size
  }

  isGatewayActive(gatewayId: string): boolean {
    const gateway = this.gateways.get(gatewayId)
    return gateway ? gateway.isActive() : false
  }
}

// Create singleton instance
export const paymentManager = new PaymentManager()

// Initialize on module load (in server environment)
if (typeof window === 'undefined') {
  paymentManager.initialize().catch(console.error)
}

export default paymentManager