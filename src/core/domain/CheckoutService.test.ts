import { describe, it, expect, beforeEach } from 'vitest';
import { CheckoutService } from './CheckoutService';
import { prisma } from '@/lib/prisma';
import { CartItem, PaymentEntry } from './CartService';

describe('CheckoutService - Transacciones ACID y Kardex', () => {
  it('procesa una venta completa, descuenta stock y registra kardex inmutable', async () => {
    // 1. Obtener stock inicial del producto 1 (Bebida Cola)
    const initialStock = await prisma.itemQuantity.findUnique({
      where: { itemId_locationId: { itemId: 1, locationId: 1 } },
    });
    expect(initialStock).not.toBeNull();
    const qtyBefore = initialStock!.quantity;

    // 2. Ejecutar venta de 2 unidades
    const items: CartItem[] = [
      {
        id: 1,
        itemNumber: '7801001',
        name: 'Bebida Cola 500ml',
        unitPrice: 1200,
        costPrice: 700,
        quantity: 2,
        discountPercent: 0,
        taxRatePercent: 19,
      },
    ];

    // Total = 1200 * 2 = 2400 + 19% IVA = 2856
    const payments: PaymentEntry[] = [{ type: 'CASH', amount: 3000 }];

    const result = await CheckoutService.processSale({
      items,
      payments,
      customerId: 2,
      employeeId: 1,
      locationId: 1,
      cashUpId: 1,
    });

    expect(result.success).toBe(true);
    expect(result.saleId).toBeDefined();
    expect(result.changeDue).toBe(144); // 3000 - 2856 = 144

    // 3. Verificar que el stock físico se descontó exactamente en 2 unidades
    const updatedStock = await prisma.itemQuantity.findUnique({
      where: { itemId_locationId: { itemId: 1, locationId: 1 } },
    });
    expect(updatedStock!.quantity).toBe(qtyBefore - 2);

    // 4. Verificar que se creó el registro de Kardex (Inventory)
    const kardexEntry = await prisma.inventory.findFirst({
      where: { itemId: 1 },
      orderBy: { id: 'desc' },
    });
    expect(kardexEntry).not.toBeNull();
    expect(kardexEntry!.transInventory).toBe(-2);
  });

  it('rechaza la venta si el stock es insuficiente (evita sobreventa)', async () => {
    // Intentar comprar 999999 unidades a $1200 con pago exacto
    const quantity = 999999;
    const unitPrice = 1200;
    const net = quantity * unitPrice;
    const totalWithTax = net * 1.19;

    const items: CartItem[] = [
      {
        id: 1,
        itemNumber: '7801001',
        name: 'Bebida Cola 500ml',
        unitPrice: unitPrice,
        costPrice: 700,
        quantity: quantity,
        discountPercent: 0,
        taxRatePercent: 19,
      },
    ];

    const payments: PaymentEntry[] = [{ type: 'CASH', amount: totalWithTax }];

    const result = await CheckoutService.processSale({
      items,
      payments,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('Stock insuficiente');
  });
});
