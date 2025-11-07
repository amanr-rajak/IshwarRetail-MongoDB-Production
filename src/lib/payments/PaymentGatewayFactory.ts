import { PaymentAdapter, PaymentConfig } from './PaymentAdapter'
import { StripeAdapter } from './StripeAdapter'
import { RazorpayAdapter } from './RazorpayAdapter'

export class PaymentGatewayFactory {
  static createAdapter(provider: string, config: PaymentConfig): PaymentAdapter {
    switch (provider.toLowerCase()) {
      case 'stripe':
        return new StripeAdapter(config)
      case 'razorpay':
        return new RazorpayAdapter(config)
      default:
        throw new Error(`Unsupported payment provider: ${provider}`)
    }
  }

  static getSupportedProviders(): string[] {
    return ['stripe', 'razorpay']
  }

  static getProviderDisplayName(provider: string): string {
    const names: Record<string, string> = {
      stripe: 'Stripe',
      razorpay: 'Razorpay'
    }
    return names[provider.toLowerCase()] || provider
  }
}
