"use client"

import { useEffect, useState } from "react"
import { posSyncService } from "@/lib/pos-sync"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Wifi, WifiOff, RefreshCw, AlertCircle, CheckCircle } from "lucide-react"
import { Card } from "@/components/ui/card"
import { formatDate } from "@/lib/utils"

interface SyncStatus {
  isOnline: boolean
  pendingSales: number
  lastSyncTime: Date | null
  isSyncing: boolean
  syncError: string | null
}

export function SyncStatusIndicator() {
  const [status, setStatus] = useState<SyncStatus>({
    isOnline: true,
    pendingSales: 0,
    lastSyncTime: null,
    isSyncing: false,
    syncError: null
  })

  useEffect(() => {
    const unsubscribe = posSyncService.subscribe(setStatus)
    return unsubscribe
  }, [])

  const handleForceSync = () => {
    posSyncService.forceSyncNow()
  }

  return (
    <Card className="p-3 bg-white shadow-sm">
      <div className="flex items-center justify-between space-x-4">
        {/* Connection Status */}
        <div className="flex items-center space-x-2">
          {status.isOnline ? (
            <>
              <Wifi className="h-4 w-4 text-green-600" />
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                Online
              </Badge>
            </>
          ) : (
            <>
              <WifiOff className="h-4 w-4 text-orange-600" />
              <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                Offline
              </Badge>
            </>
          )}
        </div>

        {/* Pending Sales */}
        {status.pendingSales > 0 && (
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <span className="text-sm text-gray-600">
              {status.pendingSales} pending
            </span>
          </div>
        )}

        {/* Sync Status */}
        <div className="flex items-center space-x-2 flex-1 justify-end">
          {status.isSyncing && (
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>Syncing...</span>
            </div>
          )}

          {!status.isSyncing && status.lastSyncTime && (
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span>{formatDate(status.lastSyncTime.toISOString())}</span>
            </div>
          )}

          {status.syncError && (
            <Badge variant="destructive" className="text-xs">
              Sync Error
            </Badge>
          )}

          {/* Manual Sync Button */}
          {status.isOnline && !status.isSyncing && status.pendingSales > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleForceSync}
              className="h-8"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Sync Now
            </Button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {status.syncError && (
        <div className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded">
          {status.syncError}
        </div>
      )}
    </Card>
  )
}
