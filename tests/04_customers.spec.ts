import { test, expect } from '@playwright/test';

test.describe('Flujo 4: Directorio de Clientes & Cuentas Frecuentes (/customers)', () => {
  test('debe listar clientes existentes, registrar uno nuevo y permitir su búsqueda', async ({ page }) => {
    await page.goto('/customers');
    await expect(page.getByText('Directorio de Clientes & Cuentas Frecuentes')).toBeVisible();

    // 1. Verificar carga de clientes base
    await expect(page.getByText('Consumidor Final')).toBeVisible();

    // 2. Registrar nuevo cliente comercial
    const uniqueId = Date.now().toString().slice(-4);
    const firstName = `Marcos${uniqueId}`;
    const lastName = 'Silva';
    const company = `Distribuidora Silva ${uniqueId}`;
    const phone = `+56 9 8888 ${uniqueId}`;

    await page.getByRole('button', { name: /Nuevo Cliente/i }).click();
    await expect(page.getByText('Registrar Nuevo Cliente')).toBeVisible();

    await page.getByPlaceholder('Juan').fill(firstName);
    await page.getByPlaceholder('Pérez').fill(lastName);
    await page.getByPlaceholder('Minimarket Los Aromos').fill(company);
    await page.getByPlaceholder('+56 9 1234 5678').fill(phone);
    await page.getByPlaceholder('0').fill('5'); // 5% descuento
    await page.getByPlaceholder('contacto@cliente.cl').fill(`marcos_${uniqueId}@empresa.cl`);

    await page.getByRole('button', { name: /Guardar Cliente/i }).click();

    // 3. Verificar que el modal se cierra y el cliente aparece en la tabla
    await expect(page.getByText('Registrar Nuevo Cliente')).not.toBeVisible();
    await expect(page.getByText(`${firstName} ${lastName}`)).toBeVisible();
    await expect(page.getByText(company)).toBeVisible();

    // 4. Probar búsqueda en el directorio
    const searchInput = page.getByPlaceholder('Buscar cliente por nombre, RUT, teléfono o cuenta...');
    await searchInput.fill(firstName);
    await expect(page.getByText(`${firstName} ${lastName}`)).toBeVisible();

    // Limpiar búsqueda
    await searchInput.fill('');
    await expect(page.getByText('Consumidor Final')).toBeVisible();
  });
});
