import { test, expect } from '@playwright/test';

test.describe('Flujo 2: Gestión de Turnos, Arqueos y Cierre de Caja (/cashup)', () => {
  test('debe permitir consultar el estado del turno o abrir/cerrar caja con cuadratura', async ({ page }) => {
    // Escuchar diálogos para aceptar automáticamente cualquier confirmación o alert
    page.on('dialog', async (dialog) => {
      await dialog.accept();
    });

    await page.goto('/cashup');
    await expect(page.getByText('Control de Turnos, Arqueos & Cierre de Caja')).toBeVisible();

    // Comprobar si hay un turno abierto o si requiere apertura (esperando a que cargue la API)
    const turnoActivoHeading = page.getByText(/Turno de Caja Activo/i);
    const noTurnoHeading = page.getByText(/No hay Turno de Caja Abierto/i);
    await expect(turnoActivoHeading.or(noTurnoHeading)).toBeVisible({ timeout: 10000 });

    const isShiftOpen = await turnoActivoHeading.isVisible().catch(() => false);

    if (isShiftOpen) {
      // 1. Verificar métricas del turno en operación
      await expect(page.getByText('En Operación')).toBeVisible();
      await expect(page.getByText('Fondo Inicial en Caja')).toBeVisible();
      await expect(page.getByText('Efectivo Teórico Esperado')).toBeVisible();

      // 2. Realizar arqueo con conteo físico
      const closedAmountInput = page.getByPlaceholder('Contar monedas y billetes...');
      await closedAmountInput.fill('65000');

      const submitCloseBtn = page.getByRole('button', { name: /Cerrar Turno & Registrar Cuadratura/i });
      await submitCloseBtn.click();

      // Tras el cierre, debe cambiar el estado o mostrar que ya no hay turno
      await expect(noTurnoHeading).toBeVisible({ timeout: 10000 });
    }

    // 3. Abrir nuevo turno con fondo inicial para dejar la caja lista para ventas
    if (await noTurnoHeading.isVisible()) {
      const initialAmountInput = page.locator('input[type="number"]').first();
      await initialAmountInput.fill('50000');

      const noteInput = page.locator('input[type="text"]').first();
      await noteInput.fill('Apertura turno validación Playwright');

      const openBtn = page.getByRole('button', { name: /Abrir Turno de Caja/i });
      await openBtn.click();

      // Verificar que el turno pasa a estado activo
      await expect(page.getByText(/Turno de Caja Activo/i)).toBeVisible({ timeout: 10000 });
    }
  });
});
