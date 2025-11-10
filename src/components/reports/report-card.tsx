"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Download, Share, RefreshCw, Calendar } from "lucide-react"
import { cn } from "@/lib/utils"

interface ReportCardProps {
  title: string
  description?: string
  value?: string | number
  trend?: {
    value: number
    label: string
    type: 'increase' | 'decrease' | 'neutral'
  }
  lastUpdated?: Date
  isLoading?: boolean
  className?: string
  onExport?: () => void
  onShare?: () => void
  onRefresh?: () => void
  children?: React.ReactNode
}

export function ReportCard({
  title,
  description,
  value,
  trend,
  lastUpdated,
  isLoading = false,
  className,
  onExport,
  onShare,
  onRefresh,
  children
}: ReportCardProps) {
  return (
    <Card className={cn("relative", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          {description && (
            <CardDescription className="text-xs">{description}</CardDescription>
          )}
        </div>
        <div className="flex items-center space-x-1">
          {onRefresh && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onRefresh}
              disabled={isLoading}
            >
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            </Button>
          )}
          {onShare && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onShare}
            >
              <Share className="h-4 w-4" />
            </Button>
          )}
          {onExport && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onExport}
            >
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {value && (
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-2xl font-bold">{value}</p>
              {trend && (
                <Badge 
                  variant={
                    trend.type === 'increase' ? 'default' : 
                    trend.type === 'decrease' ? 'destructive' : 
                    'secondary'
                  }
                  className="text-xs"
                >
                  {trend.type === 'increase' ? '+' : trend.type === 'decrease' ? '-' : ''}
                  {Math.abs(trend.value)}% {trend.label}
                </Badge>
              )}
            </div>
          </div>
        )}
        
        {children}
        
        {lastUpdated && (
          <div className="flex items-center text-xs text-muted-foreground mt-4">
            <Calendar className="h-3 w-3 mr-1" />
            Last updated: {lastUpdated.toLocaleString()}
          </div>
        )}
      </CardContent>
    </Card>
  )
}