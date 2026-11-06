import { describe, it, expect } from 'vitest';
import { CashUpService } from './CashUpService';
import { prisma } from '@/lib/prisma';

describe('CashUpService - Arqueos y Control de Caja', () => {
  it('calcula correctamente el saldo esperado y el arqueo (sobrante/faltante)', async () => {
    // 1. Crear un turno dedicado y aislado para el test
    const shift = await prisma.cashUp.create({
      data: {
        openEmployeeId: 1,
        initialAmount: 40000,
        note: 'Turno de test aislado',
      },
    });

    const summaryBefore = await CashUpService.getShiftSummary(shift.id);
    expect(summaryBefore.status).toBe('OPEN');
    expect(summaryBefore.initialAmount).toBe(40000);

    // 2. Simular cierre de turno con conteo físico
    const closedShift = await CashUpService.closeShift({
      cashUpId: shift.id,
      closedAmount: 40500, // Sobrante de 500
      note: 'Arqueo de prueba',
    });

    expect(closedShift.closeTime).not.toBeNull();
    expect(closedShift.closedAmount).toBe(40500);

    const summaryAfter = await CashUpService.getShiftSummary(shift.id);
    expect(summaryAfter.status).toBe('CLOSED');
    expect(summaryAfter.difference).toBe(500);
  });
});
