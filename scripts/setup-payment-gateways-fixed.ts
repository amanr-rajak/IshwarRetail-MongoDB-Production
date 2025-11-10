import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function setupPaymentGateways() {
  console.log('🔧 Setting up payment gateways...\n');

  try {
    // Check if gateways already exist
    const existingCount = await prisma.paymentGatewayConfig.count();
    if (existingCount > 0) {
      console.log(`ℹ️  Found ${existingCount} existing gateways, skipping creation...`);
      return;
    }

    // 1. Cash Payment (Always available)
    await prisma.paymentGatewayConfig.create({
      data: {
        name: 'Cash Payment',
        provider: 'cash',
        apiKey: 'cash_payment_internal',
        apiSecret: 'internal_cash_handling',
        isActive: true,
        isTest: false,
        allowedChannels: ['POS', 'ADMIN'],
        extraConfig: {
          type: 'cash',
          requiresDrawer: true,
          autoCalculateChange: true
        }
      }
    });
    console.log('✅ Cash Payment gateway created');

    // 2. Stripe Test Gateway
    await prisma.paymentGatewayConfig.create({
      data: {
        name: 'Stripe Test',
        provider: 'stripe',
        apiKey: process.env.STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder',
        apiSecret: process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder',
        webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || 'whsec_placeholder',
        isActive: true,
        isTest: true,
        allowedChannels: ['ONLINE', 'POS'],
        extraConfig: {
          currency: 'inr',
          acceptedCards: ['visa', 'mastercard', 'amex'],
          enableApplePay: true,
          enableGooglePay: true
        }
      }
    });
    console.log('✅ Stripe Test gateway created');

    // 3. Razorpay Test Gateway
    await prisma.paymentGatewayConfig.create({
      data: {
        name: 'Razorpay Test',
        provider: 'razorpay',
        apiKey: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
        apiSecret: process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder',
        isActive: true,
        isTest: true,
        allowedChannels: ['ONLINE', 'POS'],
        extraConfig: {
          currency: 'INR',
          acceptedMethods: ['card', 'netbanking', 'upi', 'wallet'],
          enableUPI: true,
          enableWallet: true
        }
      }
    });
    console.log('✅ Razorpay Test gateway created');

    // 4. UPI Payment (for POS)
    await prisma.paymentGatewayConfig.create({
      data: {
        name: 'UPI Payment',
        provider: 'upi',
        apiKey: 'upi_internal',
        apiSecret: 'upi_qr_generator',
        isActive: true,
        isTest: false,
        allowedChannels: ['POS'],
        extraConfig: {
          type: 'upi',
          generateQR: true,
          timeout: 300,
          merchantVPA: 'merchant@paytm'
        }
      }
    });
    console.log('✅ UPI Payment gateway created');

    // 5. Card Payment (Terminal)
    await prisma.paymentGatewayConfig.create({
      data: {
        name: 'Card Terminal',
        provider: 'card_terminal',
        apiKey: 'card_terminal_internal',
        apiSecret: 'terminal_integration',
        isActive: true,
        isTest: false,
        allowedChannels: ['POS'],
        extraConfig: {
          type: 'card_terminal',
          terminalType: 'verifone',
          supportedCards: ['visa', 'mastercard', 'rupay', 'amex'],
          enableContactless: true,
          enableChip: true
        }
      }
    });
    console.log('✅ Card Terminal gateway created');

    console.log('\n🎉 All payment gateways configured successfully!');
    
    // Display summary
    const totalGateways = await prisma.paymentGatewayConfig.count();
    const activeGateways = await prisma.paymentGatewayConfig.count({
      where: { isActive: true }
    });
    
    console.log(`\n📊 Payment Gateway Summary:`);
    console.log(`   Total Gateways: ${totalGateways}`);
    console.log(`   Active Gateways: ${activeGateways}`);

  } catch (error) {
    console.error('❌ Error setting up payment gateways:', error);
  } finally {
    await prisma.$disconnect();
  }
}

setupPaymentGateways();