import { test, expect } from '@playwright/test';

test.describe('Flujo 1: Autenticación & Seguridad de Acceso', () => {
  test('debe rechazar credenciales incorrectas y mostrar mensaje de error', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: /Al Tiro POS/i })).toBeVisible();

    const userInput = page.getByPlaceholder('Ej. admin');
    const passInput = page.getByPlaceholder('••••••••');

    // Intentar con contraseña incorrecta
    await userInput.fill('admin');
    await passInput.fill('clave_invalida_999');
    await page.getByRole('button', { name: /Iniciar Turno en Caja/i }).click();

    // Debe mostrar error y mantenerse en /login
    await expect(page.getByText('Usuario o contraseña inválidos')).toBeVisible();
    expect(page.url()).toContain('/login');
  });

  test('debe autenticar exitosamente con credenciales válidas y redirigir a terminal', async ({ page }) => {
    await page.goto('/login');

    const userInput = page.getByPlaceholder('Ej. admin');
    const passInput = page.getByPlaceholder('••••••••');

    await userInput.fill('admin');
    await passInput.fill('123456');
    await page.getByRole('button', { name: /Iniciar Turno en Caja/i }).click();

    // Redirección al terminal POS
    await page.waitForURL('**/');
    await expect(page.getByText('Terminal Caja 01')).toBeVisible();

    // Comprobar que en el sidebar y header aparece el cajero autenticado
    await expect(page.getByText('Cajero: Admin')).toBeVisible();
  });
});
