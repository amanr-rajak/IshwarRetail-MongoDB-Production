import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkData() {
  try {
    const userCount = await prisma.user.count();
    const itemCount = await prisma.item.count();
    const storeCount = await prisma.store.count();
    const roleCount = await prisma.role.count();
    const categoryCount = await prisma.category.count();
    
    console.log('=== DATABASE STATUS ===');
    console.log('- Users:', userCount);
    console.log('- Items:', itemCount);
    console.log('- Stores:', storeCount);
    console.log('- Roles:', roleCount);
    console.log('- Categories:', categoryCount);
    
    if (userCount === 0) {
      console.log('❌ Database needs seeding!');
      console.log('Run: npm run db:seed');
    } else {
      console.log('✅ Database has data');
      
      // Check if admin user exists
      const adminUser = await prisma.user.findFirst({
        where: { email: 'admin@sachdeva.com' },
        include: { role: true, store: true }
      });
      
      if (adminUser) {
        console.log('✅ Admin user exists:', adminUser.email);
        console.log('   Role:', adminUser.role?.name);
        console.log('   Store:', adminUser.store?.name);
      } else {
        console.log('❌ Admin user not found');
      }
    }
  } catch (error) {
    console.log('❌ Database connection error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkData();