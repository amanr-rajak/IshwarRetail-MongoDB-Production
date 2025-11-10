#!/usr/bin/env npx tsx

import { PrismaClient } from '@prisma/client'
import { promises as fs } from 'fs'
import path from 'path'

const prisma = new PrismaClient()

async function systemHealthCheck() {
  console.log('🏥 SYSTEM HEALTH CHECK - Comprehensive Module Verification\n')

  const issues: string[] = []
  const warnings: string[] = []

  try {
    // 1. Database Connectivity
    console.log('1️⃣ Database Connectivity:')
    try {
      await prisma.$queryRaw`SELECT 1`
      console.log('   ✅ Database connected successfully')
    } catch (error) {
      issues.push('Database connection failed')
      console.log('   ❌ Database connection failed:', error)
    }

    // 2. Essential Components Check
    console.log('\n2️⃣ Essential Components:')
    
    // Auth Components
    const authFiles = [
      'src/lib/auth.ts',
      'src/app/api/auth/[...nextauth]/route.ts',
      'middleware.ts'
    ]
    
    for (const file of authFiles) {
      try {
        await fs.access(path.join(process.cwd(), file))
        console.log(`   ✅ ${file}`)
      } catch {
        issues.push(`Missing auth file: ${file}`)
        console.log(`   ❌ ${file}`)
      }
    }

    // 3. API Routes Check
    console.log('\n3️⃣ Critical API Routes:')
    const apiRoutes = [
      'src/app/api/pos/shift/open/route.ts',
      'src/app/api/pos/shift/close/route.ts',
      'src/app/api/pos/transactions/create/route.ts',
      'src/app/api/admin/dashboard/route.ts',
      'src/app/api/master/items/route.ts',
      'src/app/api/inventory/levels/route.ts'
    ]

    for (const route of apiRoutes) {
      try {
        await fs.access(path.join(process.cwd(), route))
        console.log(`   ✅ ${route}`)
      } catch {
        issues.push(`Missing API route: ${route}`)
        console.log(`   ❌ ${route}`)
      }
    }

    // 4. Essential UI Components
    console.log('\n4️⃣ Essential UI Components:')
    const uiComponents = [
      'src/components/ui/button.tsx',
      'src/components/ui/input.tsx',
      'src/components/ui/card.tsx',
      'src/components/ui/table.tsx',
      'src/components/ui/dialog.tsx'
    ]

    for (const component of uiComponents) {
      try {
        await fs.access(path.join(process.cwd(), component))
        console.log(`   ✅ ${component}`)
      } catch {
        warnings.push(`Missing UI component: ${component}`)
        console.log(`   ⚠️  ${component}`)
      }
    }

    // 5. Database Data Integrity
    console.log('\n5️⃣ Database Data Integrity:')
    
    const roles = await prisma.role.count()
    const users = await prisma.user.count()
    const stores = await prisma.store.count()
    const terminals = await prisma.pOSTerminal.count()
    const paymentGateways = await prisma.paymentGatewayConfig.count()
    const items = await prisma.item.count()

    console.log(`   Roles: ${roles} ${roles > 0 ? '✅' : '❌'}`)
    console.log(`   Users: ${users} ${users > 0 ? '✅' : '❌'}`)
    console.log(`   Stores: ${stores} ${stores > 0 ? '✅' : '❌'}`)
    console.log(`   POS Terminals: ${terminals} ${terminals > 0 ? '✅' : '❌'}`)
    console.log(`   Payment Gateways: ${paymentGateways} ${paymentGateways > 0 ? '✅' : '❌'}`)
    console.log(`   Items: ${items} ${items > 0 ? '✅' : '❌'}`)

    if (roles === 0) issues.push('No roles found in database')
    if (users === 0) issues.push('No users found in database')
    if (stores === 0) issues.push('No stores found in database')
    if (terminals === 0) issues.push('No POS terminals found in database')
    if (paymentGateways === 0) issues.push('No payment gateways configured')

    // 6. Configuration Files
    console.log('\n6️⃣ Configuration Files:')
    const configFiles = [
      'package.json',
      'next.config.ts',
      'prisma/schema.prisma',
      'tailwind.config.ts',
      'components.json'
    ]

    for (const config of configFiles) {
      try {
        await fs.access(path.join(process.cwd(), config))
        console.log(`   ✅ ${config}`)
      } catch {
        warnings.push(`Missing config file: ${config}`)
        console.log(`   ⚠️  ${config}`)
      }
    }

    // 7. Environment Variables
    console.log('\n7️⃣ Environment Variables:')
    const requiredEnvVars = [
      'DATABASE_URL',
      'NEXTAUTH_SECRET',
      'NEXTAUTH_URL'
    ]

    for (const envVar of requiredEnvVars) {
      if (process.env[envVar]) {
        console.log(`   ✅ ${envVar}`)
      } else {
        issues.push(`Missing environment variable: ${envVar}`)
        console.log(`   ❌ ${envVar}`)
      }
    }

    // 8. System Summary
    console.log('\n' + '='.repeat(50))
    console.log('📊 SYSTEM HEALTH SUMMARY')
    console.log('='.repeat(50))

    if (issues.length === 0 && warnings.length === 0) {
      console.log('🎉 SYSTEM HEALTHY - All modules are working correctly!')
    } else {
      if (issues.length > 0) {
        console.log(`\n❌ CRITICAL ISSUES (${issues.length}):`)
        issues.forEach((issue, index) => {
          console.log(`${index + 1}. ${issue}`)
        })
      }

      if (warnings.length > 0) {
        console.log(`\n⚠️  WARNINGS (${warnings.length}):`)
        warnings.forEach((warning, index) => {
          console.log(`${index + 1}. ${warning}`)
        })
      }
    }

    // 9. Quick Fix Recommendations
    if (issues.length > 0) {
      console.log('\n🔧 QUICK FIX RECOMMENDATIONS:')
      
      if (issues.some(i => i.includes('POS terminals'))) {
        console.log('   → Run: npx tsx scripts/setup-pos-terminals.ts')
      }
      
      if (issues.some(i => i.includes('payment gateways'))) {
        console.log('   → Run: npx tsx scripts/setup-payment-gateways.ts')
      }
      
      if (issues.some(i => i.includes('roles'))) {
        console.log('   → Run: npx prisma db seed')
      }
      
      if (issues.some(i => i.includes('API route'))) {
        console.log('   → Check file permissions and recreate missing API routes')
      }
    }

  } catch (error) {
    console.error('❌ Health check failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

systemHealthCheck()