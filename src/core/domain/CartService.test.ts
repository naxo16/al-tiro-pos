import { describe, it, expect } from 'vitest';
import { CartService, CartItem, PaymentEntry } from './CartService';

describe('CartService - Lógica de Negocio OSPOS', () => {
  it('calcula correctamente subtotal, iva (19%) y total sin descuentos', () => {
    const items: CartItem[] = [
      {
        id: 1,
        itemNumber: '780001',
        name: 'Bebida 500ml',
        unitPrice: 1000,
        costPrice: 500,
        quantity: 2,
        discountPercent: 0,
        taxRatePercent: 19,
      },
    ];

    const result = CartService.calculate(items, [], false);

    expect(result.subtotal).toBe(2000);
    expect(result.totalDiscount).toBe(0);
    expect(result.totalTax).toBe(380);
    expect(result.total).toBe(2380);
    expect(result.remainingDue).toBe(2380);
    expect(result.changeDue).toBe(0);
  });

  it('aplica descuento en línea correctamente', () => {
    const items: CartItem[] = [
      {
        id: 1,
        itemNumber: '780002',
        name: 'Pack Snacks',
        unitPrice: 2000,
        costPrice: 1000,
        quantity: 1,
        discountPercent: 10, // 10% de descuento -> 1800 neto
        taxRatePercent: 19,  // 19% de 1800 -> 342 de IVA
      },
    ];

    const result = CartService.calculate(items, [], false);

    expect(result.subtotal).toBe(2000);
    expect(result.totalDiscount).toBe(200);
    expect(result.totalTax).toBe(342);
    expect(result.total).toBe(2142);
  });

  it('calcula pagos múltiples y vuelto exacto', () => {
    const items: CartItem[] = [
      {
        id: 1,
        itemNumber: '780003',
        name: 'Combo Almuerzo',
        unitPrice: 5000,
        costPrice: 2500,
        quantity: 1,
        discountPercent: 0,
        taxRatePercent: 0,
      },
    ];

    // Pago mixto: 3000 tarjeta + 3000 efectivo = 6000 pagados para cuenta de 5000
    const payments: PaymentEntry[] = [
      { type: 'DEBIT_CARD', amount: 3000 },
      { type: 'CASH', amount: 3000 },
    ];

    const result = CartService.calculate(items, payments, false);

    expect(result.total).toBe(5000);
    expect(result.totalPaid).toBe(6000);
    expect(result.remainingDue).toBe(0);
    expect(result.changeDue).toBe(1000); // 1000 de vuelto
  });

  it('calcula cuando el precio incluye impuesto (Tax Included)', () => {
    const items: CartItem[] = [
      {
        id: 1,
        itemNumber: '780004',
        name: 'Producto Precio Final',
        unitPrice: 1190,
        costPrice: 500,
        quantity: 1,
        discountPercent: 0,
        taxRatePercent: 19,
      },
    ];

    const result = CartService.calculate(items, [], true);

    expect(result.total).toBe(1190);
    expect(result.items[0].lineNet).toBe(1000);
    expect(result.items[0].lineTax).toBe(190);
    expect(result.totalTax).toBe(190);
  });
});
