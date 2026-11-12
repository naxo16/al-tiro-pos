import { test, expect } from '@playwright/test';

test.describe('Flujo 5: Terminal de Ventas POS Core UX & Transacciones (/)', () => {
  test('debe escanear productos, ajustar cantidades, calcular IVA/vuelto y procesar venta en efectivo', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Terminal Caja 01')).toBeVisible();

    const barcodeInput = page.getByPlaceholder('Escanear código de barras o escribir nombre [ALT+1]...');
    await barcodeInput.waitFor({ state: 'visible' });

    // 1. Escanear primer producto (Bebida Cola 500ml - $1.200)
    await barcodeInput.fill('7801001');
    await barcodeInput.press('Enter');
    await expect(page.getByText('Bebida Cola 500ml')).toBeVisible();

    // 2. Escanear segundo producto (Agua Mineral 1.5L - $1.000)
    await barcodeInput.fill('7801002');
    await barcodeInput.press('Enter');
    await expect(page.getByText('Agua Mineral 1.5L')).toBeVisible();

    // 3. Incrementar cantidad del primer producto con el botón (+)
    // En la tabla, cada fila tiene botones + y -
    const plusButtons = page.locator('button:has(svg.lucide-plus)');
    await plusButtons.first().click();

    // 4. Verificar cálculo de totales (Subtotal, IVA 19% y Total)
    // 2 Bebidas ($2.400) + 1 Agua ($1.000) = $3.400 neto
    // Con 19% IVA: $3.400 * 1.19 = $4.046
    await expect(page.getByText('Total a Pagar')).toBeVisible();
    await expect(page.locator('span.text-amber-400', { hasText: /\$4[.,]046/ })).toBeVisible();

    // 5. Simular pago en efectivo con billete de $10.000 (calculando vuelto)
    const paymentInput = page.getByPlaceholder(/Monto restante:/i);
    await paymentInput.fill('10000');

    const cashBtn = page.getByRole('button', { name: /Efectivo/i });
    await cashBtn.click();

    // Verificar que el vuelto se calcula exactamente: $10.000 - $4.046 = $5.954
    await expect(page.getByText(/\$5[.,]954/).first()).toBeVisible();

    // 6. Completar la venta
    const completeBtn = page.getByRole('button', { name: /Completar Venta/i });
    await completeBtn.click();

    // 7. Validar mensaje de éxito y vuelto entregado
    await expect(page.getByText('¡Venta Completada con Éxito!')).toBeVisible();
    await expect(page.getByText(/\$5[.,]954/).first()).toBeVisible();

    // 8. Iniciar nueva venta para el siguiente cliente
    const newSaleBtn = page.getByRole('button', { name: /Nueva Venta/i });
    await newSaleBtn.click();

    // Carrito debe volver a estar vacío
    await expect(page.getByText('El carrito está vacío')).toBeVisible();
  });

  test('debe permitir suspender (Hold Cart) y reanudar ventas con atajos de teclado', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Terminal Caja 01')).toBeVisible();

    const barcodeInput = page.getByPlaceholder('Escanear código de barras o escribir nombre [ALT+1]...');

    // 1. Escanear un producto
    await barcodeInput.fill('7801003'); // Snack Papas Fritas
    await barcodeInput.press('Enter');
    await expect(page.getByText('Snack Papas Fritas 150g')).toBeVisible();

    // 2. Suspender carrito actual con ALT+3
    await page.keyboard.press('Alt+3');

    // Carrito queda vacío y contador de suspendidos pasa a 1
    await expect(page.getByText('El carrito está vacío')).toBeVisible();
    await expect(page.getByText(/Suspender \(1\)/i)).toBeVisible();

    // 3. Atender una venta rápida intermedia
    await barcodeInput.fill('7801005'); // Café Espresso
    await barcodeInput.press('Enter');
    await expect(page.getByText('Café Espresso')).toBeVisible();

    // Cancelar la venta rápida con Escape
    page.on('dialog', async (d) => await d.accept());
    await page.keyboard.press('Escape');
    await expect(page.getByText('El carrito está vacío')).toBeVisible();

    // 4. Reanudar el carrito suspendido con ALT+4
    await page.keyboard.press('Alt+4');

    // El producto previamente suspendido debe volver al carrito
    await expect(page.getByText('Snack Papas Fritas 150g')).toBeVisible();
    await expect(page.getByText(/Suspender \(0\)/i)).toBeVisible();

    // 5. Cobrar con tarjeta débito
    const cardBtn = page.getByRole('button', { name: /Tarjeta Débito/i });
    await cardBtn.click();

    const completeBtn = page.getByRole('button', { name: /Completar Venta/i });
    await completeBtn.click();
    await expect(page.getByText('¡Venta Completada con Éxito!')).toBeVisible();
  });

  test('debe calcular vuelto en vivo con billetes rápidos y permitir cobro mediante Asistente de Vuelto', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Terminal Caja 01')).toBeVisible();

    const barcodeInput = page.getByPlaceholder('Escanear código de barras o escribir nombre [ALT+1]...');
    await barcodeInput.waitFor({ state: 'visible' });

    // 1. Escanear producto (Bebida Cola 500ml - Total con IVA = $1.428)
    await barcodeInput.fill('7801001');
    await barcodeInput.press('Enter');
    await expect(page.getByText('Bebida Cola 500ml')).toBeVisible();

    // 2. Probar billete rápido $5.000 y verificar vuelto proyectado en vivo
    const bill5kBtn = page.getByRole('button', { name: '$5k' });
    await bill5kBtn.click();
    await expect(page.getByText('Vuelto Proyectado:')).toBeVisible();

    // 3. Abrir Asistente de Vuelto (Modal)
    await page.getByRole('button', { name: /Asistente de Vuelto/i }).click();
    await expect(page.getByText('Calculadora de Vuelto')).toBeVisible();

    // 4. Seleccionar billete de $10.000 en el modal
    const modalBill10k = page.getByRole('button', { name: /\$10[.,]000/ });
    await modalBill10k.click();

    // Verificar que en el modal se muestra el vuelto a entregar ($10.000 - $1.428 = $8.572)
    await expect(page.getByText('Vuelto a Entregar')).toBeVisible();
    await expect(page.getByText(/\$8[.,]572/)).toBeVisible();

    // 5. Confirmar pago desde el modal
    const confirmPaymentBtn = page.getByRole('button', { name: /Confirmar Pago/i });
    await confirmPaymentBtn.click();

    // Modal se cierra y el vuelto queda registrado en la terminal principal
    await expect(page.getByText('Calculadora de Vuelto')).not.toBeVisible();
    await expect(page.getByText(/\$8[.,]572/).first()).toBeVisible();

    // 6. Completar la venta
    const completeBtn = page.getByRole('button', { name: /Completar Venta/i });
    await completeBtn.click();
    await expect(page.getByText('¡Venta Completada con Éxito!')).toBeVisible();
    await expect(page.getByText(/\$8[.,]572/).first()).toBeVisible();
  });
});
