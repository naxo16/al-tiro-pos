# 🏪 Al Tiro POS — Sistema de Punto de Venta de Alto Rendimiento

Sistema integral de Punto de Venta (POS) y facturación rápida diseñado para el comercio minorista, minimarkets, almacenes y botillerías. Construido sobre arquitectura moderna (Next.js 14 App Router, TypeScript, Prisma ORM y Tailwind CSS) con estándares estrictos de fiabilidad transaccional (ACID) y trazabilidad Kardex inmutable.

---

## 🚀 Características Principales

- **⚡ Terminal de Venta Rápida (Fast Checkout):**
  - Compatible con lectores de código de barras USB/Bluetooth en modo emulador de teclado.
  - Atajos de teclado para operación 100% sin ratón (`ALT+1` a `ALT+7`, `ESC`, `Enter`).
  - Capacidad de suspender carritos en espera (*Hold Cart*) y recuperarlos en cualquier momento.
- **💵 Cobro en Efectivo con Billetes Rápidos (Chile 🇨🇱):**
  - Selector de billetes instantáneos (`Exacto`, `$1.000`, `$2.000`, `$5.000`, `$10.000`, `$20.000`).
  - Cálculo automático y dinámico de vuelto en tiempo real antes y después del pago.
  - Asistente modal de vuelto (`ALT+6` o botón de calculadora) con números de alta visibilidad.
- **🔒 Arqueo, Turnos y Cierre de Caja (`/cashup`):**
  - Control de apertura con fondo inicial en gaveta.
  - Cuadratura financiera auditada entre efectivo teórico del sistema y conteo físico real.
- **📦 Inventario y Kardex Automatizado (`/items`):**
  - Descuento automático de stock físico en el checkout.
  - Registro inmutable de transacciones de inventario (Kardex auditado).
- **👥 Directorio de Clientes (`/customers`):**
  - Asignación rápida de clientes a la venta o consumidor final por defecto.
- **📊 Reportes Financieros en Tiempo Real (`/reports`):**
  - Indicadores clave de desempeño (KPIs), ventas del día, márgenes e IVA desglosado (19%).

---

## ⌨️ Atajos de Teclado en Terminal de Caja

| Atajo | Acción |
|---|---|
| <kbd>ALT</kbd> + <kbd>1</kbd> | Enfocar lector de código de barras / buscador de artículos |
| <kbd>ALT</kbd> + <kbd>3</kbd> | Suspender carro actual (*Hold Cart*) |
| <kbd>ALT</kbd> + <kbd>4</kbd> | Recuperar carro suspendido |
| <kbd>ALT</kbd> + <kbd>5</kbd> | Enfocar campo de abono / pago |
| <kbd>ALT</kbd> + <kbd>6</kbd> | Abrir Asistente / Calculadora de Vuelto en Efectivo |
| <kbd>ALT</kbd> + <kbd>7</kbd> o <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | Completar y finalizar venta |
| <kbd>ESC</kbd> | Cancelar venta actual / Cerrar modal |

---

## 🛠️ Requisitos Previos

- **Node.js:** Versión 18.17+ o 20+ LTS
- **Gestor de paquetes:** `npm` (incluido en Node.js)
- *(Opcional)* **Docker & Docker Compose** si prefieres despliegue en contenedores.

---

## 📦 Puesta en Marcha (Instalación Rápida)

### Opción A: Despliegue Local con Node.js

1. **Clonar el repositorio:**
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd al-tiro-pos
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   ```bash
   cp .env.example .env
   ```

4. **Inicializar base de datos y datos semilla:**
   ```bash
   npm run db:setup
   ```
   *(Este comando aplica el esquema Prisma y puebla el catálogo base, usuario cajero y turno inicial).*

5. **Compilar y levantar en producción:**
   ```bash
   npm run build
   npm run start
   ```
   El sistema quedará disponible en: **`http://localhost:3000`**

---

### Opción B: Despliegue en Docker (Un solo comando)

```bash
docker compose up -d --build
```
El contenedor compilará la aplicación, configurará el volumen persistente de base de datos en `./data` y levantará el sistema en el puerto `3000`.

---

## 🔑 Credenciales de Acceso por Defecto

| Parámetro | Valor |
|---|---|
| **URL de Acceso:** | `http://localhost:3000/login` |
| **Usuario:** | `admin` |
| **Contraseña:** | `123456` *(o `admin`)* |
| **Rol:** | Administrador / Cajero General |

---

## 🧪 Pruebas Automatizadas (Zero-Defect Gate)

El proyecto incluye dos suites completas de pruebas automatizadas:

```bash
# 1. Pruebas Unitarias de Dominio (CartService, CashUpService, CheckoutService con Vitest):
npm test

# 2. Pruebas End-to-End de Navegación y Transacciones (Playwright):
npm run test:e2e
```

Ambas suites deben pasar al 100% (0 errores, 0 fallos) antes de cualquier pase a producción.

---

## 🗄️ Respaldo y Base de Datos

- **Motor por defecto:** SQLite autónomo local (`dev.db`), ideal para instalación en una sola caja sin necesidad de configurar servicios adicionales.
- **Respaldo:** Para respaldar los datos del negocio, simplemente copia el archivo `dev.db` o la carpeta `prisma/` a una ubicación segura o servicio en la nube.
- **Escalamiento:** Para cadenas con múltiples cajas o sucursales, puedes conectar PostgreSQL modificando `DATABASE_URL` en el archivo `.env`.
