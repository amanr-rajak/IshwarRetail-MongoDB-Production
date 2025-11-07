import { config } from 'dotenv'
config()

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Create default roles
  const adminRole = await prisma.role.upsert({
    where: { name: 'Administrator' },
    update: {},
    create: {
      name: 'Administrator',
      description: 'Full system access',
      permissions: [
        'items:view', 'items:create', 'items:edit', 'items:delete',
        'categories:view', 'categories:create', 'categories:edit', 'categories:delete',
        'brands:view', 'brands:create', 'brands:edit', 'brands:delete',
        'customers:view', 'customers:create', 'customers:edit', 'customers:delete',
        'vendors:view', 'vendors:create', 'vendors:edit', 'vendors:delete',
        'stores:view', 'stores:create', 'stores:edit', 'stores:delete',
        'taxes:view', 'taxes:create', 'taxes:edit', 'taxes:delete',
        'inventory:view', 'inventory:adjust', 'inventory:transfer',
        'purchase:view', 'purchase:create', 'purchase:approve',
        'sales:view', 'sales:create', 'sales:refund',
        'pos:access', 'pos:shift', 'pos:reports',
        'users:manage', 'roles:manage', 'settings:manage',
        'reports:view', 'reports:export'
      ]
    }
  })

  // Create manager role
  await prisma.role.upsert({
    where: { name: 'Store Manager' },
    update: {},
    create: {
      name: 'Store Manager',
      description: 'Store management access',
      permissions: [
        'items:view', 'items:create', 'items:edit',
        'categories:view', 'categories:create', 'categories:edit',
        'brands:view', 'brands:create', 'brands:edit',
        'customers:view', 'customers:create', 'customers:edit',
        'vendors:view', 'vendors:create', 'vendors:edit',
        'stores:view',
        'taxes:view',
        'inventory:view', 'inventory:adjust',
        'purchase:view', 'purchase:create',
        'sales:view', 'sales:create', 'sales:refund',
        'pos:access', 'pos:shift', 'pos:reports',
        'reports:view'
      ]
    }
  })

  // Create POS user role
  await prisma.role.upsert({
    where: { name: 'POS Operator' },
    update: {},
    create: {
      name: 'POS Operator',
      description: 'Point of sale access only',
      permissions: [
        'items:view',
        'categories:view',
        'brands:view',
        'customers:view',
        'inventory:view',
        'sales:view', 'sales:create',
        'pos:access'
      ]
    }
  })

  // Create default store
  const mainStore = await prisma.store.upsert({
    where: { code: 'MAIN' },
    update: {},
    create: {
      code: 'MAIN',
      name: 'Main Store',
      type: 'OWNED',
      address: {
        line1: '123 Main Street',
        line2: 'Commercial Complex',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        country: 'India'
      },
      phone: '+91-98765-43210',
      email: 'mainstore@sachdeva.com',
      gstNo: '27AABCS1234E1Z5',
      status: 'ACTIVE'
    }
  })

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 12)
  
  await prisma.user.upsert({
    where: { email: 'admin@sachdeva.com' },
    update: {},
    create: {
      email: 'admin@sachdeva.com',
      name: 'System Administrator',
      passwordHash: hashedPassword,
      phone: '+91-98765-43210',
      roleId: adminRole.id,
      storeId: mainStore.id,
      status: 'ACTIVE'
    }
  })

  // Create sample categories
  const electronics = await prisma.category.upsert({
    where: { slug: 'electronics' },
    update: {},
    create: {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Electronic items and gadgets',
      sortOrder: 1,
      isActive: true
    }
  })

  const phones = await prisma.category.upsert({
    where: { slug: 'phones' },
    update: {},
    create: {
      name: 'Mobile Phones',
      slug: 'phones',
      description: 'Smartphones and mobile devices',
      parentId: electronics.id,
      sortOrder: 1,
      isActive: true
    }
  })

  // Create sample brands
  const apple = await prisma.brand.upsert({
    where: { name: 'Apple' },
    update: {},
    create: {
      name: 'Apple',
      description: 'Apple Inc. products',
      isActive: true
    }
  })

  await prisma.brand.upsert({
    where: { name: 'Samsung' },
    update: {},
    create: {
      name: 'Samsung',
      description: 'Samsung Electronics',
      isActive: true
    }
  })

  // Create sample taxes
  const gst18 = await prisma.tax.upsert({
    where: { name: 'GST 18%' },
    update: {},
    create: {
      name: 'GST 18%',
      rate: 18.00,
      type: 'GST',
      description: 'Goods and Services Tax 18%',
      isActive: true
    }
  })

  // Create sample items
  const iPhone15 = await prisma.item.upsert({
    where: { sku: 'IPHONE15-128-BLK' },
    update: {},
    create: {
      sku: 'IPHONE15-128-BLK',
      name: 'iPhone 15 128GB Black',
      description: 'Latest iPhone 15 with 128GB storage in Black color',
      barcode: '1234567890123',
      mrp: 79900.00,
      sellingPrice: 75900.00,
      costPrice: 65000.00,
      categoryId: phones.id,
      brandId: apple.id,
      taxId: gst18.id,
      isActive: true,
      isOnline: true,
      trackStock: true,
      weight: 0.171,
      dimensions: {
        length: 147.6,
        width: 71.6,
        height: 7.80
      },
      images: [
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500',
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500'
      ]
    }
  })

  // Create initial inventory
  const existingInventory = await prisma.inventory.findFirst({
    where: {
      storeId: mainStore.id,
      itemId: iPhone15.id,
      batchNo: null
    }
  })

  if (!existingInventory) {
    await prisma.inventory.create({
      data: {
        storeId: mainStore.id,
        itemId: iPhone15.id,
        quantity: 50,
        reservedQty: 0,
        avgCost: 65000.00,
        lastCost: 65000.00,
        batchNo: null
      }
    })
  }

  // Create sample customer
  await prisma.customer.upsert({
    where: { code: 'CUST001' },
    update: {},
    create: {
      code: 'CUST001',
      name: 'John Doe',
      phone: '+91-98765-43211',
      email: 'john.doe@example.com',
      loyaltyPoints: 100,
      loyaltyTier: 'GOLD',
      addresses: [{
        type: 'HOME',
        line1: '456 Customer Street',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400002',
        country: 'India'
      }],
      isActive: true
    }
  })

  // Create POS terminal
  await prisma.pOSTerminal.upsert({
    where: { code: 'POS001' },
    update: {},
    create: {
      code: 'POS001',
      name: 'Main Counter Terminal',
      storeId: mainStore.id,
      status: 'ACTIVE',
      hardwareProfile: {
        printer: {
          type: 'thermal',
          port: 'USB001'
        },
        cashDrawer: {
          enabled: true,
          port: 'USB002'
        },
        scanner: {
          enabled: true,
          type: 'handheld'
        }
      }
    }
  })

  console.log('✅ Database seeded successfully!')
  console.log('📧 Admin login: admin@sachdeva.com')
  console.log('🔑 Admin password: admin123')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })