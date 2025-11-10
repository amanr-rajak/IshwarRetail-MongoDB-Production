"use client"

/**
 * Receipt Management Component
 * Handles receipt generation, printing, emailing, and reprinting
 */

import React, { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Printer, Mail, Settings, Download, Eye, Copy, CheckCircle, XCircle, Clock } from 'lucide-react'
import { receiptGenerator, ReceiptData, ReceiptTemplate } from '@/lib/receipt-generator'
import { printerManager, PrinterConfig } from '@/lib/receipt-printer'
import { emailReceiptService } from '@/lib/email-receipt-service'

interface ReceiptManagerProps {
  saleData?: ReceiptData
  onClose?: () => void
}

export default function ReceiptManager({ saleData, onClose }: ReceiptManagerProps) {
  const [selectedPrinter, setSelectedPrinter] = useState<string>('')
  const [printers, setPrinters] = useState<PrinterConfig[]>([])
  const [templates, setTemplates] = useState<ReceiptTemplate[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')
  const [copies, setCopies] = useState(1)
  const [emailAddress, setEmailAddress] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [receiptPreview, setReceiptPreview] = useState<string>('')
  const [printStatus, setPrintStatus] = useState<'idle' | 'printing' | 'success' | 'error'>('idle')
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [statusMessage, setStatusMessage] = useState('')

  // Sample receipt data for testing
  const defaultReceiptData: ReceiptData = saleData || {
    saleNumber: 'POS-2024-001234',
    saleDate: new Date(),
    terminalId: 'POS001',
    storeName: 'Sachdeva Electronics',
    storeAddress: '123 Main Street, Mumbai - 400001',
    storePhone: '+91-98765-43210',
    storeEmail: 'store@sachdeva.com',
    gstNo: '27AABCS1234E1Z5',
    cashierName: 'John Doe',
    customer: {
      name: 'Walk-in Customer',
      phone: '+91-98765-43211',
      email: 'customer@example.com',
      loyaltyPoints: 150
    },
    items: [
      {
        id: '1',
        name: 'iPhone 15 128GB Black',
        sku: 'IPHONE15-128-BLK',
        quantity: 1,
        unitPrice: 75900,
        discountAmount: 1000,
        taxAmount: 13662,
        total: 88562
      },
      {
        id: '2',
        name: 'Phone Cover',
        sku: 'COVER-IP15-BLK',
        quantity: 2,
        unitPrice: 500,
        discountAmount: 50,
        taxAmount: 171,
        total: 1121
      }
    ],
    subtotal: 76400,
    discountTotal: 1050,
    taxTotal: 13833,
    total: 89683,
    payments: [
      {
        method: 'CARD',
        amount: 89683,
        cardLast4: '1234',
        cardType: 'VISA',
        transactionId: 'TXN123456789'
      }
    ],
    pointsEarned: 896,
    footerMessage: 'Thank you for shopping with us! Visit again.'
  }

  const loadPrintersAndTemplates = async () => {
    try {
      // Load default configurations
      printerManager.loadDefaultConfigs()
      
      // Get printers
      const availablePrinters = printerManager.getAllPrinters()
      setPrinters(availablePrinters.map(p => p.getConfig()))
      
      // Set default printer
      const defaultPrinter = availablePrinters.find(p => p.getConfig().isDefault)
      if (defaultPrinter) {
        setSelectedPrinter(defaultPrinter.getConfig().id)
      }

      // Get templates
      const availableTemplates = receiptGenerator.getTemplates()
      setTemplates(availableTemplates)
      
      // Set default template
      const defaultTemplate = availableTemplates.find(t => t.type === 'THERMAL' && t.isDefault)
      if (defaultTemplate) {
        setSelectedTemplate(defaultTemplate.id)
      }

      // Set customer email if available
      if (defaultReceiptData.customer?.email) {
        setEmailAddress(defaultReceiptData.customer.email)
      }
    } catch (error) {
      console.error('Failed to load printers and templates:', error)
    }
  }

  const generatePreview = () => {
    try {
      const template = templates.find(t => t.id === selectedTemplate)
      if (template) {
        const preview = receiptGenerator.generateReceipt(
          defaultReceiptData, 
          selectedTemplate,
          template.type
        )
        setReceiptPreview(preview)
      }
    } catch (error) {
      console.error('Failed to generate preview:', error)
      setReceiptPreview('Failed to generate preview')
    }
  }

  useEffect(() => {
    loadPrintersAndTemplates()
    generatePreview()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedTemplate) {
      generatePreview()
    }
  }, [selectedTemplate]) // eslint-disable-line react-hooks/exhaustive-deps

  const handlePrint = async () => {
    if (!selectedPrinter || !selectedTemplate) {
      setStatusMessage('Please select a printer and template')
      return
    }

    setIsProcessing(true)
    setPrintStatus('printing')
    setStatusMessage('Printing receipt...')

    try {
      const printer = printerManager.getPrinter(selectedPrinter)
      if (!printer) {
        throw new Error('Printer not found')
      }

      const receiptContent = receiptGenerator.generateReceipt(
        defaultReceiptData,
        selectedTemplate,
        'THERMAL'
      )

      const jobId = await printer.print(receiptContent, copies)
      
      setPrintStatus('success')
      setStatusMessage(`Receipt printed successfully (Job: ${jobId})`)
      
      // Auto-clear status after 3 seconds
      setTimeout(() => {
        setPrintStatus('idle')
        setStatusMessage('')
      }, 3000)
      
    } catch (error) {
      setPrintStatus('error')
      setStatusMessage(error instanceof Error ? error.message : 'Print failed')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleEmail = async () => {
    if (!emailAddress) {
      setStatusMessage('Please enter email address')
      return
    }

    setIsProcessing(true)
    setEmailStatus('sending')
    setStatusMessage('Sending email...')

    try {
      // Initialize email service (mock for now)
      const emailConfig = {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: { user: 'store@sachdeva.com', pass: 'password' },
        from: { name: 'Sachdeva Electronics', email: 'store@sachdeva.com' }
      }

      await emailReceiptService.initialize(emailConfig)

      const htmlContent = receiptGenerator.generateReceipt(
        defaultReceiptData,
        selectedTemplate || 'default-email',
        'EMAIL'
      )

      await emailReceiptService.sendReceipt(
        defaultReceiptData,
        emailAddress,
        htmlContent
      )
      
      setEmailStatus('sent')
      setStatusMessage('Email sent successfully')
      
      // Auto-clear status after 3 seconds
      setTimeout(() => {
        setEmailStatus('idle')
        setStatusMessage('')
      }, 3000)
      
    } catch (error) {
      setEmailStatus('error')
      setStatusMessage(error instanceof Error ? error.message : 'Email failed')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleTestPrinter = async () => {
    if (!selectedPrinter) return

    setIsProcessing(true)
    setStatusMessage('Testing printer...')

    try {
      const printer = printerManager.getPrinter(selectedPrinter)
      if (printer) {
        await printer.printTest()
        setStatusMessage('Test print completed')
      }
    } catch (error) {
      setStatusMessage('Test print failed: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setIsProcessing(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
      case 'sent':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />
      case 'printing':
      case 'sending':
        return <Clock className="w-4 h-4 text-blue-500" />
      default:
        return null
    }
  }

  return (
    <Dialog open={true} onOpenChange={() => onClose?.()}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Receipt Management</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Controls Panel */}
          <div className="space-y-6">
            {/* Receipt Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Receipt Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="text-sm">
                  <strong>Receipt #:</strong> {defaultReceiptData.saleNumber}
                </div>
                <div className="text-sm">
                  <strong>Date:</strong> {defaultReceiptData.saleDate.toLocaleString()}
                </div>
                <div className="text-sm">
                  <strong>Total:</strong> ₹{defaultReceiptData.total.toLocaleString()}
                </div>
                <div className="text-sm">
                  <strong>Customer:</strong> {defaultReceiptData.customer?.name || 'Walk-in'}
                </div>
              </CardContent>
            </Card>

            {/* Printing Options */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Printer className="w-4 h-4" />
                  Print Receipt
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="printer">Select Printer</Label>
                  <Select value={selectedPrinter} onValueChange={setSelectedPrinter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose printer" />
                    </SelectTrigger>
                    <SelectContent>
                      {printers.map(printer => (
                        <SelectItem key={printer.id} value={printer.id}>
                          {printer.name} ({printer.type})
                          {printer.isDefault && <Badge variant="secondary" className="ml-2">Default</Badge>}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="template">Template</Label>
                  <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose template" />
                    </SelectTrigger>
                    <SelectContent>
                      {templates.filter(t => t.type === 'THERMAL').map(template => (
                        <SelectItem key={template.id} value={template.id}>
                          {template.name}
                          {template.isDefault && <Badge variant="secondary" className="ml-2">Default</Badge>}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="copies">Number of Copies</Label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={copies}
                    onChange={(e) => setCopies(parseInt(e.target.value) || 1)}
                  />
                </div>

                <div className="flex gap-2">
                  <Button 
                    onClick={handlePrint} 
                    disabled={isProcessing || !selectedPrinter}
                    className="flex-1"
                  >
                    {getStatusIcon(printStatus)}
                    <Printer className="w-4 h-4 mr-2" />
                    {printStatus === 'printing' ? 'Printing...' : 'Print Receipt'}
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    onClick={handleTestPrinter}
                    disabled={isProcessing || !selectedPrinter}
                  >
                    Test
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Email Options */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email Receipt
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    type="email"
                    value={emailAddress}
                    onChange={(e) => setEmailAddress(e.target.value)}
                    placeholder="customer@example.com"
                  />
                </div>

                <Button 
                  onClick={handleEmail} 
                  disabled={isProcessing || !emailAddress}
                  className="w-full"
                >
                  {getStatusIcon(emailStatus)}
                  <Mail className="w-4 h-4 mr-2" />
                  {emailStatus === 'sending' ? 'Sending...' : 'Send Email'}
                </Button>
              </CardContent>
            </Card>

            {/* Status */}
            {statusMessage && (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-sm">
                    {getStatusIcon(printStatus) || getStatusIcon(emailStatus)}
                    {statusMessage}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 flex-wrap">
                  <Button variant="outline" size="sm" onClick={generatePreview}>
                    <Eye className="w-4 h-4 mr-2" />
                    Preview
                  </Button>
                  
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                  
                  <Button variant="outline" size="sm">
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                  </Button>
                  
                  <Button variant="outline" size="sm">
                    <Settings className="w-4 h-4 mr-2" />
                    Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Preview Panel */}
          <div className="space-y-4">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-sm">Receipt Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-50 p-4 rounded font-mono text-xs whitespace-pre-wrap max-h-96 overflow-y-auto">
                  {receiptPreview || 'Select a template to see preview'}
                </div>
              </CardContent>
            </Card>

            {/* Template Selector */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Available Templates</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="thermal">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="thermal">Thermal</TabsTrigger>
                    <TabsTrigger value="a4">A4 Print</TabsTrigger>
                    <TabsTrigger value="email">Email</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="thermal" className="space-y-2">
                    {templates.filter(t => t.type === 'THERMAL').map(template => (
                      <div
                        key={template.id}
                        className={`p-2 border rounded cursor-pointer hover:bg-gray-50 ${
                          selectedTemplate === template.id ? 'border-blue-500 bg-blue-50' : ''
                        }`}
                        onClick={() => setSelectedTemplate(template.id)}
                      >
                        <div className="font-medium">{template.name}</div>
                        <div className="text-sm text-gray-500">
                          {template.width} chars wide
                        </div>
                      </div>
                    ))}
                  </TabsContent>
                  
                  <TabsContent value="a4" className="space-y-2">
                    {templates.filter(t => t.type === 'A4').map(template => (
                      <div
                        key={template.id}
                        className="p-2 border rounded cursor-pointer hover:bg-gray-50"
                        onClick={() => setSelectedTemplate(template.id)}
                      >
                        <div className="font-medium">{template.name}</div>
                        <div className="text-sm text-gray-500">A4 Size</div>
                      </div>
                    ))}
                  </TabsContent>
                  
                  <TabsContent value="email" className="space-y-2">
                    {templates.filter(t => t.type === 'EMAIL').map(template => (
                      <div
                        key={template.id}
                        className="p-2 border rounded cursor-pointer hover:bg-gray-50"
                        onClick={() => setSelectedTemplate(template.id)}
                      >
                        <div className="font-medium">{template.name}</div>
                        <div className="text-sm text-gray-500">Email Format</div>
                      </div>
                    ))}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          
          <Button onClick={handlePrint} disabled={isProcessing || !selectedPrinter}>
            Print & Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}