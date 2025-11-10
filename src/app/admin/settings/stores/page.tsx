"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Store } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function StoresSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Store className="h-8 w-8" />
          Stores Configuration
        </h1>
        <p className="text-muted-foreground">Configure store-specific settings and preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Store Settings</CardTitle>
          <CardDescription>Manage individual store configurations</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">
            Configure store-level settings including operating hours, tax settings, and preferences.
          </p>
          <Link href="/admin/master/stores">
            <Button>Go to Store Management</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
