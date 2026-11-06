import { prisma } from '@/lib/prisma';
import { CartItem, PaymentEntry, CartService } from '@/core/domain/CartService';

export interface CheckoutInput {
  items: CartItem[];
  payments: PaymentEntry[];
  customerId?: number;
  employeeId?: number;
  locationId?: number;
  cashUpId?: number;
  comment?: string;
}

export interface CheckoutResult {
  success: boolean;
  saleId?: number;
  invoiceNumber?: string;
  total: number;
  changeDue: number;
  error?: string;
}

export class CheckoutService {
  /**
   * Ejecuta el checkout atómico (ACID) con Prisma:
   * 1. Valida stock suficiente para cada producto.
   * 2. Calcula totales inmutables con CartService (Decimal.js).
   * 3. Crea el registro en Sale.
   * 4. Crea las líneas en SaleItem.
   * 5. Crea los métodos de pago en SalePayment.
   * 6. Descuenta el stock en ItemQuantity.
   * 7. Escribe la auditoría inmutable de Kardex en Inventory.
   */
  public static async processSale(input: CheckoutInput): Promise<CheckoutResult> {
    const {
      items,
      payments,
      customerId = 2,
      employeeId = 1,
      locationId = 1,
      cashUpId = 1,
      comment = 'Venta POS Mostrador',
    } = input;

    if (!items || items.length === 0) {
      return { success: false, total: 0, changeDue: 0, error: 'El carrito está vacío' };
    }

    // Cálculo puro de la venta
    const calculation = CartService.calculate(items, payments, false);

    if (calculation.remainingDue > 0) {
      return {
        success: false,
        total: calculation.total,
        changeDue: 0,
        error: `Monto incompleto. Falta por pagar $${calculation.remainingDue}`,
      };
    }

    try {
      const result = await prisma.$transaction(async (tx) => {
        // 1. Validar y bloquear stock
        for (const item of items) {
          const stock = await tx.itemQuantity.findUnique({
            where: {
              itemId_locationId: {
                itemId: item.id,
                locationId: locationId,
              },
            },
          });

          if (!stock || stock.quantity < item.quantity) {
            throw new Error(`Stock insuficiente para "${item.name}". Disponible: ${stock?.quantity ?? 0}`);
          }
        }

        // 2. Generar correlativo de factura / boleta
        const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

        // 3. Crear cabecera de venta
        const sale = await tx.sale.create({
          data: {
            customerId,
            employeeId,
            cashUpId,
            invoiceNumber,
            comment,
            saleStatus: 'COMPLETED',
          },
        });

        // 4. Crear líneas de venta y actualizar kardex
        for (let i = 0; i < calculation.items.length; i++) {
          const line = calculation.items[i];

          await tx.saleItem.create({
            data: {
              saleId: sale.id,
              itemId: line.id,
              locationId: locationId,
              line: i + 1,
              quantity: line.quantity,
              costPrice: line.costPrice,
              unitPrice: line.unitPrice,
              discountPercent: line.discountPercent,
            },
          });

          // Descontar inventario físico
          await tx.itemQuantity.update({
            where: {
              itemId_locationId: {
                itemId: line.id,
                locationId: locationId,
              },
            },
            data: {
              quantity: { decrement: line.quantity },
            },
          });

          // Registro inmutable de Kardex (Inventory)
          await tx.inventory.create({
            data: {
              itemId: line.id,
              userId: employeeId,
              locationId: locationId,
              transInventory: -line.quantity,
              transComment: `POS Sale ${invoiceNumber}`,
            },
          });
        }

        // 5. Crear registros de pago
        for (const payment of payments) {
          await tx.salePayment.create({
            data: {
              saleId: sale.id,
              paymentType: payment.type,
              paymentAmount: payment.amount,
              cashRefund: payment.type === 'CASH' ? calculation.changeDue : 0,
            },
          });
        }

        // 6. Registrar impuestos desglosados
        if (calculation.totalTax > 0) {
          await tx.saleTax.create({
            data: {
              saleId: sale.id,
              taxName: 'IVA',
              taxRate: 19.0,
              taxAmount: calculation.totalTax,
            },
          });
        }

        return {
          saleId: sale.id,
          invoiceNumber,
        };
      });

      return {
        success: true,
        saleId: result.saleId,
        invoiceNumber: result.invoiceNumber,
        total: calculation.total,
        changeDue: calculation.changeDue,
      };
    } catch (err: any) {
      console.error('Error procesando venta:', err);
      return {
        success: false,
        total: calculation.total,
        changeDue: 0,
        error: err.message || 'Error interno en transacción de venta',
      };
    }
  }
}
