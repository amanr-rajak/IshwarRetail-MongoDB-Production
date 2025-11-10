#!/usr/bin/env npx tsx

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixPOSTerminalIssue() {
  console.log('🔧 Fixing POS Terminal Issue...\n')

  try {
    // Get the actual terminal ID
    const terminal = await prisma.pOSTerminal.findFirst()
    console.log('Current POS Terminal:', terminal)

    if (terminal) {
      console.log(`✅ Terminal found: ${terminal.code} (ID: ${terminal.id})`)
      
      // Let's also check if the terminal code exists
      const terminalByCode = await prisma.pOSTerminal.findUnique({
        where: { code: 'POS001' }
      })
      
      if (terminalByCode) {
        console.log('✅ POS001 terminal exists with ID:', terminalByCode.id)
      } else {
        console.log('❌ POS001 terminal not found by code')
        
        // Create the missing POS001 terminal or update existing one
        if (terminal.code !== 'POS001') {
          console.log('Updating terminal code to POS001...')
          await prisma.pOSTerminal.update({
            where: { id: terminal.id },
            data: { code: 'POS001' }
          })
          console.log('✅ Terminal code updated to POS001')
        }
      }
    } else {
      console.log('❌ No terminals found, creating default terminal...')
      
      // Get the first store
      const store = await prisma.store.findFirst()
      if (store) {
        await prisma.pOSTerminal.create({
          data: {
            code: 'POS001',
            name: 'Main Counter Terminal',
            storeId: store.id,
            status: 'ACTIVE'
          }
        })
        console.log('✅ Created default POS001 terminal')
      } else {
        console.log('❌ No stores found!')
      }
    }

    // Test the terminal reference
    const verifyTerminal = await prisma.pOSTerminal.findUnique({
      where: { code: 'POS001' }
    })
    
    if (verifyTerminal) {
      console.log('✅ Verification successful - POS001 exists:', verifyTerminal.id)
    } else {
      console.log('❌ Verification failed - POS001 still not found')
    }

  } catch (error) {
    console.error('❌ Error fixing POS terminal:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixPOSTerminalIssue()