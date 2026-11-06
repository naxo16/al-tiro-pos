import { test, expect } from '@playwright/test';

test.describe.serial('Al Tiro POS - Suite Completa E2E (Estándar OSPOS)', () => {
  test('flujo 1: autenticación de cajero y navegación a terminal', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Al Tiro POS')).toBeVisible();

    const userInput = page.getByPlaceholder('Ej. admin');
    await userInput.fill('admin');

    const passInput = page.getByPlaceholder('••••••••');
    await passInput.fill('123456');

    await page.getByRole('button', { name: /Iniciar Turno en Caja/i }).click();
    await page.waitForURL('**/');
    await expect(page.getByText('Terminal Caja 01')).toBeVisible();
  });

  test('flujo 2: módulo de inventario - visualización y creación de artículo', async ({ page }) => {
    await page.goto('/items');
    await expect(page.getByText('Inventario & Catálogo de Artículos')).toBeVisible();
    await expect(page.getByText('Bebida Cola 500ml')).toBeVisible();

    // Abrir modal de nuevo artículo
    await page.getByRole('button', { name: /Nuevo Artículo/i }).click();
    await expect(page.getByText('Nuevo Artículo en Inventario')).toBeVisible();

    // Rellenar datos
    await page.getByPlaceholder('Ej. Galletas Tritón 126g').fill('Super 8 Clásico');
    await page.getByPlaceholder('Ej. 780123456').fill('7809999');
    await page.getByPlaceholder('1200').fill('500');

    await page.getByRole('button', { name: /Guardar en Inventario/i }).click();

    // Verificar en la tabla
    await expect(page.getByText('Super 8 Clásico')).toBeVisible();
  });

  test('flujo 3: módulo de clientes - visualización y registro', async ({ page }) => {
    await page.goto('/customers');
    await expect(page.getByText('Directorio de Clientes & Cuentas Frecuentes')).toBeVisible();
    await expect(page.getByText('Consumidor Final')).toBeVisible();

    // Registrar nuevo cliente
    await page.getByRole('button', { name: /Nuevo Cliente/i }).click();
    await page.getByPlaceholder('Juan').fill('Don');
    await page.getByPlaceholder('Pérez').fill('Lucho');
    await page.getByPlaceholder('Minimarket Los Aromos').fill('Almacén Don Lucho');

    await page.getByRole('button', { name: /Guardar Cliente/i }).click();
    await expect(page.getByText('Don Lucho', { exact: true })).toBeVisible();
  });

  test('flujo 4: terminal de venta POS - escaneo, cobro y cierre de venta', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Terminal Caja 01')).toBeVisible();

    // Escanear producto existente
    const barcodeInput = page.getByPlaceholder('Escanear código de barras o escribir nombre [ALT+1]...');
    await barcodeInput.waitFor({ state: 'visible' });
    await barcodeInput.fill('7801001');
    await barcodeInput.press('Enter');

    // Verificar que aparece en el carrito
    await expect(page.getByText('Bebida Cola 500ml')).toBeVisible();

    // Cobrar en efectivo
    await page.getByRole('button', { name: /Efectivo/i }).click();
    await page.getByRole('button', { name: /Completar Venta/i }).click();

    await expect(page.getByText('¡Venta Completada con Éxito!')).toBeVisible();
  });

  test('flujo 5: módulo de reportes y métricas financieras', async ({ page }) => {
    await page.goto('/reports');
    await expect(page.getByText('Reportes de Ventas & Cuadratura General')).toBeVisible();
    await expect(page.getByText('Transacciones Totales')).toBeVisible();
    await expect(page.getByText('Últimas Ventas Procesadas')).toBeVisible();
  });
});
