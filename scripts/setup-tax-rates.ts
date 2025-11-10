import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function setupTaxRates() {
  console.log('🔧 Setting up tax rates...\n');

  try {
    // Check if taxes already exist
    const existingCount = await prisma.tax.count();
    if (existingCount > 0) {
      console.log(`ℹ️  Found ${existingCount} existing tax rates, skipping creation...`);
      return;
    }

    // 1. GST 0% (Exempt)
    await prisma.tax.create({
      data: {
        name: 'GST 0%',
        rate: 0.00,
        type: 'GST',
        description: 'GST Exempt items',
        isActive: true
      }
    });
    console.log('✅ GST 0% created');

    // 2. GST 5%
    await prisma.tax.create({
      data: {
        name: 'GST 5%',
        rate: 5.00,
        type: 'GST',
        description: 'Essential items GST',
        isActive: true
      }
    });
    console.log('✅ GST 5% created');

    // 3. GST 12%
    await prisma.tax.create({
      data: {
        name: 'GST 12%',
        rate: 12.00,
        type: 'GST',
        description: 'Standard items GST',
        isActive: true
      }
    });
    console.log('✅ GST 12% created');

    // 4. GST 18%
    await prisma.tax.create({
      data: {
        name: 'GST 18%',
        rate: 18.00,
        type: 'GST',
        description: 'Most common GST rate',
        isActive: true
      }
    });
    console.log('✅ GST 18% created');

    // 5. GST 28%
    await prisma.tax.create({
      data: {
        name: 'GST 28%',
        rate: 28.00,
        type: 'GST',
        description: 'Luxury items GST',
        isActive: true
      }
    });
    console.log('✅ GST 28% created');

    // 6. No Tax
    await prisma.tax.create({
      data: {
        name: 'No Tax',
        rate: 0.00,
        type: 'NONE',
        description: 'No tax applicable',
        isActive: true
      }
    });
    console.log('✅ No Tax created');

    console.log('\n🎉 All tax rates configured successfully!');
    
    // Display summary
    const totalTaxes = await prisma.tax.count();
    const activeTaxes = await prisma.tax.count({
      where: { isActive: true }
    });
    
    console.log(`\n📊 Tax Configuration Summary:`);
    console.log(`   Total Tax Rates: ${totalTaxes}`);
    console.log(`   Active Tax Rates: ${activeTaxes}`);

  } catch (error) {
    console.error('❌ Error setting up tax rates:', error);
  } finally {
    await prisma.$disconnect();
  }
}

setupTaxRates();