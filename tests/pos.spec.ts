import { test, expect } from '@playwright/test';

test.describe('Punto de Venta - Fast POS Checkout', () => {
  test('debe escanear producto, calcular total, registrar pago y completar venta', async ({ page }) => {
    await page.goto('/');

    // 1. Verificar carga inicial limpia
    await expect(page.getByText('Caja 01 — Terminal Principal')).toBeVisible();
    await expect(page.getByText('El carrito está vacío')).toBeVisible();

    // 2. Escanear un producto con lector de código de barras
    const barcodeInput = page.getByPlaceholder('Escanear código de barras o escribir nombre [ALT+1]...');
    await barcodeInput.fill('7801001');
    await barcodeInput.press('Enter');

    // 3. Verificar que aparece en el carrito con su nombre y código
    await expect(page.getByText('Bebida Cola 500ml')).toBeVisible();
    await expect(page.getByText('7801001')).toBeVisible();

    // 4. Registrar pago en efectivo
    const cashButton = page.getByRole('button', { name: /Efectivo/i });
    await cashButton.click();

    // 5. Finalizar venta
    const completeButton = page.getByRole('button', { name: /Completar Venta/i });
    await completeButton.click();

    // 6. Verificar mensaje de confirmación
    await expect(page.getByText('¡Venta Completada con Éxito!')).toBeVisible();
  });
});
