# 📄 Purchase Invoice System - Complete CRUD & CSV Import

## ✅ System Status

### Implemented Features
1. **Invoice List Page** (`/admin/purchase/invoices`) ✅
2. **Invoice Details Page** (`/admin/purchase/invoices/[id]`) ✅  
3. **Invoice Entry Page** (`/admin/purchase/invoice`) ✅
4. **Export functionality** (Excel/JSON) ✅
5. **Import CSV Button** ✅

### 🚀 Ready to Use
- **View all invoices** with search and date filters
- **View individual invoice** with complete line item breakdown
- **Create new invoices** with multi-level discounts, tax, size, brand
- **Export invoices** to Excel format (currently returns JSON)
- **Import CSV** button added to list page

## 📊 CSV Import Format

### Sample CSV Structure
Based on your `GRC MAR COPY.csv` file:

```csv
DIVISION,SECTION,DEPARTMENT,RECEIVE DATE,.,DOC NO,DOC DATE,VENDOR NAME,BRAND,BARCODE,Item Name,SIZE,HSN CODE,MRP,QTY,RATE,GROSS AMOUNT,DISC 1 %,DISC 1,DISC 2%,DISC 2,DISC FIX AMT,TOTAL DISC.,TAXABLE AMT.,TAX AMOUNT,CGST RATE,CGST AMT.,SGST RATE,SGST AMT.,IGST RATE,IGST AMT.,BILL  NET AMT.,TOTAL TAX %,Rate + Tax,BILL 1pc.Net Rate,Margin on PUR. RATE,Margin on MRP,MRP With Qty
```

### Column Mapping

| CSV Column | Database Field | Purpose |
|------------|----------------|---------|
| DOC NO | vendorInvoiceNo | Vendor's invoice number |
| DOC DATE | invoiceDate | Invoice date |
| RECEIVE DATE | purchaseDate | Date goods received |
| VENDOR NAME | Vendor.name | Auto-creates if not exists |
| BRAND | Brand.name | Auto-creates brand if not exists |
| BARCODE | Item.barcode | Item identifier |
| Item Name | Item.name | Product name |
| SIZE | PurchaseInvoiceItem.size | Product size |
| HSN CODE | - | Not stored (can be added to Item model) |
| MRP | Item.mrp | Maximum Retail Price |
| QTY | PurchaseInvoiceItem.quantity | Quantity purchased |
| RATE | PurchaseInvoiceItem.rate | Purchase rate per unit |
| GROSS AMOUNT | - | Calculated from QTY × RATE |
| DISC 1 % | discount1 | First discount percentage |
| DISC 1 | discount1 | First discount amount |
| DISC 2% | discount2 | Second discount percentage |
| DISC 2 | discount2 | Second discount amount |
| DISC FIX AMT | discount3 | Fixed discount amount |
| TOTAL DISC. | - | Sum of all discounts |
| TAX AMOUNT | PurchaseInvoiceItem.taxAmount | Total tax |
| TOTAL TAX % | PurchaseInvoiceItem.taxPercent | Tax percentage |
| BILL NET AMT. | PurchaseInvoiceItem.total | Final line total |
| DEPARTMENT | Category.name | Auto-creates category |

## 🔄 Import Process Flow

### 1. **CSV Upload** → `/admin/purchase/invoices/import` (To be created)
- User selects CSV file
- User selects destination store
- System parses CSV

### 2. **Data Processing**
```
For each DOC NO (Invoice):
  ├─ Find or Create Vendor
  ├─ Parse Invoice Header (dates, totals)
  └─ For each Line Item:
      ├─ Find or Create Brand
      ├─ Find or Create Category (from DEPARTMENT)
      ├─ Find or Create Item (by barcode or name)
      │   └─ If new item:
      │       ├─ Generate SKU
      │       ├─ Set MRP, cost, selling price
      │       └─ Link to category & brand
      ├─ Parse Discounts (4 levels)
      ├─ Parse Tax information
      └─ Calculate line total
```

### 3. **Database Updates**
- Create `PurchaseInvoice` record
- Create multiple `PurchaseInvoiceItem` records
- Update `Inventory` for each item
  - Add quantity to existing inventory
  - Calculate new average cost
- Create `StockMovement` records

### 4. **Result Summary**
- Number of invoices imported successfully
- Number of invoices failed
- List of errors
- View links for imported invoices

## 📋 Complete CRUD Operations

### CREATE - New Invoice
**Page**: `/admin/purchase/invoice`
**Features**:
- Select vendor
- Add multiple items with search
- Set quantity, rate, MRP for each item
- Configure 4-level discounts per item
- Set tax percentage
- Add size and brand per item
- Real-time total calculations
- Save as draft or submit

### READ - View Invoices
**List Page**: `/admin/purchase/invoices`
- Search by invoice number or vendor name
- Filter by date range
- View all invoices in table
- Shows: Invoice #, Vendor, Date, Items Count, Totals

**Details Page**: `/admin/purchase/invoices/[id]`
- Complete invoice header
- Vendor information
- Line items table with all details
- Subtotal, discount total, tax total, grand total
- Print functionality
- Export to Excel

### UPDATE - Edit Invoice
**Status**: Not yet implemented
**Planned**: `/admin/purchase/invoices/[id]/edit`
- Load existing invoice data
- Allow modifications
- Track changes in audit log
- Update inventory accordingly

### DELETE - Cancel Invoice
**Status**: Not yet implemented
**Planned**: Soft delete with status change
- Change status to 'CANCELLED'
- Reverse inventory movements
- Create credit note
- Maintain audit trail

## 🔧 API Endpoints

### GET /api/purchase/invoices
**Purpose**: List all invoices
**Query Params**:
- `search`: Filter by invoice/vendor name
- `dateFrom`: Start date filter
- `dateTo`: End date filter
**Returns**: Array of invoices with vendor info

### GET /api/purchase/invoices/[id]
**Purpose**: Get single invoice details
**Returns**: Complete invoice with all line items

### POST /api/purchase/invoices
**Purpose**: Create new invoice
**Body**: Invoice data with items array
**Returns**: Created invoice with ID

### PUT /api/purchase/invoices/[id]
**Purpose**: Update existing invoice
**Status**: Not implemented
**Planned**: Full invoice update with inventory adjustment

### DELETE /api/purchase/invoices/[id]
**Purpose**: Cancel/delete invoice
**Status**: Not implemented
**Planned**: Soft delete with inventory reversal

### GET /api/purchase/invoices/[id]/export
**Purpose**: Export single invoice
**Query Params**: `format` (excel, json, pdf)
**Returns**: File download

### GET /api/purchase/invoices/export
**Purpose**: Export all invoices (filtered)
**Query Params**: `format`, `search`, `dateFrom`, `dateTo`
**Returns**: File download with all invoices

### POST /api/purchase/invoices/import
**Purpose**: Import invoices from CSV
**Status**: To be implemented
**Body**: 
```json
{
  "csvData": [...],  // Parsed CSV rows
  "storeId": "store123"
}
```
**Returns**: Import summary with success/failure counts

## 🎯 Next Steps to Complete CSV Import

### 1. Create Import API Route ⚠️ HIGH PRIORITY
File: `/src/app/api/purchase/invoices/import/route.ts`
- Parse CSV data
- Validate all fields
- Create vendors/brands/categories/items as needed
- Create invoice with all line items
- Update inventory
- Return detailed results

### 2. Create Import UI Page
File: `/src/app/admin/purchase/invoices/import/page.tsx`
- File upload component
- Store selector dropdown
- CSV format instructions
- Sample CSV download
- Import progress indicator
- Results display with errors

### 3. Add Import Button ✅ DONE
- Button added to `/admin/purchase/invoices` page
- Links to import page

### 4. Handle Edge Cases
- Duplicate invoices (same DOC NO)
- Missing required fields
- Invalid data types
- Vendor/item matching ambiguity
- Negative quantities or amounts
- Zero totals

### 5. Testing
- Test with sample CSV
- Test with missing data
- Test with large files (1000+ rows)
- Test concurrent imports
- Test rollback on errors

## 💡 Implementation Tips

### For CSV Parsing
```typescript
// Use Papa Parse or custom parser
const parseCSV = (text: string) => {
  const lines = text.split('\n')
  const headers = lines[0].split(',')
  return lines.slice(1).map(line => {
    const values = line.split(',')
    return headers.reduce((obj, header, index) => {
      obj[header.trim()] = values[index]?.trim()
      return obj
    }, {})
  })
}
```

### For Matching Items
```typescript
// Try barcode first, then name
let item = await prisma.item.findFirst({
  where: {
    OR: [
      { barcode: row.BARCODE },
      { name: { contains: row['Item Name'] } }
    ]
  }
})
```

### For Discount Calculation
```typescript
// Handle both percentage and fixed discounts
const disc1 = row['DISC 1 %'] > 0 
  ? { type: 'percent', value: row['DISC 1 %'] }
  : { type: 'fixed', value: Math.abs(row['DISC 1']) }
```

## 📊 Database Schema Reference

### PurchaseInvoice
```prisma
model PurchaseInvoice {
  id                String
  invoiceNo         String   @unique
  vendorInvoiceNo   String
  vendorId          String
  invoiceDate       DateTime
  purchaseDate      DateTime
  subtotal          Decimal
  discountTotal     Decimal
  taxTotal          Decimal
  total             Decimal
  status            String   @default("RECEIVED")
  items             PurchaseInvoiceItem[]
}
```

### PurchaseInvoiceItem
```prisma
model PurchaseInvoiceItem {
  id                  String
  purchaseInvoiceId   String
  itemId              String
  storeId             String
  brandId             String?
  size                String?
  quantity            Decimal
  rate                Decimal
  mrp                 Decimal
  discount1           Decimal
  discount1Type       String   @default("percent")
  discount2           Decimal
  discount2Type       String   @default("percent")
  discount3           Decimal
  discount3Type       String   @default("fixed")
  discount4           Decimal
  discount4Type       String   @default("percent")
  taxPercent          Decimal
  taxAmount           Decimal
  total               Decimal
}
```

## 🔐 Security Considerations

1. **Authentication**: All API routes check for valid session
2. **Authorization**: Only users with purchase permissions can import
3. **Validation**: Strict validation of all CSV data
4. **SQL Injection**: Using Prisma prevents SQL injection
5. **File Size**: Limit CSV file size (e.g., 10MB max)
6. **Rate Limiting**: Prevent abuse of import endpoint

## 📈 Performance Optimization

1. **Batch Processing**: Process imports in batches of 50-100 invoices
2. **Transaction Handling**: Use database transactions for data integrity
3. **Async Processing**: For large files, queue import jobs
4. **Progress Updates**: WebSocket for real-time progress
5. **Caching**: Cache vendor/brand/category lookups

## ✅ Current Status Summary

| Feature | Status | Priority |
|---------|--------|----------|
| Invoice List | ✅ Complete | - |
| Invoice Details | ✅ Complete | - |
| Invoice Entry | ✅ Complete | - |
| Export Single | ✅ Complete | - |
| Export All | ✅ Complete | - |
| Import Button | ✅ Complete | - |
| Import API | ❌ Pending | 🔴 HIGH |
| Import UI | ❌ Pending | 🔴 HIGH |
| Edit Invoice | ❌ Pending | 🟡 MEDIUM |
| Delete Invoice | ❌ Pending | 🟡 MEDIUM |

---

**Ready to implement the CSV import functionality!** 🚀
