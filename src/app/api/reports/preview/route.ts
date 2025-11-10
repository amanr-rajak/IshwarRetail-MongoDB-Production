import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ReportEngine, type ReportConfig } from '@/lib/report-engine'

interface PreviewRequest {
  dataSource: string
  columns: Array<{
    field: string
    label: string
    aggregation?: string
    format?: string
  }>
  filters?: Array<{
    field: string
    operator: string
    value: unknown
  }>
  limit?: number
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body: PreviewRequest = await request.json()

    // Validate required fields
    if (!body.dataSource || !body.columns || body.columns.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields: dataSource and columns' },
        { status: 400 }
      )
    }

    // Create temporary report config for preview
    const reportConfig = {
      id: 'preview',
      name: 'Preview',
      dataSource: body.dataSource,
      columns: body.columns,
      filters: body.filters || [],
      groupBy: [],
      orderBy: [],
      limit: body.limit || 50, // Limit preview to 50 rows max
      isPublic: false,
      createdBy: session.user.id
    }

    // Generate report
    const engine = new ReportEngine(reportConfig as ReportConfig)
    const result = await engine.generate({})

    // Return preview data with metadata
    return NextResponse.json({
      success: true,
      data: result.data,
      summary: result.summary,
      metadata: {
        rowCount: result.data.length,
        columns: result.columns,
        executionTime: result.executionTime
      }
    })

  } catch (error) {
    console.error('Report preview error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to generate preview',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
