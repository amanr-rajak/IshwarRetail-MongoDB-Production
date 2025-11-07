"use client"

import { useEffect } from 'react'

export function WebSocketErrorHandler() {
  useEffect(() => {
    // Suppress WebSocket connection errors in development
    if (typeof window !== 'undefined') {
      const originalError = console.error
      console.error = (...args: unknown[]) => {
        // Filter out common WebSocket/HMR errors
        const errorString = args.join(' ')
        if (
          errorString.includes('WebSocket') ||
          errorString.includes('ws://') ||
          errorString.includes('sockjs') ||
          errorString.includes('[HMR]') ||
          errorString.includes('Failed to fetch') ||
          errorString.includes('net::ERR_')
        ) {
          // Silently ignore these errors in development
          return
        }
        originalError.apply(console, args)
      }

      // Handle WebSocket connection errors globally
      window.addEventListener('error', (event) => {
        if (
          event.message?.includes('WebSocket') ||
          event.message?.includes('Failed to fetch')
        ) {
          event.preventDefault()
        }
      })

      // Handle unhandled promise rejections related to WebSocket
      window.addEventListener('unhandledrejection', (event) => {
        if (
          event.reason?.message?.includes('WebSocket') ||
          event.reason?.message?.includes('Failed to fetch')
        ) {
          event.preventDefault()
        }
      })
    }
  }, [])

  return null
}
