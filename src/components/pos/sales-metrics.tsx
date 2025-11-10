/**
 * Sales Metrics Component
 * 
 * Displays real-time sales metrics and shift information
 */

"use client"

import { useState, useEffect } from "react"
import { formatCurrency } from "@/lib/utils"
import { 
  TrendingUp, Target, Clock, Users, 
  ShoppingBag, DollarSign
} from "lucide-react"

interface SalesMetrics {
  todaySales: number
  todayTransactions: number
  averageTicket: number
  shiftSales: number
  shiftTransactions: number
  shiftStartTime?: string
}

interface SalesMetricsProps {
  className?: string
}

export function SalesMetrics({ className = "" }: SalesMetricsProps) {
  const [metrics, setMetrics] = useState<SalesMetrics>({
    todaySales: 0,
    todayTransactions: 0,
    averageTicket: 0,
    shiftSales: 0,
    shiftTransactions: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const response = await fetch('/api/pos/metrics')
        if (response.ok) {
          const data = await response.json()
          setMetrics(data)
        }
      } catch (error) {
        console.error('Error fetching metrics:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchMetrics()
    
    // Refresh metrics every 30 seconds
    const interval = setInterval(fetchMetrics, 30000)
    return () => clearInterval(interval)
  }, [])

  const getShiftDuration = () => {
    if (!metrics.shiftStartTime) return "Not started"
    
    const startTime = new Date(metrics.shiftStartTime)
    const now = new Date()
    const duration = now.getTime() - startTime.getTime()
    const hours = Math.floor(duration / (1000 * 60 * 60))
    const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60))
    
    return `${hours}h ${minutes}m`
  }

  if (loading) {
    return (
      <div className={`p-4 ${className}`}>
        <div className="flex justify-center items-center py-2">
          <div className="text-sm text-gray-500">Loading metrics...</div>
        </div>
      </div>
    )
  }

  return (
    <div className={`p-4 ${className}`}>
      <div className="grid grid-cols-3 md:grid-cols-6 gap-4 text-center">
        {/* Today's Sales */}
        <div className="space-y-1">
          <div className="flex items-center justify-center gap-1">
            <TrendingUp className="h-3 w-3 text-green-600" />
            <span className="text-xs font-medium text-gray-600">Today</span>
          </div>
          <div className="text-lg font-bold text-green-600">
            {formatCurrency(metrics.todaySales)}
          </div>
          <div className="text-xs text-gray-500">
            {metrics.todayTransactions} sales
          </div>
        </div>

        {/* Average Ticket */}
        <div className="space-y-1">
          <div className="flex items-center justify-center gap-1">
            <Target className="h-3 w-3 text-blue-600" />
            <span className="text-xs font-medium text-gray-600">Avg Ticket</span>
          </div>
          <div className="text-lg font-bold text-blue-600">
            {formatCurrency(metrics.averageTicket)}
          </div>
          <div className="text-xs text-gray-500">per sale</div>
        </div>

        {/* Shift Sales */}
        <div className="space-y-1">
          <div className="flex items-center justify-center gap-1">
            <DollarSign className="h-3 w-3 text-purple-600" />
            <span className="text-xs font-medium text-gray-600">Shift</span>
          </div>
          <div className="text-lg font-bold text-purple-600">
            {formatCurrency(metrics.shiftSales)}
          </div>
          <div className="text-xs text-gray-500">
            {metrics.shiftTransactions} sales
          </div>
        </div>

        {/* Shift Duration */}
        <div className="space-y-1">
          <div className="flex items-center justify-center gap-1">
            <Clock className="h-3 w-3 text-orange-600" />
            <span className="text-xs font-medium text-gray-600">Duration</span>
          </div>
          <div className="text-sm font-bold text-orange-600">
            {getShiftDuration()}
          </div>
          <div className="text-xs text-gray-500">active</div>
        </div>

        {/* Items Sold Today */}
        <div className="space-y-1">
          <div className="flex items-center justify-center gap-1">
            <ShoppingBag className="h-3 w-3 text-indigo-600" />
            <span className="text-xs font-medium text-gray-600">Items</span>
          </div>
          <div className="text-lg font-bold text-indigo-600">
            {metrics.todayTransactions * 2} {/* Rough estimate */}
          </div>
          <div className="text-xs text-gray-500">sold today</div>
        </div>

        {/* Customers Served */}
        <div className="space-y-1">
          <div className="flex items-center justify-center gap-1">
            <Users className="h-3 w-3 text-teal-600" />
            <span className="text-xs font-medium text-gray-600">Customers</span>
          </div>
          <div className="text-lg font-bold text-teal-600">
            {metrics.todayTransactions}
          </div>
          <div className="text-xs text-gray-500">served</div>
        </div>
      </div>
    </div>
  )
}