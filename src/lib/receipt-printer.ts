/**
 * POS Receipt Printer Manager
 * Handles thermal printer communication, USB/Network printers, and print job management
 */

export interface PrinterConfig {
  id: string
  name: string
  type: 'USB' | 'NETWORK' | 'BLUETOOTH' | 'SERIAL'
  connectionString: string // USB path, IP:Port, etc.
  model: string
  paperWidth: number // in mm (58mm, 80mm common)
  charactersPerLine: number
  isDefault: boolean
  isActive: boolean
  settings: {
    baudRate?: number
    timeout?: number
    encoding?: 'UTF-8' | 'ASCII' | 'ISO-8859-1'
    cutType?: 'FULL' | 'PARTIAL' | 'NONE'
    buzzer?: boolean
    drawer?: boolean
  }
}

export interface PrintJob {
  id: string
  printerId: string
  content: string
  type: 'RECEIPT' | 'REPORT' | 'TEST'
  copies: number
  status: 'PENDING' | 'PRINTING' | 'COMPLETED' | 'FAILED'
  createdAt: Date
  completedAt?: Date
  error?: string
}

export class ReceiptPrinter {
  private config: PrinterConfig
  private isConnected: boolean = false
  private printQueue: PrintJob[] = []
  private currentJob: PrintJob | null = null

  constructor(config: PrinterConfig) {
    this.config = config
  }

  /**
   * Connect to printer
   */
  async connect(): Promise<boolean> {
    try {
      console.log(`Connecting to printer: ${this.config.name} (${this.config.type})`)
      
      switch (this.config.type) {
        case 'USB':
          return await this.connectUSB()
        case 'NETWORK':
          return await this.connectNetwork()
        case 'BLUETOOTH':
          return await this.connectBluetooth()
        case 'SERIAL':
          return await this.connectSerial()
        default:
          throw new Error(`Unsupported printer type: ${this.config.type}`)
      }
    } catch (error) {
      console.error('Printer connection failed:', error)
      this.isConnected = false
      return false
    }
  }

  /**
   * Disconnect from printer
   */
  async disconnect(): Promise<void> {
    this.isConnected = false
    console.log(`Disconnected from printer: ${this.config.name}`)
  }

  /**
   * Print receipt
   */
  async print(content: string, copies: number = 1): Promise<string> {
    const job: PrintJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      printerId: this.config.id,
      content,
      type: 'RECEIPT',
      copies,
      status: 'PENDING',
      createdAt: new Date()
    }

    this.printQueue.push(job)
    await this.processQueue()
    return job.id
  }

  /**
   * Print test page
   */
  async printTest(): Promise<string> {
    const testContent = this.generateTestContent()
    
    const job: PrintJob = {
      id: `test_${Date.now()}`,
      printerId: this.config.id,
      content: testContent,
      type: 'TEST',
      copies: 1,
      status: 'PENDING',
      createdAt: new Date()
    }

    this.printQueue.push(job)
    await this.processQueue()
    return job.id
  }

  /**
   * Check printer status
   */
  async getStatus(): Promise<{
    connected: boolean
    paperStatus: 'OK' | 'LOW' | 'OUT' | 'JAM'
    temperature: 'OK' | 'HIGH'
    error?: string
  }> {
    if (!this.isConnected) {
      return {
        connected: false,
        paperStatus: 'OUT',
        temperature: 'OK',
        error: 'Printer not connected'
      }
    }

    try {
      // Send status command (ESC a)
      const statusCommand = new Uint8Array([0x1B, 0x61])
      await this.sendCommand(statusCommand)
      
      // Mock status for now - in real implementation, read response
      return {
        connected: true,
        paperStatus: 'OK',
        temperature: 'OK'
      }
    } catch (error) {
      return {
        connected: false,
        paperStatus: 'OUT',
        temperature: 'OK',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Open cash drawer (if connected)
   */
  async openCashDrawer(): Promise<boolean> {
    if (!this.isConnected || !this.config.settings.drawer) {
      return false
    }

    try {
      // ESC p m t1 t2 (cash drawer pulse)
      const drawerCommand = new Uint8Array([0x1B, 0x70, 0x00, 0x19, 0x19])
      await this.sendCommand(drawerCommand)
      return true
    } catch (error) {
      console.error('Failed to open cash drawer:', error)
      return false
    }
  }

  /**
   * Process print queue
   */
  private async processQueue(): Promise<void> {
    if (this.currentJob || this.printQueue.length === 0) {
      return
    }

    this.currentJob = this.printQueue.shift()!
    
    try {
      if (!this.isConnected) {
        await this.connect()
      }

      if (!this.isConnected) {
        throw new Error('Printer not connected')
      }

      this.currentJob.status = 'PRINTING'
      
      // Print multiple copies if requested
      for (let i = 0; i < this.currentJob.copies; i++) {
        await this.sendToPrinter(this.currentJob.content)
        
        // Small delay between copies
        if (i < this.currentJob.copies - 1) {
          await this.delay(500)
        }
      }

      // Cut paper if enabled
      if (this.config.settings.cutType && this.config.settings.cutType !== 'NONE') {
        await this.cutPaper(this.config.settings.cutType)
      }

      // Sound buzzer if enabled
      if (this.config.settings.buzzer) {
        await this.soundBuzzer()
      }

      this.currentJob.status = 'COMPLETED'
      this.currentJob.completedAt = new Date()
      
    } catch (error) {
      this.currentJob.status = 'FAILED'
      this.currentJob.error = error instanceof Error ? error.message : 'Unknown error'
      console.error('Print job failed:', error)
    }

    this.currentJob = null
    
    // Process next job
    if (this.printQueue.length > 0) {
      setTimeout(() => this.processQueue(), 100)
    }
  }

  /**
   * Send content to printer
   */
  private async sendToPrinter(content: string): Promise<void> {
    // Initialize printer
    await this.sendCommand(new Uint8Array([0x1B, 0x40])) // ESC @ (initialize)
    
    // Set character encoding
    if (this.config.settings.encoding === 'UTF-8') {
      await this.sendCommand(new Uint8Array([0x1B, 0x74, 0x20])) // UTF-8
    }

    // Send content
    const encoder = new TextEncoder()
    const contentBytes = encoder.encode(content)
    await this.sendCommand(contentBytes)
    
    // Feed extra lines
    await this.sendCommand(new Uint8Array([0x0A, 0x0A, 0x0A])) // 3 line feeds
  }

  /**
   * Send raw command to printer
   */
  private async sendCommand(command: Uint8Array): Promise<void> {
    // In a real implementation, this would send to the actual printer
    // For now, we'll simulate the communication
    
    console.log('Sending to printer:', Array.from(command).map(b => `0x${b.toString(16)}`).join(' '))
    
    // Simulate network/USB delay
    await this.delay(50)
    
    // Check for specific commands
    if (command.length >= 2 && command[0] === 0x1B) {
      switch (command[1]) {
        case 0x40: // Initialize
          console.log('Printer initialized')
          break
        case 0x69: // Cut paper
          console.log('Paper cut')
          break
        case 0x70: // Cash drawer
          console.log('Cash drawer opened')
          break
      }
    }
  }

  /**
   * Cut paper
   */
  private async cutPaper(cutType: 'FULL' | 'PARTIAL'): Promise<void> {
    const command = cutType === 'FULL' 
      ? new Uint8Array([0x1B, 0x69]) // Full cut
      : new Uint8Array([0x1B, 0x6D]) // Partial cut
    
    await this.sendCommand(command)
  }

  /**
   * Sound buzzer
   */
  private async soundBuzzer(): Promise<void> {
    // ESC B n (buzzer)
    const command = new Uint8Array([0x1B, 0x42, 0x03])
    await this.sendCommand(command)
  }

  /**
   * Connection methods for different printer types
   */
  private async connectUSB(): Promise<boolean> {
    try {
      // In real implementation, use Web USB API or Node.js USB libraries
      console.log(`Connecting to USB printer at ${this.config.connectionString}`)
      
      // Simulate USB connection
      await this.delay(1000)
      
      this.isConnected = true
      console.log('USB printer connected successfully')
      return true
    } catch (error) {
      console.error('USB connection failed:', error)
      return false
    }
  }

  private async connectNetwork(): Promise<boolean> {
    try {
      const [host, port] = this.config.connectionString.split(':')
      console.log(`Connecting to network printer at ${host}:${port}`)
      
      // In real implementation, create TCP/IP socket connection
      // For now, simulate network connection
      await this.delay(2000)
      
      this.isConnected = true
      console.log('Network printer connected successfully')
      return true
    } catch (error) {
      console.error('Network connection failed:', error)
      return false
    }
  }

  private async connectBluetooth(): Promise<boolean> {
    try {
      console.log(`Connecting to Bluetooth printer ${this.config.connectionString}`)
      
      // In real implementation, use Web Bluetooth API
      await this.delay(3000)
      
      this.isConnected = true
      console.log('Bluetooth printer connected successfully')
      return true
    } catch (error) {
      console.error('Bluetooth connection failed:', error)
      return false
    }
  }

  private async connectSerial(): Promise<boolean> {
    try {
      console.log(`Connecting to serial printer at ${this.config.connectionString}`)
      
      // In real implementation, use Web Serial API or Node.js serial port
      await this.delay(1500)
      
      this.isConnected = true
      console.log('Serial printer connected successfully')
      return true
    } catch (error) {
      console.error('Serial connection failed:', error)
      return false
    }
  }

  /**
   * Generate test content
   */
  private generateTestContent(): string {
    const width = this.config.charactersPerLine
    const line = '='.repeat(width)
    
    return `
${this.centerText('PRINTER TEST PAGE', width)}
${line}
Printer: ${this.config.name}
Model: ${this.config.model}
Type: ${this.config.type}
Paper Width: ${this.config.paperWidth}mm
Characters/Line: ${this.config.charactersPerLine}
${line}
Test Characters:
ABCDEFGHIJKLMNOPQRSTUVWXYZ
abcdefghijklmnopqrstuvwxyz
0123456789 !@#$%^&*()_+-=
${line}
Unicode Test: ₹ ® © ™ ° § ¶ 
${line}
${this.centerText('Test completed successfully!', width)}
${this.centerText(new Date().toLocaleString(), width)}
${line}

`
  }

  private centerText(text: string, width: number): string {
    if (text.length >= width) return text.substring(0, width)
    const padding = Math.floor((width - text.length) / 2)
    return ' '.repeat(padding) + text + ' '.repeat(width - text.length - padding)
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Get printer configuration
   */
  getConfig(): PrinterConfig {
    return { ...this.config }
  }

  /**
   * Update printer configuration
   */
  updateConfig(config: Partial<PrinterConfig>): void {
    this.config = { ...this.config, ...config }
  }

  /**
   * Get print job status
   */
  getJob(jobId: string): PrintJob | undefined {
    if (this.currentJob?.id === jobId) {
      return this.currentJob
    }
    return this.printQueue.find(job => job.id === jobId)
  }

  /**
   * Get all pending jobs
   */
  getPendingJobs(): PrintJob[] {
    return [...this.printQueue]
  }

  /**
   * Cancel print job
   */
  cancelJob(jobId: string): boolean {
    const jobIndex = this.printQueue.findIndex(job => job.id === jobId)
    if (jobIndex >= 0) {
      this.printQueue.splice(jobIndex, 1)
      return true
    }
    return false
  }

  /**
   * Clear all pending jobs
   */
  clearQueue(): void {
    this.printQueue.length = 0
  }
}

/**
 * Receipt Printer Manager - manages multiple printers
 */
export class ReceiptPrinterManager {
  private printers: Map<string, ReceiptPrinter> = new Map()
  private defaultPrinterId: string | null = null

  /**
   * Add printer configuration
   */
  addPrinter(config: PrinterConfig): ReceiptPrinter {
    const printer = new ReceiptPrinter(config)
    this.printers.set(config.id, printer)
    
    if (config.isDefault) {
      this.defaultPrinterId = config.id
    }
    
    return printer
  }

  /**
   * Remove printer
   */
  async removePrinter(printerId: string): Promise<boolean> {
    const printer = this.printers.get(printerId)
    if (printer) {
      await printer.disconnect()
      this.printers.delete(printerId)
      
      if (this.defaultPrinterId === printerId) {
        this.defaultPrinterId = null
      }
      
      return true
    }
    return false
  }

  /**
   * Get printer by ID
   */
  getPrinter(printerId?: string): ReceiptPrinter | null {
    const id = printerId || this.defaultPrinterId
    if (!id) return null
    
    return this.printers.get(id) || null
  }

  /**
   * Get all printers
   */
  getAllPrinters(): ReceiptPrinter[] {
    return Array.from(this.printers.values())
  }

  /**
   * Set default printer
   */
  setDefaultPrinter(printerId: string): boolean {
    if (this.printers.has(printerId)) {
      this.defaultPrinterId = printerId
      return true
    }
    return false
  }

  /**
   * Print to default printer
   */
  async print(content: string, copies: number = 1): Promise<string | null> {
    const printer = this.getPrinter()
    if (!printer) {
      throw new Error('No default printer configured')
    }
    
    return await printer.print(content, copies)
  }

  /**
   * Test all printers
   */
  async testAllPrinters(): Promise<{ [printerId: string]: boolean }> {
    const results: { [printerId: string]: boolean } = {}
    
    for (const [printerId, printer] of this.printers) {
      try {
        await printer.printTest()
        results[printerId] = true
      } catch (error) {
        console.error(`Test failed for printer ${printerId}:`, error)
        results[printerId] = false
      }
    }
    
    return results
  }

  /**
   * Load default printer configurations
   */
  loadDefaultConfigs(): void {
    // USB Thermal Printer (58mm)
    this.addPrinter({
      id: 'usb-thermal-58',
      name: 'USB Thermal 58mm',
      type: 'USB',
      connectionString: '/dev/usb/lp0',
      model: 'Generic 58mm',
      paperWidth: 58,
      charactersPerLine: 32,
      isDefault: true,
      isActive: true,
      settings: {
        encoding: 'UTF-8',
        cutType: 'PARTIAL',
        buzzer: true,
        drawer: true,
        timeout: 5000
      }
    })

    // USB Thermal Printer (80mm)
    this.addPrinter({
      id: 'usb-thermal-80',
      name: 'USB Thermal 80mm',
      type: 'USB',
      connectionString: '/dev/usb/lp1',
      model: 'Generic 80mm',
      paperWidth: 80,
      charactersPerLine: 42,
      isDefault: false,
      isActive: true,
      settings: {
        encoding: 'UTF-8',
        cutType: 'FULL',
        buzzer: true,
        drawer: true,
        timeout: 5000
      }
    })

    // Network Printer
    this.addPrinter({
      id: 'network-thermal',
      name: 'Network Thermal Printer',
      type: 'NETWORK',
      connectionString: '192.168.1.100:9100',
      model: 'Network Thermal',
      paperWidth: 80,
      charactersPerLine: 42,
      isDefault: false,
      isActive: false,
      settings: {
        encoding: 'UTF-8',
        cutType: 'PARTIAL',
        buzzer: false,
        drawer: false,
        timeout: 10000
      }
    })
  }
}

// Export singleton instance
export const printerManager = new ReceiptPrinterManager()