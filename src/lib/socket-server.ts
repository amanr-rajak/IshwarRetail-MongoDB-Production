import { Server as HTTPServer } from 'http'
import { Server as SocketIOServer } from 'socket.io'
import { Socket } from 'socket.io'
import { InventoryUpdateEvent, SaleUpdateEvent, StockAlertEvent } from '@/types/socket'

let io: SocketIOServer | null = null

export const initSocketServer = (httpServer: HTTPServer) => {
  if (io) {
    return io
  }

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXTAUTH_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    },
    path: '/api/socket',
    transports: ['websocket', 'polling']
  })

  io.on('connection', (socket: Socket) => {
    console.log('✅ Client connected:', socket.id)

    // Join room for specific store updates
    socket.on('join-store', (storeId: string) => {
      socket.join(`store-${storeId}`)
      console.log(`📦 Socket ${socket.id} joined store-${storeId}`)
    })

    // Leave store room
    socket.on('leave-store', (storeId: string) => {
      socket.leave(`store-${storeId}`)
      console.log(`👋 Socket ${socket.id} left store-${storeId}`)
    })

    // Join inventory updates room
    socket.on('join-inventory', () => {
      socket.join('inventory-updates')
      console.log(`📊 Socket ${socket.id} joined inventory-updates`)
    })

    socket.on('disconnect', () => {
      console.log('❌ Client disconnected:', socket.id)
    })
  })

  return io
}

export const getIO = (): SocketIOServer | null => {
  return io
}

// Event emitters for various updates
export const emitInventoryUpdate = (data: InventoryUpdateEvent) => {
  if (!io) return

  // Emit to inventory updates room
  io.to('inventory-updates').emit('inventory:update', data)

  // Emit to specific store room if storeId provided
  if (data.storeId) {
    io.to(`store-${data.storeId}`).emit('inventory:update', data)
  }

  console.log('📡 Emitted inventory update:', data.action)
}

export const emitSaleUpdate = (data: SaleUpdateEvent) => {
  if (!io) return

  io.to(`store-${data.storeId}`).emit('sale:update', data)
  io.emit('sales:update', data)

  console.log('🛒 Emitted sale update:', data.action)
}

export const emitStockAlert = (data: StockAlertEvent) => {
  if (!io) return

  io.to(`store-${data.storeId}`).emit('stock:alert', data)

  console.log('⚠️ Emitted stock alert:', data.type)
}
