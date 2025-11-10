import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ReportEngine, type ReportConfig } from '@/lib/report-engine';

// GET /api/reports/[id] - Get report config
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params
    const report = await prisma.reportConfig.findUnique({
      where: { id },
      include: {
        executions: {
          orderBy: { executedAt: 'desc' },
          take: 10
        }
      }
    });

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    // Check access
    if (!report.isPublic && report.createdBy !== session.user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    return NextResponse.json(report);
  } catch (error) {
    console.error('Report fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/reports/[id] - Update report
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params
    const report = await prisma.reportConfig.findUnique({
      where: { id }
    });

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    if (report.createdBy !== session.user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const config = await request.json();

    const updateData: Record<string, unknown> = {};
    
    if (config.name) updateData.name = config.name;
    if (config.description !== undefined) updateData.description = config.description;
    if (config.dataSource) updateData.dataSource = config.dataSource;
    if (config.customQuery !== undefined) updateData.customQuery = config.customQuery;
    if (config.limit !== undefined) updateData.limit = config.limit;
    if (config.chartType !== undefined) updateData.chartType = config.chartType;
    if (config.refreshInterval !== undefined) updateData.refreshInterval = config.refreshInterval;
    if (config.isPublic !== undefined) updateData.isPublic = config.isPublic;

    const updated = await prisma.reportConfig.update({
      where: { id },
      data: updateData
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Report update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/reports/[id] - Delete report
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params
    const report = await prisma.reportConfig.findUnique({
      where: { id }
    });

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    if (report.createdBy !== session.user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    await prisma.reportConfig.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Report deletion error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/reports/[id]/execute - Execute report
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params

  try {
    const report = await prisma.reportConfig.findUnique({
      where: { id }
    });

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    if (!report.isPublic && report.createdBy !== session.user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const parameters = await request.json();

    // Execute report
    const config: ReportConfig = {
      id: report.id,
      name: report.name,
      description: report.description || undefined,
      dataSource: report.dataSource as string,
      customQuery: report.customQuery || undefined,
      parameters: report.parameters as unknown as ReportConfig['parameters'],
      columns: report.columns as unknown as ReportConfig['columns'],
      filters: report.filters as unknown as ReportConfig['filters'],
      groupBy: report.groupBy as unknown as ReportConfig['groupBy'],
      orderBy: report.orderBy as unknown as ReportConfig['orderBy'],
      limit: report.limit || undefined,
      chartType: report.chartType as ReportConfig['chartType'],
      chartConfig: report.chartConfig as unknown as ReportConfig['chartConfig'],
      refreshInterval: report.refreshInterval || undefined,
      createdBy: report.createdBy,
      isPublic: report.isPublic
    };

    const engine = new ReportEngine(config);
    const result = await engine.generate(parameters);

    // Log execution
    await prisma.reportExecution.create({
      data: {
        reportId: report.id,
        parameters,
        executedBy: session.user.id,
        executionTime: result.executionTime || 0,
        rowCount: result.data.length || 0,
        status: 'SUCCESS'
      }
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Report execution error:', error);
    
    // Log failed execution
    const { id: reportId } = await params
    await prisma.reportExecution.create({
      data: {
        reportId,
        parameters: {},
        executedBy: session?.user?.id || 'unknown',
        executionTime: 0,
        rowCount: 0,
        status: 'FAILED',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    });

    return NextResponse.json(
      { error: 'Report execution failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
