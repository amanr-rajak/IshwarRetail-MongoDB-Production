import { Server as SocketIOServer } from 'socket.io'
import { NextApiResponse } from 'next'
import { Server as HTTPServer } from 'http'
import { Socket as NetSocket } from 'net'

export interface SocketServer extends HTTPServer {
  io?: SocketIOServer
}

export interface SocketWithIO extends NetSocket {
  server: SocketServer
}

export interface NextApiResponseServerIO extends NextApiResponse {
  socket: SocketWithIO
}

// Inventory update event types
export interface InventoryUpdateEvent {
  action: 'create' | 'update' | 'delete' | 'adjust' | 'transfer'
  inventory: {
    id: string
    itemId: string
    storeId: string
    quantity: number
    item?: {
      id: string
      name: string
      sku: string
    }
  }
  storeId?: string
}

// Sale update event types
export interface SaleUpdateEvent {
  action: 'create' | 'update' | 'cancel'
  sale: {
    id: string
    saleNumber: string
    total: number
    storeId: string
  }
  storeId: string
}

// Stock alert event types
export interface StockAlertEvent {
  type: 'low' | 'out' | 'expiring'
  item: {
    id: string
    name: string
    sku: string
    quantity: number
  }
  storeId: string
}
