import { test, expect } from '@playwright/test';

test.describe('Flujo 3: Módulo de Inventario & Artículos (/items)', () => {
  test('debe permitir buscar productos en vivo y crear nuevos artículos con stock', async ({ page }) => {
    await page.goto('/items');
    await expect(page.getByText('Inventario & Catálogo de Artículos')).toBeVisible();

    // 1. Verificar carga inicial de ítems semilla
    await expect(page.getByText('Bebida Cola 500ml')).toBeVisible();

    // 2. Probar filtrado en tiempo real
    const searchInput = page.getByPlaceholder('Buscar por código de barra, nombre o categoría...');
    await searchInput.fill('Café');
    await expect(page.getByText('Café Espresso')).toBeVisible();
    await expect(page.getByText('Bebida Cola 500ml')).not.toBeVisible();

    // Limpiar búsqueda
    await searchInput.fill('');
    await expect(page.getByText('Bebida Cola 500ml')).toBeVisible();

    // 3. Crear nuevo producto con datos únicos
    const uniqueId = Date.now().toString().slice(-4);
    const itemName = `Bebida Energética ${uniqueId}`;
    const itemBarcode = `780${uniqueId}`;

    await page.getByRole('button', { name: /Nuevo Artículo/i }).click();
    await expect(page.getByText('Nuevo Artículo en Inventario')).toBeVisible();

    await page.getByPlaceholder('Ej. Galletas Tritón 126g').fill(itemName);
    await page.getByPlaceholder('Ej. 780123456').fill(itemBarcode);
    await page.getByPlaceholder('600').fill('900');
    await page.getByPlaceholder('1200').fill('1800');

    // Asignar stock inicial
    const stockInput = page.locator('input[type="number"]').nth(2);
    await stockInput.fill('50');

    await page.getByRole('button', { name: /Guardar en Inventario/i }).click();

    // 4. Verificar que el modal se cierra y el nuevo artículo aparece en la lista
    await expect(page.getByText('Nuevo Artículo en Inventario')).not.toBeVisible();
    await searchInput.fill(itemName);
    await expect(page.getByText(itemName)).toBeVisible();
    await expect(page.getByText(itemBarcode)).toBeVisible();
  });
});
