/**
 * POS Receipt Generator
 * Handles receipt generation, formatting, and template management
 */

export interface ReceiptItem {
  id: string
  name: string
  sku: string
  quantity: number
  unitPrice: number
  discountAmount: number
  taxAmount: number
  total: number
}

export interface ReceiptPayment {
  method: 'CASH' | 'CARD' | 'UPI' | 'WALLET' | 'LOYALTY_POINTS'
  amount: number
  cardLast4?: string
  cardType?: string
  transactionId?: string
}

export interface ReceiptData {
  // Sale Information
  saleNumber: string
  saleDate: Date
  terminalId: string
  
  // Store Information
  storeName: string
  storeAddress: string
  storePhone: string
  storeEmail: string
  gstNo?: string
  
  // Customer Information
  customer?: {
    name: string
    phone?: string
    email?: string
    loyaltyPoints?: number
  }
  
  // Cashier Information
  cashierName: string
  
  // Items
  items: ReceiptItem[]
  
  // Totals
  subtotal: number
  discountTotal: number
  taxTotal: number
  total: number
  
  // Payments
  payments: ReceiptPayment[]
  cashTendered?: number
  changeGiven?: number
  
  // Loyalty
  pointsEarned?: number
  pointsRedeemed?: number
  
  // Footer
  footerMessage?: string
}

export interface ReceiptTemplate {
  id: string
  name: string
  type: 'THERMAL' | 'A4' | 'EMAIL'
  width: number // characters for thermal, pixels for A4
  format: 'text' | 'html'
  template: string
  isDefault: boolean
  createdAt: Date
}

export class ReceiptGenerator {
  private templates: Map<string, ReceiptTemplate> = new Map()
  
  constructor() {
    this.loadDefaultTemplates()
  }
  
  /**
   * Generate receipt using specified template
   */
  generateReceipt(
    data: ReceiptData, 
    templateId?: string,
    type: 'THERMAL' | 'A4' | 'EMAIL' = 'THERMAL'
  ): string {
    const template = this.getTemplate(templateId, type)
    
    if (template.format === 'html') {
      return this.generateHTMLReceipt(data, template)
    } else {
      return this.generateTextReceipt(data, template)
    }
  }
  
  /**
   * Generate thermal printer receipt (text format)
   */
  private generateTextReceipt(data: ReceiptData, template: ReceiptTemplate): string {
    const width = template.width || 40
    const line = '='.repeat(width)
    const dashes = '-'.repeat(width)
    
    let receipt = ''
    
    // Header
    receipt += this.centerText(data.storeName.toUpperCase(), width) + '\n'
    receipt += this.centerText(data.storeAddress, width) + '\n'
    if (data.storePhone) receipt += this.centerText(`Tel: ${data.storePhone}`, width) + '\n'
    if (data.gstNo) receipt += this.centerText(`GST: ${data.gstNo}`, width) + '\n'
    receipt += line + '\n'
    
    // Sale Info
    receipt += `Sale #: ${data.saleNumber}\n`
    receipt += `Date: ${this.formatDate(data.saleDate)}\n`
    receipt += `Time: ${this.formatTime(data.saleDate)}\n`
    receipt += `Terminal: ${data.terminalId}\n`
    receipt += `Cashier: ${data.cashierName}\n`
    
    // Customer Info
    if (data.customer) {
      receipt += dashes + '\n'
      receipt += `Customer: ${data.customer.name}\n`
      if (data.customer.phone) receipt += `Phone: ${data.customer.phone}\n`
      if (data.customer.loyaltyPoints !== undefined) {
        receipt += `Loyalty Points: ${data.customer.loyaltyPoints}\n`
      }
    }
    
    receipt += line + '\n'
    
    // Items Header
    receipt += this.padText('ITEM', 'QTY', 'RATE', 'TOTAL', width) + '\n'
    receipt += dashes + '\n'
    
    // Items
    for (const item of data.items) {
      // Item name (may wrap)
      receipt += this.wrapText(item.name, width) + '\n'
      
      // SKU and details
      receipt += `  SKU: ${item.sku}\n`
      
      // Quantity, Rate, Total
      const qty = item.quantity.toString()
      const rate = this.formatCurrency(item.unitPrice)
      const total = this.formatCurrency(item.total)
      
      receipt += this.padText('', qty, rate, total, width) + '\n'
      
      // Discount if any
      if (item.discountAmount > 0) {
        receipt += `  Discount: -${this.formatCurrency(item.discountAmount)}\n`
      }
      
      // Tax if any
      if (item.taxAmount > 0) {
        receipt += `  Tax: ${this.formatCurrency(item.taxAmount)}\n`
      }
      
      receipt += '\n'
    }
    
    receipt += dashes + '\n'
    
    // Totals
    receipt += this.rightAlignText(`Subtotal: ${this.formatCurrency(data.subtotal)}`, width) + '\n'
    
    if (data.discountTotal > 0) {
      receipt += this.rightAlignText(`Discount: -${this.formatCurrency(data.discountTotal)}`, width) + '\n'
    }
    
    if (data.taxTotal > 0) {
      receipt += this.rightAlignText(`Tax: ${this.formatCurrency(data.taxTotal)}`, width) + '\n'
    }
    
    receipt += this.rightAlignText(`TOTAL: ${this.formatCurrency(data.total)}`, width) + '\n'
    receipt += line + '\n'
    
    // Payments
    receipt += 'PAYMENTS:\n'
    for (const payment of data.payments) {
      let paymentLine = `${payment.method}: ${this.formatCurrency(payment.amount)}`
      if (payment.cardLast4) {
        paymentLine += ` (*${payment.cardLast4})`
      }
      if (payment.transactionId) {
        paymentLine += `\n  Txn: ${payment.transactionId}`
      }
      receipt += paymentLine + '\n'
    }
    
    if (data.cashTendered && data.changeGiven) {
      receipt += `Cash Tendered: ${this.formatCurrency(data.cashTendered)}\n`
      receipt += `Change Given: ${this.formatCurrency(data.changeGiven)}\n`
    }
    
    // Loyalty Points
    if (data.pointsEarned || data.pointsRedeemed) {
      receipt += dashes + '\n'
      if (data.pointsEarned) {
        receipt += `Points Earned: ${data.pointsEarned}\n`
      }
      if (data.pointsRedeemed) {
        receipt += `Points Redeemed: ${data.pointsRedeemed}\n`
      }
    }
    
    receipt += line + '\n'
    
    // Footer
    receipt += this.centerText('Thank You for Shopping!', width) + '\n'
    receipt += this.centerText('Visit Again Soon', width) + '\n'
    
    if (data.footerMessage) {
      receipt += '\n' + this.centerText(data.footerMessage, width) + '\n'
    }
    
    // Barcode/QR placeholder
    receipt += '\n' + this.centerText(`*** ${data.saleNumber} ***`, width) + '\n'
    
    // Cut command for thermal printers
    receipt += '\n\n\x1B\x69' // ESC i (cut paper)
    
    return receipt
  }
  
  /**
   * Generate HTML receipt for email or A4 printing
   */
  private generateHTMLReceipt(data: ReceiptData, template: ReceiptTemplate): string {
    let html = template.template
    
    // Replace placeholders
    html = html.replace('{{storeName}}', data.storeName)
    html = html.replace('{{storeAddress}}', data.storeAddress)
    html = html.replace('{{storePhone}}', data.storePhone || '')
    html = html.replace('{{storeEmail}}', data.storeEmail || '')
    html = html.replace('{{gstNo}}', data.gstNo || '')
    
    html = html.replace('{{saleNumber}}', data.saleNumber)
    html = html.replace('{{saleDate}}', this.formatDate(data.saleDate))
    html = html.replace('{{saleTime}}', this.formatTime(data.saleDate))
    html = html.replace('{{terminalId}}', data.terminalId)
    html = html.replace('{{cashierName}}', data.cashierName)
    
    // Customer info
    const customerInfo = data.customer ? `
      <div class="customer-info">
        <h3>Customer Information</h3>
        <p><strong>Name:</strong> ${data.customer.name}</p>
        ${data.customer.phone ? `<p><strong>Phone:</strong> ${data.customer.phone}</p>` : ''}
        ${data.customer.email ? `<p><strong>Email:</strong> ${data.customer.email}</p>` : ''}
        ${data.customer.loyaltyPoints !== undefined ? `<p><strong>Loyalty Points:</strong> ${data.customer.loyaltyPoints}</p>` : ''}
      </div>
    ` : ''
    html = html.replace('{{customerInfo}}', customerInfo)
    
    // Items table
    const itemsHtml = data.items.map(item => `
      <tr>
        <td>${item.name}<br><small>SKU: ${item.sku}</small></td>
        <td class="text-center">${item.quantity}</td>
        <td class="text-right">${this.formatCurrency(item.unitPrice)}</td>
        <td class="text-right">${item.discountAmount > 0 ? `-${this.formatCurrency(item.discountAmount)}` : '-'}</td>
        <td class="text-right">${this.formatCurrency(item.taxAmount)}</td>
        <td class="text-right"><strong>${this.formatCurrency(item.total)}</strong></td>
      </tr>
    `).join('')
    html = html.replace('{{items}}', itemsHtml)
    
    // Totals
    html = html.replace('{{subtotal}}', this.formatCurrency(data.subtotal))
    html = html.replace('{{discountTotal}}', this.formatCurrency(data.discountTotal))
    html = html.replace('{{taxTotal}}', this.formatCurrency(data.taxTotal))
    html = html.replace('{{total}}', this.formatCurrency(data.total))
    
    // Payments
    const paymentsHtml = data.payments.map(payment => `
      <tr>
        <td>${payment.method}</td>
        <td class="text-right">${this.formatCurrency(payment.amount)}</td>
        <td>${payment.cardLast4 ? `*${payment.cardLast4}` : ''}</td>
        <td><small>${payment.transactionId || ''}</small></td>
      </tr>
    `).join('')
    html = html.replace('{{payments}}', paymentsHtml)
    
    // Cash change
    const cashChange = (data.cashTendered && data.changeGiven) ? `
      <div class="cash-change">
        <p><strong>Cash Tendered:</strong> ${this.formatCurrency(data.cashTendered)}</p>
        <p><strong>Change Given:</strong> ${this.formatCurrency(data.changeGiven)}</p>
      </div>
    ` : ''
    html = html.replace('{{cashChange}}', cashChange)
    
    // Loyalty points
    const loyaltyPoints = (data.pointsEarned || data.pointsRedeemed) ? `
      <div class="loyalty-points">
        ${data.pointsEarned ? `<p><strong>Points Earned:</strong> ${data.pointsEarned}</p>` : ''}
        ${data.pointsRedeemed ? `<p><strong>Points Redeemed:</strong> ${data.pointsRedeemed}</p>` : ''}
      </div>
    ` : ''
    html = html.replace('{{loyaltyPoints}}', loyaltyPoints)
    
    html = html.replace('{{footerMessage}}', data.footerMessage || '')
    
    return html
  }
  
  /**
   * Get template by ID or default template by type
   */
  private getTemplate(templateId?: string, type: 'THERMAL' | 'A4' | 'EMAIL' = 'THERMAL'): ReceiptTemplate {
    if (templateId) {
      const template = this.templates.get(templateId)
      if (template) return template
    }
    
    // Find default template for type
    for (const template of this.templates.values()) {
      if (template.type === type && template.isDefault) {
        return template
      }
    }
    
    // Fallback to first template of type
    for (const template of this.templates.values()) {
      if (template.type === type) {
        return template
      }
    }
    
    throw new Error(`No template found for type: ${type}`)
  }
  
  /**
   * Load default receipt templates
   */
  private loadDefaultTemplates(): void {
    // Default Thermal Template
    this.templates.set('default-thermal', {
      id: 'default-thermal',
      name: 'Default Thermal Receipt',
      type: 'THERMAL',
      width: 40,
      format: 'text',
      template: '', // Will be generated dynamically
      isDefault: true,
      createdAt: new Date()
    })
    
    // Default A4 Template
    this.templates.set('default-a4', {
      id: 'default-a4',
      name: 'Default A4 Receipt',
      type: 'A4',
      width: 800,
      format: 'html',
      template: this.getDefaultHTMLTemplate(),
      isDefault: true,
      createdAt: new Date()
    })
    
    // Default Email Template
    this.templates.set('default-email', {
      id: 'default-email',
      name: 'Default Email Receipt',
      type: 'EMAIL',
      width: 600,
      format: 'html',
      template: this.getDefaultEmailTemplate(),
      isDefault: true,
      createdAt: new Date()
    })
  }
  
  /**
   * Text formatting utilities
   */
  private centerText(text: string, width: number): string {
    if (text.length >= width) return text.substring(0, width)
    const padding = Math.floor((width - text.length) / 2)
    return ' '.repeat(padding) + text + ' '.repeat(width - text.length - padding)
  }
  
  private rightAlignText(text: string, width: number): string {
    if (text.length >= width) return text.substring(0, width)
    return ' '.repeat(width - text.length) + text
  }
  
  private wrapText(text: string, width: number): string {
    if (text.length <= width) return text
    
    const words = text.split(' ')
    const lines: string[] = []
    let currentLine = ''
    
    for (const word of words) {
      if ((currentLine + ' ' + word).length <= width) {
        currentLine += (currentLine ? ' ' : '') + word
      } else {
        if (currentLine) lines.push(currentLine)
        currentLine = word
      }
    }
    
    if (currentLine) lines.push(currentLine)
    return lines.join('\n')
  }
  
  private padText(col1: string, col2: string, col3: string, col4: string, width: number): string {
    const colWidth = Math.floor(width / 4)
    return (
      col1.padEnd(colWidth) +
      col2.padEnd(colWidth) +
      col3.padEnd(colWidth) +
      col4.padStart(colWidth)
    ).substring(0, width)
  }
  
  private formatCurrency(amount: number): string {
    return '₹' + amount.toFixed(2)
  }
  
  private formatDate(date: Date): string {
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }
  
  private formatTime(date: Date): string {
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }
  
  /**
   * Default HTML templates
   */
  private getDefaultHTMLTemplate(): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Receipt - {{saleNumber}}</title>
    <style>
        body { font-family: 'Courier New', monospace; max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
        .store-name { font-size: 24px; font-weight: bold; }
        .store-info { margin: 5px 0; }
        .sale-info { margin: 20px 0; }
        .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .items-table th, .items-table td { border: 1px solid #000; padding: 8px; text-align: left; }
        .items-table th { background-color: #f0f0f0; font-weight: bold; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .totals { border-top: 2px solid #000; padding-top: 10px; margin-top: 20px; }
        .total-line { display: flex; justify-content: space-between; margin: 5px 0; }
        .grand-total { font-size: 18px; font-weight: bold; }
        .payments-table { width: 100%; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; border-top: 1px solid #ccc; padding-top: 20px; }
    </style>
</head>
<body>
    <div class="header">
        <div class="store-name">{{storeName}}</div>
        <div class="store-info">{{storeAddress}}</div>
        <div class="store-info">Tel: {{storePhone}} | Email: {{storeEmail}}</div>
        <div class="store-info">GST No: {{gstNo}}</div>
    </div>
    
    <div class="sale-info">
        <p><strong>Receipt #:</strong> {{saleNumber}}</p>
        <p><strong>Date:</strong> {{saleDate}} {{saleTime}}</p>
        <p><strong>Terminal:</strong> {{terminalId}}</p>
        <p><strong>Cashier:</strong> {{cashierName}}</p>
    </div>
    
    {{customerInfo}}
    
    <table class="items-table">
        <thead>
            <tr>
                <th>Item</th>
                <th class="text-center">Qty</th>
                <th class="text-right">Rate</th>
                <th class="text-right">Discount</th>
                <th class="text-right">Tax</th>
                <th class="text-right">Total</th>
            </tr>
        </thead>
        <tbody>
            {{items}}
        </tbody>
    </table>
    
    <div class="totals">
        <div class="total-line">
            <span>Subtotal:</span>
            <span>{{subtotal}}</span>
        </div>
        <div class="total-line">
            <span>Discount:</span>
            <span>-{{discountTotal}}</span>
        </div>
        <div class="total-line">
            <span>Tax:</span>
            <span>{{taxTotal}}</span>
        </div>
        <div class="total-line grand-total">
            <span>TOTAL:</span>
            <span>{{total}}</span>
        </div>
    </div>
    
    <table class="payments-table">
        <thead>
            <tr>
                <th>Payment Method</th>
                <th class="text-right">Amount</th>
                <th>Card</th>
                <th>Transaction ID</th>
            </tr>
        </thead>
        <tbody>
            {{payments}}
        </tbody>
    </table>
    
    {{cashChange}}
    {{loyaltyPoints}}
    
    <div class="footer">
        <h3>Thank You for Shopping!</h3>
        <p>{{footerMessage}}</p>
        <p><small>This is a computer generated receipt.</small></p>
    </div>
</body>
</html>
    `
  }
  
  private getDefaultEmailTemplate(): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Your Receipt from {{storeName}}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
        .email-header { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 8px; margin-bottom: 20px; }
        .store-name { font-size: 24px; font-weight: bold; color: #2c3e50; }
        .receipt-info { background: #fff; border: 1px solid #ddd; border-radius: 8px; padding: 20px; margin: 20px 0; }
        .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .items-table th, .items-table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
        .items-table th { background-color: #f8f9fa; font-weight: bold; }
        .text-right { text-align: right; }
        .totals { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; }
        .total-line { display: flex; justify-content: space-between; margin: 5px 0; }
        .grand-total { font-size: 18px; font-weight: bold; border-top: 2px solid #333; padding-top: 10px; }
        .footer { text-align: center; padding: 20px; color: #666; border-top: 1px solid #ddd; margin-top: 30px; }
        .cta-button { display: inline-block; background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 10px 0; }
    </style>
</head>
<body>
    <div class="email-header">
        <div class="store-name">{{storeName}}</div>
        <p>Thank you for your purchase!</p>
    </div>
    
    <div class="receipt-info">
        <h2>Receipt Details</h2>
        <p><strong>Receipt #:</strong> {{saleNumber}}</p>
        <p><strong>Date:</strong> {{saleDate}} {{saleTime}}</p>
        <p><strong>Store:</strong> {{storeName}}</p>
        <p><strong>Address:</strong> {{storeAddress}}</p>
    </div>
    
    {{customerInfo}}
    
    <table class="items-table">
        <thead>
            <tr>
                <th>Item</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Rate</th>
                <th style="text-align: right;">Total</th>
            </tr>
        </thead>
        <tbody>
            {{items}}
        </tbody>
    </table>
    
    <div class="totals">
        <div class="total-line">
            <span>Subtotal:</span>
            <span>{{subtotal}}</span>
        </div>
        <div class="total-line">
            <span>Discount:</span>
            <span>-{{discountTotal}}</span>
        </div>
        <div class="total-line">
            <span>Tax:</span>
            <span>{{taxTotal}}</span>
        </div>
        <div class="total-line grand-total">
            <span>TOTAL PAID:</span>
            <span>{{total}}</span>
        </div>
    </div>
    
    {{loyaltyPoints}}
    
    <div class="footer">
        <h3>Thank You for Shopping with Us!</h3>
        <p>{{footerMessage}}</p>
        <a href="#" class="cta-button">Shop Again</a>
        <p><small>Questions? Reply to this email or call {{storePhone}}</small></p>
        <p><small>This is an automated email. Please do not reply directly.</small></p>
    </div>
</body>
</html>
    `
  }
  
  /**
   * Add custom template
   */
  addTemplate(template: Omit<ReceiptTemplate, 'createdAt'>): void {
    this.templates.set(template.id, {
      ...template,
      createdAt: new Date()
    })
  }
  
  /**
   * Get all templates
   */
  getTemplates(): ReceiptTemplate[] {
    return Array.from(this.templates.values())
  }
  
  /**
   * Delete template
   */
  deleteTemplate(templateId: string): boolean {
    return this.templates.delete(templateId)
  }
}

// Export singleton instance
export const receiptGenerator = new ReceiptGenerator()