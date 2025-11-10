import { PrismaClient } from '@prisma/client'
import { MongoClient, ObjectId } from 'mongodb'
import { CacheManager } from '../src/lib/mongodb'

const prisma = new PrismaClient()

// MongoDB Configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ishwar_retail'

interface MigrationStats {
  collection: string
  total: number
  migrated: number
  errors: number
  startTime: number
  endTime?: number
}

class FastDataMigrator {
  private mongoClient: MongoClient | null = null
  private db: any = null
  private stats: MigrationStats[] = []

  async connect() {
    console.log('🔌 Connecting to MongoDB...')
    this.mongoClient = new MongoClient(MONGODB_URI)
    await this.mongoClient.connect()
    this.db = this.mongoClient.db('ishwar_retail')
    console.log('✅ MongoDB connected successfully')
  }

  async disconnect() {
    if (this.mongoClient) {
      await this.mongoClient.close()
      console.log('✅ MongoDB disconnected')
    }
    await prisma.$disconnect()
  }

  private startMigration(collection: string, total: number): MigrationStats {
    const stat: MigrationStats = {
      collection,
      total,
      migrated: 0,
      errors: 0,
      startTime: Date.now()
    }
    this.stats.push(stat)
    return stat
  }

  private finishMigration(stat: MigrationStats) {
    stat.endTime = Date.now()
    const duration = (stat.endTime - stat.startTime) / 1000
    console.log(`✅ ${stat.collection}: ${stat.migrated}/${stat.total} migrated in ${duration.toFixed(2)}s`)
  }

  async migrateStores() {
    console.log('\n📦 Migrating stores...')
    const stores = await prisma.store.findMany()
    const stat = this.startMigration('stores', stores.length)

    try {
      const mongoStores = stores.map(store => ({
        _id: new ObjectId(),
        code: store.code,
        name: store.name,
        type: store.type,
        address: store.address || {},
        gstNo: store.gstNo,
        phone: store.phone,
        email: store.email,
        parentStoreId: store.parentStoreId ? new ObjectId(store.parentStoreId) : null,
        status: store.status,
        createdAt: store.createdAt,
        updatedAt: store.updatedAt
      }))

      if (mongoStores.length > 0) {
        await this.db.collection('stores').insertMany(mongoStores)
        stat.migrated = mongoStores.length
      }

      this.finishMigration(stat)
      return mongoStores
    } catch (error) {
      console.error('❌ Store migration failed:', error)
      stat.errors++
      throw error
    }
  }

  async migrateBrands() {
    console.log('\n🏷️ Migrating brands...')
    const brands = await prisma.brand.findMany()
    const stat = this.startMigration('brands', brands.length)

    try {
      const mongoBrands = brands.map(brand => ({
        _id: new ObjectId(),
        originalId: brand.id,
        name: brand.name,
        description: brand.description,
        logo: brand.logo,
        website: brand.website,
        isActive: brand.isActive,
        createdAt: brand.createdAt,
        updatedAt: brand.updatedAt
      }))

      if (mongoBrands.length > 0) {
        await this.db.collection('brands').insertMany(mongoBrands)
        stat.migrated = mongoBrands.length
      }

      this.finishMigration(stat)
      return mongoBrands
    } catch (error) {
      console.error('❌ Brand migration failed:', error)
      stat.errors++
      throw error
    }
  }

  async migrateCategories() {
    console.log('\n📁 Migrating categories...')
    const categories = await prisma.category.findMany()
    const stat = this.startMigration('categories', categories.length)

    try {
      const mongoCategories = categories.map(category => ({
        _id: new ObjectId(),
        originalId: category.id,
        name: category.name,
        description: category.description,
        slug: category.slug,
        parentId: category.parentId ? new ObjectId(category.parentId) : null,
        image: category.image,
        sortOrder: category.sortOrder,
        isActive: category.isActive,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt
      }))

      if (mongoCategories.length > 0) {
        await this.db.collection('categories').insertMany(mongoCategories)
        stat.migrated = mongoCategories.length
      }

      this.finishMigration(stat)
      return mongoCategories
    } catch (error) {
      console.error('❌ Category migration failed:', error)
      stat.errors++
      throw error
    }
  }

  async migrateTaxes() {
    console.log('\n💰 Migrating taxes...')
    const taxes = await prisma.tax.findMany()
    const stat = this.startMigration('taxes', taxes.length)

    try {
      const mongoTaxes = taxes.map(tax => ({
        _id: new ObjectId(),
        originalId: tax.id,
        name: tax.name,
        rate: parseFloat(tax.rate.toString()),
        type: tax.type,
        description: tax.description,
        isActive: tax.isActive,
        createdAt: tax.createdAt,
        updatedAt: tax.updatedAt
      }))

      if (mongoTaxes.length > 0) {
        await this.db.collection('taxes').insertMany(mongoTaxes)
        stat.migrated = mongoTaxes.length
      }

      this.finishMigration(stat)
      return mongoTaxes
    } catch (error) {
      console.error('❌ Tax migration failed:', error)
      stat.errors++
      throw error
    }
  }

  async migrateItems(brands: any[], categories: any[], taxes: any[]) {
    console.log('\n📱 Migrating items...')
    
    // Create lookup maps for faster reference
    const brandMap = new Map(brands.map(b => [b.originalId, b._id]))
    const categoryMap = new Map(categories.map(c => [c.originalId, c._id]))
    const taxMap = new Map(taxes.map(t => [t.originalId, t._id]))

    const batchSize = 1000
    const totalItems = await prisma.item.count()
    const stat = this.startMigration('items', totalItems)

    try {
      let offset = 0
      while (offset < totalItems) {
        console.log(`   Processing items ${offset + 1} to ${Math.min(offset + batchSize, totalItems)}`)
        
        const items = await prisma.item.findMany({
          skip: offset,
          take: batchSize,
          include: {
            brand: true,
            category: true,
            tax: true
          }
        })

        const mongoItems = items.map(item => ({
          _id: new ObjectId(),
          originalId: item.id,
          name: item.name,
          description: item.description,
          categoryId: item.categoryId ? categoryMap.get(item.categoryId) : null,
          categoryName: item.category?.name || null,
          brandId: item.brandId ? brandMap.get(item.brandId) : null,
          brandName: item.brand?.name || null,
          mrp: parseFloat(item.mrp.toString()),
          sellingPrice: parseFloat(item.sellingPrice.toString()),
          costPrice: parseFloat(item.costPrice.toString()),
          taxId: item.taxId ? taxMap.get(item.taxId) : null,
          taxRate: item.tax ? parseFloat(item.tax.rate.toString()) : null,
          barcode: item.barcode,
          images: item.images || [],
          isActive: item.isActive,
          isOnline: item.isOnline,
          trackStock: item.trackStock,
          allowBackorder: item.allowBackorder,
          weight: item.weight ? parseFloat(item.weight.toString()) : null,
          dimensions: item.dimensions || {},
          // Extract HSN code if present in description
          hsnCode: this.extractHSNCode(item.description || ''),
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          createdBy: item.createdBy,
          updatedBy: item.updatedBy
        }))

        if (mongoItems.length > 0) {
          await this.db.collection('items').insertMany(mongoItems)
          stat.migrated += mongoItems.length
        }

        offset += batchSize
        
        // Show progress
        const progress = ((stat.migrated / totalItems) * 100).toFixed(1)
        console.log(`   Progress: ${stat.migrated}/${totalItems} (${progress}%)`)
      }

      this.finishMigration(stat)
    } catch (error) {
      console.error('❌ Item migration failed:', error)
      stat.errors++
      throw error
    }
  }

  async migrateCustomers() {
    console.log('\n👥 Migrating customers...')
    const customers = await prisma.customer.findMany()
    const stat = this.startMigration('customers', customers.length)

    try {
      const mongoCustomers = customers.map(customer => ({
        _id: new ObjectId(),
        originalId: customer.id,
        code: customer.code,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        loyaltyPoints: customer.loyaltyPoints,
        loyaltyTier: customer.loyaltyTier,
        dateOfBirth: customer.dateOfBirth,
        anniversary: customer.anniversary,
        gender: customer.gender,
        addresses: customer.addresses || [],
        gstNo: customer.gstNo,
        creditLimit: customer.creditLimit ? parseFloat(customer.creditLimit.toString()) : null,
        creditTerms: customer.creditTerms,
        isActive: customer.isActive,
        createdAt: customer.createdAt,
        updatedAt: customer.updatedAt
      }))

      if (mongoCustomers.length > 0) {
        await this.db.collection('customers').insertMany(mongoCustomers)
        stat.migrated = mongoCustomers.length
      }

      this.finishMigration(stat)
    } catch (error) {
      console.error('❌ Customer migration failed:', error)
      stat.errors++
      throw error
    }
  }

  async migrateVendors() {
    console.log('\n🏭 Migrating vendors...')
    const vendors = await prisma.vendor.findMany()
    const stat = this.startMigration('vendors', vendors.length)

    try {
      const mongoVendors = vendors.map(vendor => ({
        _id: new ObjectId(),
        originalId: vendor.id,
        code: vendor.code,
        name: vendor.name,
        phone: vendor.phone,
        email: vendor.email,
        website: vendor.website,
        gstNo: vendor.gstNo,
        panNo: vendor.panNo,
        address: vendor.address || {},
        paymentTerms: vendor.paymentTerms,
        creditLimit: vendor.creditLimit ? parseFloat(vendor.creditLimit.toString()) : null,
        bankDetails: vendor.bankDetails || {},
        isActive: vendor.isActive,
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt
      }))

      if (mongoVendors.length > 0) {
        await this.db.collection('vendors').insertMany(mongoVendors)
        stat.migrated = mongoVendors.length
      }

      this.finishMigration(stat)
    } catch (error) {
      console.error('❌ Vendor migration failed:', error)
      stat.errors++
      throw error
    }
  }

  private extractHSNCode(description: string): string | null {
    const hsnMatch = description.match(/HSN:\s*(\d{4,8})/i)
    return hsnMatch ? hsnMatch[1] : null
  }

  async createIndexes() {
    console.log('\n🔍 Creating MongoDB indexes for performance...')
    
    const indexCreationPromises = [
      // Items indexes
      this.db.collection('items').createIndex({ "name": "text", "description": "text", "brandName": "text" }),
      this.db.collection('items').createIndex({ "barcode": 1 }, { sparse: true }),
      this.db.collection('items').createIndex({ "isActive": 1 }),
      this.db.collection('items').createIndex({ "categoryId": 1 }),
      this.db.collection('items').createIndex({ "brandId": 1 }),
      this.db.collection('items').createIndex({ "sellingPrice": 1 }),
      
      // Categories indexes
      this.db.collection('categories').createIndex({ "slug": 1 }, { unique: true }),
      this.db.collection('categories').createIndex({ "parentId": 1 }),
      this.db.collection('categories').createIndex({ "isActive": 1 }),
      
      // Brands indexes
      this.db.collection('brands').createIndex({ "name": 1 }),
      this.db.collection('brands').createIndex({ "isActive": 1 }),
      
      // Customers indexes
      this.db.collection('customers').createIndex({ "code": 1 }, { unique: true }),
      this.db.collection('customers').createIndex({ "phone": 1 }),
      this.db.collection('customers').createIndex({ "email": 1 }),
      
      // Vendors indexes
      this.db.collection('vendors').createIndex({ "code": 1 }, { unique: true }),
      this.db.collection('vendors').createIndex({ "name": 1 }),
      
      // Stores indexes
      this.db.collection('stores').createIndex({ "code": 1 }, { unique: true }),
    ]

    await Promise.all(indexCreationPromises)
    console.log('✅ All indexes created successfully')
  }

  printStats() {
    console.log('\n📊 Migration Statistics:')
    console.log('=' .repeat(50))
    
    let totalMigrated = 0
    let totalErrors = 0
    let totalTime = 0

    this.stats.forEach(stat => {
      const duration = stat.endTime ? (stat.endTime - stat.startTime) / 1000 : 0
      const successRate = ((stat.migrated / stat.total) * 100).toFixed(1)
      
      console.log(`${stat.collection.padEnd(15)} | ${stat.migrated.toString().padEnd(8)} | ${stat.total.toString().padEnd(8)} | ${successRate.padEnd(6)}% | ${duration.toFixed(2).padEnd(8)}s`)
      
      totalMigrated += stat.migrated
      totalErrors += stat.errors
      totalTime += duration
    })
    
    console.log('=' .repeat(50))
    console.log(`Total Migrated: ${totalMigrated}`)
    console.log(`Total Errors: ${totalErrors}`)
    console.log(`Total Time: ${totalTime.toFixed(2)}s`)
    console.log('=' .repeat(50))
  }
}

async function main() {
  const migrator = new FastDataMigrator()
  
  try {
    console.log('🚀 Starting fast SQLite to MongoDB migration...')
    
    await migrator.connect()
    
    // Migrate master data first (order is important for relationships)
    const stores = await migrator.migrateStores()
    const brands = await migrator.migrateBrands()
    const categories = await migrator.migrateCategories()
    const taxes = await migrator.migrateTaxes()
    
    // Migrate items with relationships
    await migrator.migrateItems(brands, categories, taxes)
    
    // Migrate customers and vendors
    await migrator.migrateCustomers()
    await migrator.migrateVendors()
    
    // Create performance indexes
    await migrator.createIndexes()
    
    // Clear any existing cache
    await CacheManager.invalidatePattern('*')
    
    migrator.printStats()
    console.log('\n🎉 Migration completed successfully!')
    console.log('\n📝 Next steps:')
    console.log('   1. Update your .env to use MONGODB_URI')
    console.log('   2. Start your application with MongoDB')
    console.log('   3. Test the new MongoDB APIs at /api/production/*')
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  } finally {
    await migrator.disconnect()
  }
}

if (require.main === module) {
  main()
}