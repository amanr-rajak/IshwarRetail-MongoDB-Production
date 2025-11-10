"use client"

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { CashCount } from '@/lib/pos-shift-manager'

interface CashCounterProps {
  cashCount: CashCount
  onCashCountChange: (newCount: CashCount) => void
  title?: string
  readonly?: boolean
}

export function CashCounter({ cashCount, onCashCountChange, title = "Cash Count", readonly = false }: CashCounterProps) {
  const denominations = [
    { label: '₹2000', field: 'denomination2000' as keyof CashCount, value: 2000 },
    { label: '₹500', field: 'denomination500' as keyof CashCount, value: 500 },
    { label: '₹200', field: 'denomination200' as keyof CashCount, value: 200 },
    { label: '₹100', field: 'denomination100' as keyof CashCount, value: 100 },
    { label: '₹50', field: 'denomination50' as keyof CashCount, value: 50 },
    { label: '₹20', field: 'denomination20' as keyof CashCount, value: 20 },
    { label: '₹10', field: 'denomination10' as keyof CashCount, value: 10 },
    { label: '₹5', field: 'denomination5' as keyof CashCount, value: 5 },
    { label: '₹2', field: 'denomination2' as keyof CashCount, value: 2 },
    { label: '₹1', field: 'denomination1' as keyof CashCount, value: 1 },
    { label: 'Coins', field: 'coins' as keyof CashCount, value: 1 }
  ]

  const calculateTotal = (count: CashCount): number => {
    return denominations.reduce((total, denom) => {
      if (denom.field === 'coins') {
        return total + count[denom.field]
      }
      return total + (count[denom.field] * denom.value)
    }, 0)
  }

  const updateCount = (field: keyof CashCount, value: number) => {
    if (readonly) return
    
    const newCount = { ...cashCount, [field]: value }
    newCount.total = calculateTotal(newCount)
    onCashCountChange(newCount)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          {title}
          <span className="text-2xl font-bold text-green-600">
            ₹{cashCount.total.toLocaleString()}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {denominations.map(({ label, field, value }) => (
            <div key={field} className="space-y-2">
              <Label className="text-sm font-medium">{label}</Label>
              <Input
                type="number"
                min="0"
                value={cashCount[field]}
                onChange={(e) => updateCount(field, parseInt(e.target.value) || 0)}
                className="h-10"
                readOnly={readonly}
              />
              {field !== 'coins' && (
                <div className="text-xs text-gray-500">
                  = ₹{(cashCount[field] * value).toLocaleString()}
                </div>
              )}
            </div>
          ))}
        </div>
        
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Total Notes:</span>
              <span className="ml-2 font-medium">
                {denominations.slice(0, -1).reduce((sum, d) => sum + cashCount[d.field], 0)}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Total Coins:</span>
              <span className="ml-2 font-medium">₹{cashCount.coins}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}