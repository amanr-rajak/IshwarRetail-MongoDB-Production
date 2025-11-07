"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"

export default function POSLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "loading") return

    if (!session) {
      router.push("/login")
      return
    }

    // Check if user has POS access permission
    // For now, allow all logged-in users
  }, [session, status, router])

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* POS Header */}
      <header className="bg-white shadow-sm border-b px-4 py-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-bold text-gray-900">POS Terminal</h1>
            <div className="text-sm text-gray-600">
              Store: {session.user.name}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-600">
              User: {session.user.name}
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push("/admin/dashboard")}
            >
              Back to Admin
            </Button>
          </div>
        </div>
      </header>

      {/* POS Content */}
      <main className="flex-1 overflow-hidden">
        {children}
      </main>
    </div>
  )
}