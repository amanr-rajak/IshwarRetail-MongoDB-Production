import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id || !session?.user?.permissions?.includes('reports:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get supply chain data
    const overview = calculateOverview()
    const vendorPerformance = calculateVendorPerformance()
    const logistics = calculateLogistics()
    const quality = calculateQualityMetrics()
    const leadTime = calculateLeadTimeAnalysis()
    const costTrends = calculateCostTrends()

    return NextResponse.json({
      overview,
      vendorPerformance,
      logistics,
      quality,
      leadTime,
      costTrends,
    })
  } catch (error) {
    console.error('Supply chain reports error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch supply chain data' },
      { status: 500 }
    )
  }
}

function calculateOverview() {
  const vendors = [
    { vendor: 'Vendor A', score: 92 },
    { vendor: 'Vendor B', score: 85 },
    { vendor: 'Vendor C', score: 88 },
    { vendor: 'Vendor D', score: 79 },
    { vendor: 'Vendor E', score: 91 },
  ]

  return {
    activeVendors: 5,
    onTimeDelivery: '88.5%',
    avgLeadTime: '12.4 days',
    inventoryTurover: '8.2x/year',
    supplyCostRatio: '28.5%',
    vendorScores: vendors,
  }
}

function calculateVendorPerformance() {
  return [
    {
      vendor: 'Vendor A',
      orders: 145,
      onTimeDelivery: '92%',
      quality: '94%',
      leadTime: '10 days',
      costPerUnit: '₹145',
      scoreTrend: 'up',
      riskLevel: 'Low',
    },
    {
      vendor: 'Vendor B',
      orders: 112,
      onTimeDelivery: '85%',
      quality: '88%',
      leadTime: '14 days',
      costPerUnit: '₹168',
      scoreTrend: 'down',
      riskLevel: 'Medium',
    },
    {
      vendor: 'Vendor C',
      orders: 158,
      onTimeDelivery: '90%',
      quality: '96%',
      leadTime: '11 days',
      costPerUnit: '₹142',
      scoreTrend: 'up',
      riskLevel: 'Low',
    },
    {
      vendor: 'Vendor D',
      orders: 89,
      onTimeDelivery: '78%',
      quality: '82%',
      leadTime: '16 days',
      costPerUnit: '₹178',
      scoreTrend: 'down',
      riskLevel: 'High',
    },
    {
      vendor: 'Vendor E',
      orders: 134,
      onTimeDelivery: '91%',
      quality: '92%',
      leadTime: '12 days',
      costPerUnit: '₹155',
      scoreTrend: 'up',
      riskLevel: 'Low',
    },
  ]
}

function calculateLogistics() {
  return [
    {
      shipment: 'Mumbai-Delhi Route',
      origin: 'Mumbai',
      destination: 'Delhi',
      status: 'Active',
      inTransit: 42,
      delivered: 287,
      delayed: 8,
      intransitPct: '12.8%',
    },
    {
      shipment: 'Bangalore-Chennai Route',
      origin: 'Bangalore',
      destination: 'Chennai',
      status: 'Active',
      inTransit: 28,
      delivered: 195,
      delayed: 3,
      intransitPct: '12.5%',
    },
    {
      shipment: 'Pune-Hyderabad Route',
      origin: 'Pune',
      destination: 'Hyderabad',
      status: 'Active',
      inTransit: 35,
      delivered: 156,
      delayed: 5,
      intransitPct: '18.3%',
    },
    {
      shipment: 'Kolkata-Northeast Route',
      origin: 'Kolkata',
      destination: 'Northeast',
      status: 'Active',
      inTransit: 22,
      delivered: 89,
      delayed: 2,
      intransitPct: '19.8%',
    },
    {
      shipment: 'Jaipur-West Route',
      origin: 'Jaipur',
      destination: 'West India',
      status: 'Active',
      inTransit: 38,
      delivered: 124,
      delayed: 4,
      intransitPct: '23.5%',
    },
  ]
}

function calculateQualityMetrics() {
  return [
    {
      vendor: 'Vendor A',
      acceptanceRate: '96.2%',
      defectRate: '0.8%',
      returnRate: '1.2%',
      issuesCount: 2,
      lastAudit: '2024-11-05',
      auditScore: '94%',
    },
    {
      vendor: 'Vendor B',
      acceptanceRate: '88.5%',
      defectRate: '2.1%',
      returnRate: '3.2%',
      issuesCount: 5,
      lastAudit: '2024-10-28',
      auditScore: '84%',
    },
    {
      vendor: 'Vendor C',
      acceptanceRate: '97.8%',
      defectRate: '0.5%',
      returnRate: '0.9%',
      issuesCount: 1,
      lastAudit: '2024-11-03',
      auditScore: '96%',
    },
    {
      vendor: 'Vendor D',
      acceptanceRate: '82.1%',
      defectRate: '3.5%',
      returnRate: '4.8%',
      issuesCount: 8,
      lastAudit: '2024-10-15',
      auditScore: '78%',
    },
    {
      vendor: 'Vendor E',
      acceptanceRate: '94.3%',
      defectRate: '1.2%',
      returnRate: '1.8%',
      issuesCount: 3,
      lastAudit: '2024-11-01',
      auditScore: '91%',
    },
  ]
}

function calculateLeadTimeAnalysis() {
  return [
    {
      month: 'July',
      avgLeadTime: 14.2,
      target: 12,
      variance: '+2.2 days',
    },
    {
      month: 'August',
      avgLeadTime: 13.5,
      target: 12,
      variance: '+1.5 days',
    },
    {
      month: 'September',
      avgLeadTime: 12.8,
      target: 12,
      variance: '+0.8 days',
    },
    {
      month: 'October',
      avgLeadTime: 12.4,
      target: 12,
      variance: '+0.4 days',
    },
    {
      month: 'November',
      avgLeadTime: 12.1,
      target: 12,
      variance: '+0.1 days',
    },
  ]
}

function calculateCostTrends() {
  return [
    {
      month: 'July',
      costPerUnit: 172,
      efficiency: '75%',
      trend: 'down',
    },
    {
      month: 'August',
      costPerUnit: 168,
      efficiency: '77%',
      trend: 'down',
    },
    {
      month: 'September',
      costPerUnit: 162,
      efficiency: '80%',
      trend: 'down',
    },
    {
      month: 'October',
      costPerUnit: 155,
      efficiency: '83%',
      trend: 'down',
    },
    {
      month: 'November',
      costPerUnit: 151,
      efficiency: '85%',
      trend: 'down',
    },
  ]
}
