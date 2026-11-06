# 🚀 Plan de Escalabilidad para 10,000 Usuarios Concurrentes (High-Load Architecture)

Para garantizar que el nuevo POS soporte **10,000 terminales/usuarios concurrentes** sin colapsar la base de datos ni bloquear transacciones de kardex:

---

### 1. El Reto Crítico de Concurrencia en un POS
En un POS tradicional, la sobreventa y el bloqueo de filas al actualizar el inventario (`UPDATE item_quantities SET quantity = quantity - 1 WHERE item_id = X`) generan contención de bloqueos (row locks) cuando múltiples cajeros cobran el mismo producto simultáneamente.

### 2. Estrategia de Arquitectura y Patrones Aplicados:
1. **Desacoplamiento de Kardex Asíncrono (Event-Driven Stock)**:
   - Al cobrar en el terminal, la venta se confirma atómicamente con estado `COMPLETED` en la tabla de ventas.
   - El descuento físico de stock y la auditoría de inventario se envían a una cola de mensajes / canal transaccional (ej. Redis BullMQ o PostgreSQL LISTEN/NOTIFY) para ser procesados secuencialmente por almacén.
2. **Connection Pooling con PgBouncer / Prisma Accelerate**:
   - Para 10k usuarios concurrentes, el pool de conexiones de base de datos debe dimensionarse con un multiplexor de conexiones (PgBouncer en modo Transaction Pooling) limitando las conexiones físicas al motor PostgreSQL a ~200-300 conexiones optimizadas.
3. **Optimistic Locking con Versiones en Items**:
   - Cada producto cuenta con un campo `@version Int`. Si dos transacciones intentan modificarlo a la vez, se resuelve sin bloqueos pesados en el motor relacional.
4. **Caché en Memoria para Catálogo y Lecturas de Escáner**:
   - Los productos frecuentes y códigos de barra (`item_number`) se cachean en Redis o en caché Edge (SWR / Next.js ISR) con invalidación por tags, absorbiendo el 95% de las lecturas de los lectores de códigos de barra.

---

### 3. Plan de Pruebas de Carga con Apache JMeter
Se diseñará un test plan (`load_test_10k_sales.jmx`) con los siguientes umbrales de aceptación (SLAs):
- **Carga**: 10,000 hilos (Thread Group) escalonados (ramp-up de 60 segundos).
- **Ruta objetivo**: `POST /api/sales/checkout`.
- **Tiempo de respuesta p95**: < 150 ms por venta procesada.
- **Tasa de error (HTTP 5xx)**: 0.00%.
