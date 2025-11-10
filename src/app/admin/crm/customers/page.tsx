"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { UserCheck } from "lucide-react"

export default function CRMCustomersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <UserCheck className="h-8 w-8" />
          CRM - Customers
        </h1>
        <p className="text-muted-foreground">Customer relationship management</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customer Management</CardTitle>
          <CardDescription>View customer profiles, purchase history, and interactions</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            This page will include customer insights, interaction history, and relationship management tools.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
