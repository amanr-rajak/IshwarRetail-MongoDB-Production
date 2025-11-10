"use client"

import { useSession } from "next-auth/react"
import { useRouter, usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Building, 
  Boxes, 
  FileText,
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
  Settings,
  AlertCircle,
  ClipboardList,
  BarChart,
  Tag,
  Layers,
  Building2,
  Truck,
  Receipt,
  PackageCheck,
  PackageMinus,
  ClipboardCheck,
  TrendingUp,
  Store,
  UserCheck,
  ShoppingBag,
  CreditCard,
  Repeat,
  FileBarChart
} from "lucide-react"

interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  children?: NavItem[]
  permission?: string
}

const navigation: NavItem[] = [
  {
    title: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
    permission: "dashboard:view"
  },
  {
    title: "Master Data",
    href: "/admin/master",
    icon: Package,
    children: [
      { title: "Items", href: "/admin/master/items", icon: Package, permission: "items:view" },
      { title: "Categories", href: "/admin/master/categories", icon: Layers, permission: "items:view" },
      { title: "Brands", href: "/admin/master/brands", icon: Tag, permission: "items:view" },
      { title: "Customers", href: "/admin/master/customers", icon: Users, permission: "customers:view" },
      { title: "Vendors", href: "/admin/master/vendors", icon: Building, permission: "vendors:view" },
      { title: "Stores", href: "/admin/master/stores", icon: Store, permission: "stores:view" },
    ]
  },
  {
    title: "Purchase",
    href: "/admin/purchase",
    icon: ShoppingCart,
    permission: "purchase:view",
    children: [
      { title: "Purchase Orders", href: "/admin/purchase/orders", icon: FileText, permission: "purchase:view" },
      { title: "Purchase Invoices", href: "/admin/purchase/invoices", icon: Receipt, permission: "purchase:view" },
      { title: "Goods Receipt (GRN)", href: "/admin/purchase/grn", icon: PackageCheck, permission: "purchase:view" },
      { title: "Purchase Returns", href: "/admin/purchase/returns", icon: PackageMinus, permission: "purchase:view" },
    ]
  },
  {
    title: "Inventory",
    href: "/admin/inventory",
    icon: Boxes,
    permission: "inventory:view",
    children: [
      { title: "Stock Overview", href: "/admin/inventory", icon: Boxes, permission: "inventory:view" },
      { title: "Stock Movements", href: "/admin/inventory/movements", icon: Repeat, permission: "inventory:view" },
      { title: "Stock Transfers", href: "/admin/inventory/transfers", icon: Truck, permission: "inventory:transfer" },
      { title: "Stock Adjustments", href: "/admin/inventory/adjustments", icon: Settings, permission: "inventory:adjust" },
      { title: "Batch & Serial", href: "/admin/inventory/batch-serial", icon: FileText, permission: "inventory:view" },
      { title: "Stock Alerts", href: "/admin/inventory/alerts", icon: AlertCircle, permission: "inventory:view" },
      { title: "Physical Audit", href: "/admin/inventory/audit", icon: ClipboardList, permission: "inventory:view" },
      { title: "Inventory Reports", href: "/admin/inventory/reports", icon: FileBarChart, permission: "reports:view" }
    ]
  },
  {
    title: "Sales",
    href: "/admin/sales",
    icon: ShoppingBag,
    permission: "sales:view",
    children: [
      { title: "Sales Orders", href: "/admin/sales/orders", icon: FileText, permission: "sales:view" },
      { title: "Invoices", href: "/admin/sales/invoices", icon: Receipt, permission: "sales:view" },
      { title: "Sales Returns", href: "/admin/sales/returns", icon: PackageMinus, permission: "sales:view" },
      { title: "Quotations", href: "/admin/sales/quotations", icon: ClipboardCheck, permission: "sales:view" },
    ]
  },
  {
    title: "CRM",
    href: "/admin/crm",
    icon: UserCheck,
    permission: "customers:view",
    children: [
      { title: "Customers", href: "/admin/master/customers", icon: Users, permission: "customers:view" },
      { title: "Loyalty Programs", href: "/admin/crm/loyalty", icon: CreditCard, permission: "customers:view" },
      { title: "Customer Analytics", href: "/admin/crm/analytics", icon: TrendingUp, permission: "reports:view" },
    ]
  },
  {
    title: "Reports",
    href: "/admin/reports", 
    icon: BarChart,
    permission: "reports:view",
    children: [
      { title: "Sales Reports", href: "/admin/reports/sales", icon: TrendingUp, permission: "reports:view" },
      { title: "Purchase Reports", href: "/admin/reports/purchase", icon: ShoppingCart, permission: "reports:view" },
      { title: "Inventory Reports", href: "/admin/reports/inventory", icon: Boxes, permission: "reports:view" },
      { title: "Financial Reports", href: "/admin/reports/financial", icon: CreditCard, permission: "reports:view" },
      { title: "Customer Reports", href: "/admin/reports/customers", icon: Users, permission: "reports:view" },
    ]
  },
  {
    title: "Settings",
    href: "/admin/settings",
    icon: Settings,
    permission: "settings:manage",
    children: [
      { title: "Company Profile", href: "/admin/settings/company", icon: Building2, permission: "settings:manage" },
      { title: "Users & Roles", href: "/admin/settings/users", icon: Users, permission: "users:manage" },
      { title: "Stores", href: "/admin/settings/stores", icon: Store, permission: "settings:manage" },
      { title: "Payment Gateways", href: "/admin/settings/payments", icon: CreditCard, permission: "settings:manage" },
      { title: "Tax Configuration", href: "/admin/settings/taxes", icon: Receipt, permission: "settings:manage" },
      { title: "System Settings", href: "/admin/settings/system", icon: Settings, permission: "settings:manage" },
    ]
  }
]

interface AdminLayoutProps {
  children: React.ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [expandedItems, setExpandedItems] = useState<string[]>([])

  useEffect(() => {
    if (status === "loading") return

    if (!session) {
      router.push("/login")
      return
    }

    // Check admin permission
    const hasAdminAccess = session.user?.permissions?.some((permission: string) => 
      ['users:manage', 'settings:manage', 'reports:view', 'dashboard:view'].includes(permission)
    )
    
    if (!hasAdminAccess) {
      router.push("/pos/sales")
      return
    }
  }, [session, status, router])

  if (status === "loading") {
    return <div className="flex items-center justify-center h-screen">Loading...</div>
  }

  if (!session) {
    return null
  }

  const hasPermission = (permission?: string) => {
    if (!permission) return true
    return session.user?.permissions?.includes(permission) ?? false
  }

  const toggleExpanded = (href: string) => {
    setExpandedItems(prev => 
      prev.includes(href) 
        ? prev.filter(item => item !== href)
        : [...prev, href]
    )
  }

  const isActive = (href: string) => {
    return pathname === href || pathname?.startsWith(href + '/')
  }

  const isExpanded = (href: string) => {
    return expandedItems.includes(href) || (pathname?.startsWith(href) ?? false)
  }

  const NavLink = ({ item, level = 0 }: { item: NavItem; level?: number }) => {
    if (!hasPermission(item.permission)) return null

    const hasChildren = item.children && item.children.length > 0
    const active = isActive(item.href)
    const expanded = isExpanded(item.href)

    return (
      <div>
        <Button
          variant={active ? "secondary" : "ghost"}
          className={cn(
            "w-full justify-start h-10 px-3",
            level > 0 && "ml-4 w-[calc(100%-1rem)]",
            sidebarCollapsed && level === 0 && "px-2 justify-center"
          )}
          onClick={() => {
            if (hasChildren) {
              toggleExpanded(item.href)
            } else {
              router.push(item.href)
            }
          }}
        >
          <item.icon className={cn("h-4 w-4", !sidebarCollapsed && "mr-2")} />
          {!sidebarCollapsed && (
            <>
              <span className="flex-1 text-left">{item.title}</span>
              {hasChildren && (
                <ChevronRight className={cn("h-4 w-4 transition-transform", expanded && "rotate-90")} />
              )}
            </>
          )}
        </Button>
        
        {hasChildren && expanded && !sidebarCollapsed && (
          <div className="mt-1 space-y-1">
            {item.children?.map((child) => (
              <NavLink key={child.href} item={child} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className={cn(
        "bg-white border-r border-gray-200 flex flex-col transition-all duration-300",
        sidebarCollapsed ? "w-16" : "w-64"
      )}>
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200">
          {!sidebarCollapsed && (
            <h1 className="text-xl font-bold text-gray-800">Sachdeva ERP</h1>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={cn("p-2", sidebarCollapsed && "mx-auto")}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {navigation.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </div>

        {/* User Menu */}
        <div className="border-t border-gray-200 p-4">
          {!sidebarCollapsed && (
            <div className="mb-3">
              <p className="text-sm font-medium text-gray-900">{session.user?.name}</p>
              <p className="text-xs text-gray-500">{session.user?.role?.name}</p>
              <p className="text-xs text-gray-500">{session.user?.store?.name}</p>
            </div>
          )}
          
          <div className="flex gap-2">
            {!sidebarCollapsed ? (
              <>
                <Button variant="ghost" size="sm" className="flex-1 justify-start">
                  <User className="h-4 w-4 mr-2" />
                  Profile
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => router.push('/api/auth/signout')}
                  className="flex-1 justify-start text-red-600 hover:text-red-700"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" className="p-2">
                  <User className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => router.push('/api/auth/signout')}
                  className="p-2 text-red-600 hover:text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-gray-800">
              {pathname?.split('/').pop()?.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Admin'}
            </h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600">
              Store: {session.user?.store?.name}
            </div>
            <Button
              variant="outline"
              onClick={() => router.push('/pos/sales')}
            >
              Switch to POS
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-gray-50">
          {children}
        </main>
      </div>
    </div>
  )
}