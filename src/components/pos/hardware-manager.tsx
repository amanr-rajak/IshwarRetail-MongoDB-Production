"use client"

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Scan, 
  Printer, 
  CreditCard, 
  DollarSign, 
  Monitor, 
  Scale,
  Wifi, 
  Usb, 
  Bluetooth,
  Settings,
  Play,
  Pause,
  TestTube,
  Plus
} from "lucide-react";
import { toast } from "sonner";
import { 
  hardwareManager,
  HardwareDevice,
  HardwareType,
  ConnectionType,
  DeviceStatus,
  BarcodeScannerDriver,
  CashDrawerDriver,
  CardReaderDriver,
  CustomerDisplayDriver,
  ScanResult,
  CardReadResult,
  BarcodeType,
  CardType,
  HardwareConfig
} from "@/lib/hardware-manager";

interface HardwareManagerProps {
  terminalId?: string;
}

interface DeviceFormData {
  name: string;
  type: HardwareType;
  connectionType: ConnectionType;
  config: HardwareConfig;
}

const deviceIcons = {
  [HardwareType.BARCODE_SCANNER]: Scan,
  [HardwareType.RECEIPT_PRINTER]: Printer,
  [HardwareType.CASH_DRAWER]: DollarSign,
  [HardwareType.CARD_READER]: CreditCard,
  [HardwareType.CUSTOMER_DISPLAY]: Monitor,
  [HardwareType.SCALE]: Scale
};

const connectionIcons = {
  [ConnectionType.USB]: Usb,
  [ConnectionType.SERIAL]: Settings,
  [ConnectionType.BLUETOOTH]: Bluetooth,
  [ConnectionType.NETWORK]: Wifi,
  [ConnectionType.WIFI]: Wifi
};

const statusColors = {
  [DeviceStatus.CONNECTED]: 'default',
  [DeviceStatus.DISCONNECTED]: 'secondary',
  [DeviceStatus.ERROR]: 'destructive',
  [DeviceStatus.INITIALIZING]: 'outline'
} as const;

export default function HardwareManagerComponent({ }: HardwareManagerProps) {
  const [devices, setDevices] = useState<Map<string, HardwareDevice>>(new Map());
  const [systemStatus, setSystemStatus] = useState<Record<string, DeviceStatus>>({});
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [cardResults, setCardResults] = useState<CardReadResult[]>([]);
  const [activeScanner, setActiveScanner] = useState<string | null>(null);
  const [activeCardReader, setActiveCardReader] = useState<string | null>(null);

  const [formData, setFormData] = useState<DeviceFormData>({
    name: '',
    type: HardwareType.BARCODE_SCANNER,
    connectionType: ConnectionType.USB,
    config: {}
  });

  const initializeDefaultDevices = () => {
    const defaultDevices: HardwareDevice[] = [
      {
        id: 'scanner001',
        name: 'Honeywell Barcode Scanner',
        type: HardwareType.BARCODE_SCANNER,
        connectionType: ConnectionType.USB,
        status: DeviceStatus.DISCONNECTED,
        config: { port: 'USB001', timeout: 5000 }
      },
      {
        id: 'drawer001',
        name: 'Cash Drawer',
        type: HardwareType.CASH_DRAWER,
        connectionType: ConnectionType.SERIAL,
        status: DeviceStatus.DISCONNECTED,
        config: { port: 'COM1', baudRate: 9600 }
      },
      {
        id: 'cardreader001',
        name: 'Verifone Card Reader',
        type: HardwareType.CARD_READER,
        connectionType: ConnectionType.NETWORK,
        status: DeviceStatus.DISCONNECTED,
        config: { 
          port: '192.168.1.100',
          timeout: 10000,
          retries: 3
        }
      },
      {
        id: 'display001',
        name: 'Customer Display',
        type: HardwareType.CUSTOMER_DISPLAY,
        connectionType: ConnectionType.SERIAL,
        status: DeviceStatus.DISCONNECTED,
        config: { port: 'COM2', baudRate: 9600 }
      }
    ];

    const deviceMap = new Map<string, HardwareDevice>();
    defaultDevices.forEach(device => {
      hardwareManager.registerDevice(device);
      deviceMap.set(device.id, device);
    });

    setDevices(deviceMap);
  };

  const updateSystemStatus = () => {
    const status = hardwareManager.getSystemStatus();
    setSystemStatus(status);
  };

  useEffect(() => {
    // Initialize default devices asynchronously
    setTimeout(() => {
      initializeDefaultDevices();
    }, 0);

    // Set up event listeners
    const handleScan = (data: Record<string, unknown>) => {
      if (data.barcode) {
        setScanResults(prev => [{
          barcode: String(data.barcode),
          type: String(data.type) as BarcodeType,
          timestamp: (data.timestamp as Date) || new Date(),
          quality: Number(data.quality) || 0
        }, ...prev.slice(0, 4)]);
        toast.success(`Barcode scanned: ${data.barcode}`);
      }
    };

    const handleCardRead = (data: Record<string, unknown>) => {
      if (data.cardNumber) {
        setCardResults(prev => [{
          cardNumber: String(data.cardNumber),
          cardType: String(data.cardType) as CardType,
          timestamp: (data.timestamp as Date) || new Date(),
          expiryDate: data.expiryDate as string,
          cardholderName: data.cardholderName as string
        }, ...prev.slice(0, 4)]);
        toast.success(`Card read: ${data.cardNumber}`);
      }
    };

    hardwareManager.on('scan', handleScan);
    hardwareManager.on('cardRead', handleCardRead);

    // Update system status periodically
    const statusInterval = setInterval(updateSystemStatus, 2000);

    return () => {
      hardwareManager.off('scan', handleScan);
      hardwareManager.off('cardRead', handleCardRead);
      clearInterval(statusInterval);
    };
  }, []);



  const connectDevice = async (deviceId: string) => {
    try {
      const driver = hardwareManager.getDevice(deviceId);
      if (driver) {
        const success = await driver.connect();
        if (success) {
          toast.success(`Device connected successfully`);
        } else {
          toast.error(`Failed to connect device`);
        }
        updateSystemStatus();
      }
    } catch (error) {
      toast.error(`Connection error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const disconnectDevice = async (deviceId: string) => {
    try {
      const driver = hardwareManager.getDevice(deviceId);
      if (driver) {
        await driver.disconnect();
        toast.success(`Device disconnected`);
        
        // Stop active operations
        if (activeScanner === deviceId) {
          setActiveScanner(null);
        }
        if (activeCardReader === deviceId) {
          setActiveCardReader(null);
        }
        
        updateSystemStatus();
      }
    } catch (error) {
      toast.error(`Disconnect error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const testDevice = async (deviceId: string) => {
    try {
      const driver = hardwareManager.getDevice(deviceId);
      if (driver) {
        const success = await driver.test();
        if (success) {
          toast.success(`Device test completed successfully`);
        } else {
          toast.error(`Device test failed`);
        }
      }
    } catch (error) {
      toast.error(`Test error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const startScanning = (deviceId: string) => {
    try {
      const driver = hardwareManager.getDevice(deviceId) as BarcodeScannerDriver;
      if (driver && systemStatus[deviceId] === DeviceStatus.CONNECTED) {
        driver.startScanning();
        setActiveScanner(deviceId);
        toast.success('Barcode scanning started');
      }
    } catch (error) {
      toast.error(`Scan error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const stopScanning = (deviceId: string) => {
    try {
      const driver = hardwareManager.getDevice(deviceId) as BarcodeScannerDriver;
      if (driver) {
        driver.stopScanning();
        setActiveScanner(null);
        toast.success('Barcode scanning stopped');
      }
    } catch (error) {
      toast.error(`Stop scan error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const openCashDrawer = async (deviceId: string) => {
    try {
      const driver = hardwareManager.getDevice(deviceId) as CashDrawerDriver;
      if (driver && systemStatus[deviceId] === DeviceStatus.CONNECTED) {
        await driver.open();
        toast.success('Cash drawer opened');
      }
    } catch (error) {
      toast.error(`Drawer error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const startCardReading = (deviceId: string) => {
    try {
      const driver = hardwareManager.getDevice(deviceId) as CardReaderDriver;
      if (driver && systemStatus[deviceId] === DeviceStatus.CONNECTED) {
        driver.startReading();
        setActiveCardReader(deviceId);
        toast.success('Card reader activated');
      }
    } catch (error) {
      toast.error(`Card reader error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const stopCardReading = (deviceId: string) => {
    try {
      const driver = hardwareManager.getDevice(deviceId) as CardReaderDriver;
      if (driver) {
        driver.stopReading();
        setActiveCardReader(null);
        toast.success('Card reader deactivated');
      }
    } catch (error) {
      toast.error(`Card reader error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const sendDisplayMessage = async (deviceId: string) => {
    try {
      const driver = hardwareManager.getDevice(deviceId) as CustomerDisplayDriver;
      if (driver && systemStatus[deviceId] === DeviceStatus.CONNECTED) {
        await driver.displayMessage('WELCOME', 'System Ready');
        toast.success('Message sent to display');
      }
    } catch (error) {
      toast.error(`Display error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const addDevice = () => {
    const newDevice: HardwareDevice = {
      id: `device_${Date.now()}`,
      name: formData.name,
      type: formData.type,
      connectionType: formData.connectionType,
      status: DeviceStatus.DISCONNECTED,
      config: formData.config
    };

    hardwareManager.registerDevice(newDevice);
    setDevices(prev => new Map(prev.set(newDevice.id, newDevice)));
    
    setIsAddDialogOpen(false);
    setFormData({
      name: '',
      type: HardwareType.BARCODE_SCANNER,
      connectionType: ConnectionType.USB,
      config: {}
    });
    
    toast.success('Device added successfully');
  };

  const removeDevice = (deviceId: string) => {
    hardwareManager.unregisterDevice(deviceId);
    setDevices(prev => {
      const newMap = new Map(prev);
      newMap.delete(deviceId);
      return newMap;
    });
    toast.success('Device removed successfully');
  };

  const renderDeviceCard = (device: HardwareDevice) => {
    const DeviceIcon = deviceIcons[device.type];
    const ConnectionIcon = connectionIcons[device.connectionType];
    const status = systemStatus[device.id] || device.status;
    const isConnected = status === DeviceStatus.CONNECTED;

    return (
      <Card key={device.id} className="relative">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <DeviceIcon className="h-5 w-5" />
              <CardTitle className="text-sm font-medium">{device.name}</CardTitle>
            </div>
            <div className="flex items-center space-x-2">
              <ConnectionIcon className="h-4 w-4 text-gray-500" />
              <Badge variant={statusColors[status]}>{status}</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-xs text-gray-600">
            Type: {device.type.replace('_', ' ')}
          </div>
          
          {/* Connection Controls */}
          <div className="flex space-x-2">
            {!isConnected ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => connectDevice(device.id)}
              >
                Connect
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => disconnectDevice(device.id)}
              >
                Disconnect
              </Button>
            )}
            
            <Button
              size="sm"
              variant="outline"
              onClick={() => testDevice(device.id)}
              disabled={!isConnected}
            >
              <TestTube className="h-4 w-4" />
            </Button>
          </div>

          {/* Device-specific controls */}
          {device.type === HardwareType.BARCODE_SCANNER && isConnected && (
            <div className="flex space-x-2">
              {activeScanner !== device.id ? (
                <Button
                  size="sm"
                  onClick={() => startScanning(device.id)}
                >
                  <Play className="h-4 w-4 mr-1" />
                  Start Scan
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => stopScanning(device.id)}
                >
                  <Pause className="h-4 w-4 mr-1" />
                  Stop Scan
                </Button>
              )}
            </div>
          )}

          {device.type === HardwareType.CASH_DRAWER && isConnected && (
            <Button
              size="sm"
              onClick={() => openCashDrawer(device.id)}
            >
              Open Drawer
            </Button>
          )}

          {device.type === HardwareType.CARD_READER && isConnected && (
            <div className="flex space-x-2">
              {activeCardReader !== device.id ? (
                <Button
                  size="sm"
                  onClick={() => startCardReading(device.id)}
                >
                  <Play className="h-4 w-4 mr-1" />
                  Activate
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => stopCardReading(device.id)}
                >
                  <Pause className="h-4 w-4 mr-1" />
                  Deactivate
                </Button>
              )}
            </div>
          )}

          {device.type === HardwareType.CUSTOMER_DISPLAY && isConnected && (
            <Button
              size="sm"
              onClick={() => sendDisplayMessage(device.id)}
            >
              Test Message
            </Button>
          )}

          {/* Remove button */}
          <div className="pt-2 border-t">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => removeDevice(device.id)}
              className="text-red-600 hover:text-red-700"
            >
              Remove
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Hardware Manager</h2>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Device
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Hardware Device</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Device Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="Enter device name"
                />
              </div>
              
              <div>
                <Label>Device Type</Label>
                <Select 
                  value={formData.type} 
                  onValueChange={(value) => setFormData({...formData, type: value as HardwareType})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(HardwareType).map(type => (
                      <SelectItem key={type} value={type}>
                        {type.replace('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Connection Type</Label>
                <Select 
                  value={formData.connectionType} 
                  onValueChange={(value) => setFormData({...formData, connectionType: value as ConnectionType})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(ConnectionType).map(type => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={addDevice}
                  disabled={!formData.name.trim()}
                >
                  Add Device
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="devices" className="space-y-6">
        <TabsList>
          <TabsTrigger value="devices">Devices</TabsTrigger>
          <TabsTrigger value="activity">Activity Log</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="devices">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from(devices.values()).map(device => renderDeviceCard(device))}
          </div>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Scans</CardTitle>
              </CardHeader>
              <CardContent>
                {scanResults.length > 0 ? (
                  <div className="space-y-2">
                    {scanResults.map((scan, index) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <span className="font-mono">{scan.barcode}</span>
                        <Badge variant="outline">{scan.type}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No scans yet</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Card Reads</CardTitle>
              </CardHeader>
              <CardContent>
                {cardResults.length > 0 ? (
                  <div className="space-y-2">
                    {cardResults.map((card, index) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <span className="font-mono">{card.cardNumber}</span>
                        <Badge variant="outline">{card.cardType}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No cards read yet</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Global Hardware Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Connection Timeout (ms)</Label>
                  <Input type="number" defaultValue="5000" />
                </div>
                <div>
                  <Label>Retry Attempts</Label>
                  <Input type="number" defaultValue="3" />
                </div>
              </div>
              
              <Separator />
              
              <div className="flex space-x-2">
                <Button onClick={() => hardwareManager.connectAll()}>
                  Connect All Devices
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => hardwareManager.disconnectAll()}
                >
                  Disconnect All Devices
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => hardwareManager.testAll()}
                >
                  Test All Devices
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}