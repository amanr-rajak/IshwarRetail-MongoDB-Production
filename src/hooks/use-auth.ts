import React from "react"
import { useSession } from "next-auth/react"
import { hasPermission, hasAnyPermission } from "@/lib/permissions"

export function useAuth() {
  const { data: session, status } = useSession()

  const checkPermission = (permission: string): boolean => {
    if (!session?.user.permissions) return false
    return hasPermission(session.user.permissions, permission)
  }

  const checkAnyPermission = (permissions: string[]): boolean => {
    if (!session?.user.permissions) return false
    return hasAnyPermission(session.user.permissions, permissions)
  }

  const checkAllPermissions = (permissions: string[]): boolean => {
    if (!session?.user.permissions) return false
    return permissions.every(permission => session.user.permissions!.includes(permission))
  }

  const isRole = (roleName: string): boolean => {
    return session?.user.role?.name === roleName
  }

  const hasAnyRole = (roleNames: string[]): boolean => {
    return roleNames.includes(session?.user.role?.name || '')
  }

  return {
    user: session?.user,
    isLoading: status === "loading",
    isAuthenticated: status === "authenticated",
    checkPermission,
    checkAnyPermission,
    checkAllPermissions,
    isRole,
    hasAnyRole,
    role: session?.user.role,
    store: session?.user.store,
    permissions: session?.user.permissions || []
  }
}

// Permission wrapper component
interface PermissionWrapperProps {
  permission: string | string[]
  fallback?: React.ReactNode
  children: React.ReactNode
}

export function PermissionWrapper({ permission, fallback, children }: PermissionWrapperProps) {
  const { checkPermission, checkAnyPermission } = useAuth()
  
  const hasAccess = Array.isArray(permission)
    ? checkAnyPermission(permission)
    : checkPermission(permission)

  if (!hasAccess) {
    return fallback || null
  }

  return React.createElement(React.Fragment, null, children)
}