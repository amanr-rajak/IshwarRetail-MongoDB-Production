import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkMissingFoundation() {
  console.log('=== FOUNDATION CHECK ===\n');

  // 1. Check Authentication Setup
  console.log('1. AUTHENTICATION & USERS:');
  try {
    const userCount = await prisma.user.count();
    const roleCount = await prisma.role.count();
    console.log(`   ✅ Users: ${userCount}`);
    console.log(`   ✅ Roles: ${roleCount}`);
    
    const adminUser = await prisma.user.findFirst({
      where: { email: 'admin@sachdeva.com' }
    });
    console.log(`   ${adminUser ? '✅' : '❌'} Admin user exists`);
  } catch (error) {
    console.log('   ❌ User system error:', String(error));
  }

  // 2. Check Master Data
  console.log('\n2. MASTER DATA:');
  try {
    const itemCount = await prisma.item.count();
    const categoryCount = await prisma.category.count();
    const brandCount = await prisma.brand.count();
    const storeCount = await prisma.store.count();
    
    console.log(`   ${itemCount > 0 ? '✅' : '❌'} Items: ${itemCount}`);
    console.log(`   ${categoryCount > 0 ? '✅' : '❌'} Categories: ${categoryCount}`);
    console.log(`   ${brandCount > 0 ? '✅' : '❌'} Brands: ${brandCount}`);
    console.log(`   ${storeCount > 0 ? '✅' : '❌'} Stores: ${storeCount}`);
  } catch (error) {
    console.log('   ❌ Master data error:', String(error));
  }

  // 3. Check Payment Gateway Config
  console.log('\n3. PAYMENT GATEWAYS:');
  try {
    const gatewayCount = await prisma.paymentGatewayConfig.count();
    const activeGateways = await prisma.paymentGatewayConfig.count({
      where: { isActive: true }
    });
    console.log(`   ${gatewayCount > 0 ? '✅' : '❌'} Total gateways: ${gatewayCount}`);
    console.log(`   ${activeGateways > 0 ? '✅' : '❌'} Active gateways: ${activeGateways}`);
  } catch (error) {
    console.log('   ❌ Payment gateway error:', String(error));
  }

  // 4. Check POS Setup
  console.log('\n4. POS SYSTEM:');
  try {
    const terminalCount = await prisma.pOSTerminal.count();
    const shiftCount = await prisma.pOSShift.count();
    console.log(`   ${terminalCount > 0 ? '✅' : '❌'} POS terminals: ${terminalCount}`);
    console.log(`   ${shiftCount >= 0 ? '✅' : '❌'} POS shifts: ${shiftCount}`);
  } catch (error) {
    console.log('   ❌ POS system error:', String(error));
  }

  // 5. Check Inventory
  console.log('\n5. INVENTORY SYSTEM:');
  try {
    const inventoryCount = await prisma.inventory.count();
    const stockMovementCount = await prisma.stockMovement.count();
    console.log(`   ${inventoryCount > 0 ? '✅' : '❌'} Inventory records: ${inventoryCount}`);
    console.log(`   ${stockMovementCount >= 0 ? '✅' : '❌'} Stock movements: ${stockMovementCount}`);
  } catch (error) {
    console.log('   ❌ Inventory system error:', String(error));
  }

  // 6. Check Sales System
  console.log('\n6. SALES SYSTEM:');
  try {
    const saleCount = await prisma.sale.count();
    const customerCount = await prisma.customer.count();
    console.log(`   ${saleCount >= 0 ? '✅' : '❌'} Sales records: ${saleCount}`);
    console.log(`   ${customerCount > 0 ? '✅' : '❌'} Customers: ${customerCount}`);
  } catch (error) {
    console.log('   ❌ Sales system error:', String(error));
  }

  // 7. Check Purchase System
  console.log('\n7. PURCHASE SYSTEM:');
  try {
    const poCount = await prisma.purchaseOrder.count();
    const vendorCount = await prisma.vendor.count();
    console.log(`   ${poCount >= 0 ? '✅' : '❌'} Purchase orders: ${poCount}`);
    console.log(`   ${vendorCount > 0 ? '✅' : '❌'} Vendors: ${vendorCount}`);
  } catch (error) {
    console.log('   ❌ Purchase system error:', String(error));
  }

  console.log('\n=== MISSING COMPONENTS ANALYSIS ===\n');

  // Check for missing critical components
  const missingComponents = [];

  // Check if we need to seed payment gateways
  const activeGateways = await prisma.paymentGatewayConfig.count({
    where: { isActive: true }
  });
  
  if (activeGateways === 0) {
    missingComponents.push('❌ No active payment gateways configured');
  }

  // Check if we need POS terminals
  const terminals = await prisma.pOSTerminal.count();
  if (terminals === 0) {
    missingComponents.push('❌ No POS terminals configured');
  }

  // Check if we have tax configurations
  const taxes = await prisma.tax.count();
  if (taxes === 0) {
    missingComponents.push('❌ No tax configurations');
  }

  if (missingComponents.length > 0) {
    console.log('CRITICAL MISSING COMPONENTS:');
    missingComponents.forEach(component => console.log(component));
    console.log('\nRECOMMENDED ACTIONS:');
    console.log('1. Run: npm run db:seed (if not done)');
    console.log('2. Setup payment gateways in /admin/settings/payments');
    console.log('3. Configure POS terminals in /admin/settings/terminals');
    console.log('4. Setup tax rates in /admin/settings/tax');
  } else {
    console.log('✅ All foundational components are present!');
    console.log('\nSYSTEM IS READY FOR USE:');
    console.log('- Login at: http://localhost:3000/login');
    console.log('- Email: admin@sachdeva.com');
    console.log('- Password: admin123');
  }

  await prisma.$disconnect();
}

checkMissingFoundation();