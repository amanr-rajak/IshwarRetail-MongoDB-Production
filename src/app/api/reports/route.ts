import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ReportEngine, type ReportConfig } from '@/lib/report-engine';

// GET /api/reports - List all reports
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'all', 'my', 'public'

    let where = {};
    
    if (type === 'my') {
      where = { createdBy: session.user.id };
    } else if (type === 'public') {
      where = { isPublic: true };
    } else {
      // All reports user has access to
      where = {
        OR: [
          { createdBy: session.user.id },
          { isPublic: true }
        ]
      };
    }

    const reports = await prisma.reportConfig.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { executions: true }
        }
      }
    });

    return NextResponse.json(reports);
  } catch (error) {
    console.error('Reports fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/reports - Create new report
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config: ReportConfig = await request.json();

    // Validate config
    if (!config.name || !config.dataSource || !config.columns || config.columns.length === 0) {
      return NextResponse.json(
        { error: 'Name, dataSource, and columns are required' },
        { status: 400 }
      );
    }

    const createData: Record<string, unknown> = {
      name: config.name,
      description: config.description,
      dataSource: config.dataSource,
      customQuery: config.customQuery,
      limit: config.limit,
      chartType: config.chartType,
      refreshInterval: config.refreshInterval,
      createdBy: session.user.id,
      isPublic: config.isPublic || false
    };

    const report = await prisma.reportConfig.create({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: createData as any
    });

    return NextResponse.json(report, { status: 201 });
  } catch (error) {
    console.error('Report creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
