import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('inventory:view')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const itemId = searchParams.get('itemId')
    const type = searchParams.get('type') // 'batches' or 'serials'
    const status = searchParams.get('status')

    if (type === 'batches') {
      return await getBatches(itemId, status)
    } else if (type === 'serials') {
      return await getSerialNumbers(itemId, status)
    } else {
      return NextResponse.json({ error: 'Invalid type. Use "batches" or "serials"' }, { status: 400 })
    }
  } catch (error) {
    console.error('Batch/Serial API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.permissions?.includes('inventory:create')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const { type, itemId, batchData, serialData } = data

    if (type === 'batch') {
      return await createBatch(itemId, batchData, session.user.id)
    } else if (type === 'serial') {
      return await createSerialNumber(itemId, serialData, session.user.id)
    } else {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
    }
  } catch (error) {
    console.error('Create batch/serial error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function getBatches(itemId?: string | null, status?: string | null) {
  const whereClause: Record<string, unknown> = {}
  if (itemId) whereClause.itemId = itemId
  if (status) whereClause.status = status

  const batches = await prisma.itemBatch.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          sku: true,
          name: true,
          trackBatch: true,
          hasExpiry: true
        }
      },
      serialNumbers: {
        select: {
          id: true,
          serialNo: true,
          status: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  return NextResponse.json(
    batches.map(batch => ({
      id: batch.id,
      batchNo: batch.batchNo,
      itemId: batch.itemId,
      item: batch.item,
      manufacturingDate: batch.manufacturingDate,
      expiryDate: batch.expiryDate,
      supplierBatchNo: batch.supplierBatchNo,
      unitCost: Number(batch.unitCost),
      status: batch.status,
      serialCount: batch.serialNumbers.length,
      availableSerials: batch.serialNumbers.filter(s => s.status === 'AVAILABLE').length,
      createdAt: batch.createdAt,
      daysToExpiry: batch.expiryDate ? 
        Math.ceil((batch.expiryDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : null
    }))
  )
}

async function getSerialNumbers(itemId?: string | null, status?: string | null) {
  const whereClause: Record<string, unknown> = {}
  if (itemId) whereClause.itemId = itemId
  if (status) whereClause.status = status

  const serials = await prisma.serialNumber.findMany({
    where: whereClause,
    include: {
      item: {
        select: {
          sku: true,
          name: true,
          trackSerial: true
        }
      },
      batch: {
        select: {
          batchNo: true,
          expiryDate: true
        }
      },
      store: {
        select: {
          name: true,
          code: true
        }
      },
      customer: {
        select: {
          name: true,
          code: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  return NextResponse.json(
    serials.map(serial => ({
      id: serial.id,
      serialNo: serial.serialNo,
      itemId: serial.itemId,
      item: serial.item,
      batch: serial.batch,
      store: serial.store,
      customer: serial.customer,
      status: serial.status,
      soldDate: serial.soldDate,
      warrantyStartDate: serial.warrantyStartDate,
      warrantyEndDate: serial.warrantyEndDate,
      createdAt: serial.createdAt,
      warrantyStatus: serial.warrantyEndDate ? 
        (new Date() > serial.warrantyEndDate ? 'Expired' : 'Active') : null
    }))
  )
}

interface BatchCreateData {
  batchNo: string
  manufacturingDate?: string
  expiryDate?: string  
  supplierBatchNo?: string
  unitCost: number
}

async function createBatch(itemId: string, batchData: BatchCreateData, userId: string) {
  // Validate item supports batch tracking
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    select: { trackBatch: true, hasExpiry: true, name: true }
  })

  if (!item) {
    return NextResponse.json({ error: 'Item not found' }, { status: 404 })
  }

  if (!item.trackBatch) {
    return NextResponse.json({ error: 'Item does not support batch tracking' }, { status: 400 })
  }

  // Check for duplicate batch number for this item
  const existingBatch = await prisma.itemBatch.findUnique({
    where: {
      itemId_batchNo: {
        itemId,
        batchNo: batchData.batchNo
      }
    }
  })

  if (existingBatch) {
    return NextResponse.json({ error: 'Batch number already exists for this item' }, { status: 400 })
  }

  const batch = await prisma.itemBatch.create({
    data: {
      itemId,
      batchNo: batchData.batchNo,
      manufacturingDate: batchData.manufacturingDate ? new Date(batchData.manufacturingDate) : null,
      expiryDate: batchData.expiryDate ? new Date(batchData.expiryDate) : null,
      supplierBatchNo: batchData.supplierBatchNo || null,
      unitCost: batchData.unitCost,
      status: 'ACTIVE',
      createdBy: userId
    },
    include: {
      item: {
        select: {
          name: true,
          sku: true
        }
      }
    }
  })

  // Create audit log
  await prisma.auditLog.create({
    data: {
      userId,
      action: 'BATCH_CREATED',
      module: 'INVENTORY',
      description: `Created batch ${batch.batchNo} for item ${batch.item.name}`,
      newData: {
        batchId: batch.id,
        batchNo: batch.batchNo,
        itemId,
        expiryDate: batch.expiryDate
      }
    }
  })

  return NextResponse.json(batch, { status: 201 })
}

interface SerialCreateData {
  serialNo: string
  storeId?: string
  batchId?: string
  warrantyStartDate?: string
  warrantyEndDate?: string
}

async function createSerialNumber(itemId: string, serialData: SerialCreateData, userId: string) {
  // Validate item supports serial tracking
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    select: { trackSerial: true, trackBatch: true, name: true }
  })

  if (!item) {
    return NextResponse.json({ error: 'Item not found' }, { status: 404 })
  }

  if (!item.trackSerial) {
    return NextResponse.json({ error: 'Item does not support serial tracking' }, { status: 400 })
  }

  // Check for duplicate serial number for this item
  const existingSerial = await prisma.serialNumber.findUnique({
    where: {
      itemId_serialNo: {
        itemId,
        serialNo: serialData.serialNo
      }
    }
  })

  if (existingSerial) {
    return NextResponse.json({ error: 'Serial number already exists for this item' }, { status: 400 })
  }

  // Validate batch if provided
  let batchId = null
  if (serialData.batchId) {
    const batch = await prisma.itemBatch.findFirst({
      where: {
        id: serialData.batchId,
        itemId,
        status: 'ACTIVE'
      }
    })

    if (!batch) {
      return NextResponse.json({ error: 'Invalid or inactive batch' }, { status: 400 })
    }
    batchId = batch.id
  }

  const serial = await prisma.serialNumber.create({
    data: {
      itemId,
      serialNo: serialData.serialNo,
      batchId,
      storeId: serialData.storeId || null,
      status: 'AVAILABLE',
      warrantyStartDate: serialData.warrantyStartDate ? new Date(serialData.warrantyStartDate) : null,
      warrantyEndDate: serialData.warrantyEndDate ? new Date(serialData.warrantyEndDate) : null
    },
    include: {
      item: {
        select: {
          name: true,
          sku: true
        }
      },
      batch: {
        select: {
          batchNo: true
        }
      }
    }
  })

  // Create audit log
  await prisma.auditLog.create({
    data: {
      userId,
      action: 'SERIAL_CREATED',
      module: 'INVENTORY',
      description: `Created serial ${serial.serialNo} for item ${serial.item.name}`,
      newData: {
        serialId: serial.id,
        serialNo: serial.serialNo,
        itemId,
        batchNo: serial.batch?.batchNo
      }
    }
  })

  return NextResponse.json(serial, { status: 201 })
}