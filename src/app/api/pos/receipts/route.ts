import { NextRequest, NextResponse } from 'next/server'
import { receiptGenerator, ReceiptData } from '@/lib/receipt-generator'
import { printerManager } from '@/lib/receipt-printer'
import { emailReceiptService } from '@/lib/email-receipt-service'

export async function POST(request: NextRequest) {
  try {
    const { action, data } = await request.json()
    
    switch (action) {
      case 'generate':
        return handleGenerateReceipt(data)
      case 'print':
        return handlePrintReceipt(data)
      case 'email':
        return handleEmailReceipt(data)
      case 'reprint':
        return handleReprintReceipt(data)
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
  } catch (error) {
    console.error('Receipt API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')
    
    switch (action) {
      case 'templates':
        return handleGetTemplates()
      case 'printers':
        return handleGetPrinters()
      case 'status':
        return handleGetStatus(searchParams)
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
  } catch (error) {
    console.error('Receipt API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    )
  }
}

async function handleGenerateReceipt(data: {
  receiptData: ReceiptData
  templateId?: string
  type?: 'THERMAL' | 'A4' | 'EMAIL'
}) {
  const { receiptData, templateId, type = 'THERMAL' } = data
  
  const content = receiptGenerator.generateReceipt(receiptData, templateId, type)
  
  return NextResponse.json({
    success: true,
    content,
    metadata: {
      templateId,
      type,
      generatedAt: new Date().toISOString()
    }
  })
}

async function handlePrintReceipt(data: {
  receiptData: ReceiptData
  printerId?: string
  templateId?: string
  copies?: number
}) {
  const { receiptData, printerId, templateId, copies = 1 } = data
  
  // Generate receipt content
  const content = receiptGenerator.generateReceipt(receiptData, templateId, 'THERMAL')
  
  // Get printer
  const printer = printerManager.getPrinter(printerId)
  if (!printer) {
    return NextResponse.json({ error: 'Printer not found' }, { status: 404 })
  }
  
  // Print receipt
  const jobId = await printer.print(content, copies)
  
  return NextResponse.json({
    success: true,
    jobId,
    message: 'Print job queued successfully'
  })
}

async function handleEmailReceipt(data: {
  receiptData: ReceiptData
  email: string
  templateId?: string
}) {
  const { receiptData, email, templateId } = data
  
  // Generate HTML content
  const htmlContent = receiptGenerator.generateReceipt(
    receiptData, 
    templateId || 'default-email', 
    'EMAIL'
  )
  
  // Send email
  const emailId = await emailReceiptService.sendReceipt(
    receiptData,
    email,
    htmlContent
  )
  
  return NextResponse.json({
    success: true,
    emailId,
    message: 'Email queued successfully'
  })
}

async function handleReprintReceipt(data: {
  saleNumber: string
  printerId?: string
  copies?: number
}) {
  const { saleNumber, printerId, copies = 1 } = data
  
  // In a real implementation, fetch receipt data from database using saleNumber
  // Then use printerId and copies for reprinting
  console.log(`Reprint requested: ${saleNumber}, printer: ${printerId}, copies: ${copies}`)
  
  // For now, return error as we don't have the original sale data
  return NextResponse.json({
    error: 'Reprint functionality requires database integration',
    message: `Original sale data not found for ${saleNumber}`
  }, { status: 501 })
}

async function handleGetTemplates() {
  const templates = receiptGenerator.getTemplates()
  
  return NextResponse.json({
    success: true,
    templates: templates.map(template => ({
      id: template.id,
      name: template.name,
      type: template.type,
      width: template.width,
      format: template.format,
      isDefault: template.isDefault
    }))
  })
}

async function handleGetPrinters() {
  const printers = printerManager.getAllPrinters()
  
  return NextResponse.json({
    success: true,
    printers: printers.map(printer => {
      const config = printer.getConfig()
      return {
        id: config.id,
        name: config.name,
        type: config.type,
        model: config.model,
        paperWidth: config.paperWidth,
        isDefault: config.isDefault,
        isActive: config.isActive
      }
    })
  })
}

async function handleGetStatus(searchParams: URLSearchParams) {
  const type = searchParams.get('type')
  const id = searchParams.get('id')
  
  if (type === 'print' && id) {
    // Get print job status
    const printer = printerManager.getPrinter()
    if (printer) {
      const job = printer.getJob(id)
      if (job) {
        return NextResponse.json({
          success: true,
          status: job.status,
          createdAt: job.createdAt,
          completedAt: job.completedAt,
          error: job.error
        })
      }
    }
    
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }
  
  if (type === 'email' && id) {
    // Get email status
    const emailStatus = emailReceiptService.getEmailStatus(id)
    if (emailStatus) {
      return NextResponse.json({
        success: true,
        status: emailStatus.status,
        sentAt: emailStatus.sentAt,
        error: emailStatus.error
      })
    }
    
    return NextResponse.json({ error: 'Email not found' }, { status: 404 })
  }
  
  // General system status
  return NextResponse.json({
    success: true,
    system: {
      printersAvailable: printerManager.getAllPrinters().length,
      emailServiceReady: emailReceiptService.isReady(),
      templatesLoaded: receiptGenerator.getTemplates().length,
      timestamp: new Date().toISOString()
    }
  })
}