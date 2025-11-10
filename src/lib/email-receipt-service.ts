/**
 * Email Receipt Service
 * Handles sending receipts via email with customizable templates
 */

import { ReceiptData } from './receipt-generator'

// Email interfaces for type safety
interface SendMailOptions {
  from: { name: string; address: string }
  to: string
  subject: string
  html: string
  text?: string
  attachments?: Array<{
    filename: string
    content: Buffer
    contentType: string
  }>
}

interface MockTransporter {
  verify(): Promise<void>
  sendMail(options: SendMailOptions): Promise<{ messageId: string }>
}

interface EmailTransportConfig {
  host: string
  port: number
  secure: boolean
  auth: { user: string; pass: string }
  tls?: { rejectUnauthorized: boolean }
}

interface MockNodemailer {
  createTransporter(config: EmailTransportConfig): MockTransporter
}

// Mock implementation - replace with actual nodemailer in production
const nodemailer: MockNodemailer = {
  createTransporter: (config: EmailTransportConfig) => ({
    verify: async () => {
      console.log('Mock email transporter verified:', config.host)
    },
    sendMail: async (options: SendMailOptions) => {
      console.log('Mock email sent to:', options.to)
      console.log('Subject:', options.subject)
      return { messageId: `mock_${Date.now()}` }
    }
  })
}

export interface EmailConfig {
  host: string
  port: number
  secure: boolean
  auth: {
    user: string
    pass: string
  }
  from: {
    name: string
    email: string
  }
}

export interface EmailReceipt {
  id: string
  to: string
  subject: string
  html: string
  text?: string
  attachments?: Array<{
    filename: string
    content: Buffer
    contentType: string
  }>
  status: 'PENDING' | 'SENT' | 'FAILED'
  sentAt?: Date
  error?: string
  receiptData: ReceiptData
}

export class EmailReceiptService {
  private transporter: MockTransporter | null = null
  private config: EmailConfig | null = null
  private emailQueue: EmailReceipt[] = []
  private isProcessing = false

  /**
   * Initialize email service with configuration
   */
  async initialize(config: EmailConfig): Promise<boolean> {
    try {
      this.config = config
      
      this.transporter = nodemailer.createTransporter({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: config.auth,
        tls: {
          rejectUnauthorized: false // For development, use true in production
        }
      })

      // Verify connection
      await this.transporter.verify()
      console.log('Email service initialized successfully')
      return true
    } catch (error) {
      console.error('Email service initialization failed:', error)
      this.transporter = null
      return false
    }
  }

  /**
   * Send receipt via email
   */
  async sendReceipt(
    receiptData: ReceiptData,
    recipientEmail: string,
    htmlContent: string,
    textContent?: string
  ): Promise<string> {
    if (!this.transporter || !this.config) {
      throw new Error('Email service not initialized')
    }

    const emailReceipt: EmailReceipt = {
      id: `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      to: recipientEmail,
      subject: `Receipt ${receiptData.saleNumber} - ${receiptData.storeName}`,
      html: htmlContent,
      text: textContent,
      status: 'PENDING',
      receiptData
    }

    // Add PDF attachment if configured
    if (await this.shouldAttachPDF()) {
      try {
        const pdfBuffer = await this.generatePDFReceipt(receiptData, htmlContent)
        emailReceipt.attachments = [{
          filename: `receipt-${receiptData.saleNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }]
      } catch (error) {
        console.error('Failed to generate PDF attachment:', error)
        // Continue without PDF attachment
      }
    }

    this.emailQueue.push(emailReceipt)
    
    // Process queue if not already processing
    if (!this.isProcessing) {
      this.processEmailQueue()
    }

    return emailReceipt.id
  }

  /**
   * Send receipt to customer's email (if available)
   */
  async sendReceiptToCustomer(receiptData: ReceiptData, htmlContent: string): Promise<string | null> {
    if (!receiptData.customer?.email) {
      return null
    }

    return await this.sendReceipt(
      receiptData,
      receiptData.customer.email,
      htmlContent,
      this.generateTextFromHTML(htmlContent)
    )
  }

  /**
   * Send receipt to store email for backup
   */
  async sendReceiptBackup(receiptData: ReceiptData, htmlContent: string): Promise<string | null> {
    if (!receiptData.storeEmail) {
      return null
    }

    const backupSubject = `[BACKUP] Receipt ${receiptData.saleNumber} - ${receiptData.storeName}`
    
    const emailReceipt: EmailReceipt = {
      id: `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      to: receiptData.storeEmail,
      subject: backupSubject,
      html: this.wrapBackupEmail(htmlContent, receiptData),
      status: 'PENDING',
      receiptData
    }

    this.emailQueue.push(emailReceipt)
    
    if (!this.isProcessing) {
      this.processEmailQueue()
    }

    return emailReceipt.id
  }

  /**
   * Process email queue
   */
  private async processEmailQueue(): Promise<void> {
    if (this.isProcessing || this.emailQueue.length === 0) {
      return
    }

    this.isProcessing = true

    while (this.emailQueue.length > 0) {
      const email = this.emailQueue.shift()!
      
      try {
        await this.sendEmail(email)
        email.status = 'SENT'
        email.sentAt = new Date()
        console.log(`Email sent successfully: ${email.id}`)
      } catch (error) {
        email.status = 'FAILED'
        email.error = error instanceof Error ? error.message : 'Unknown error'
        console.error(`Email sending failed: ${email.id}`, error)
      }

      // Small delay between emails to avoid rate limiting
      await this.delay(500)
    }

    this.isProcessing = false
  }

  /**
   * Send individual email
   */
  private async sendEmail(emailReceipt: EmailReceipt): Promise<void> {
    if (!this.transporter || !this.config) {
      throw new Error('Email service not initialized')
    }

    const mailOptions: SendMailOptions = {
      from: {
        name: this.config.from.name,
        address: this.config.from.email
      },
      to: emailReceipt.to,
      subject: emailReceipt.subject,
      html: emailReceipt.html,
      text: emailReceipt.text,
      attachments: emailReceipt.attachments
    }

    const result = await this.transporter.sendMail(mailOptions)
    console.log('Email sent:', result.messageId)
  }

  /**
   * Generate PDF receipt (placeholder - requires PDF generation library)
   */
  private async generatePDFReceipt(receiptData: ReceiptData, htmlContent: string): Promise<Buffer> {
    // In a real implementation, use libraries like:
    // - puppeteer (HTML to PDF)
    // - jsPDF
    // - PDFKit
    // - html-pdf
    
    // For now, return empty buffer as placeholder
    console.log('PDF generation not implemented - would generate PDF for:', receiptData.saleNumber, 'with HTML length:', htmlContent.length)
    return Buffer.from('')
  }

  /**
   * Check if PDF attachment should be included
   */
  private async shouldAttachPDF(): Promise<boolean> {
    // Check store settings or configuration
    // For now, return false (no PDF attachment)
    return false
  }

  /**
   * Generate text version from HTML content
   */
  private generateTextFromHTML(html: string): string {
    // Simple HTML to text conversion
    // In a real implementation, use html-to-text library
    return html
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
  }

  /**
   * Wrap backup email with additional context
   */
  private wrapBackupEmail(htmlContent: string, receiptData: ReceiptData): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Receipt Backup - ${receiptData.saleNumber}</title>
</head>
<body>
    <div style="background: #f8f9fa; padding: 20px; margin-bottom: 20px; border: 1px solid #dee2e6;">
        <h2 style="color: #495057; margin: 0;">🔒 Receipt Backup</h2>
        <p style="margin: 10px 0 0 0; color: #6c757d;">
            This is an automated backup of receipt ${receiptData.saleNumber} 
            processed at ${receiptData.storeName} on ${receiptData.saleDate.toLocaleString()}.
        </p>
        <p style="margin: 5px 0 0 0; color: #6c757d;">
            <strong>Terminal:</strong> ${receiptData.terminalId} | 
            <strong>Cashier:</strong> ${receiptData.cashierName} |
            <strong>Total:</strong> ₹${receiptData.total.toFixed(2)}
        </p>
    </div>
    
    ${htmlContent}
    
    <div style="margin-top: 30px; padding: 15px; background: #f8f9fa; border: 1px solid #dee2e6; font-size: 12px; color: #6c757d;">
        <p><strong>Backup Information:</strong></p>
        <ul>
            <li>Receipt ID: ${receiptData.saleNumber}</li>
            <li>Backup Generated: ${new Date().toLocaleString()}</li>
            <li>Store: ${receiptData.storeName}</li>
            <li>Terminal: ${receiptData.terminalId}</li>
        </ul>
        <p><em>This email is for backup purposes only. Please retain for your records.</em></p>
    </div>
</body>
</html>
    `
  }

  /**
   * Test email configuration
   */
  async testEmail(testRecipient: string): Promise<boolean> {
    if (!this.transporter || !this.config) {
      throw new Error('Email service not initialized')
    }

    try {
      const testEmail = {
        from: {
          name: this.config.from.name,
          address: this.config.from.email
        },
        to: testRecipient,
        subject: 'POS Email Test - Receipt Service',
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #28a745;">✅ Email Test Successful!</h2>
          <p>This is a test email from your POS Receipt Service.</p>
          <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3>Configuration Details:</h3>
            <ul>
              <li><strong>SMTP Host:</strong> ${this.config.host}</li>
              <li><strong>Port:</strong> ${this.config.port}</li>
              <li><strong>From:</strong> ${this.config.from.name} &lt;${this.config.from.email}&gt;</li>
              <li><strong>Test Time:</strong> ${new Date().toLocaleString()}</li>
            </ul>
          </div>
          <p>If you received this email, your receipt email service is configured correctly!</p>
          <hr>
          <p style="font-size: 12px; color: #666;">
            This is an automated test email from your POS system. 
            Please do not reply to this message.
          </p>
        </div>
        `,
        text: `
Email Test Successful!

This is a test email from your POS Receipt Service.

Configuration:
- SMTP Host: ${this.config.host}
- Port: ${this.config.port}
- From: ${this.config.from.name} <${this.config.from.email}>
- Test Time: ${new Date().toLocaleString()}

If you received this email, your receipt email service is configured correctly!
        `
      }

      await this.transporter.sendMail(testEmail)
      console.log('Test email sent successfully')
      return true
    } catch (error) {
      console.error('Test email failed:', error)
      return false
    }
  }

  /**
   * Get email status
   */
  getEmailStatus(emailId: string): EmailReceipt | null {
    // In a real implementation, this would check a database or cache
    // For now, check current queue (limited functionality)
    return this.emailQueue.find(email => email.id === emailId) || null
  }

  /**
   * Get pending emails count
   */
  getPendingCount(): number {
    return this.emailQueue.length
  }

  /**
   * Clear email queue
   */
  clearQueue(): void {
    this.emailQueue.length = 0
  }

  /**
   * Update configuration
   */
  async updateConfig(config: EmailConfig): Promise<boolean> {
    return await this.initialize(config)
  }

  /**
   * Check if service is ready
   */
  isReady(): boolean {
    return this.transporter !== null && this.config !== null
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

// Default email configurations for common providers
export const EmailProviders = {
  GMAIL: {
    host: 'smtp.gmail.com',
    port: 587,
    secure: false
  },
  OUTLOOK: {
    host: 'smtp-mail.outlook.com',
    port: 587,
    secure: false
  },
  YAHOO: {
    host: 'smtp.mail.yahoo.com',
    port: 587,
    secure: false
  },
  ZOHO: {
    host: 'smtp.zoho.com',
    port: 587,
    secure: false
  }
}

// Export singleton instance
export const emailReceiptService = new EmailReceiptService()