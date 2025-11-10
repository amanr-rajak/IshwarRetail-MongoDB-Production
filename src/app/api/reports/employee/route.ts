import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'current_month'

    // Calculate date range
    const now = new Date()
    const startDate = new Date()
    
    switch (period) {
      case 'current_week':
        const currentDayOfWeek = now.getDay()
        startDate.setDate(now.getDate() - currentDayOfWeek)
        break
      case 'current_month':
        startDate.setDate(1)
        break
      case 'last_month':
        startDate.setMonth(now.getMonth() - 1)
        startDate.setDate(1)
        const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0)
        now.setTime(endOfLastMonth.getTime())
        break
      case 'quarter':
        const currentQuarter = Math.floor((now.getMonth() + 3) / 3)
        startDate.setMonth((currentQuarter - 1) * 3)
        startDate.setDate(1)
        break
      case 'ytd':
        startDate.setMonth(0)
        startDate.setDate(1)
        break
      default:
        startDate.setDate(1)
    }

    // Get all active users (employees)
    const users = await prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        role: {
          name: {
            not: 'Administrator' // Exclude admin users from employee reports
          }
        }
      },
      include: {
        role: true,
        store: true,
        sales: {
          where: {
            saleDate: {
              gte: startDate,
              lte: now
            },
            status: {
              not: 'CANCELLED'
            }
          },
          include: {
            items: true,
            payments: true
          }
        },
        posShifts: {
          where: {
            openTime: {
              gte: startDate,
              lte: now
            }
          }
        }
      }
    })

    // Process employee data
    const employeePerformance = users.map(user => {
      const totalSales = user.sales.reduce((sum, sale) => sum + Number(sale.total), 0)
      const salesCount = user.sales.length
      const avgOrderValue = salesCount > 0 ? totalSales / salesCount : 0
      
      // Mock targets (in real app, these would be stored in database)
      const target = user.role?.name === 'Store Manager' ? 800000 : 
                    user.role?.name === 'Sales Executive' ? 1000000 : 700000
      
      const achievement = target > 0 ? (totalSales / target) * 100 : 0
      
      // Calculate commission (5% of sales)
      const commission = totalSales * 0.05
      
      return {
        employeeId: user.id,
        employeeName: user.name || 'Unknown',
        employeeCode: `EMP${user.id.slice(-3).padStart(3, '0')}`,
        role: user.role?.name || 'Unknown',
        department: user.role?.name === 'Store Manager' ? 'Management' : 
                   user.role?.name === 'POS Operator' ? 'Operations' : 'Sales',
        totalSales,
        salesCount,
        avgOrderValue,
        commission,
        target,
        achievement,
        rank: 0, // Will be calculated after sorting
        trend: Math.random() > 0.6 ? 'UP' : Math.random() > 0.3 ? 'STABLE' : 'DOWN'
      }
    })

    // Sort by total sales and assign ranks
    employeePerformance.sort((a, b) => b.totalSales - a.totalSales)
    employeePerformance.forEach((emp, index) => {
      emp.rank = index + 1
    })

    // Get shift data
    const shiftsData = await prisma.pOSShift.findMany({
      where: {
        openTime: {
          gte: startDate,
          lte: now
        }
      },
      include: {
        user: true,
        terminal: true
      }
    })

    const shiftReports = shiftsData.map(shift => {
      const checkIn = shift.openTime
      const checkOut = shift.closeTime || new Date()
      const hoursWorked = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60)
      
      // Mock sales data for shift (in real app, get from actual shift sales)
      const salesAmount = Math.random() * 100000 + 20000
      const transactionCount = Math.floor(Math.random() * 50) + 10
      const avgTransactionValue = transactionCount > 0 ? salesAmount / transactionCount : 0
      
      return {
        shiftId: shift.id,
        employeeId: shift.userId,
        employeeName: shift.user.name || 'Unknown',
        date: shift.openTime.toISOString().split('T')[0],
        shiftType: shift.openTime.getHours() < 12 ? 'MORNING' as const :
                   shift.openTime.getHours() < 18 ? 'AFTERNOON' as const :
                   shift.openTime.getHours() < 22 ? 'EVENING' as const : 'NIGHT' as const,
        checkIn: shift.openTime.toTimeString().slice(0, 5),
        checkOut: shift.closeTime?.toTimeString().slice(0, 5) || 'Ongoing',
        hoursWorked: Math.round(hoursWorked * 100) / 100,
        salesAmount,
        transactionCount,
        avgTransactionValue,
        productivity: Math.min(100, Math.max(60, Math.round(salesAmount / 1000))),
        status: shift.status === 'OPEN' ? 'ONGOING' as const : 'COMPLETED' as const
      }
    })

    // Commission analysis
    const commissionAnalysis = employeePerformance.slice(0, 10).map(emp => ({
      employeeId: emp.employeeId,
      employeeName: emp.employeeName,
      baseSalary: emp.role === 'Store Manager' ? 45000 : 
                  emp.role === 'Sales Executive' ? 35000 : 28000,
      commissionRate: 5.0,
      salesAmount: emp.totalSales,
      commissionEarned: emp.commission,
      bonuses: emp.achievement > 120 ? 10000 : emp.achievement > 100 ? 5000 : 0,
      totalEarnings: (emp.role === 'Store Manager' ? 45000 : 
                     emp.role === 'Sales Executive' ? 35000 : 28000) + 
                     emp.commission + 
                     (emp.achievement > 120 ? 10000 : emp.achievement > 100 ? 5000 : 0),
      paymentStatus: Math.random() > 0.7 ? 'PAID' as const : 
                    Math.random() > 0.5 ? 'PROCESSING' as const : 'PENDING' as const,
      period: now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    }))

    // Productivity metrics (mock data for demonstration)
    const productivityMetrics = employeePerformance.slice(0, 5).map(emp => ({
      employeeId: emp.employeeId,
      employeeName: emp.employeeName,
      department: emp.department,
      kpis: {
        salesPerHour: emp.totalSales / 160, // Assuming 160 hours per month
        customerSatisfaction: Math.random() * 1 + 4, // 4.0 - 5.0
        taskCompletion: Math.random() * 20 + 80, // 80% - 100%
        attendance: Math.random() * 10 + 90, // 90% - 100%
        overallScore: Math.random() * 20 + 80 // 80% - 100%
      },
      goals: {
        salesTarget: emp.target,
        salesAchieved: emp.totalSales,
        customerTarget: Math.floor(emp.salesCount * 0.9),
        customersServed: emp.salesCount
      },
      improvement: {
        strengths: ['Excellent communication', 'Product knowledge', 'Customer service'],
        areasForImprovement: ['Time management', 'Upselling skills'],
        trainingNeeds: ['Advanced sales techniques', 'Product training']
      }
    }))

    // Attendance analysis (mock data)
    const attendanceAnalysis = {
      overall: {
        presentDays: Math.floor(users.length * 20.5), // Assuming ~20.5 working days per month per employee
        absentDays: Math.floor(users.length * 1.5),
        lateDays: Math.floor(users.length * 0.5),
        overtimeHours: Math.floor(users.length * 3.2),
        attendanceRate: 94.9
      },
      byEmployee: users.slice(0, 10).map(user => ({
        employeeId: user.id,
        employeeName: user.name || 'Unknown',
        totalDays: 22,
        presentDays: Math.floor(Math.random() * 3) + 20,
        absentDays: Math.floor(Math.random() * 3),
        lateDays: Math.floor(Math.random() * 4),
        attendanceRate: Math.random() * 10 + 90,
        punctualityScore: Math.random() * 15 + 85
      })),
      patterns: [
        'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
      ].map(day => ({
        day,
        attendance: Math.random() * 10 + 90,
        avgCheckIn: '09:' + String(Math.floor(Math.random() * 30) + 10).padStart(2, '0'),
        avgCheckOut: '18:' + String(Math.floor(Math.random() * 30) + 10).padStart(2, '0'),
        avgHours: Math.random() * 1 + 8.5
      }))
    }

    // Performance insights
    const topPerformers = employeePerformance.slice(0, 3).map(emp => ({
      employeeId: emp.employeeId,
      employeeName: emp.employeeName,
      metric: 'Sales Achievement',
      value: emp.achievement,
      improvement: Math.random() * 20 + 5
    }))

    const underPerformers = employeePerformance
      .filter(emp => emp.achievement < 90)
      .slice(0, 3)
      .map(emp => ({
        employeeId: emp.employeeId,
        employeeName: emp.employeeName,
        issues: ['Below sales target', 'Low customer engagement'],
        recommendations: ['Additional training', 'Mentoring program'],
        actionPlan: 'Enroll in sales excellence program'
      }))

    // Calculate totals
    const totalEmployees = users.length
    const activeEmployees = users.filter(u => u.status === 'ACTIVE').length
    const totalSales = employeePerformance.reduce((sum, emp) => sum + emp.totalSales, 0)
    const avgSalesPerEmployee = totalEmployees > 0 ? totalSales / totalEmployees : 0
    const totalCommission = employeePerformance.reduce((sum, emp) => sum + emp.commission, 0)
    const topPerformer = employeePerformance.length > 0 ? employeePerformance[0].employeeName : 'N/A'

    const response = {
      overview: {
        totalEmployees,
        activeEmployees,
        totalSales,
        avgSalesPerEmployee,
        totalCommission,
        topPerformer
      },
      salesPerformance: employeePerformance.slice(0, 15),
      shiftReports: shiftReports.slice(0, 20),
      commissionAnalysis,
      productivityMetrics,
      attendanceAnalysis,
      performanceInsights: {
        topPerformers,
        underPerformers,
        teamMetrics: {
          avgProductivity: Math.random() * 10 + 85,
          avgSatisfaction: Math.random() * 0.5 + 4.2,
          turnoverRate: Math.random() * 5 + 5,
          trainingHours: Math.floor(Math.random() * 50) + 120
        }
      }
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Employee performance API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action, employeeId, data } = body

    switch (action) {
      case 'update_target':
        // In real app, update employee sales target
        console.log(`Updating target for employee ${employeeId}:`, data)
        break

      case 'assign_training':
        // Assign training program to employee
        console.log(`Assigning training to employee ${employeeId}:`, data)
        break

      case 'update_commission_rate':
        // Update commission rate for employee
        console.log(`Updating commission rate for employee ${employeeId}:`, data)
        break

      case 'record_attendance':
        // Record attendance for employee
        console.log(`Recording attendance for employee ${employeeId}:`, data)
        break

      case 'create_performance_review':
        // Create performance review record
        await prisma.auditLog.create({
          data: {
            userId: session.user.id,
            action: 'CREATE_PERFORMANCE_REVIEW',
            module: 'EMPLOYEE_PERFORMANCE',
            description: `Created performance review for employee ${employeeId}`,
            newData: data
          }
        })
        break

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Employee performance POST API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}