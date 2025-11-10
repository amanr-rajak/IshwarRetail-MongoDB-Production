/**
 * Quick Actions Component
 * 
 * Provides quick action buttons for common POS operations
 */

"use client"

import { Button } from "@/components/ui/button"
import { 
  Trash2, Clock, History, Calculator, 
  Receipt, Pause, RotateCcw
} from "lucide-react"

interface QuickActionsProps {
  onClearCart: () => void
  onHoldSale: () => void
  onRecallSale: () => void
  disabled?: boolean
}

export function QuickActions({ 
  onClearCart, 
  onHoldSale, 
  onRecallSale, 
  disabled = false 
}: QuickActionsProps) {
  return (
    <div className="p-4 border-t bg-gray-50">
      <div className="grid grid-cols-3 gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onClearCart}
          disabled={disabled}
          className="flex flex-col items-center gap-1 h-16"
        >
          <Trash2 className="h-4 w-4" />
          <span className="text-xs">Clear Cart</span>
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          onClick={onHoldSale}
          disabled={disabled}
          className="flex flex-col items-center gap-1 h-16"
        >
          <Pause className="h-4 w-4" />
          <span className="text-xs">Hold Sale</span>
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          onClick={onRecallSale}
          disabled={disabled}
          className="flex flex-col items-center gap-1 h-16"
        >
          <History className="h-4 w-4" />
          <span className="text-xs">Recall Sale</span>
        </Button>
      </div>
    </div>
  )
}