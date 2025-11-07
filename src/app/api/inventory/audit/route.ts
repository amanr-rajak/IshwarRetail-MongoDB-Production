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
    const storeId = searchParams.get('storeId')
    const status = searchParams.get('status')
    const auditId = searchParams.get('auditId')

    if (auditId) {
      // Get specific audit with details
      const audit = await prisma.physicalStockAudit.findUnique({
        where: { id: auditId },
        include: {
          store: {
            select: {
              id: true,
              name: true,
              code: true
            }
          },
          createdByUser: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          approvedByUser: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          counts: {
            include: {
              item: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                  sellingPrice: true
                }
              },
              batch: {
                select: {
                  id: true,
                  batchNo: true,
                  expiryDate: true
                }
              }
            }
          }
        }
      })

      if (!audit) {
        return NextResponse.json({ error: 'Audit not found' }, { status: 404 })
      }

      return NextResponse.json(audit)
    }

    // Get all audits with filters
    const audits = await prisma.physicalStockAudit.findMany({
      where: {
        ...(storeId && { storeId }),
        ...(status && { status: status as 'DRAFT' | 'IN_PROGRESS' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'CANCELLED' })
      },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            code: true
          }
        },
        createdByUser: {
          select: {
            id: true,
            name: true
          }
        },
        counts: {
          select: {
            id: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(audits)

  } catch (error) {
    console.error('Physical audit fetch error:', error)
    return NextResponse.json({ error: 'Failed to fetch audits' }, { status: 500 })
  }
}

// Create new physical audit
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { storeId, auditType, description, itemIds } = body

    if (!storeId || !auditType) {
      return NextResponse.json({ 
        error: 'Missing required fields: storeId, auditType' 
      }, { status: 400 })
    }

    // Validate store exists
    const store = await prisma.store.findUnique({ where: { id: storeId } })
    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 })
    }

    // Generate audit number
    const auditNumber = `ADT-${Date.now()}`

    // Create audit in transaction
    const audit = await prisma.$transaction(async (tx) => {
      // Create main audit record
      const newAudit = await tx.physicalStockAudit.create({
        data: {
          auditNumber,
          storeId,
          auditType,
          description: description || `${auditType} audit for ${store.name}`,
          status: 'DRAFT',
          createdBy: session.user.id
        },
        include: {
          store: {
            select: {
              id: true,
              name: true,
              code: true
            }
          }
        }
      })

      // If specific items provided, use those; otherwise get all items for full audit
      let itemsToAudit
      if (itemIds && itemIds.length > 0) {
        itemsToAudit = await tx.inventory.findMany({
          where: {
            storeId,
            itemId: { in: itemIds }
          },
          include: {
            item: {
              select: {
                id: true,
                name: true,
                sku: true
              }
            }
          }
        })
      } else if (auditType === 'FULL') {
        itemsToAudit = await tx.inventory.findMany({
          where: { storeId },
          include: {
            item: {
              select: {
                id: true,
                name: true,
                sku: true
              }
            }
          }
        })
      } else {
        // For CYCLE audits, get random subset
        const allItems = await tx.inventory.findMany({
          where: { storeId },
          include: {
            item: {
              select: {
                id: true,
                name: true,
                sku: true
              }
            }
          }
        })
        
        // Take 20% of items for cycle count (minimum 10, maximum 100)
        const sampleSize = Math.max(10, Math.min(100, Math.floor(allItems.length * 0.2)))
        itemsToAudit = allItems
          .sort(() => 0.5 - Math.random())
          .slice(0, sampleSize)
      }

      // Create count records for each item
      for (const inventory of itemsToAudit) {
        // Create count record for main inventory
        await tx.physicalStockCount.create({
          data: {
            auditId: newAudit.id,
            itemId: inventory.itemId,
            batchId: null,
            systemQuantity: inventory.quantity,
            countedQuantity: null,
            variance: null,
            unitCost: inventory.avgCost || 0
          }
        })

        // Get batches for this item if tracking batches
        const batches = await tx.itemBatch.findMany({
          where: {
            itemId: inventory.itemId
          }
        })

        // Create count records for each batch if they exist
        for (const batch of batches) {
          await tx.physicalStockCount.create({
            data: {
              auditId: newAudit.id,
              itemId: inventory.itemId,
              batchId: batch.id,
              systemQuantity: Number(inventory.quantity), // Use inventory quantity as system quantity
              countedQuantity: null,
              variance: null,
              unitCost: Number(batch.unitCost) || Number(inventory.avgCost) || 0
            }
          })
        }
      }

      return newAudit
    })

    return NextResponse.json({
      message: 'Physical audit created successfully',
      audit
    }, { status: 201 })

  } catch (error) {
    console.error('Create physical audit error:', error)
    return NextResponse.json({ error: 'Failed to create audit' }, { status: 500 })
  }
}

// Update audit status or approve
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { auditId, action, counts } = body

    if (!auditId || !action) {
      return NextResponse.json({ 
        error: 'Missing required fields: auditId, action' 
      }, { status: 400 })
    }

    const audit = await prisma.physicalStockAudit.findUnique({
      where: { id: auditId },
      include: { counts: true }
    })

    if (!audit) {
      return NextResponse.json({ error: 'Audit not found' }, { status: 404 })
    }

    let updatedAudit

    if (action === 'submit_counts') {
      // Update count quantities
      if (!counts || !Array.isArray(counts)) {
        return NextResponse.json({ error: 'Counts data required' }, { status: 400 })
      }

      updatedAudit = await prisma.$transaction(async (tx) => {
        // Update each count record
        for (const count of counts) {
          const systemQty = count.systemQuantity || 0
          const countedQty = count.countedQuantity || 0
          const variance = countedQty - systemQty
          const varianceValue = variance * (count.unitCost || 0)

          await tx.physicalStockCount.update({
            where: { id: count.id },
            data: {
              countedQuantity: countedQty,
              variance,
              varianceValue,
              notes: count.notes
            }
          })
        }

        // Update audit status to IN_REVIEW
        return await tx.physicalStockAudit.update({
          where: { id: auditId },
          data: {
            status: 'IN_REVIEW',
            submittedAt: new Date(),
            submittedBy: session.user.id
          }
        })
      })

    } else if (action === 'approve') {
      // Approve audit and apply adjustments
      if (audit.status !== 'IN_REVIEW') {
        return NextResponse.json({ 
          error: 'Audit must be in review status to approve' 
        }, { status: 400 })
      }

      updatedAudit = await prisma.$transaction(async (tx) => {
        // Get all count records with variances
        const countsWithVariance = await tx.physicalStockCount.findMany({
          where: {
            auditId,
            variance: { not: 0 }
          },
          include: {
            item: true,
            batch: true
          }
        })

        // Apply inventory adjustments for variances
        for (const count of countsWithVariance) {
          if (count.batchId) {
            // For batch items, update the main inventory quantity
            // (batch tracking is for identification, not separate quantities)
            const inventoryRecord = await tx.inventory.findFirst({
              where: {
                storeId: audit.storeId,
                itemId: count.itemId,
                batchNo: null
              }
            })
            
            if (inventoryRecord) {
              await tx.inventory.update({
                where: { id: inventoryRecord.id },
                data: {
                  quantity: { increment: Number(count.variance || 0) }
                }
              })
            }
          } else {
            // Update main inventory
            const inventoryRecord = await tx.inventory.findFirst({
              where: {
                storeId: audit.storeId,
                itemId: count.itemId,
                batchNo: null
              }
            })

            if (inventoryRecord) {
              await tx.inventory.update({
                where: { id: inventoryRecord.id },
                data: {
                  quantity: { increment: Number(count.variance || 0) }
                }
              })
            }
          }

          // Create stock movement for the adjustment
          await tx.stockMovement.create({
            data: {
              type: 'ADJUSTMENT',
              itemId: count.itemId,
              toStoreId: audit.storeId,
              quantity: Math.abs(Number(count.variance || 0)),
              unitCost: count.unitCost || 0,
              referenceType: 'PHYSICAL_AUDIT',
              referenceId: auditId,
              reason: `Physical audit adjustment - ${Number(count.variance || 0) > 0 ? 'Found' : 'Missing'} ${Math.abs(Number(count.variance || 0))} units`,
              createdBy: session.user.id
            }
          })
        }

        // Update audit status to APPROVED
        return await tx.physicalStockAudit.update({
          where: { id: auditId },
          data: {
            status: 'APPROVED',
            approvedAt: new Date(),
            approvedBy: session.user.id
          },
          include: {
            store: true,
            createdByUser: {
              select: { name: true, email: true }
            },
            approvedByUser: {
              select: { name: true, email: true }
            }
          }
        })
      })

    } else if (action === 'reject') {
      // Reject audit
      updatedAudit = await prisma.physicalStockAudit.update({
        where: { id: auditId },
        data: {
          status: 'DRAFT',
          rejectedAt: new Date(),
          rejectedBy: session.user.id,
          rejectionReason: body.reason || 'Audit rejected'
        }
      })

    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    return NextResponse.json({
      message: `Audit ${action} completed successfully`,
      audit: updatedAudit
    })

  } catch (error) {
    console.error('Update physical audit error:', error)
    return NextResponse.json({ error: 'Failed to update audit' }, { status: 500 })
  }
}