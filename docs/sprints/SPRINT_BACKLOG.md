# 🏃 Sprint Backlog: Modern POS Architecture (Scrum)
## Enfoque: Incremental, Probado y Verificado (Zero-Defect Gate)

### 📌 Arquitectura Objetivo:
- **Frontend**: Next.js 14 (App Router) + TypeScript Strict + Tailwind CSS + Lucide Icons (Poco ruido visual, reactivo, optimizado para atajos de teclado `ALT+1..8` / `ESC`).
- **Backend / Core Engine**: Server Actions / API Routes + Servicios puros desacoplados (`CartService`, `TaxService`, `InventoryService`, `CashUpService`).
- **Base de Datos**: PostgreSQL / SQLite con Prisma ORM (32 entidades normalizadas en 3FN, transacciones ACID para evitar sobreventa o fallos de stock).
- **QA & Testing**:
  - Pruebas E2E con **Playwright** para cada flujo (escaneo de producto, pago mixto, vuelto, cierre de caja).
  - Pruebas Unitarias/Integración con **Vitest / Jest** para reglas matemáticas y kardex.
  - Auditoría de Rendimiento y Accesibilidad con **Lighthouse CLI**.
  - Calidad de código con **SonarQube CLI / ESLint**.
  - Plan de carga y estrés para 10k usuarios concurrentes con **JMeter** (kardex locking y pools de conexiones).

---

### 📋 Desglose de Sprints:

#### 🟢 Sprint 1: Setup del Proyecto, Core Domain & Engine Matemático (Ventas e Impuestos)
- [x] Extracción y especificación de lógica OSPOS con REA.
- [x] Estructuración de repositorio y gobernanza SDLC.
- [ ] Configuración de dependencias (Next.js, TypeScript, Tailwind, Vitest, Playwright).
- [ ] Implementación de `CartService` (gestión de líneas, descuentos, cálculo de impuestos con precisión decimal, redondeos).
- [ ] Pruebas unitarias de `CartService` al 100%.

#### 🟢 Sprint 2: UI Reactiva de Punto de Venta (Baja Carga Cognitiva & Teclado)
- [ ] Componente Fast-Checkout:
  - Header minimalista (Cajero activo, turno de caja, reloj, estado de red).
  - Selector rápido con lector de código de barras (`ALT + 1`).
  - Carrito de compras reactivo con actualización en tiempo real de totales.
  - Panel numérico / métodos de cobro rápido (`ALT + 5`, `ALT + 6`).
  - Atajos de teclado físicos globales.
- [ ] Pruebas E2E iniciales con Playwright.

#### 🟢 Sprint 3: Persistencia, Transacciones ACID & Kardex Inmutable
- [ ] Migración Prisma y Seed de productos y clientes.
- [ ] Server Action para Checkout Atómico (`tx.sale.create` + `tx.saleItem.createMany` + `tx.inventory.create` + `tx.itemQuantity.update`).
- [ ] Auditoría de concurrencia y pruebas de aislamiento de base de datos.

#### 🟢 Sprint 4: Turnos de Caja (Cash Up), Arqueos y Gastos Menores
- [ ] Apertura de turno con monto inicial.
- [ ] Movimientos de caja (gastos menores y retiros).
- [ ] Cierre de turno, conteo físico y cálculo de sobrante/faltante.
- [ ] Pruebas E2E de turno completo con Playwright.

#### 🟢 Sprint 5: Escalabilidad (10k Usuarios), JMeter & Optimización Lighthouse
- [ ] Auditoría Lighthouse (Performance, Accessibility, Best Practices > 95%).
- [ ] Configuración de scripts JMeter para pruebas de estrés y concurrencia.
- [ ] Ajustes de caché HTTP, connection pooling y debouncing.
