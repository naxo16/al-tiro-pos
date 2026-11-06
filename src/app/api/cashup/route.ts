import { NextRequest, NextResponse } from 'next/server';
import { CashUpService } from '@/core/domain/CashUpService';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const activeShift = await prisma.cashUp.findFirst({
      where: { closeTime: null },
      orderBy: { id: 'desc' },
    });

    if (!activeShift) {
      return NextResponse.json({ success: true, activeShift: null });
    }

    const summary = await CashUpService.getShiftSummary(activeShift.id);
    return NextResponse.json({ success: true, activeShift: summary });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, employeeId, initialAmount, cashUpId, closedAmount, note } = body;

    if (action === 'OPEN') {
      const shift = await CashUpService.openShift({
        employeeId: employeeId || 1,
        initialAmount: initialAmount || 0,
        note,
      });
      return NextResponse.json({ success: true, shift });
    }

    if (action === 'CLOSE') {
      const closed = await CashUpService.closeShift({
        cashUpId,
        closedAmount,
        note,
      });
      return NextResponse.json({ success: true, shift: closed });
    }

    return NextResponse.json({ success: false, error: 'Acción inválida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
