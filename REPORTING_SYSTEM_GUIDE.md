# 📊 Advanced Reporting System - User Guide

## 🚀 SYSTEM OVERVIEW

Your ERP now includes a **comprehensive reporting and analytics system** that can generate any type of report with dynamic formulas, parameters, filtering, and real-time dashboard capabilities.

## ✨ KEY FEATURES

### 🧮 Formula Engine
- **Mathematical Operations**: `+`, `-`, `*`, `/`, `%`, `^`
- **Comparisons**: `==`, `!=`, `>`, `<`, `>=`, `<=`
- **Logic**: `AND`, `OR`, `IF(condition, true_value, false_value)`
- **Aggregations**: `SUM()`, `AVG()`, `COUNT()`, `MIN()`, `MAX()`, `MEDIAN()`, `STDDEV()`, `VARIANCE()`
- **Utilities**: `ROUND()`, `FLOOR()`, `CEIL()`, `ABS()`, `PERCENTAGE()`, `GROWTH()`
- **Text**: `CONCAT()`, `UPPER()`, `LOWER()`
- **Dates**: `TODAY()`, `DATE()`, `MONTH()`, `YEAR()`, `DAY()`, `WEEK()`, `QUARTER()`

### 📊 Data Sources
1. **Sales**: Complete sales data with customers, items, stores
2. **Items**: Product catalog with pricing, categories, inventory
3. **Inventory**: Stock levels, values, locations per store
4. **Customers**: Customer profiles with purchase history
5. **Purchase Orders**: Vendor orders and receiving data
6. **Custom SQL**: Write your own queries for advanced needs

### 🔧 Report Builder Features
- **Visual Column Builder**: Drag-and-drop interface
- **Dynamic Filters**: 8 operators (equals, contains, between, etc.)
- **Chart Types**: Table, Bar, Line, Pie, Area, Metric cards
- **Live Preview**: See first 10 rows instantly
- **Formula Columns**: Calculated fields using formulas
- **Export Options**: Save reports for reuse

## 📖 HOW TO USE

### 1. Creating Your First Report

1. **Navigate to Dashboard**
   ```
   /admin/dashboard → Reports Tab → Create Report
   ```

2. **Basic Information**
   - **Report Name**: "Monthly Sales Summary"
   - **Description**: "Sales performance by month"
   - **Data Source**: Select "Sales"

3. **Add Columns**
   ```
   Column 1: saleNumber → Sale Number (Text)
   Column 2: total → Amount (Currency) 
   Column 3: =total * 0.1 → Commission (Currency) [FORMULA]
   Column 4: customerName → Customer (Text)
   Column 5: saleDate → Date (Date)
   ```

4. **Add Filters**
   ```
   Filter 1: saleDate → between → [2024-01-01, 2024-01-31]
   Filter 2: status → equals → CONFIRMED
   Filter 3: total → greaterThan → 1000
   ```

5. **Preview & Save**
   - Click "Preview" to see results
   - Click "Save Report" to store

### 2. Formula Examples

#### Simple Calculations
```javascript
// Commission calculation
=total * 0.05

// Profit margin
=(sellingPrice - costPrice) / sellingPrice * 100

// Tax amount
=subtotal * 0.18
```

#### Conditional Logic
```javascript
// Status indicator
=IF(total > 5000, "High Value", "Standard")

// Customer tier
=IF(loyaltyPoints > 1000, "Premium", IF(loyaltyPoints > 500, "Gold", "Silver"))

// Performance rating
=IF(total >= target, "Met", "Below")
```

#### Date Functions
```javascript
// Current month sales
=IF(MONTH(saleDate) == MONTH(TODAY()), total, 0)

// Days since sale
=TODAY() - saleDate

// Quarter indicator
="Q" + QUARTER(saleDate)
```

#### Text Operations
```javascript
// Full name
=CONCAT(firstName, " ", lastName)

// Product code
=CONCAT(UPPER(category), "-", sku)

// Status text
=UPPER(status)
```

#### Advanced Aggregations
```javascript
// Average order value per customer
=SUM(total) / COUNT(customerId)

// Profit percentage
=PERCENTAGE(SUM(total - costPrice), SUM(total))

// Growth rate
=GROWTH(thisMonthSales, lastMonthSales)
```

### 3. Dashboard Usage

#### Real-time Metrics
- **Today's Sales**: Current day performance
- **Orders Count**: Number of transactions
- **Inventory Status**: Stock levels and alerts
- **Customer Activity**: Active customers count

#### Interactive Charts
- **Sales Trend**: 7-day performance graph
- **Top Items**: Best-selling products
- **Category Distribution**: Sales by category
- **Recent Orders**: Latest transactions

#### Custom Widgets
```javascript
// Add custom metrics to dashboard
{
  "name": "Average Order Value",
  "formula": "=todaysSales.total / todaysSales.orders",
  "format": "currency",
  "refreshInterval": 300000 // 5 minutes
}
```

## 🎯 ADVANCED USE CASES

### 1. Sales Performance Report
```javascript
Data Source: Sales
Columns:
- storeName → Store
- DATE(saleDate) → Date
- COUNT(*) → Orders (Aggregation: count)
- SUM(total) → Revenue (Aggregation: sum)
- =SUM(total) / COUNT(*) → Avg Order Value
- =IF(SUM(total) > 50000, "Excellent", "Good") → Performance

Filters:
- saleDate → between → [startDate, endDate]
- status → equals → CONFIRMED

Group By: storeName, DATE(saleDate)
```

### 2. Inventory Valuation Report
```javascript
Data Source: Inventory
Columns:
- itemName → Product
- categoryName → Category
- quantity → Stock
- avgCost → Unit Cost (Currency)
- =quantity * avgCost → Total Value (Currency)
- =IF(quantity < 10, "Low Stock", "OK") → Status

Filters:
- quantity → greaterThan → 0
- isActive → equals → true

Order By: Total Value (desc)
```

### 3. Customer Analysis Report
```javascript
Data Source: Customers
Columns:
- name → Customer
- totalPurchases → Lifetime Value (Currency)
- purchaseCount → Orders
- =totalPurchases / purchaseCount → Avg Order
- loyaltyTier → Tier
- =IF(lastPurchaseDate > DATE("2024-01-01"), "Active", "Inactive") → Status

Filters:
- totalPurchases → greaterThan → 5000
- isActive → equals → true

Order By: Lifetime Value (desc)
```

## 🔧 API USAGE

### Create Report via API
```javascript
POST /api/reports
{
  "name": "Custom Report",
  "description": "API-generated report",
  "dataSource": "sales",
  "columns": [
    {
      "field": "saleNumber",
      "label": "Sale #",
      "format": "text"
    },
    {
      "field": "=total * 1.18",
      "label": "Total + Tax",
      "format": "currency"
    }
  ],
  "filters": [
    {
      "field": "status",
      "operator": "equals", 
      "value": "CONFIRMED"
    }
  ],
  "limit": 100
}
```

### Execute Report
```javascript
POST /api/reports/{reportId}
{
  "parameters": {
    "startDate": "2024-01-01",
    "endDate": "2024-01-31",
    "storeId": "store-123"
  }
}
```

### Preview Report
```javascript
POST /api/reports/preview
{
  "dataSource": "sales",
  "columns": [...],
  "filters": [...],
  "limit": 50
}
```

## 🎨 CUSTOMIZATION

### Adding New Data Sources
```typescript
// In report-engine.ts
private async fetchCustomData(): Promise<Record<string, unknown>[]> {
  const data = await prisma.yourModel.findMany({
    include: { /* your relations */ }
  });
  
  return data.map(item => ({
    // Map your fields
    id: item.id,
    customField: item.value,
    calculatedField: item.value1 + item.value2
  }));
}
```

### Custom Formula Functions
```typescript
// In formula-engine.ts
case 'CUSTOM_FUNCTION':
  const [param1, param2] = args.map(arg => this.evaluate(arg, data));
  return customLogic(param1, param2);
```

## 🚀 DEPLOYMENT

### Environment Variables
```bash
# Required for reporting
DATABASE_URL="postgresql://..."
NEXTAUTH_SECRET="your-secret"
REDIS_URL="redis://localhost:6379" # For caching (optional)
```

### Database Migration
```bash
npx prisma db push  # Apply schema changes
npm run db:seed     # Seed initial data
```

### Production Setup
```bash
npm run build       # Build application
npm start          # Start production server
```

## 📈 PERFORMANCE TIPS

1. **Optimize Filters**: Use indexed fields for filters
2. **Limit Results**: Use appropriate limits for large datasets
3. **Cache Reports**: Store frequently accessed reports
4. **Background Processing**: Use queues for large reports
5. **Database Indexes**: Index commonly filtered/sorted fields

## 🔒 SECURITY

- **Role-based Access**: Reports respect user permissions
- **Data Isolation**: Users see only their store's data
- **Audit Logging**: All report executions are logged
- **Input Validation**: Formulas and filters are validated
- **SQL Injection Protection**: Parameterized queries only

## 🎉 SUCCESS!

Your reporting system now supports:
- ✅ **Any Type of Report**: Sales, inventory, customers, custom
- ✅ **Dynamic Formulas**: Mathematical, logical, text operations
- ✅ **Parameter-based Filtering**: Flexible data selection
- ✅ **Real-time Dashboard**: Live metrics and charts
- ✅ **Performance Optimized**: Fast execution and caching
- ✅ **Secure & Scalable**: Enterprise-ready architecture

Start creating powerful reports and gain insights into your business performance!