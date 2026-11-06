import { prisma } from '@/lib/prisma';

export interface OpenShiftInput {
  employeeId: number;
  initialAmount: number;
  note?: string;
}

export interface CloseShiftInput {
  cashUpId: number;
  closedAmount: number; // Efectivo físico real contado en gaveta
  note?: string;
}

export interface CashUpSummary {
  id: number;
  openTime: Date;
  closeTime: Date | null;
  initialAmount: number;
  closedAmount: number | null;
  cashSalesTotal: number;
  cardSalesTotal: number;
  expectedCashTotal: number;
  difference: number | null; // Sobrante (+) o Faltante (-)
  status: 'OPEN' | 'CLOSED';
}

export class CashUpService {
  /**
   * Abre un nuevo turno de caja con saldo inicial.
   */
  public static async openShift(input: OpenShiftInput) {
    // Verificar si ya existe un turno abierto para evitar duplicidades
    const existing = await prisma.cashUp.findFirst({
      where: { closeTime: null },
    });

    if (existing) {
      throw new Error(`Ya existe un turno de caja abierto (ID: ${existing.id})`);
    }

    return await prisma.cashUp.create({
      data: {
        openEmployeeId: input.employeeId,
        initialAmount: input.initialAmount,
        note: input.note || 'Apertura de turno',
      },
    });
  }

  /**
   * Obtiene el resumen financiero en tiempo real del turno de caja.
   */
  public static async getShiftSummary(cashUpId: number): Promise<CashUpSummary> {
    const cashUp = await prisma.cashUp.findUnique({
      where: { id: cashUpId },
      include: {
        sales: {
          include: {
            payments: true,
          },
        },
      },
    });

    if (!cashUp) {
      throw new Error(`Turno de caja ID ${cashUpId} no encontrado`);
    }

    let cashSalesTotal = 0;
    let cardSalesTotal = 0;

    for (const sale of cashUp.sales) {
      for (const p of sale.payments) {
        if (p.paymentType === 'CASH') {
          cashSalesTotal += p.paymentAmount - p.cashRefund;
        } else {
          cardSalesTotal += p.paymentAmount;
        }
      }
    }

    // El efectivo esperado en gaveta = Saldo Inicial + Ventas en Efectivo
    const expectedCashTotal = cashUp.initialAmount + cashSalesTotal;

    let difference: number | null = null;
    if (cashUp.closedAmount !== null) {
      difference = cashUp.closedAmount - expectedCashTotal;
    }

    return {
      id: cashUp.id,
      openTime: cashUp.openTime,
      closeTime: cashUp.closeTime,
      initialAmount: cashUp.initialAmount,
      closedAmount: cashUp.closedAmount,
      cashSalesTotal,
      cardSalesTotal,
      expectedCashTotal,
      difference,
      status: cashUp.closeTime ? 'CLOSED' : 'OPEN',
    };
  }

  /**
   * Cierra el turno de caja y realiza el arqueo comparando el conteo físico
   * contra el efectivo esperado según el sistema.
   */
  public static async closeShift(input: CloseShiftInput) {
    const summary = await this.getShiftSummary(input.cashUpId);

    if (summary.status === 'CLOSED') {
      throw new Error(`El turno de caja ${input.cashUpId} ya se encuentra cerrado`);
    }

    // Discrepancia: Real contado - Esperado
    const difference = input.closedAmount - summary.expectedCashTotal;

    return await prisma.cashUp.update({
      where: { id: input.cashUpId },
      data: {
        closeTime: new Date(),
        closedAmount: input.closedAmount,
        difference: difference,
        note: input.note,
      },
    });
  }
}
