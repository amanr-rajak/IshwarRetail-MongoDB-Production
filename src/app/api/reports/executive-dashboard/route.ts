import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id || !session?.user?.permissions?.includes('reports:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get executive dashboard data
    const kpis = getKPIMetrics()
    const alerts = getActiveAlerts()
    const trends = getSixMonthTrends()
    const forecast = getTwelveMonthForecast()
    const performance = getDepartmentPerformance()

    return NextResponse.json({
      kpis,
      alerts,
      trends,
      forecast,
      performance,
    })
  } catch (error) {
    console.error('Executive dashboard error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch executive dashboard data' },
      { status: 500 }
    )
  }
}

function getKPIMetrics() {
  return [
    {
      label: 'Monthly Revenue',
      value: '₹268L',
      trend: 7.2,
      target: '₹250L',
      status: 'healthy',
    },
    {
      label: 'Profit Margin',
      value: '14.2%',
      trend: 1.8,
      target: '15%',
      status: 'healthy',
    },
    {
      label: 'Customer Satisfaction',
      value: '4.6/5.0',
      trend: 0.4,
      target: '4.5/5.0',
      status: 'healthy',
    },
    {
      label: 'Inventory Turnover',
      value: '8.8x/year',
      trend: 3.5,
      target: '8.5x/year',
      status: 'healthy',
    },
    {
      label: 'On-Time Delivery',
      value: '93.2%',
      trend: -1.8,
      target: '95%',
      status: 'warning',
    },
    {
      label: 'Supply Cost Ratio',
      value: '28.3%',
      trend: -2.1,
      target: '27%',
      status: 'warning',
    },
    {
      label: 'Customer Retention',
      value: '87.4%',
      trend: 2.3,
      target: '90%',
      status: 'healthy',
    },
    {
      label: 'Store Efficiency',
      value: '92.1%',
      trend: 0.9,
      target: '95%',
      status: 'healthy',
    },
    {
      label: 'Online Sales Growth',
      value: '+24.5%',
      trend: 8.2,
      target: '+20%',
      status: 'healthy',
    },
    {
      label: 'Employee Productivity',
      value: '₹1.42L/person',
      trend: 4.1,
      target: '₹1.30L/person',
      status: 'healthy',
    },
    {
      label: 'Cash Flow Health',
      value: '₹45L',
      trend: 12.3,
      target: '₹40L',
      status: 'healthy',
    },
    {
      label: 'Operating Cost Ratio',
      value: '22.8%',
      trend: -1.2,
      target: '24%',
      status: 'healthy',
    },
    {
      label: 'Customer Acquisition Cost',
      value: '₹450',
      trend: -8.5,
      target: '₹500',
      status: 'healthy',
    },
    {
      label: 'Return Rate',
      value: '2.1%',
      trend: -0.3,
      target: '2.5%',
      status: 'healthy',
    },
    {
      label: 'Stock-Out Rate',
      value: '0.8%',
      trend: 0.2,
      target: '1.0%',
      status: 'healthy',
    },
    {
      label: 'Lead Time Variance',
      value: '+0.4 days',
      trend: -78.2,
      target: 'On Target',
      status: 'healthy',
    },
  ]
}

function getActiveAlerts() {
  return [
    {
      id: '1',
      type: 'critical' as const,
      title: 'Stock-out Alert: Premium Electronics',
      message:
        'Store A, B, and E running low on high-margin items. Recommend immediate replenishment from warehouse.',
      time: '2 hours ago',
    },
    {
      id: '2',
      type: 'warning' as const,
      title: 'Slow-Moving Inventory Risk',
      message:
        'Categories X, Y showing 15% increase in holding days. Consider promotional pricing or clearance.',
      time: '4 hours ago',
    },
    {
      id: '3',
      type: 'warning' as const,
      title: 'Supply Chain Delay',
      message:
        'Vendor D shipment delayed by 3 days. ETA now Nov 15. May impact holiday promotions.',
      time: '6 hours ago',
    },
    {
      id: '4',
      type: 'info' as const,
      title: 'High-Value Customer Churn Risk',
      message:
        '12 premium customers show declining purchase frequency. Recommend personalized retention campaigns.',
      time: '8 hours ago',
    },
    {
      id: '5',
      type: 'warning' as const,
      title: 'Store Performance Gap',
      message:
        'Store F revenue 22% below target. Investigate staffing and promotional effectiveness.',
      time: '10 hours ago',
    },
  ]
}

function getSixMonthTrends() {
  return [
    {
      month: 'June',
      revenue: 245,
      target: 240,
      profitMargin: 12.5,
      growth: 3.2,
    },
    {
      month: 'July',
      revenue: 256,
      target: 245,
      profitMargin: 13.1,
      growth: 4.5,
    },
    {
      month: 'August',
      revenue: 268,
      target: 250,
      profitMargin: 13.8,
      growth: 4.7,
    },
    {
      month: 'September',
      revenue: 285,
      target: 265,
      profitMargin: 14.2,
      growth: 6.3,
    },
    {
      month: 'October',
      revenue: 298,
      target: 275,
      profitMargin: 14.1,
      growth: 4.6,
    },
    {
      month: 'November',
      revenue: 312,
      target: 290,
      profitMargin: 14.2,
      growth: 4.7,
    },
  ]
}

function getTwelveMonthForecast() {
  return [
    { month: 'Dec', projection: 342, confidence: 92, lower: 320, upper: 365 },
    { month: 'Jan', projection: 298, confidence: 88, lower: 275, upper: 320 },
    { month: 'Feb', projection: 285, confidence: 86, lower: 260, upper: 310 },
    { month: 'Mar', projection: 295, confidence: 85, lower: 268, upper: 322 },
    { month: 'Apr', projection: 312, confidence: 82, lower: 285, upper: 340 },
    { month: 'May', projection: 328, confidence: 80, lower: 298, upper: 358 },
    { month: 'Jun', projection: 345, confidence: 78, lower: 312, upper: 378 },
    { month: 'Jul', projection: 365, confidence: 75, lower: 328, upper: 402 },
    { month: 'Aug', projection: 382, confidence: 72, lower: 342, upper: 422 },
    { month: 'Sep', projection: 398, confidence: 70, lower: 355, upper: 441 },
    { month: 'Oct', projection: 415, confidence: 68, lower: 368, upper: 462 },
    { month: 'Nov', projection: 438, confidence: 65, lower: 388, upper: 488 },
  ]
}

function getDepartmentPerformance() {
  return [
    {
      department: 'Sales',
      target: 250,
      actual: 268,
      variance: 7.2,
      efficiency: 94,
      status: 'Excellent',
    },
    {
      department: 'Inventory',
      target: 8.5,
      actual: 8.8,
      variance: 3.5,
      efficiency: 88,
      status: 'Good',
    },
    {
      department: 'Procurement',
      target: 22,
      actual: 19,
      variance: -13.6,
      efficiency: 92,
      status: 'Excellent',
    },
    {
      department: 'Customer Service',
      target: 95,
      actual: 93.2,
      variance: -1.8,
      efficiency: 78,
      status: 'Fair',
    },
    {
      department: 'Operations',
      target: 12,
      actual: 14.2,
      variance: 18.3,
      efficiency: 85,
      status: 'Good',
    },
    {
      department: 'Finance',
      target: 100,
      actual: 99.8,
      variance: -0.2,
      efficiency: 98,
      status: 'Excellent',
    },
  ]
}
