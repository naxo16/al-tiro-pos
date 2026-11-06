import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    // 1. Resumen general de ventas
    const totalSalesCount = await prisma.sale.count();
    const sales = await prisma.sale.findMany({
      include: {
        items: {
          include: {
            item: true,
          },
        },
        payments: true,
        customer: {
          include: {
            person: true,
          },
        },
      },
      orderBy: { id: 'desc' },
      take: 20,
    });

    // 2. Total recaudado por método de pago
    const payments = await prisma.salePayment.findMany();
    let totalCash = 0;
    let totalCard = 0;

    for (const p of payments) {
      if (p.paymentType === 'CASH') {
        totalCash += p.paymentAmount - p.cashRefund;
      } else {
        totalCard += p.paymentAmount;
      }
    }

    // 3. Productos con stock crítico (bajo nivel de reorden)
    const criticalStockItems = await prisma.item.findMany({
      where: {
        deleted: false,
        quantities: {
          some: {
            quantity: { lte: 10 },
          },
        },
      },
      include: {
        quantities: true,
      },
      take: 10,
    });

    return NextResponse.json({
      success: true,
      summary: {
        totalSalesCount,
        totalRevenue: totalCash + totalCard,
        totalCash,
        totalCard,
      },
      recentSales: sales,
      criticalStock: criticalStockItems,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
