# Purchase Invoice Entry - Quick Reference Guide

## 🎯 Main Features at a Glance

### Top Action Bar
```
┌─────────────────────────────────────────────────────────────────┐
│ Purchase Invoice Entry (Enhanced)                               │
│                                    [Show Breakup] [Save Invoice] │
└─────────────────────────────────────────────────────────────────┘
```

### Invoice Header Section
```
┌─────────────────────────────────────────────────────────────────┐
│ Invoice Details                                                 │
│ ┌────────────────┬────────────────┬────────────────┐           │
│ │ Vendor *       │ Def. Warehouse*│ Vendor Inv No* │           │
│ ├────────────────┼────────────────┼────────────────┤           │
│ │ My Invoice No  │ Invoice Date   │ Purchase Date  │           │
│ └────────────────┴────────────────┴────────────────┘           │
└─────────────────────────────────────────────────────────────────┘
```

### Discount & Tax Breakup (Toggleable)
```
┌──────────────────────────┐ ┌──────────────────────────┐
│ Discount Breakup 🟠      │ │ Tax Breakup 🔵           │
│ Discount 1: ₹1,234.00    │ │ GST @ 18%: ₹2,345.00     │
│ Discount 2: ₹567.00      │ │ GST @ 12%: ₹890.00       │
│ Total: ₹1,801.00         │ │ Total Tax: ₹3,235.00     │
└──────────────────────────┘ └──────────────────────────┘
```

### Bulk Discount Distribution
```
┌─────────────────────────────────────────────────────────────────┐
│ Bulk Discount Distribution                                      │
│ Apply to: 3 selected items (or "All items" if none selected)   │
│ Mode: ⦿ Same to all  ○ Proportional                           │
│ ┌──────────┬──────────┬──────────┬────────┐                   │
│ │ Level    │ Value    │ Type     │        │                    │
│ │[Disc 1 ▼]│[  10.00 ]│[%    ▼] │ [Apply]│                   │
│ └──────────┴──────────┴──────────┴────────┘                   │
└─────────────────────────────────────────────────────────────────┘
```

### Item Entry Section
```
┌─────────────────────────────────────────────────────────────────┐
│ Scan/Search Item: [_________________] [Add Row] [Columns] [Del] │
└─────────────────────────────────────────────────────────────────┘
```

### Items Table (Customizable Columns)
```
┌───┬────────┬───────────┬──────┬───────────┬───────┬─────┬──────┬──────┬────────┬────────┐
│☑ │Barcode │Item Name  │HSN   │Warehouse  │Brand  │MRP  │Rate  │Qty   │Disc1(%)│Tax%    │
├───┼────────┼───────────┼──────┼───────────┼───────┼─────┼──────┼──────┼────────┼────────┤
│☑ │1234567 │Product A  │12345 │[Main Sto▼]│[Appl▼]│1000 │900   │10    │10 [%▼] │18      │
│☐ │2345678 │Product B  │23456 │[Warehouse▼│[Sams▼]│2000 │1800  │5     │5  [₹▼] │12      │
└───┴────────┴───────────┴──────┴───────────┴───────┴─────┴──────┴──────┴────────┴────────┘
      ← Can be hidden/shown                ↑ Manual selection dropdowns
```

### Column Visibility Settings
```
┌──────────────────────────────┐
│ Show/Hide Columns            │
│ ☑ Select       ☑ Barcode     │
│ ☑ HSN          ☑ Warehouse   │
│ ☑ Brand        ☑ MRP         │
│ ☑ Discount 1   ☐ Discount 2  │
│ ☐ Discount 3   ☐ Discount 4  │
│ ☑ Disc Total   ☑ Tax %       │
│ ☑ Tax Amount                 │
└──────────────────────────────┘
```

### Totals Section
```
┌─────────────────────────────────┐
│ Subtotal:         ₹ 45,000.00   │
│ Total Discount:  -₹  4,500.00   │
│ Total Tax:        ₹  7,290.00   │
│ ─────────────────────────────── │
│ Grand Total:      ₹ 47,790.00   │
└─────────────────────────────────┘
```

## 🔧 Quick Actions

### Multi-Select Operations
1. **Select All**: Click checkbox in table header
2. **Select Individual**: Click checkbox in each row
3. **Visual Feedback**: Selected rows turn blue
4. **Bulk Delete**: "Delete Selected" button appears when items selected
5. **Targeted Discount**: Apply discounts only to selected items

### Column Management
1. Click **"Columns"** button
2. Check/uncheck desired columns
3. Changes apply immediately
4. Default: Essential columns visible, advanced hidden

### Discount Application
| Mode | Type | Behavior |
|------|------|----------|
| Same | % | Each item gets same % discount |
| Same | ₹ | Each item gets same ₹ discount |
| Proportional | % | Each item gets same % (same as Same) |
| Proportional | ₹ | Total ₹ distributed by item value ratio |

### Warehouse & Brand Assignment
- **Auto**: Items inherit default warehouse on add
- **Manual Change**: Use dropdown in each row
- **Per Item**: Each item can have different warehouse/brand
- **Required**: Warehouse must be set for each item

## 📊 Breakup Details

### Discount Breakup Shows:
- Individual discount level totals (Disc 1, 2, 3, 4)
- Cascading calculation (Disc 2 applies on amount after Disc 1)
- Total discount amount
- Red color coding for easy identification

### Tax Breakup Shows:
- Tax grouped by rate (e.g., 18%, 12%, 5%)
- Amount for each tax rate
- Total tax amount
- Blue color coding

## ⌨️ Keyboard Shortcuts
- **Enter** in search box: Add item
- **Tab**: Navigate between fields
- **Delete** on selected rows: Remove items (after confirmation)

## 💡 Pro Tips
1. Hide unused discount columns (2, 3, 4) for cleaner view
2. Use "Select All" + bulk delete to quickly clear invoice
3. Set default warehouse to save time on item entry
4. Use breakup view to verify discount calculations
5. Select specific items to apply targeted discounts
6. Keep "Discount Total" column visible to see per-item discounts

## ⚠️ Important Notes
- Discount 2, 3, 4 hidden by default (show via Columns if needed)
- Warehouse is required for each item
- Brand is optional but recommended
- Discounts apply in sequence: 1 → 2 → 3 → 4
- Tax calculated after all discounts applied
- Selection state preserved during operations

---

**Quick Start**: Select vendor → Set warehouse → Scan items → Apply discounts → Save!
