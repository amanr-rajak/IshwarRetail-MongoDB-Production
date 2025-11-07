import { config } from 'dotenv'
config()

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function loadDummyData() {
  console.log('🎭 Loading extensive dummy data...')

  // Get existing data references
  const mainStore = await prisma.store.findFirst({ where: { code: 'MAIN' } })
  const adminUser = await prisma.user.findFirst({ where: { email: 'admin@sachdeva.com' } })
  
  if (!mainStore || !adminUser) {
    console.error('❌ Please run the seed script first!')
    return
  }

  // Create additional categories
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: 'fashion-clothing' },
      update: {},
      create: {
        name: 'Fashion & Clothing',
        slug: 'fashion-clothing',
        description: 'Apparel and fashion accessories',
        sortOrder: 2,
        isActive: true
      }
    }),
    prisma.category.upsert({
      where: { slug: 'home-kitchen' },
      update: {},
      create: {
        name: 'Home & Kitchen',
        slug: 'home-kitchen',
        description: 'Home appliances and kitchen items',
        sortOrder: 3,
        isActive: true
      }
    }),
    prisma.category.upsert({
      where: { slug: 'books-media' },
      update: {},
      create: {
        name: 'Books & Media',
        slug: 'books-media',
        description: 'Books, magazines, and media content',
        sortOrder: 4,
        isActive: true
      }
    })
  ])

  // Create sub-categories
  const subCategories = await Promise.all([
    prisma.category.upsert({
      where: { slug: 'mens-clothing' },
      update: {},
      create: {
        name: 'Mens Clothing',
        slug: 'mens-clothing',
        description: 'Clothing for men',
        parentId: categories[0].id,
        sortOrder: 1,
        isActive: true
      }
    }),
    prisma.category.upsert({
      where: { slug: 'womens-clothing' },
      update: {},
      create: {
        name: 'Womens Clothing',
        slug: 'womens-clothing',
        description: 'Clothing for women',
        parentId: categories[0].id,
        sortOrder: 2,
        isActive: true
      }
    }),
    prisma.category.upsert({
      where: { slug: 'kitchen-appliances' },
      update: {},
      create: {
        name: 'Kitchen Appliances',
        slug: 'kitchen-appliances',
        description: 'Small and large kitchen appliances',
        parentId: categories[1].id,
        sortOrder: 1,
        isActive: true
      }
    })
  ])

  // Create additional brands
  const brands = await Promise.all([
    prisma.brand.upsert({
      where: { name: 'Nike' },
      update: {},
      create: {
        name: 'Nike',
        description: 'Just Do It - Sports and lifestyle brand',
        website: 'https://nike.com',
        isActive: true
      }
    }),
    prisma.brand.upsert({
      where: { name: 'Adidas' },
      update: {},
      create: {
        name: 'Adidas',
        description: 'Impossible is Nothing - Athletic brand',
        website: 'https://adidas.com',
        isActive: true
      }
    }),
    prisma.brand.upsert({
      where: { name: 'Sony' },
      update: {},
      create: {
        name: 'Sony',
        description: 'Electronics and entertainment',
        website: 'https://sony.com',
        isActive: true
      }
    }),
    prisma.brand.upsert({
      where: { name: 'LG' },
      update: {},
      create: {
        name: 'LG',
        description: 'Life\'s Good - Home appliances',
        website: 'https://lg.com',
        isActive: true
      }
    }),
    prisma.brand.upsert({
      where: { name: 'Philips' },
      update: {},
      create: {
        name: 'Philips',
        description: 'Innovation and quality',
        website: 'https://philips.com',
        isActive: true
      }
    })
  ])

  // Get tax rates
  const gst18 = await prisma.tax.findFirst({ where: { name: 'GST 18%' } })
  const gst12 = await prisma.tax.upsert({
    where: { name: 'GST 12%' },
    update: {},
    create: {
      name: 'GST 12%',
      rate: 12.00,
      type: 'GST',
      description: 'Goods and Services Tax 12%',
      isActive: true
    }
  })
  const gst5 = await prisma.tax.upsert({
    where: { name: 'GST 5%' },
    update: {},
    create: {
      name: 'GST 5%',
      rate: 5.00,
      type: 'GST',
      description: 'Goods and Services Tax 5%',
      isActive: true
    }
  })

  // Create extensive item catalog
  const electronicsCategory = await prisma.category.findFirst({ where: { slug: 'electronics' } })
  const phonesCategory = await prisma.category.findFirst({ where: { slug: 'phones' } })
  const appleBrand = await prisma.brand.findFirst({ where: { name: 'Apple' } })
  const samsungBrand = await prisma.brand.findFirst({ where: { name: 'Samsung' } })

  const items = [
    // More Electronics
    {
      sku: 'GALAXY-S24-ULTRA-256-TIT',
      name: 'Samsung Galaxy S24 Ultra 256GB Titanium',
      description: 'Latest Samsung flagship with S Pen and advanced cameras',
      barcode: '1234567890124',
      mrp: 124999.00,
      sellingPrice: 119999.00,
      costPrice: 95000.00,
      categoryId: phonesCategory?.id,
      brandId: samsungBrand?.id,
      taxId: gst18?.id,
      weight: 0.232,
      dimensions: { length: 162.3, width: 79.0, height: 8.6 }
    },
    {
      sku: 'IPHONE14-256-BLUE',
      name: 'iPhone 14 256GB Blue',
      description: 'iPhone 14 with A15 Bionic chip and advanced camera system',
      barcode: '1234567890125',
      mrp: 89900.00,
      sellingPrice: 84900.00,
      costPrice: 70000.00,
      categoryId: phonesCategory?.id,
      brandId: appleBrand?.id,
      taxId: gst18?.id,
      weight: 0.172,
      dimensions: { length: 146.7, width: 71.5, height: 7.80 }
    },
    {
      sku: 'SONY-WH1000XM5-BLACK',
      name: 'Sony WH-1000XM5 Wireless Headphones',
      description: 'Industry-leading noise canceling with exceptional sound quality',
      barcode: '1234567890126',
      mrp: 34990.00,
      sellingPrice: 29990.00,
      costPrice: 22000.00,
      categoryId: electronicsCategory?.id,
      brandId: brands.find(b => b.name === 'Sony')?.id,
      taxId: gst18?.id,
      weight: 0.250,
      dimensions: { length: 26.4, width: 19.4, height: 8.2 }
    },
    {
      sku: 'IPAD-AIR-M2-128-BLUE',
      name: 'iPad Air M2 128GB Blue',
      description: 'iPad Air with M2 chip for creative and professional workflows',
      barcode: '1234567890127',
      mrp: 59900.00,
      sellingPrice: 56900.00,
      costPrice: 45000.00,
      categoryId: electronicsCategory?.id,
      brandId: appleBrand?.id,
      taxId: gst18?.id,
      weight: 0.461,
      dimensions: { length: 247.6, width: 178.5, height: 6.1 }
    },
    // Fashion Items
    {
      sku: 'NIKE-AIR-MAX-90-WHITE-42',
      name: 'Nike Air Max 90 White Size 42',
      description: 'Classic Nike Air Max with iconic design and comfort',
      barcode: '1234567890128',
      mrp: 8995.00,
      sellingPrice: 7995.00,
      costPrice: 5500.00,
      categoryId: subCategories[0].id,
      brandId: brands.find(b => b.name === 'Nike')?.id,
      taxId: gst12?.id,
      weight: 0.650,
      dimensions: { length: 32.0, width: 22.0, height: 12.0 }
    },
    {
      sku: 'ADIDAS-ULTRABOOST-22-BLACK-41',
      name: 'Adidas Ultraboost 22 Black Size 41',
      description: 'Premium running shoes with Boost technology',
      barcode: '1234567890129',
      mrp: 16999.00,
      sellingPrice: 14999.00,
      costPrice: 10500.00,
      categoryId: subCategories[0].id,
      brandId: brands.find(b => b.name === 'Adidas')?.id,
      taxId: gst12?.id,
      weight: 0.620,
      dimensions: { length: 31.5, width: 21.5, height: 12.5 }
    },
    // Home & Kitchen
    {
      sku: 'LG-MICROWAVE-MS2043DB-20L',
      name: 'LG Microwave MS2043DB 20L Solo',
      description: '20L solo microwave with even heating technology',
      barcode: '1234567890130',
      mrp: 6990.00,
      sellingPrice: 6490.00,
      costPrice: 4800.00,
      categoryId: subCategories[2].id,
      brandId: brands.find(b => b.name === 'LG')?.id,
      taxId: gst18?.id,
      weight: 11.5,
      dimensions: { length: 44.2, width: 35.9, height: 25.9 }
    },
    {
      sku: 'PHILIPS-MIXER-HL7756-750W',
      name: 'Philips Mixer Grinder HL7756 750W',
      description: '750W mixer grinder with 3 jars for Indian cooking',
      barcode: '1234567890131',
      mrp: 4995.00,
      sellingPrice: 4495.00,
      costPrice: 3200.00,
      categoryId: subCategories[2].id,
      brandId: brands.find(b => b.name === 'Philips')?.id,
      taxId: gst18?.id,
      weight: 4.2,
      dimensions: { length: 35.0, width: 23.0, height: 42.0 }
    },
    // Books
    {
      sku: 'BOOK-ATOMIC-HABITS-ENG',
      name: 'Atomic Habits by James Clear',
      description: 'Tiny Changes, Remarkable Results - Self-help bestseller',
      barcode: '9780735211292',
      mrp: 599.00,
      sellingPrice: 449.00,
      costPrice: 300.00,
      categoryId: categories[2].id,
      brandId: null,
      taxId: gst5?.id,
      weight: 0.350,
      dimensions: { length: 23.4, width: 15.6, height: 2.1 }
    },
    {
      sku: 'BOOK-SAPIENS-YUVAL-ENG',
      name: 'Sapiens by Yuval Noah Harari',
      description: 'A Brief History of Humankind - International bestseller',
      barcode: '9780062316097',
      mrp: 699.00,
      sellingPrice: 524.00,
      costPrice: 350.00,
      categoryId: categories[2].id,
      brandId: null,
      taxId: gst5?.id,
      weight: 0.430,
      dimensions: { length: 23.4, width: 15.6, height: 2.8 }
    }
  ]

  // Create items
  const createdItems = []
  for (const itemData of items) {
    const item = await prisma.item.upsert({
      where: { sku: itemData.sku },
      update: {},
      create: {
        ...itemData,
        isActive: true,
        isOnline: true,
        trackStock: true,
        allowBackorder: false,
        createdBy: adminUser.id
      }
    })
    createdItems.push(item)
  }

  // Create inventory for all items
  for (const item of createdItems) {
    const randomQty = Math.floor(Math.random() * 100) + 20 // 20-120 units
    // Check if inventory exists
    const existingInventory = await prisma.inventory.findFirst({
      where: {
        storeId: mainStore.id,
        itemId: item.id,
        batchNo: null
      }
    })
    
    if (!existingInventory) {
      await prisma.inventory.create({
        data: {
          storeId: mainStore.id,
          itemId: item.id,
          quantity: randomQty,
          reservedQty: 0,
          avgCost: Number(item.costPrice),
          lastCost: Number(item.costPrice)
        }
      })
    }
  }

  // Create additional customers
  const customers = [
    {
      code: 'CUST003',
      name: 'Rajesh Kumar',
      phone: '+91-98765-43213',
      email: 'rajesh.kumar@example.com',
      loyaltyPoints: 250,
      loyaltyTier: 'PLATINUM',
      gender: 'MALE',
      addresses: [{
        type: 'HOME',
        line1: '45 Gandhi Nagar',
        line2: 'Near Metro Station',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110001',
        country: 'India'
      }]
    },
    {
      code: 'CUST004',
      name: 'Priya Sharma',
      phone: '+91-98765-43214',
      email: 'priya.sharma@example.com',
      loyaltyPoints: 180,
      loyaltyTier: 'GOLD',
      gender: 'FEMALE',
      addresses: [{
        type: 'HOME',
        line1: '12 Park Street',
        line2: 'Sector 15',
        city: 'Gurgaon',
        state: 'Haryana',
        pincode: '122001',
        country: 'India'
      }]
    },
    {
      code: 'CUST005',
      name: 'Mohammed Ali',
      phone: '+91-98765-43215',
      email: 'mohammed.ali@example.com',
      loyaltyPoints: 75,
      loyaltyTier: 'SILVER',
      gender: 'MALE',
      addresses: [{
        type: 'HOME',
        line1: '89 MG Road',
        line2: 'Commercial Complex',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560001',
        country: 'India'
      }]
    },
    {
      code: 'CUST006',
      name: 'Sneha Patel',
      phone: '+91-98765-43216',
      email: 'sneha.patel@example.com',
      loyaltyPoints: 320,
      loyaltyTier: 'PLATINUM',
      gender: 'FEMALE',
      addresses: [{
        type: 'HOME',
        line1: '67 Ring Road',
        line2: 'Satellite Area',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380015',
        country: 'India'
      }]
    }
  ]

  const createdCustomers = []
  for (const customerData of customers) {
    const customer = await prisma.customer.upsert({
      where: { code: customerData.code },
      update: {},
      create: {
        ...customerData,
        isActive: true
      }
    })
    createdCustomers.push(customer)
  }

  // Create additional vendors
  const vendors = [
    {
      code: 'VEND003',
      name: 'Electronics Hub Pvt Ltd',
      phone: '+91-98765-43222',
      email: 'purchase@electronicshub.com',
      website: 'https://electronicshub.com',
      gstNo: '27AABCE1234H1Z8',
      panNo: 'AABCE1234H',
      paymentTerms: 45,
      creditLimit: 1000000.00,
      address: {
        line1: '234 Industrial Area',
        line2: 'Phase 2',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400070',
        country: 'India'
      },
      bankDetails: {
        accountName: 'Electronics Hub Pvt Ltd',
        accountNumber: '1234567890123456',
        bankName: 'HDFC Bank',
        ifscCode: 'HDFC0001234',
        branch: 'Andheri West'
      }
    },
    {
      code: 'VEND004',
      name: 'Fashion Forward Distributors',
      phone: '+91-98765-43223',
      email: 'orders@fashionforward.com',
      website: 'https://fashionforward.com',
      gstNo: '27AABCF1234I1Z9',
      panNo: 'AABCF1234I',
      paymentTerms: 30,
      creditLimit: 500000.00,
      address: {
        line1: '156 Garment District',
        line2: 'Market Road',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110005',
        country: 'India'
      },
      bankDetails: {
        accountName: 'Fashion Forward Distributors',
        accountNumber: '2345678901234567',
        bankName: 'ICICI Bank',
        ifscCode: 'ICIC0002345',
        branch: 'Karol Bagh'
      }
    }
  ]

  const createdVendors = []
  for (const vendorData of vendors) {
    const vendor = await prisma.vendor.upsert({
      where: { code: vendorData.code },
      update: {},
      create: {
        ...vendorData,
        isActive: true
      }
    })
    createdVendors.push(vendor)
  }

  // Create sample sales transactions
  const salesData = [
    {
      customerId: createdCustomers[0].id,
      items: [
        { itemSku: 'GALAXY-S24-ULTRA-256-TIT', quantity: 1 },
        { itemSku: 'SONY-WH1000XM5-BLACK', quantity: 1 }
      ]
    },
    {
      customerId: createdCustomers[1].id,
      items: [
        { itemSku: 'NIKE-AIR-MAX-90-WHITE-42', quantity: 2 },
        { itemSku: 'BOOK-ATOMIC-HABITS-ENG', quantity: 1 }
      ]
    },
    {
      customerId: createdCustomers[2].id,
      items: [
        { itemSku: 'LG-MICROWAVE-MS2043DB-20L', quantity: 1 },
        { itemSku: 'PHILIPS-MIXER-HL7756-750W', quantity: 1 }
      ]
    }
  ]

  // Get the highest existing sale number to avoid conflicts
  const lastSale = await prisma.sale.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { saleNumber: true }
  })
  
  let saleCounter = 1
  if (lastSale?.saleNumber) {
    const lastNumber = parseInt(lastSale.saleNumber.replace('SALE-', ''))
    saleCounter = lastNumber + 1
  }
  
  for (const saleData of salesData) {
    const saleNumber = `SALE-${String(saleCounter).padStart(6, '0')}`
    
    // Calculate totals
    let subtotal = 0
    const saleItems = []
    
    for (const itemData of saleData.items) {
      const item = createdItems.find(i => i.sku === itemData.itemSku)
      if (item) {
        const itemTotal = Number(item.sellingPrice) * itemData.quantity
        subtotal += itemTotal
        
        saleItems.push({
          itemId: item.id,
          quantity: itemData.quantity,
          unitPrice: Number(item.sellingPrice),
          discountPercent: 0,
          discountAmount: 0,
          taxAmount: itemTotal * 0.18, // 18% tax
          total: itemTotal
        })
      }
    }
    
    const taxTotal = subtotal * 0.18
    const total = subtotal + taxTotal
    
    // Create sale
    const sale = await prisma.sale.create({
      data: {
        saleNumber,
        channel: 'POS',
        storeId: mainStore.id,
        customerId: saleData.customerId,
        userId: adminUser.id,
        status: 'CONFIRMED',
        subtotal,
        taxTotal,
        discountTotal: 0,
        total,
        pointsEarned: Math.floor(total / 100), // 1 point per ₹100
        pointsRedeemed: 0,
        paymentStatus: 'PAID',
        saleDate: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) // Random date in last 7 days
      }
    })
    
    // Create sale items
    for (const itemData of saleItems) {
      await prisma.saleItem.create({
        data: {
          saleId: sale.id,
          ...itemData
        }
      })
      
      // Update inventory
      const existingInventory = await prisma.inventory.findFirst({
        where: {
          storeId: mainStore.id,
          itemId: itemData.itemId
        }
      })
      
      if (existingInventory) {
        await prisma.inventory.update({
          where: { id: existingInventory.id },
          data: {
            quantity: Number(existingInventory.quantity) - Number(itemData.quantity)
          }
        })
      }
      
      // Create stock movement
      await prisma.stockMovement.create({
        data: {
          type: 'OUT',
          itemId: itemData.itemId,
          toStoreId: mainStore.id,
          quantity: -itemData.quantity,
          unitCost: itemData.unitPrice,
          referenceType: 'SALE',
          referenceId: sale.id,
          reason: `Sale ${sale.saleNumber}`,
          createdBy: adminUser.id
        }
      })
    }
    
    // Update customer loyalty points
    await prisma.customer.update({
      where: { id: saleData.customerId },
      data: {
        loyaltyPoints: {
          increment: Math.floor(total / 100)
        }
      }
    })
    
    saleCounter++
  }

  console.log('✅ Dummy data loaded successfully!')
  console.log(`📦 Created ${createdItems.length} additional items`)
  console.log(`👥 Created ${createdCustomers.length} additional customers`)
  console.log(`🏭 Created ${createdVendors.length} additional vendors`)
  console.log(`💰 Created ${salesData.length} sample sales transactions`)
  console.log('🎯 System now has comprehensive test data!')
}

loadDummyData()
  .catch((e) => {
    console.error('❌ Dummy data loading failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })