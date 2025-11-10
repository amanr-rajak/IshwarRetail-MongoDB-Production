"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReportCard, ReportChart, ReportTable, ReportFilters, ExportButton } from '@/components/reports'
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Users, Trophy, Target } from "lucide-react"
import { toast } from 'sonner'

type FilterValue = string | number | Date | { from?: string; to?: string } | null | undefined

interface EmployeePerformanceData {
  overview: {
    totalEmployees: number
    activeEmployees: number
    totalSales: number
    avgSalesPerEmployee: number
    totalCommission: number
    topPerformer: string
  }
  salesPerformance: Array<{
    employeeId: string
    employeeName: string
    employeeCode: string
    role: string
    department: string
    totalSales: number
    salesCount: number
    avgOrderValue: number
    commission: number
    target: number
    achievement: number
    rank: number
    trend: 'UP' | 'DOWN' | 'STABLE'
  }>
  shiftReports: Array<{
    shiftId: string
    employeeId: string
    employeeName: string
    date: string
    shiftType: 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT'
    checkIn: string
    checkOut: string
    hoursWorked: number
    salesAmount: number
    transactionCount: number
    avgTransactionValue: number
    productivity: number
    status: 'COMPLETED' | 'ONGOING' | 'MISSED'
  }>
  commissionAnalysis: Array<{
    employeeId: string
    employeeName: string
    baseSalary: number
    commissionRate: number
    salesAmount: number
    commissionEarned: number
    bonuses: number
    totalEarnings: number
    paymentStatus: 'PAID' | 'PENDING' | 'PROCESSING'
    period: string
  }>
  productivityMetrics: Array<{
    employeeId: string
    employeeName: string
    department: string
    kpis: {
      salesPerHour: number
      customerSatisfaction: number
      taskCompletion: number
      attendance: number
      overallScore: number
    }
    goals: {
      salesTarget: number
      salesAchieved: number
      customerTarget: number
      customersServed: number
    }
    improvement: {
      strengths: string[]
      areasForImprovement: string[]
      trainingNeeds: string[]
    }
  }>
  attendanceAnalysis: {
    overall: {
      presentDays: number
      absentDays: number
      lateDays: number
      overtimeHours: number
      attendanceRate: number
    }
    byEmployee: Array<{
      employeeId: string
      employeeName: string
      totalDays: number
      presentDays: number
      absentDays: number
      lateDays: number
      attendanceRate: number
      punctualityScore: number
    }>
    patterns: Array<{
      day: string
      attendance: number
      avgCheckIn: string
      avgCheckOut: string
      avgHours: number
    }>
  }
  performanceInsights: {
    topPerformers: Array<{
      employeeId: string
      employeeName: string
      metric: string
      value: number
      improvement: number
    }>
    underPerformers: Array<{
      employeeId: string
      employeeName: string
      issues: string[]
      recommendations: string[]
      actionPlan: string
    }>
    teamMetrics: {
      avgProductivity: number
      avgSatisfaction: number
      turnoverRate: number
      trainingHours: number
    }
  }
}

export default function EmployeeReportsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [loading] = useState(false)
  const [filters, setFilters] = useState<Record<string, FilterValue>>({
    period: 'current_month',
    department: '',
    role: '',
    employee: '',
    metric: ''
  })

  // Mock employee performance data - in real app this would come from API
  const employeeData: EmployeePerformanceData = {
    overview: {
      totalEmployees: 45,
      activeEmployees: 42,
      totalSales: 8950000,
      avgSalesPerEmployee: 213095,
      totalCommission: 447500,
      topPerformer: 'Rajesh Kumar'
    },
    salesPerformance: [
      {
        employeeId: '1',
        employeeName: 'Rajesh Kumar',
        employeeCode: 'EMP001',
        role: 'Sales Executive',
        department: 'Sales',
        totalSales: 1250000,
        salesCount: 89,
        avgOrderValue: 14045,
        commission: 62500,
        target: 1000000,
        achievement: 125.0,
        rank: 1,
        trend: 'UP'
      },
      {
        employeeId: '2',
        employeeName: 'Priya Sharma',
        employeeCode: 'EMP002',
        role: 'Sales Executive',
        department: 'Sales',
        totalSales: 980000,
        salesCount: 76,
        avgOrderValue: 12895,
        commission: 49000,
        target: 950000,
        achievement: 103.2,
        rank: 2,
        trend: 'UP'
      },
      {
        employeeId: '3',
        employeeName: 'Amit Singh',
        employeeCode: 'EMP003',
        role: 'Store Manager',
        department: 'Management',
        totalSales: 850000,
        salesCount: 45,
        avgOrderValue: 18889,
        commission: 42500,
        target: 800000,
        achievement: 106.3,
        rank: 3,
        trend: 'STABLE'
      },
      {
        employeeId: '4',
        employeeName: 'Sneha Patel',
        employeeCode: 'EMP004',
        role: 'POS Operator',
        department: 'Operations',
        totalSales: 720000,
        salesCount: 234,
        avgOrderValue: 3077,
        commission: 36000,
        target: 700000,
        achievement: 102.9,
        rank: 4,
        trend: 'UP'
      },
      {
        employeeId: '5',
        employeeName: 'Vikash Gupta',
        employeeCode: 'EMP005',
        role: 'Sales Associate',
        department: 'Sales',
        totalSales: 650000,
        salesCount: 67,
        avgOrderValue: 9701,
        commission: 32500,
        target: 750000,
        achievement: 86.7,
        rank: 5,
        trend: 'DOWN'
      }
    ],
    shiftReports: [
      {
        shiftId: '1',
        employeeId: '4',
        employeeName: 'Sneha Patel',
        date: '2024-11-10',
        shiftType: 'MORNING',
        checkIn: '09:00',
        checkOut: '17:00',
        hoursWorked: 8,
        salesAmount: 45000,
        transactionCount: 23,
        avgTransactionValue: 1957,
        productivity: 92,
        status: 'COMPLETED'
      },
      {
        shiftId: '2',
        employeeId: '1',
        employeeName: 'Rajesh Kumar',
        date: '2024-11-10',
        shiftType: 'MORNING',
        checkIn: '10:00',
        checkOut: '18:00',
        hoursWorked: 8,
        salesAmount: 78000,
        transactionCount: 12,
        avgTransactionValue: 6500,
        productivity: 98,
        status: 'COMPLETED'
      },
      {
        shiftId: '3',
        employeeId: '2',
        employeeName: 'Priya Sharma',
        date: '2024-11-10',
        shiftType: 'AFTERNOON',
        checkIn: '14:00',
        checkOut: '22:00',
        hoursWorked: 8,
        salesAmount: 52000,
        transactionCount: 18,
        avgTransactionValue: 2889,
        productivity: 85,
        status: 'COMPLETED'
      },
      {
        shiftId: '4',
        employeeId: '5',
        employeeName: 'Vikash Gupta',
        date: '2024-11-10',
        shiftType: 'EVENING',
        checkIn: '18:00',
        checkOut: '02:00',
        hoursWorked: 8,
        salesAmount: 34000,
        transactionCount: 15,
        avgTransactionValue: 2267,
        productivity: 78,
        status: 'COMPLETED'
      }
    ],
    commissionAnalysis: [
      {
        employeeId: '1',
        employeeName: 'Rajesh Kumar',
        baseSalary: 35000,
        commissionRate: 5.0,
        salesAmount: 1250000,
        commissionEarned: 62500,
        bonuses: 10000,
        totalEarnings: 107500,
        paymentStatus: 'PAID',
        period: 'October 2024'
      },
      {
        employeeId: '2',
        employeeName: 'Priya Sharma',
        baseSalary: 32000,
        commissionRate: 5.0,
        salesAmount: 980000,
        commissionEarned: 49000,
        bonuses: 5000,
        totalEarnings: 86000,
        paymentStatus: 'PAID',
        period: 'October 2024'
      },
      {
        employeeId: '3',
        employeeName: 'Amit Singh',
        baseSalary: 45000,
        commissionRate: 5.0,
        salesAmount: 850000,
        commissionEarned: 42500,
        bonuses: 8000,
        totalEarnings: 95500,
        paymentStatus: 'PROCESSING',
        period: 'October 2024'
      },
      {
        employeeId: '4',
        employeeName: 'Sneha Patel',
        baseSalary: 28000,
        commissionRate: 5.0,
        salesAmount: 720000,
        commissionEarned: 36000,
        bonuses: 3000,
        totalEarnings: 67000,
        paymentStatus: 'PENDING',
        period: 'October 2024'
      }
    ],
    productivityMetrics: [
      {
        employeeId: '1',
        employeeName: 'Rajesh Kumar',
        department: 'Sales',
        kpis: {
          salesPerHour: 156.25,
          customerSatisfaction: 4.8,
          taskCompletion: 98,
          attendance: 96,
          overallScore: 94.6
        },
        goals: {
          salesTarget: 1000000,
          salesAchieved: 1250000,
          customerTarget: 80,
          customersServed: 89
        },
        improvement: {
          strengths: ['Excellent sales skills', 'High customer satisfaction', 'Consistent performance'],
          areasForImprovement: ['Time management', 'Product knowledge for new items'],
          trainingNeeds: ['Advanced sales techniques', 'New product training']
        }
      },
      {
        employeeId: '2',
        employeeName: 'Priya Sharma',
        department: 'Sales',
        kpis: {
          salesPerHour: 122.50,
          customerSatisfaction: 4.6,
          taskCompletion: 94,
          attendance: 98,
          overallScore: 89.3
        },
        goals: {
          salesTarget: 950000,
          salesAchieved: 980000,
          customerTarget: 75,
          customersServed: 76
        },
        improvement: {
          strengths: ['Great attendance', 'Good customer rapport', 'Reliable performer'],
          areasForImprovement: ['Upselling techniques', 'Closing skills'],
          trainingNeeds: ['Advanced selling skills', 'Product bundling training']
        }
      }
    ],
    attendanceAnalysis: {
      overall: {
        presentDays: 892,
        absentDays: 48,
        lateDays: 23,
        overtimeHours: 145,
        attendanceRate: 94.9
      },
      byEmployee: [
        {
          employeeId: '1',
          employeeName: 'Rajesh Kumar',
          totalDays: 22,
          presentDays: 21,
          absentDays: 1,
          lateDays: 2,
          attendanceRate: 95.5,
          punctualityScore: 90.9
        },
        {
          employeeId: '2',
          employeeName: 'Priya Sharma',
          totalDays: 22,
          presentDays: 22,
          absentDays: 0,
          lateDays: 0,
          attendanceRate: 100.0,
          punctualityScore: 100.0
        },
        {
          employeeId: '3',
          employeeName: 'Amit Singh',
          totalDays: 22,
          presentDays: 20,
          absentDays: 2,
          lateDays: 1,
          attendanceRate: 90.9,
          punctualityScore: 95.0
        },
        {
          employeeId: '4',
          employeeName: 'Sneha Patel',
          totalDays: 22,
          presentDays: 21,
          absentDays: 1,
          lateDays: 3,
          attendanceRate: 95.5,
          punctualityScore: 85.7
        }
      ],
      patterns: [
        { day: 'Monday', attendance: 98, avgCheckIn: '09:15', avgCheckOut: '18:05', avgHours: 8.8 },
        { day: 'Tuesday', attendance: 96, avgCheckIn: '09:10', avgCheckOut: '18:00', avgHours: 8.8 },
        { day: 'Wednesday', attendance: 95, avgCheckIn: '09:20', avgCheckOut: '18:10', avgHours: 8.8 },
        { day: 'Thursday', attendance: 94, avgCheckIn: '09:25', avgCheckOut: '18:15', avgHours: 8.8 },
        { day: 'Friday', attendance: 92, avgCheckIn: '09:30', avgCheckOut: '18:20', avgHours: 8.8 },
        { day: 'Saturday', attendance: 89, avgCheckIn: '09:45', avgCheckOut: '18:30', avgHours: 8.8 }
      ]
    },
    performanceInsights: {
      topPerformers: [
        {
          employeeId: '1',
          employeeName: 'Rajesh Kumar',
          metric: 'Sales Achievement',
          value: 125.0,
          improvement: 18.5
        },
        {
          employeeId: '2',
          employeeName: 'Priya Sharma',
          metric: 'Customer Satisfaction',
          value: 4.6,
          improvement: 0.3
        },
        {
          employeeId: '4',
          employeeName: 'Sneha Patel',
          metric: 'Transaction Volume',
          value: 234,
          improvement: 23.5
        }
      ],
      underPerformers: [
        {
          employeeId: '5',
          employeeName: 'Vikash Gupta',
          issues: ['Below sales target', 'Low average order value', 'Customer complaints'],
          recommendations: ['Additional sales training', 'Mentoring program', 'Customer service workshop'],
          actionPlan: 'Enroll in 2-week sales excellence program, pair with top performer for mentoring'
        }
      ],
      teamMetrics: {
        avgProductivity: 88.7,
        avgSatisfaction: 4.5,
        turnoverRate: 8.5,
        trainingHours: 156
      }
    }
  }

  // Filter configuration
  const filterConfig = [
    {
      key: 'period',
      label: 'Time Period',
      type: 'select' as const,
      options: [
        { label: 'Current Week', value: 'current_week' },
        { label: 'Current Month', value: 'current_month' },
        { label: 'Last Month', value: 'last_month' },
        { label: 'Quarter', value: 'quarter' },
        { label: 'Year to Date', value: 'ytd' }
      ]
    },
    {
      key: 'department',
      label: 'Department',
      type: 'select' as const,
      options: [
        { label: 'All Departments', value: '' },
        { label: 'Sales', value: 'sales' },
        { label: 'Operations', value: 'operations' },
        { label: 'Management', value: 'management' },
        { label: 'Support', value: 'support' }
      ]
    },
    {
      key: 'role',
      label: 'Role',
      type: 'select' as const,
      options: [
        { label: 'All Roles', value: '' },
        { label: 'Sales Executive', value: 'sales_executive' },
        { label: 'POS Operator', value: 'pos_operator' },
        { label: 'Store Manager', value: 'store_manager' },
        { label: 'Sales Associate', value: 'sales_associate' }
      ]
    }
  ]

  // Table column configurations
  const salesPerformanceColumns = [
    { 
      key: 'employeeName' as keyof EmployeePerformanceData['salesPerformance'][0], 
      title: 'Employee Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'role' as keyof EmployeePerformanceData['salesPerformance'][0], 
      title: 'Role', 
      sortable: true 
    },
    { 
      key: 'totalSales' as keyof EmployeePerformanceData['salesPerformance'][0], 
      title: 'Total Sales', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'salesCount' as keyof EmployeePerformanceData['salesPerformance'][0], 
      title: 'Sales Count', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'avgOrderValue' as keyof EmployeePerformanceData['salesPerformance'][0], 
      title: 'Avg Order Value', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'achievement' as keyof EmployeePerformanceData['salesPerformance'][0], 
      title: 'Target Achievement', 
      sortable: true, 
      format: 'percent' as const
    }
  ]

  const shiftReportsColumns = [
    { 
      key: 'employeeName' as keyof EmployeePerformanceData['shiftReports'][0], 
      title: 'Employee', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'date' as keyof EmployeePerformanceData['shiftReports'][0], 
      title: 'Date', 
      sortable: true 
    },
    { 
      key: 'shiftType' as keyof EmployeePerformanceData['shiftReports'][0], 
      title: 'Shift', 
      sortable: true 
    },
    { 
      key: 'hoursWorked' as keyof EmployeePerformanceData['shiftReports'][0], 
      title: 'Hours Worked', 
      sortable: true, 
      format: 'number' as const
    },
    { 
      key: 'salesAmount' as keyof EmployeePerformanceData['shiftReports'][0], 
      title: 'Sales Amount', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'productivity' as keyof EmployeePerformanceData['shiftReports'][0], 
      title: 'Productivity', 
      sortable: true, 
      format: 'percent' as const
    }
  ]

  const commissionColumns = [
    { 
      key: 'employeeName' as keyof EmployeePerformanceData['commissionAnalysis'][0], 
      title: 'Employee Name', 
      sortable: true, 
      searchable: true 
    },
    { 
      key: 'baseSalary' as keyof EmployeePerformanceData['commissionAnalysis'][0], 
      title: 'Base Salary', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'salesAmount' as keyof EmployeePerformanceData['commissionAnalysis'][0], 
      title: 'Sales Amount', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'commissionEarned' as keyof EmployeePerformanceData['commissionAnalysis'][0], 
      title: 'Commission', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'totalEarnings' as keyof EmployeePerformanceData['commissionAnalysis'][0], 
      title: 'Total Earnings', 
      sortable: true, 
      format: 'currency' as const
    },
    { 
      key: 'paymentStatus' as keyof EmployeePerformanceData['commissionAnalysis'][0], 
      title: 'Payment Status', 
      sortable: true 
    }
  ]

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const getPerformanceColor = (score: number) => {
    if (score >= 90) return 'bg-green-100 text-green-800'
    if (score >= 80) return 'bg-blue-100 text-blue-800'
    if (score >= 70) return 'bg-yellow-100 text-yellow-800'
    return 'bg-red-100 text-red-800'
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Users className="h-8 w-8" />
            Employee Performance Analytics
          </h1>
          <p className="text-muted-foreground">Comprehensive staff performance tracking and productivity insights</p>
        </div>
        <ExportButton
          onExport={(format) => {
            toast.success(`Exporting employee performance report as ${format.toUpperCase()}...`)
          }}
          formats={['pdf', 'excel', 'csv']}
        />
      </div>

      <ReportFilters
        filters={filterConfig}
        activeFilters={filters}
        onFiltersChange={setFilters}
        onReset={() => setFilters({})}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="sales">Sales Performance</TabsTrigger>
          <TabsTrigger value="shifts">Shift Reports</TabsTrigger>
          <TabsTrigger value="commission">Commission</TabsTrigger>
          <TabsTrigger value="productivity">Productivity</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Key Employee Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ReportCard
              title="Total Employees"
              value={employeeData.overview.totalEmployees.toString()}
              trend={{
                value: 3,
                label: "new hires this month",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Total Sales"
              value={formatCurrency(employeeData.overview.totalSales)}
              trend={{
                value: 15.2,
                label: "vs last period",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Avg Sales per Employee"
              value={formatCurrency(employeeData.overview.avgSalesPerEmployee)}
              trend={{
                value: 8.7,
                label: "performance improvement",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Total Commission"
              value={formatCurrency(employeeData.overview.totalCommission)}
              trend={{
                value: 12.3,
                label: "vs last month",
                type: 'increase'
              }}
            />
          </div>

          {/* Top Performers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-yellow-500" />
                  Top Performers
                </CardTitle>
                <CardDescription>Employees excelling in key metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {employeeData.performanceInsights.topPerformers.map((performer, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                      <div>
                        <h4 className="font-semibold text-green-900">{performer.employeeName}</h4>
                        <p className="text-sm text-green-700">{performer.metric}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-green-900">{performer.value}%</p>
                        <p className="text-sm text-green-700">+{performer.improvement}% improvement</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-blue-500" />
                  Team Performance Overview
                </CardTitle>
                <CardDescription>Overall team metrics and KPIs</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Average Productivity</span>
                      <span className="font-semibold">{employeeData.performanceInsights.teamMetrics.avgProductivity}%</span>
                    </div>
                    <Progress value={employeeData.performanceInsights.teamMetrics.avgProductivity} />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Customer Satisfaction</span>
                      <span className="font-semibold">{employeeData.performanceInsights.teamMetrics.avgSatisfaction}/5.0</span>
                    </div>
                    <Progress value={employeeData.performanceInsights.teamMetrics.avgSatisfaction * 20} />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Attendance Rate</span>
                      <span className="font-semibold">{employeeData.attendanceAnalysis.overall.attendanceRate}%</span>
                    </div>
                    <Progress value={employeeData.attendanceAnalysis.overall.attendanceRate} />
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="text-center p-3 bg-blue-50 rounded">
                      <p className="text-2xl font-bold text-blue-900">{employeeData.performanceInsights.teamMetrics.turnoverRate}%</p>
                      <p className="text-sm text-blue-700">Turnover Rate</p>
                    </div>
                    <div className="text-center p-3 bg-green-50 rounded">
                      <p className="text-2xl font-bold text-green-900">{employeeData.performanceInsights.teamMetrics.trainingHours}</p>
                      <p className="text-sm text-green-700">Training Hours</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Performance Trends Chart */}
          <ReportChart
            title="Employee Performance Trends"
            description="Sales performance comparison across team members"
            data={employeeData.salesPerformance.map(emp => ({
              employee: emp.employeeName,
              'Sales Amount': emp.totalSales / 1000,
              'Achievement %': emp.achievement,
              'Order Count': emp.salesCount
            }))}
            type="bar"
            dataKey="Sales Amount"
            nameKey="employee"
            height={350}
          />
        </TabsContent>

        {/* Sales Performance Tab */}
        <TabsContent value="sales" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ReportCard
              title="Top Performer"
              value={employeeData.overview.topPerformer}
              trend={{
                value: 125,
                label: "% of target achieved",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Team Sales Total"
              value={formatCurrency(employeeData.overview.totalSales)}
              trend={{
                value: 18.5,
                label: "vs last month",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Employees Above Target"
              value={employeeData.salesPerformance.filter(emp => emp.achievement > 100).length.toString()}
              trend={{
                value: 75,
                label: "% of team",
                type: 'increase'
              }}
            />
          </div>

          <ReportTable
            title="Sales Performance by Employee"
            description="Individual sales metrics and target achievement"
            data={employeeData.salesPerformance}
            columns={salesPerformanceColumns}
            loading={loading}
            summary={[
              { label: 'Total Sales', value: employeeData.salesPerformance.reduce((sum, emp) => sum + emp.totalSales, 0), format: 'currency' },
              { label: 'Total Transactions', value: employeeData.salesPerformance.reduce((sum, emp) => sum + emp.salesCount, 0), format: 'number' },
              { label: 'Avg Achievement', value: employeeData.salesPerformance.reduce((sum, emp) => sum + emp.achievement, 0) / employeeData.salesPerformance.length, format: 'percent' }
            ]}
          />

          {/* Performance Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Sales Performance Distribution</CardTitle>
                <CardDescription>Employee achievement levels</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { range: 'Above 120%', count: 1, color: 'green' },
                    { range: '100-120%', count: 2, color: 'blue' },
                    { range: '80-100%', count: 1, color: 'yellow' },
                    { range: 'Below 80%', count: 1, color: 'red' }
                  ].map((range, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span>{range.range}</span>
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-4 rounded bg-${range.color}-200`}></div>
                        <span className="font-semibold">{range.count} employees</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Commission Summary</CardTitle>
                <CardDescription>Total commission earned by team</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-green-600">
                      {formatCurrency(employeeData.overview.totalCommission)}
                    </p>
                    <p className="text-sm text-muted-foreground">Total Commission This Month</p>
                  </div>
                  <div className="space-y-2">
                    {employeeData.salesPerformance.slice(0, 3).map((emp, index) => (
                      <div key={index} className="flex justify-between items-center">
                        <span className="text-sm">{emp.employeeName}</span>
                        <span className="font-semibold">{formatCurrency(emp.commission)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Shift Reports Tab */}
        <TabsContent value="shifts">
          <ReportTable
            title="Daily Shift Reports"
            description="Employee shift performance and productivity tracking"
            data={employeeData.shiftReports}
            columns={shiftReportsColumns}
            loading={loading}
            summary={[
              { label: 'Total Hours', value: employeeData.shiftReports.reduce((sum, shift) => sum + shift.hoursWorked, 0), format: 'number' },
              { label: 'Total Sales', value: employeeData.shiftReports.reduce((sum, shift) => sum + shift.salesAmount, 0), format: 'currency' },
              { label: 'Avg Productivity', value: employeeData.shiftReports.reduce((sum, shift) => sum + shift.productivity, 0) / employeeData.shiftReports.length, format: 'percent' }
            ]}
          />
        </TabsContent>

        {/* Commission Tab */}
        <TabsContent value="commission">
          <ReportTable
            title="Commission Analysis"
            description="Employee commission calculations and payment status"
            data={employeeData.commissionAnalysis}
            columns={commissionColumns}
            loading={loading}
            summary={[
              { label: 'Total Commission', value: employeeData.commissionAnalysis.reduce((sum, emp) => sum + emp.commissionEarned, 0), format: 'currency' },
              { label: 'Total Bonuses', value: employeeData.commissionAnalysis.reduce((sum, emp) => sum + emp.bonuses, 0), format: 'currency' },
              { label: 'Total Earnings', value: employeeData.commissionAnalysis.reduce((sum, emp) => sum + emp.totalEarnings, 0), format: 'currency' }
            ]}
          />
        </TabsContent>

        {/* Productivity Tab */}
        <TabsContent value="productivity" className="space-y-6">
          {employeeData.productivityMetrics.map((employee, index) => (
            <Card key={index}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{employee.employeeName}</CardTitle>
                    <CardDescription>{employee.department} Department</CardDescription>
                  </div>
                  <Badge className={getPerformanceColor(employee.kpis.overallScore)}>
                    Overall Score: {employee.kpis.overallScore}%
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* KPIs */}
                  <div>
                    <h4 className="font-semibold mb-3">Key Performance Indicators</h4>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Sales per Hour</span>
                          <span className="text-sm font-medium">{formatCurrency(employee.kpis.salesPerHour)}</span>
                        </div>
                        <Progress value={(employee.kpis.salesPerHour / 200) * 100} />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Customer Satisfaction</span>
                          <span className="text-sm font-medium">{employee.kpis.customerSatisfaction}/5.0</span>
                        </div>
                        <Progress value={employee.kpis.customerSatisfaction * 20} />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Task Completion</span>
                          <span className="text-sm font-medium">{employee.kpis.taskCompletion}%</span>
                        </div>
                        <Progress value={employee.kpis.taskCompletion} />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">Attendance</span>
                          <span className="text-sm font-medium">{employee.kpis.attendance}%</span>
                        </div>
                        <Progress value={employee.kpis.attendance} />
                      </div>
                    </div>
                  </div>

                  {/* Goals */}
                  <div>
                    <h4 className="font-semibold mb-3">Goals & Achievements</h4>
                    <div className="space-y-3">
                      <div className="p-3 bg-blue-50 rounded">
                        <p className="text-sm text-blue-700">Sales Target</p>
                        <p className="font-bold text-blue-900">
                          {formatCurrency(employee.goals.salesAchieved)} / {formatCurrency(employee.goals.salesTarget)}
                        </p>
                        <Progress 
                          value={(employee.goals.salesAchieved / employee.goals.salesTarget) * 100} 
                          className="mt-1"
                        />
                      </div>
                      <div className="p-3 bg-green-50 rounded">
                        <p className="text-sm text-green-700">Customer Target</p>
                        <p className="font-bold text-green-900">
                          {employee.goals.customersServed} / {employee.goals.customerTarget}
                        </p>
                        <Progress 
                          value={(employee.goals.customersServed / employee.goals.customerTarget) * 100} 
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Improvement Areas */}
                  <div>
                    <h4 className="font-semibold mb-3">Development Plan</h4>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-medium text-green-700 mb-1">Strengths</p>
                        <ul className="text-xs space-y-1">
                          {employee.improvement.strengths.map((strength, i) => (
                            <li key={i} className="text-green-600">• {strength}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-yellow-700 mb-1">Areas for Improvement</p>
                        <ul className="text-xs space-y-1">
                          {employee.improvement.areasForImprovement.map((area, i) => (
                            <li key={i} className="text-yellow-600">• {area}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-blue-700 mb-1">Training Needs</p>
                        <ul className="text-xs space-y-1">
                          {employee.improvement.trainingNeeds.map((need, i) => (
                            <li key={i} className="text-blue-600">• {need}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Attendance Tab */}
        <TabsContent value="attendance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <ReportCard
              title="Overall Attendance"
              value={`${employeeData.attendanceAnalysis.overall.attendanceRate}%`}
              trend={{
                value: 2.1,
                label: "improvement this month",
                type: 'increase'
              }}
            />
            <ReportCard
              title="Present Days"
              value={employeeData.attendanceAnalysis.overall.presentDays.toString()}
              trend={{
                value: employeeData.attendanceAnalysis.overall.absentDays,
                label: "absent days",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Late Arrivals"
              value={employeeData.attendanceAnalysis.overall.lateDays.toString()}
              trend={{
                value: 15,
                label: "reduction vs last month",
                type: 'decrease'
              }}
            />
            <ReportCard
              title="Overtime Hours"
              value={employeeData.attendanceAnalysis.overall.overtimeHours.toString()}
              trend={{
                value: 8.5,
                label: "increase this month",
                type: 'increase'
              }}
            />
          </div>

          {/* Employee Attendance Details */}
          <Card>
            <CardHeader>
              <CardTitle>Employee Attendance Summary</CardTitle>
              <CardDescription>Individual attendance and punctuality scores</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {employeeData.attendanceAnalysis.byEmployee.map((employee, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-semibold">{employee.employeeName}</h4>
                      <div className="grid grid-cols-2 gap-4 mt-2">
                        <div>
                          <p className="text-sm text-muted-foreground">Attendance Rate</p>
                          <div className="flex items-center gap-2">
                            <Progress value={employee.attendanceRate} className="flex-1" />
                            <span className="text-sm font-medium">{employee.attendanceRate}%</span>
                          </div>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Punctuality Score</p>
                          <div className="flex items-center gap-2">
                            <Progress value={employee.punctualityScore} className="flex-1" />
                            <span className="text-sm font-medium">{employee.punctualityScore}%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div className="text-center">
                          <p className="font-semibold text-green-600">{employee.presentDays}</p>
                          <p className="text-xs text-muted-foreground">Present</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-red-600">{employee.absentDays}</p>
                          <p className="text-xs text-muted-foreground">Absent</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-yellow-600">{employee.lateDays}</p>
                          <p className="text-xs text-muted-foreground">Late</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Weekly Attendance Patterns */}
          <ReportChart
            title="Weekly Attendance Patterns"
            description="Daily attendance rates and working hours"
            data={employeeData.attendanceAnalysis.patterns}
            type="bar"
            dataKey="attendance"
            nameKey="day"
            height={350}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}