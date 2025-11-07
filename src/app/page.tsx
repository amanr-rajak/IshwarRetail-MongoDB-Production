"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import Link from "next/link"

export default function Home() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "loading") return // Still loading

    if (session) {
      // Redirect based on user role
      if (session.user.role?.name === "Administrator" || session.user.role?.name === "Store Manager") {
        router.push("/admin/dashboard")
      } else if (session.user.role?.name === "POS Operator") {
        router.push("/pos/sales")
      } else {
        router.push("/admin/dashboard")
      }
    }
  }, [session, status, router])

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Sachdeva ERP
          </h1>
          <p className="text-gray-600 mb-8">
            Complete retail management solution with POS, inventory, and e-commerce
          </p>
          
          <div className="space-y-4">
            <Link 
              href="/login"
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Login to System
            </Link>
            
            <div className="text-sm text-gray-500">
              <p>Demo Credentials:</p>
              <p>Email: admin@sachdeva.com</p>
              <p>Password: admin123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}