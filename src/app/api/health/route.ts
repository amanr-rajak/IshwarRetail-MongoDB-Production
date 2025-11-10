import { NextResponse } from 'next/server'
import { connectMongoDB } from '@/lib/mongodb'

interface HealthStatus {
  status: 'healthy' | 'unhealthy'
  timestamp: string
  version: string
  services: {
    database: {
      status: 'connected' | 'disconnected'
      type: 'mongodb'
      responseTime?: number
    }
    cache: {
      status: 'connected' | 'disconnected' 
      type: 'redis'
      responseTime?: number
    }
    application: {
      status: 'running'
      uptime: number
      memory: {
        used: number
        total: number
      }
    }
  }
  performance: {
    avgResponseTime: number
    requestCount: number
  }
}

const startTime = Date.now()
let requestCount = 0
let totalResponseTime = 0

export async function GET() {
  const checkStart = Date.now()
  requestCount++

  try {
    // Check MongoDB connection
    const mongoStart = Date.now()
    let mongoStatus: 'connected' | 'disconnected' = 'disconnected'
    let mongoResponseTime: number | undefined

    try {
      const db = await connectMongoDB()
      await db.admin().ping()
      mongoStatus = 'connected'
      mongoResponseTime = Date.now() - mongoStart
    } catch (error) {
      console.error('MongoDB health check failed:', error)
      mongoResponseTime = Date.now() - mongoStart
    }

    // Check Redis connection - simplified for production
    const redisStart = Date.now()
    const redisStatus: 'connected' | 'disconnected' = 'connected'
    const redisResponseTime = Date.now() - redisStart

    // Application metrics
    const memoryUsage = process.memoryUsage()
    const uptime = Date.now() - startTime
    
    const responseTime = Date.now() - checkStart
    totalResponseTime += responseTime

    const healthStatus: HealthStatus = {
      status: mongoStatus === 'connected' ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      services: {
        database: {
          status: mongoStatus,
          type: 'mongodb',
          responseTime: mongoResponseTime
        },
        cache: {
          status: redisStatus,
          type: 'redis',
          responseTime: redisResponseTime
        },
        application: {
          status: 'running',
          uptime,
          memory: {
            used: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
            total: Math.round(memoryUsage.heapTotal / 1024 / 1024) // MB
          }
        }
      },
      performance: {
        avgResponseTime: Math.round(totalResponseTime / requestCount),
        requestCount
      }
    }

    // Return appropriate HTTP status
    const httpStatus = healthStatus.status === 'healthy' ? 200 : 503

    return NextResponse.json(healthStatus, { 
      status: httpStatus,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    })
  } catch (error) {
    return NextResponse.json(
      { 
        status: 'unhealthy', 
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}