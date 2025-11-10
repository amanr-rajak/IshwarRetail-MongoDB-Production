// Hardware Device Interface
export interface HardwareDevice {
  id: string
  name: string
  type: DeviceType
  status: DeviceStatus
  config: Record<string, unknown>
  connect(): Promise<boolean>
  disconnect(): Promise<boolean>
  test(): Promise<boolean>
  getStatus(): DeviceStatus
}

export type DeviceType = 'PRINTER' | 'CARD_READER' | 'BARCODE_SCANNER' | 'CASH_DRAWER' | 'DISPLAY'
export type DeviceStatus = 'CONNECTED' | 'DISCONNECTED' | 'ERROR' | 'BUSY' | 'READY'

// Printer Interface
export interface PrinterDevice extends HardwareDevice {
  print(content: string, options?: PrintOptions): Promise<boolean>
  printReceipt(receiptData: object): Promise<boolean>
  openCashDrawer(): Promise<boolean>
  cutPaper(): Promise<boolean>
}

export interface PrintOptions {
  copies?: number
  fontSize?: 'small' | 'medium' | 'large'
  alignment?: 'left' | 'center' | 'right'
  bold?: boolean
  underline?: boolean
}

// Card Reader Interface
export interface CardReaderDevice extends HardwareDevice {
  startTransaction(amount: number): Promise<TransactionResult>
  cancelTransaction(): Promise<boolean>
  getLastTransaction(): Promise<TransactionResult | null>
}

export interface TransactionResult {
  success: boolean
  transactionId?: string
  amount?: number
  cardType?: string
  last4Digits?: string
  authCode?: string
  error?: string
}

// Barcode Scanner Interface
export interface BarcodeScannerDevice extends HardwareDevice {
  startScanning(): Promise<boolean>
  stopScanning(): Promise<boolean>
  onScan(callback: (barcode: string) => void): void
  offScan(): void
}

// Cash Drawer Interface
export interface CashDrawerDevice extends HardwareDevice {
  open(): Promise<boolean>
  isOpen(): Promise<boolean>
  onStatusChange(callback: (isOpen: boolean) => void): void
}

// Hardware Manager
export class HardwareManager {
  private devices: Map<string, HardwareDevice> = new Map()
  private eventEmitter = new EventTarget()

  async registerDevice(device: HardwareDevice): Promise<boolean> {
    try {
      const connected = await device.connect()
      if (connected) {
        this.devices.set(device.id, device)
        this.emitEvent('device-registered', { device: device.id })
        return true
      }
      return false
    } catch (error) {
      console.error(`Failed to register device ${device.id}:`, error)
      return false
    }
  }

  async unregisterDevice(deviceId: string): Promise<boolean> {
    const device = this.devices.get(deviceId)
    if (device) {
      try {
        await device.disconnect()
        this.devices.delete(deviceId)
        this.emitEvent('device-unregistered', { device: deviceId })
        return true
      } catch (error) {
        console.error(`Failed to unregister device ${deviceId}:`, error)
        return false
      }
    }
    return false
  }

  getDevice<T extends HardwareDevice>(deviceId: string): T | null {
    return (this.devices.get(deviceId) as T) || null
  }

  getDevicesByType<T extends HardwareDevice>(type: DeviceType): T[] {
    return Array.from(this.devices.values()).filter(
      device => device.type === type
    ) as T[]
  }

  getAllDevices(): HardwareDevice[] {
    return Array.from(this.devices.values())
  }

  async testAllDevices(): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {}
    
    for (const [id, device] of this.devices) {
      try {
        results[id] = await device.test()
      } catch (error) {
        console.error(`Test failed for device ${id}:`, error)
        results[id] = false
      }
    }
    
    return results
  }

  onDeviceEvent(event: string, callback: (detail: unknown) => void): void {
    this.eventEmitter.addEventListener(event, (e) => callback((e as CustomEvent).detail))
  }

  private emitEvent(event: string, detail: unknown): void {
    this.eventEmitter.dispatchEvent(new CustomEvent(event, { detail }))
  }
}

// Singleton instance
export const hardwareManager = new HardwareManager()

// Device Status Monitoring
export class DeviceMonitor {
  private intervalId: NodeJS.Timeout | null = null
  private devices: HardwareDevice[] = []

  start(devices: HardwareDevice[], intervalMs: number = 5000): void {
    this.devices = devices
    
    this.intervalId = setInterval(async () => {
      for (const device of this.devices) {
        try {
          const status = device.getStatus()
          if (status === 'ERROR') {
            console.warn(`Device ${device.id} is in error state`)
            // Emit device error event
            console.error(`Device ${device.id} entered error state`)
          }
        } catch (error) {
          console.error(`Failed to check device ${device.id}:`, error)
        }
      }
    }, intervalMs)
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }
}

// Singleton device monitor
export const deviceMonitor = new DeviceMonitor()