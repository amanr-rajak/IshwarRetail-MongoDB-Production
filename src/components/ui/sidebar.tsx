import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Building, 
  Boxes, 
  FileText,
  Settings,
  AlertCircle,
  ClipboardList,
  BarChart,
  ChevronRight,
  X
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
    icon: LayoutDashboard
  },
  {
    title: "Master Data",
    href: "/admin/master",
    icon: Package,
    children: [
      { title: "Items", href: "/admin/master/items", icon: Package },
      { title: "Categories", href: "/admin/master/categories", icon: Boxes },
      { title: "Brands", href: "/admin/master/brands", icon: FileText },
      { title: "Customers", href: "/admin/master/customers", icon: Users },
      { title: "Vendors", href: "/admin/master/vendors", icon: Building }
    ]
  },
  {
    title: "Inventory",
    href: "/admin/inventory",
    icon: Boxes,
    children: [
      { title: "Stock Overview", href: "/admin/inventory", icon: Boxes },
      { title: "Stock Transfers", href: "/admin/inventory/transfers", icon: Package },
      { title: "Stock Adjustments", href: "/admin/inventory/adjustments", icon: Settings },
      { title: "Stock Alerts", href: "/admin/inventory/alerts", icon: AlertCircle },
      { title: "Physical Audit", href: "/admin/inventory/audit", icon: ClipboardList }
    ]
  },
  {
    title: "Purchase",
    href: "/admin/purchase",
    icon: ShoppingCart,
    children: [
      { title: "Purchase Orders", href: "/admin/purchase/orders", icon: FileText },
      { title: "Goods Receipt", href: "/admin/purchase/grn", icon: Package }
    ]
  },
  {
    title: "Sales",
    href: "/admin/sales",
    icon: ShoppingCart,
    children: [
      { title: "Orders", href: "/admin/sales/orders", icon: FileText },
      { title: "Returns", href: "/admin/sales/returns", icon: Package }
    ]
  },
  {
    title: "Reports",
    href: "/admin/reports", 
    icon: BarChart
  },
  {
    title: "Settings",
    href: "/admin/settings",
    icon: Settings
  }
]

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
  isOpen?: boolean
  onClose?: () => void
  user?: {
    name?: string
    role?: { name?: string }
    store?: { name?: string }
  }
}

const Sidebar = React.forwardRef<HTMLDivElement, SidebarProps>(
  ({ className, isOpen = true, onClose, user, ...props }, ref) => {
    const pathname = usePathname()
    const [expandedItems, setExpandedItems] = React.useState<string[]>([])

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
      const hasChildren = item.children && item.children.length > 0
      const active = isActive(item.href)
      const expanded = isExpanded(item.href)

      return (
        <div>
          {hasChildren ? (
            <Button
              variant={active ? "secondary" : "ghost"}
              className={cn(
                "w-full justify-start h-10",
                level > 0 && "ml-4 w-[calc(100%-1rem)]"
              )}
              onClick={() => toggleExpanded(item.href)}
            >
              <item.icon className="h-4 w-4 mr-3" />
              <span className="flex-1 text-left">{item.title}</span>
              <ChevronRight 
                className={cn(
                  "h-4 w-4 transition-transform", 
                  expanded && "rotate-90"
                )} 
              />
            </Button>
          ) : (
            <Link href={item.href}>
              <Button
                variant={active ? "secondary" : "ghost"}
                className={cn(
                  "w-full justify-start h-10",
                  level > 0 && "ml-4 w-[calc(100%-1rem)]"
                )}
              >
                <item.icon className="h-4 w-4 mr-3" />
                <span>{item.title}</span>
              </Button>
            </Link>
          )}
          
          {hasChildren && expanded && (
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
      <>
        {/* Mobile backdrop */}
        {isOpen && (
          <div 
            className="fixed inset-0 bg-gray-600 bg-opacity-50 z-20 lg:hidden"
            onClick={onClose}
          />
        )}
        
        {/* Sidebar */}
        <div
          ref={ref}
          className={cn(
            "fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 flex flex-col",
            isOpen ? "translate-x-0" : "-translate-x-full",
            className
          )}
          {...props}
        >
          {/* Sidebar Header */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
            <h1 className="text-xl font-bold text-gray-900">Ishwar Retail</h1>
            <button
              onClick={onClose}
              className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-2">
            {navigation.map((item) => (
              <NavLink key={item.href} item={item} />
            ))}
          </div>

          {/* Sidebar Footer */}
          {user && (
            <div className="flex-shrink-0 border-t border-gray-200 p-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-white">
                      {user.name?.charAt(0) || 'U'}
                    </span>
                  </div>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.role?.name}</p>
                  <p className="text-xs text-gray-500">{user.store?.name}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </>
    )
  }
)
Sidebar.displayName = "Sidebar"

const SidebarHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("p-4 border-b border-gray-700", className)}
    {...props}
  />
))
SidebarHeader.displayName = "SidebarHeader"

const SidebarContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex-1 p-4", className)}
    {...props}
  />
))
SidebarContent.displayName = "SidebarContent"

const SidebarFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("p-4 border-t border-gray-700", className)}
    {...props}
  />
))
SidebarFooter.displayName = "SidebarFooter"

export { Sidebar, SidebarHeader, SidebarContent, SidebarFooter }