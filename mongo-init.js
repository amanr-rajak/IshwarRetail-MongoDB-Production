// MongoDB initialization script for production
db = db.getSiblingDB('ishwar_retail');

// Create application user with appropriate permissions
db.createUser({
  user: 'app_user',
  pwd: 'AppUserSecurePassword123',
  roles: [
    {
      role: 'readWrite',
      db: 'ishwar_retail'
    }
  ]
});

// Create optimized indexes for better performance
print('Creating indexes for better performance...');

// Items collection indexes
db.items.createIndex({ "name": "text", "description": "text", "brandName": "text" });
db.items.createIndex({ "barcode": 1 }, { unique: true, sparse: true });
db.items.createIndex({ "isActive": 1 });
db.items.createIndex({ "isOnline": 1 });
db.items.createIndex({ "categoryId": 1 });
db.items.createIndex({ "brandId": 1 });
db.items.createIndex({ "sellingPrice": 1 });

// Categories collection indexes
db.categories.createIndex({ "slug": 1 }, { unique: true });
db.categories.createIndex({ "parentId": 1 });
db.categories.createIndex({ "isActive": 1 });
db.categories.createIndex({ "sortOrder": 1 });

// Brands collection indexes
db.brands.createIndex({ "name": 1 }, { unique: true });
db.brands.createIndex({ "isActive": 1 });

// Customers collection indexes
db.customers.createIndex({ "code": 1 }, { unique: true });
db.customers.createIndex({ "phone": 1 });
db.customers.createIndex({ "email": 1 });
db.customers.createIndex({ "isActive": 1 });
db.customers.createIndex({ "loyaltyTier": 1 });

// Vendors collection indexes
db.vendors.createIndex({ "code": 1 }, { unique: true });
db.vendors.createIndex({ "name": 1 });
db.vendors.createIndex({ "isActive": 1 });

// Users collection indexes
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "status": 1 });
db.users.createIndex({ "roleId": 1 });
db.users.createIndex({ "storeId": 1 });

// Stores collection indexes
db.stores.createIndex({ "code": 1 }, { unique: true });
db.stores.createIndex({ "type": 1 });
db.stores.createIndex({ "status": 1 });
db.stores.createIndex({ "parentStoreId": 1 });

// Inventory collection indexes (critical for performance)
db.inventory.createIndex({ "storeId": 1, "itemId": 1 }, { unique: true });
db.inventory.createIndex({ "itemId": 1 });
db.inventory.createIndex({ "storeId": 1 });
db.inventory.createIndex({ "quantity": 1 });

// Sales collection indexes
db.sales.createIndex({ "saleNumber": 1 }, { unique: true });
db.sales.createIndex({ "storeId": 1 });
db.sales.createIndex({ "customerId": 1 });
db.sales.createIndex({ "saleDate": -1 });
db.sales.createIndex({ "status": 1 });
db.sales.createIndex({ "channel": 1 });

// Sale items collection indexes
db.saleItems.createIndex({ "saleId": 1 });
db.saleItems.createIndex({ "itemId": 1 });

// Stock movements collection indexes
db.stockMovements.createIndex({ "itemId": 1 });
db.stockMovements.createIndex({ "fromStoreId": 1 });
db.stockMovements.createIndex({ "toStoreId": 1 });
db.stockMovements.createIndex({ "createdAt": -1 });
db.stockMovements.createIndex({ "type": 1 });

// Purchase orders collection indexes
db.purchaseOrders.createIndex({ "poNumber": 1 }, { unique: true });
db.purchaseOrders.createIndex({ "vendorId": 1 });
db.purchaseOrders.createIndex({ "storeId": 1 });
db.purchaseOrders.createIndex({ "status": 1 });
db.purchaseOrders.createIndex({ "orderDate": -1 });

// Payments collection indexes
db.payments.createIndex({ "saleId": 1 });
db.payments.createIndex({ "method": 1 });
db.payments.createIndex({ "status": 1 });
db.payments.createIndex({ "processedAt": -1 });

// POS terminals collection indexes
db.posTerminals.createIndex({ "code": 1 }, { unique: true });
db.posTerminals.createIndex({ "storeId": 1 });
db.posTerminals.createIndex({ "status": 1 });

// POS shifts collection indexes
db.posShifts.createIndex({ "terminalId": 1 });
db.posShifts.createIndex({ "userId": 1 });
db.posShifts.createIndex({ "status": 1 });
db.posShifts.createIndex({ "openTime": -1 });

// Audit logs collection indexes
db.auditLogs.createIndex({ "userId": 1 });
db.auditLogs.createIndex({ "module": 1 });
db.auditLogs.createIndex({ "action": 1 });
db.auditLogs.createIndex({ "createdAt": -1 });

print('All indexes created successfully!');

// Create sample data for testing
print('Creating sample data...');

// Insert sample categories
db.categories.insertMany([
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'Electronic items and gadgets',
    isActive: true,
    sortOrder: 1,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: 'Cosmetics',
    slug: 'cosmetics',
    description: 'Beauty and cosmetic products',
    isActive: true,
    sortOrder: 2,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

// Insert sample brands
db.brands.insertMany([
  {
    name: 'Apple',
    description: 'Apple Inc. products',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: 'Samsung',
    description: 'Samsung Electronics',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

// Insert sample taxes
db.taxes.insertMany([
  {
    name: 'GST 18%',
    rate: 18.00,
    type: 'GST',
    description: 'Goods and Services Tax 18%',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: 'GST 12%',
    rate: 12.00,
    type: 'GST',
    description: 'Goods and Services Tax 12%',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

print('Sample data created successfully!');