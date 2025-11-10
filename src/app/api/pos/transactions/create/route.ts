import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { 
      items, 
      subtotal, 
      taxTotal, 
      discountTotal, 
      total, 
      customerId, 
      payments,
      notes 
    } = await request.json();

    // Validate required fields
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Items are required' }, { status: 400 });
    }

    if (!total || total <= 0) {
      return NextResponse.json({ error: 'Invalid total amount' }, { status: 400 });
    }

    // Generate sale number
    const saleCount = await prisma.sale.count();
    const saleNumber = `POS-${(saleCount + 1).toString().padStart(6, '0')}`;

    // Create transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create the sale
      const sale = await tx.sale.create({
        data: {
          saleNumber,
          channel: 'POS',
          storeId: session.user.store?.id || '',
          customerId: customerId || null,
          userId: session.user.id,
          status: 'CONFIRMED',
          subtotal: parseFloat(subtotal),
          taxTotal: parseFloat(taxTotal) || 0,
          discountTotal: parseFloat(discountTotal) || 0,
          total: parseFloat(total),
          paymentStatus: 'PAID',
          saleDate: new Date(),
          notes: notes || null
        }
      });

      // Create sale items and update inventory
      for (const item of items) {
        // Create sale item
        await tx.saleItem.create({
          data: {
            saleId: sale.id,
            itemId: item.itemId,
            quantity: parseFloat(item.quantity),
            unitPrice: parseFloat(item.unitPrice),
            discountPercent: parseFloat(item.discountPercent) || 0,
            discountAmount: parseFloat(item.discountAmount) || 0,
            taxAmount: parseFloat(item.taxAmount) || 0,
            total: parseFloat(item.total)
          }
        });

        // Update inventory
        const inventory = await tx.inventory.findFirst({
          where: {
            storeId: session.user.store?.id || '',
            itemId: item.itemId
          }
        });

        if (inventory) {
          await tx.inventory.update({
            where: { id: inventory.id },
            data: {
              quantity: {
                decrement: parseFloat(item.quantity)
              }
            }
          });

          // Create stock movement record
          await tx.stockMovement.create({
            data: {
              type: 'OUT',
              itemId: item.itemId,
              fromStoreId: session.user.store?.id || '',
              quantity: parseFloat(item.quantity),
              unitCost: parseFloat(item.unitPrice),
              referenceType: 'SALE',
              referenceId: sale.id,
              reason: 'POS Sale',
              createdBy: session.user.id
            }
          });
        }
      }

      // Create payment records
      if (payments && Array.isArray(payments)) {
        for (const payment of payments) {
          await tx.payment.create({
            data: {
              saleId: sale.id,
              amount: parseFloat(payment.amount),
              method: payment.method,
              gateway: payment.gateway || null,
              transactionId: payment.transactionId || null,
              status: 'PAID',
              cashTendered: payment.cashTendered ? parseFloat(payment.cashTendered) : null,
              changeGiven: payment.changeGiven ? parseFloat(payment.changeGiven) : null,
              cardLast4: payment.cardLast4 || null,
              cardType: payment.cardType || null,
              processedAt: new Date()
            }
          });
        }
      }

      return sale;
    });

    return NextResponse.json({
      success: true,
      sale: result,
      message: 'Transaction created successfully'
    });

  } catch (error) {
    console.error('Create transaction error:', error);
    return NextResponse.json({ 
      error: 'Failed to create transaction',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}