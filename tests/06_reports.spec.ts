import { test, expect } from '@playwright/test';

test.describe('Flujo 6: Reportes de Ventas, KPIs & Auditoría Financiera (/reports)', () => {
  test('debe cargar los indicadores clave (KPIs) y reflejar transacciones procesadas', async ({ page }) => {
    await page.goto('/reports');
    await expect(page.getByText('Reportes de Ventas & Cuadratura General')).toBeVisible();

    // 1. Verificar presencia de tarjetas de métricas financieras
    await expect(page.getByText('Transacciones Totales')).toBeVisible();
    await expect(page.getByText('Ingresos Totales')).toBeVisible();
    await expect(page.getByText('Recaudado en Efectivo')).toBeVisible();
    await expect(page.getByText('Recaudado con Tarjeta')).toBeVisible();

    // 2. Verificar sección de últimas ventas procesadas
    await expect(page.getByText('Últimas Ventas Procesadas')).toBeVisible();

    // 3. Verificar que la tabla contiene al menos una venta
    const salesRows = page.locator('table tbody tr');
    const rowCount = await salesRows.count();
    expect(rowCount).toBeGreaterThan(0);
  });
});
