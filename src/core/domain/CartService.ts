import Decimal from 'decimal.js';

export interface CartItem {
  id: number;
  itemNumber: string;
  name: string;
  unitPrice: number;
  costPrice: number;
  quantity: number;
  discountPercent: number; // 0 a 100
  taxRatePercent: number;  // ej. 19%
}

export interface PaymentEntry {
  type: 'CASH' | 'DEBIT_CARD' | 'CREDIT_CARD' | 'TRANSFER' | 'GIFT_CARD';
  amount: number;
}

export interface CartCalculationResult {
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  total: number;
  totalPaid: number;
  remainingDue: number;
  changeDue: number;
  items: Array<CartItem & {
    lineGross: number;
    lineDiscount: number;
    lineNet: number;
    lineTax: number;
    lineTotal: number;
  }>;
}

export class CartService {
  /**
   * Calcula con precisión monetaria (usando Decimal.js) todos los importes,
   * impuestos desglosados, descuentos y vuelto de la venta.
   */
  public static calculate(
    items: CartItem[],
    payments: PaymentEntry[] = [],
    taxIncluded: boolean = false
  ): CartCalculationResult {
    let subtotalDec = new Decimal(0);
    let totalDiscountDec = new Decimal(0);
    let totalTaxDec = new Decimal(0);
    let totalDec = new Decimal(0);

    const calculatedItems = items.map((item) => {
      const qty = new Decimal(item.quantity);
      const price = new Decimal(item.unitPrice);
      const discountPct = new Decimal(item.discountPercent || 0).div(100);
      const taxPct = new Decimal(item.taxRatePercent || 0).div(100);

      // Importe bruto inicial (Precio unitario * Cantidad)
      const lineGross = price.mul(qty);

      // Descuento en la línea
      const lineDiscount = lineGross.mul(discountPct);
      const lineAfterDiscount = lineGross.minus(lineDiscount);

      let lineNet: Decimal;
      let lineTax: Decimal;
      let lineTotal: Decimal;

      if (taxIncluded) {
        // Precio incluye impuesto: Base = Neto / (1 + Tasa)
        lineTotal = lineAfterDiscount;
        lineNet = lineTotal.div(new Decimal(1).plus(taxPct));
        lineTax = lineTotal.minus(lineNet);
      } else {
        // Impuesto se agrega sobre el precio neto
        lineNet = lineAfterDiscount;
        lineTax = lineNet.mul(taxPct);
        lineTotal = lineNet.plus(lineTax);
      }

      subtotalDec = subtotalDec.plus(lineGross);
      totalDiscountDec = totalDiscountDec.plus(lineDiscount);
      totalTaxDec = totalTaxDec.plus(lineTax);
      totalDec = totalDec.plus(lineTotal);

      return {
        ...item,
        lineGross: lineGross.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
        lineDiscount: lineDiscount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
        lineNet: lineNet.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
        lineTax: lineTax.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
        lineTotal: lineTotal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
      };
    });

    const totalPaidDec = payments.reduce(
      (acc, p) => acc.plus(new Decimal(p.amount || 0)),
      new Decimal(0)
    );

    const remainingDec = totalDec.minus(totalPaidDec);
    const remainingDue = remainingDec.greaterThan(0)
      ? remainingDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber()
      : 0;

    const changeDec = totalPaidDec.minus(totalDec);
    const changeDue = changeDec.greaterThan(0)
      ? changeDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber()
      : 0;

    return {
      subtotal: subtotalDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
      totalDiscount: totalDiscountDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
      totalTax: totalTaxDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
      total: totalDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
      totalPaid: totalPaidDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
      remainingDue,
      changeDue,
      items: calculatedItems,
    };
  }
}
