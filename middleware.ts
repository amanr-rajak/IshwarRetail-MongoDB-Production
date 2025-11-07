import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const pathname = req.nextUrl.pathname

    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
      return new NextResponse(null, {
        status: 200,
        headers: {
          'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET,DELETE,PATCH,POST,PUT,OPTIONS',
          'Access-Control-Allow-Headers': 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization',
        },
      })
    }

    // Public routes that don't require authentication
    const publicRoutes = ["/", "/login", "/register", "/api/auth"]
    if (publicRoutes.some(route => pathname.startsWith(route))) {
      const response = NextResponse.next()
      // Add CORS headers to public routes
      response.headers.set('Access-Control-Allow-Origin', '*')
      response.headers.set('Access-Control-Allow-Methods', 'GET,DELETE,PATCH,POST,PUT,OPTIONS')
      response.headers.set('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization')
      return response
    }

    // Admin routes require ADMIN or MANAGER role
    if (pathname.startsWith("/admin")) {
      if (!token?.role?.name || !["Administrator", "Store Manager"].includes(token.role.name)) {
        return NextResponse.redirect(new URL("/auth/unauthorized", req.url))
      }
    }

    // POS routes require POS_USER or higher
    if (pathname.startsWith("/pos")) {
      if (!token?.role?.name || !["Administrator", "Store Manager", "POS Operator"].includes(token.role.name)) {
        return NextResponse.redirect(new URL("/auth/unauthorized", req.url))
      }
    }

    // API route protection
    if (pathname.startsWith("/api/admin")) {
      if (!token?.role?.name || !["Administrator", "Store Manager"].includes(token.role.name)) {
        return new NextResponse(
          JSON.stringify({ success: false, message: 'Unauthorized' }),
          { 
            status: 401, 
            headers: { 
              'content-type': 'application/json',
              'Access-Control-Allow-Origin': '*'
            } 
          }
        )
      }
    }

    // Master data API routes - allow for logged in users with appropriate permissions
    if (pathname.startsWith("/api/master")) {
      if (!token?.role?.name || !["Administrator", "Store Manager", "POS Operator"].includes(token.role.name)) {
        return new NextResponse(
          JSON.stringify({ success: false, message: 'Unauthorized' }),
          { 
            status: 401, 
            headers: { 
              'content-type': 'application/json',
              'Access-Control-Allow-Origin': '*'
            } 
          }
        )
      }
    }

    // Add CORS headers to all responses
    const response = NextResponse.next()
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set('Access-Control-Allow-Methods', 'GET,DELETE,PATCH,POST,PUT,OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization')
    return response
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token
    },
  }
)

export const config = {
  matcher: [
    '/admin/:path*',
    '/pos/:path*',
    '/api/admin/:path*',
    '/api/pos/:path*',
    '/api/master/:path*',
    '/api/inventory/:path*',
    '/api/purchase/:path*',
    '/api/sales/:path*'
  ]
}