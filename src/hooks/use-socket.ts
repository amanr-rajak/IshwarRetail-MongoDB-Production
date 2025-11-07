"use client"

import { useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { InventoryUpdateEvent, SaleUpdateEvent, StockAlertEvent } from '@/types/socket'

let socket: Socket | null = null

export const useSocket = () => {
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    // Initialize socket connection
    const initSocket = async () => {
      // Fetch to initialize socket server
      await fetch('/api/socket')

      if (!socket) {
        socket = io({
          path: '/api/socket',
          transports: ['websocket', 'polling']
        })

        socket.on('connect', () => {
          console.log('✅ Connected to Socket.io server')
          setIsConnected(true)
        })

        socket.on('disconnect', () => {
          console.log('❌ Disconnected from Socket.io server')
          setIsConnected(false)
        })

        socket.on('connect_error', (error) => {
          console.error('Socket connection error:', error)
        })
      }
    }

    initSocket()

    return () => {
      if (socket) {
        socket.off('connect')
        socket.off('disconnect')
        socket.off('connect_error')
      }
    }
  }, [])

  return { socket, isConnected }
}

// Hook for inventory updates
export const useInventoryUpdates = (
  callback: (data: InventoryUpdateEvent) => void,
  storeId?: string
) => {
  const { socket, isConnected } = useSocket()

  useEffect(() => {
    if (!socket || !isConnected) return

    // Join inventory updates room
    socket.emit('join-inventory')

    // Join specific store room if provided
    if (storeId) {
      socket.emit('join-store', storeId)
    }

    // Listen for inventory updates
    socket.on('inventory:update', callback)

    return () => {
      socket.off('inventory:update', callback)
      socket.emit('leave-inventory')
      if (storeId) {
        socket.emit('leave-store', storeId)
      }
    }
  }, [socket, isConnected, callback, storeId])

  return { socket, isConnected }
}

// Hook for sale updates
export const useSaleUpdates = (
  callback: (data: SaleUpdateEvent) => void,
  storeId?: string
) => {
  const { socket, isConnected } = useSocket()

  useEffect(() => {
    if (!socket || !isConnected) return

    if (storeId) {
      socket.emit('join-store', storeId)
    }

    socket.on('sale:update', callback)
    socket.on('sales:update', callback)

    return () => {
      socket.off('sale:update', callback)
      socket.off('sales:update', callback)
      if (storeId) {
        socket.emit('leave-store', storeId)
      }
    }
  }, [socket, isConnected, callback, storeId])

  return { socket, isConnected }
}

// Hook for stock alerts
export const useStockAlerts = (
  callback: (data: StockAlertEvent) => void,
  storeId?: string
) => {
  const { socket, isConnected } = useSocket()

  useEffect(() => {
    if (!socket || !isConnected) return

    if (storeId) {
      socket.emit('join-store', storeId)
    }

    socket.on('stock:alert', callback)

    return () => {
      socket.off('stock:alert', callback)
      if (storeId) {
        socket.emit('leave-store', storeId)
      }
    }
  }, [socket, isConnected, callback, storeId])

  return { socket, isConnected }
}
