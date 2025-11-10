/**
 * POS Hardware Integration System
 * 
 * Provides unified interface for all POS hardware components:
 * - Barcode scanners
 * - Receipt printers 
 * - Cash drawers
 * - Card readers
 * - Customer displays
 * - Scale/weighing machines
 */

export interface HardwareDevice {
  id: string;
  name: string;
  type: HardwareType;
  connectionType: ConnectionType;
  status: DeviceStatus;
  config: HardwareConfig;
  lastHeartbeat?: Date;
  error?: string;
}

export interface HardwareConfig {
  port?: string;
  baudRate?: number;
  timeout?: number;
  retries?: number;
  [key: string]: string | number | boolean | undefined;
}

export enum HardwareType {
  BARCODE_SCANNER = 'BARCODE_SCANNER',
  RECEIPT_PRINTER = 'RECEIPT_PRINTER',
  CASH_DRAWER = 'CASH_DRAWER',
  CARD_READER = 'CARD_READER',
  CUSTOMER_DISPLAY = 'CUSTOMER_DISPLAY',
  SCALE = 'SCALE'
}

export enum ConnectionType {
  USB = 'USB',
  SERIAL = 'SERIAL',
  BLUETOOTH = 'BLUETOOTH',
  NETWORK = 'NETWORK',
  WIFI = 'WIFI'
}

export enum DeviceStatus {
  CONNECTED = 'CONNECTED',
  DISCONNECTED = 'DISCONNECTED',
  ERROR = 'ERROR',
  INITIALIZING = 'INITIALIZING'
}

export interface ScanResult {
  barcode: string;
  type: BarcodeType;
  timestamp: Date;
  quality?: number;
}

export enum BarcodeType {
  EAN13 = 'EAN13',
  EAN8 = 'EAN8',
  UPC_A = 'UPC_A',
  UPC_E = 'UPC_E',
  CODE128 = 'CODE128',
  CODE39 = 'CODE39',
  QR_CODE = 'QR_CODE'
}

export interface CardReadResult {
  cardNumber?: string;
  cardType: CardType;
  expiryDate?: string;
  cardholderName?: string;
  track1Data?: string;
  track2Data?: string;
  emvData?: Record<string, string | number>;
  timestamp: Date;
}

export enum CardType {
  CREDIT = 'CREDIT',
  DEBIT = 'DEBIT',
  PREPAID = 'PREPAID',
  GIFT_CARD = 'GIFT_CARD',
  LOYALTY = 'LOYALTY'
}

// Event data types
export interface HardwareEventData {
  device: HardwareDevice;
  timestamp: Date;
  [key: string]: unknown;
}

export interface HeartbeatEventData extends HardwareEventData {
  status: DeviceStatus;
}

export interface DrawerEventData extends HardwareEventData {
  isOpen?: boolean;
}

export interface ScanEventData extends HardwareEventData {
  barcode: string;
  type: BarcodeType;
  quality?: number;
}

export interface PaymentEventData extends HardwareEventData {
  success: boolean;
  amount: number;
  cardData: CardReadResult;
  transactionId?: string;
}

// Event callback types
export type HardwareEventCallback = (data: HardwareEventData) => void;

// Base hardware interface
export abstract class HardwareDriver {
  protected device: HardwareDevice;
  protected eventListeners: Map<string, HardwareEventCallback[]> = new Map();

  constructor(device: HardwareDevice) {
    this.device = device;
  }

  abstract connect(): Promise<boolean>;
  abstract disconnect(): Promise<boolean>;
  abstract getStatus(): DeviceStatus;
  abstract test(): Promise<boolean>;

  // Public getter for device info
  getDevice(): HardwareDevice {
    return this.device;
  }

  // Event system
  on(event: string, callback: HardwareEventCallback): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)?.push(callback);
  }

  off(event: string, callback: HardwareEventCallback): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  protected emit(event: string, data: HardwareEventData): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }

  // Health monitoring
  startHeartbeat(intervalMs: number = 5000): void {
    setInterval(() => {
      this.device.lastHeartbeat = new Date();
      this.emit('heartbeat', { 
        device: this.device, 
        status: this.getStatus(),
        timestamp: new Date()
      });
    }, intervalMs);
  }
}

// Barcode Scanner Driver
export class BarcodeScannerDriver extends HardwareDriver {
  private isScanning = false;
  private scanBuffer = '';

  async connect(): Promise<boolean> {
    try {
      console.log(`Connecting to barcode scanner: ${this.device.name}`);
      
      // Simulate hardware connection based on type
      switch (this.device.connectionType) {
        case ConnectionType.USB:
          return this.connectUSB();
        case ConnectionType.SERIAL:
          return this.connectSerial();
        case ConnectionType.BLUETOOTH:
          return this.connectBluetooth();
        default:
          throw new Error(`Unsupported connection type: ${this.device.connectionType}`);
      }
    } catch (error) {
      console.error('Barcode scanner connection failed:', error);
      this.device.status = DeviceStatus.ERROR;
      this.device.error = error instanceof Error ? error.message : 'Connection failed';
      return false;
    }
  }

  async disconnect(): Promise<boolean> {
    this.isScanning = false;
    this.device.status = DeviceStatus.DISCONNECTED;
    console.log('Barcode scanner disconnected');
    return true;
  }

  getStatus(): DeviceStatus {
    return this.device.status;
  }

  async test(): Promise<boolean> {
    if (this.device.status !== DeviceStatus.CONNECTED) {
      return false;
    }

    // Simulate test scan
    setTimeout(() => {
      this.emit('scan', {
        device: this.device,
        barcode: '1234567890123',
        type: BarcodeType.EAN13,
        timestamp: new Date(),
        quality: 95
      });
    }, 100);

    return true;
  }

  startScanning(): void {
    if (this.device.status !== DeviceStatus.CONNECTED) {
      throw new Error('Scanner not connected');
    }

    this.isScanning = true;
    console.log('Barcode scanning started');
    this.emit('scanStart', { device: this.device, timestamp: new Date() });

    // In real implementation, this would listen to hardware events
    this.simulateScanning();
  }

  stopScanning(): void {
    this.isScanning = false;
    console.log('Barcode scanning stopped');
    this.emit('scanStop', { device: this.device, timestamp: new Date() });
  }

  private async connectUSB(): Promise<boolean> {
    // Mock USB connection
    await this.delay(500);
    this.device.status = DeviceStatus.CONNECTED;
    console.log('USB barcode scanner connected');
    return true;
  }

  private async connectSerial(): Promise<boolean> {
    // Mock Serial connection
    await this.delay(800);
    this.device.status = DeviceStatus.CONNECTED;
    console.log('Serial barcode scanner connected');
    return true;
  }

  private async connectBluetooth(): Promise<boolean> {
    // Mock Bluetooth connection
    await this.delay(2000);
    this.device.status = DeviceStatus.CONNECTED;
    console.log('Bluetooth barcode scanner connected');
    return true;
  }

  private simulateScanning(): void {
    // Simulate keyboard input for barcode scanners that act as HID devices
    if (typeof window !== 'undefined') {
      const handleKeyPress = (event: KeyboardEvent) => {
        if (!this.isScanning) return;

        if (event.key === 'Enter') {
          // Process complete barcode
          if (this.scanBuffer.length > 0) {
            const scanResult: ScanResult = {
              barcode: this.scanBuffer,
              type: this.detectBarcodeType(this.scanBuffer),
              timestamp: new Date(),
              quality: 98
            };
            
            this.emit('scan', {
              device: this.device,
              barcode: scanResult.barcode,
              type: scanResult.type,
              timestamp: scanResult.timestamp,
              quality: scanResult.quality
            });
            this.scanBuffer = '';
          }
        } else if (event.key.length === 1) {
          // Add character to buffer
          this.scanBuffer += event.key;
        }
      };

      window.addEventListener('keypress', handleKeyPress);
      
      // Clean up listener when scanning stops
      const cleanup = () => {
        window.removeEventListener('keypress', handleKeyPress);
      };
      
      this.on('scanStop', cleanup);
    }
  }

  private detectBarcodeType(barcode: string): BarcodeType {
    if (barcode.length === 13 && /^\d+$/.test(barcode)) {
      return BarcodeType.EAN13;
    } else if (barcode.length === 8 && /^\d+$/.test(barcode)) {
      return BarcodeType.EAN8;
    } else if (barcode.length === 12 && /^\d+$/.test(barcode)) {
      return BarcodeType.UPC_A;
    } else if (/^[A-Z0-9\-. $\/+%]+$/.test(barcode)) {
      return BarcodeType.CODE39;
    } else {
      return BarcodeType.CODE128;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Cash Drawer Driver
export class CashDrawerDriver extends HardwareDriver {
  private isOpen = false;

  async connect(): Promise<boolean> {
    try {
      console.log(`Connecting to cash drawer: ${this.device.name}`);
      await this.delay(300);
      this.device.status = DeviceStatus.CONNECTED;
      return true;
    } catch (error) {
      console.error('Cash drawer connection failed:', error);
      this.device.status = DeviceStatus.ERROR;
      return false;
    }
  }

  async disconnect(): Promise<boolean> {
    this.device.status = DeviceStatus.DISCONNECTED;
    return true;
  }

  getStatus(): DeviceStatus {
    return this.device.status;
  }

  async test(): Promise<boolean> {
    if (this.device.status !== DeviceStatus.CONNECTED) {
      return false;
    }

    // Test by opening and closing drawer
    await this.open();
    await this.delay(1000);
    this.isOpen = false; // Simulate manual close
    return true;
  }

  async open(): Promise<boolean> {
    if (this.device.status !== DeviceStatus.CONNECTED) {
      throw new Error('Cash drawer not connected');
    }

    console.log('Opening cash drawer...');
    
    // Send ESC/POS command to open drawer (real implementation)
    // This would send: ESC + 'p' + 0 + 25 + 250 (\x1B\x70\x00\x19\xFA)
    
    this.isOpen = true;
    this.emit('drawerOpened', { 
      device: this.device, 
      timestamp: new Date(),
      isOpen: true
    });
    
    return true;
  }

  async close(): Promise<boolean> {
    // Note: Most cash drawers don't have electronic close - manual operation
    this.isOpen = false;
    this.emit('drawerClosed', { 
      device: this.device, 
      timestamp: new Date(),
      isOpen: false
    });
    return true;
  }

  isDrawerOpen(): boolean {
    return this.isOpen;
  }

  // Monitor drawer status (if supported by hardware)
  monitorStatus(): void {
    setInterval(() => {
      // In real implementation, query drawer status
      const status = this.checkDrawerStatus();
      if (status !== this.isOpen) {
        this.isOpen = status;
        this.emit(status ? 'drawerOpened' : 'drawerClosed', {
          device: this.device,
          timestamp: new Date()
        });
      }
    }, 1000);
  }

  private checkDrawerStatus(): boolean {
    // Mock status check - in real implementation, query hardware
    return this.isOpen;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Card Reader Driver
export class CardReaderDriver extends HardwareDriver {
  private isReading = false;

  async connect(): Promise<boolean> {
    try {
      console.log(`Connecting to card reader: ${this.device.name}`);
      await this.delay(1000);
      this.device.status = DeviceStatus.CONNECTED;
      return true;
    } catch (error) {
      console.error('Card reader connection failed:', error);
      this.device.status = DeviceStatus.ERROR;
      return false;
    }
  }

  async disconnect(): Promise<boolean> {
    this.isReading = false;
    this.device.status = DeviceStatus.DISCONNECTED;
    return true;
  }

  getStatus(): DeviceStatus {
    return this.device.status;
  }

  async test(): Promise<boolean> {
    if (this.device.status !== DeviceStatus.CONNECTED) {
      return false;
    }

    // Simulate test card read
    setTimeout(() => {
      this.emit('cardRead', {
        device: this.device,
        cardType: CardType.CREDIT,
        timestamp: new Date(),
        cardNumber: '**** **** **** 1234'
      });
    }, 500);

    return true;
  }

  startReading(): void {
    if (this.device.status !== DeviceStatus.CONNECTED) {
      throw new Error('Card reader not connected');
    }

    this.isReading = true;
    console.log('Card reader activated - waiting for card...');
    this.emit('readingStarted', { device: this.device, timestamp: new Date() });
  }

  stopReading(): void {
    this.isReading = false;
    console.log('Card reader deactivated');
    this.emit('readingStopped', { device: this.device, timestamp: new Date() });
  }

  async processPayment(amount: number, cardData: CardReadResult): Promise<boolean> {
    if (!this.isReading) {
      throw new Error('Card reader not active');
    }

    console.log(`Processing payment of ₹${amount} with card ${cardData.cardNumber}`);
    
    // Simulate payment processing
    await this.delay(2000);
    
    const success = Math.random() > 0.1; // 90% success rate
    
    this.emit('paymentResult', {
      device: this.device,
      success,
      amount,
      cardData,
      transactionId: success ? this.generateTransactionId() : null,
      timestamp: new Date()
    });

    return success;
  }

  private generateTransactionId(): string {
    return 'TXN' + Date.now().toString(36).toUpperCase();
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Customer Display Driver
export class CustomerDisplayDriver extends HardwareDriver {
  private currentMessage = '';

  async connect(): Promise<boolean> {
    try {
      console.log(`Connecting to customer display: ${this.device.name}`);
      await this.delay(500);
      this.device.status = DeviceStatus.CONNECTED;
      await this.showWelcomeMessage();
      return true;
    } catch (error) {
      console.error('Customer display connection failed:', error);
      this.device.status = DeviceStatus.ERROR;
      return false;
    }
  }

  async disconnect(): Promise<boolean> {
    this.device.status = DeviceStatus.DISCONNECTED;
    return true;
  }

  getStatus(): DeviceStatus {
    return this.device.status;
  }

  async test(): Promise<boolean> {
    if (this.device.status !== DeviceStatus.CONNECTED) {
      return false;
    }

    await this.displayMessage('TEST MESSAGE', 'System Test OK');
    await this.delay(2000);
    await this.showWelcomeMessage();
    return true;
  }

  async displayMessage(line1: string, line2: string = ''): Promise<void> {
    if (this.device.status !== DeviceStatus.CONNECTED) {
      throw new Error('Customer display not connected');
    }

    this.currentMessage = `${line1}\n${line2}`;
    console.log(`Customer Display:\n${line1}\n${line2}`);
    
    this.emit('messageDisplayed', {
      device: this.device,
      line1,
      line2,
      timestamp: new Date()
    });
  }

  async showTotal(amount: number): Promise<void> {
    const formattedAmount = `₹${amount.toFixed(2)}`;
    await this.displayMessage('TOTAL AMOUNT', formattedAmount);
  }

  async showWelcomeMessage(): Promise<void> {
    await this.displayMessage('WELCOME', 'Thank You');
  }

  async showItemAdded(itemName: string, price: number): Promise<void> {
    await this.displayMessage(itemName, `₹${price.toFixed(2)}`);
  }

  async showPaymentPrompt(amount: number): Promise<void> {
    await this.displayMessage('AMOUNT DUE', `₹${amount.toFixed(2)}`);
  }

  async showThankYou(): Promise<void> {
    await this.displayMessage('THANK YOU', 'Please Visit Again');
  }

  async clearDisplay(): Promise<void> {
    await this.displayMessage('', '');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Hardware Manager - Coordinates all devices
export class POSHardwareManager {
  private devices: Map<string, HardwareDriver> = new Map();
  private eventListeners: Map<string, HardwareEventCallback[]> = new Map();

  // Register a hardware device
  registerDevice(device: HardwareDevice): HardwareDriver {
    let driver: HardwareDriver;

    switch (device.type) {
      case HardwareType.BARCODE_SCANNER:
        driver = new BarcodeScannerDriver(device);
        break;
      case HardwareType.CASH_DRAWER:
        driver = new CashDrawerDriver(device);
        break;
      case HardwareType.CARD_READER:
        driver = new CardReaderDriver(device);
        break;
      case HardwareType.CUSTOMER_DISPLAY:
        driver = new CustomerDisplayDriver(device);
        break;
      case HardwareType.RECEIPT_PRINTER:
        // Use existing receipt printer from previous implementation
        throw new Error('Receipt printer already implemented in receipt system');
      default:
        throw new Error(`Unsupported device type: ${device.type}`);
    }

    // Forward all driver events to manager
    ['scan', 'cardRead', 'drawerOpened', 'drawerClosed', 'messageDisplayed', 'paymentResult'].forEach(event => {
      driver.on(event, (data: HardwareEventData) => this.emit(event, { ...data, deviceId: device.id }));
    });

    this.devices.set(device.id, driver);
    console.log(`Hardware device registered: ${device.name} (${device.type})`);
    
    return driver;
  }

  // Get device by ID
  getDevice(deviceId: string): HardwareDriver | undefined {
    return this.devices.get(deviceId);
  }

  // Get devices by type
  getDevicesByType(type: HardwareType): HardwareDriver[] {
    return Array.from(this.devices.values()).filter(driver => 
      driver.getDevice().type === type
    );
  }

  // Connect all devices
  async connectAll(): Promise<boolean> {
    const promises = Array.from(this.devices.values()).map(device => device.connect());
    const results = await Promise.all(promises);
    return results.every(result => result);
  }

  // Disconnect all devices
  async disconnectAll(): Promise<boolean> {
    const promises = Array.from(this.devices.values()).map(device => device.disconnect());
    const results = await Promise.all(promises);
    return results.every(result => result);
  }

  // Test all devices
  async testAll(): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};
    
    for (const [deviceId, driver] of this.devices) {
      try {
        results[deviceId] = await driver.test();
      } catch (error) {
        console.error(`Test failed for device ${deviceId}:`, error);
        results[deviceId] = false;
      }
    }
    
    return results;
  }

  // Event system
  on(event: string, callback: HardwareEventCallback): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)?.push(callback);
  }

  off(event: string, callback: HardwareEventCallback): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: HardwareEventData): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }

  // Get system status
  getSystemStatus(): Record<string, DeviceStatus> {
    const status: Record<string, DeviceStatus> = {};
    this.devices.forEach((driver, deviceId) => {
      status[deviceId] = driver.getStatus();
    });
    return status;
  }

  // Remove device
  unregisterDevice(deviceId: string): boolean {
    const driver = this.devices.get(deviceId);
    if (driver) {
      driver.disconnect();
      this.devices.delete(deviceId);
      console.log(`Hardware device unregistered: ${deviceId}`);
      return true;
    }
    return false;
  }
}

// Export singleton instance
export const hardwareManager = new POSHardwareManager();