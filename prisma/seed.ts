import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial OSPOS data...');

  // 1. Almacén principal
  const location = await prisma.stockLocation.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      locationName: 'Tienda Principal / Stock Central',
      deleted: false,
    },
  });

  // 2. Persona y Empleado Administrador (Cajero)
  const adminPerson = await prisma.person.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      firstName: 'Admin',
      lastName: 'POS',
      email: 'admin@pos.local',
      phoneNumber: '+56900000000',
    },
  });

  const employee = await prisma.employee.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      username: 'admin',
      password: 'password_hash_placeholder',
      hashRole: 'ADMIN',
    },
  });

  // 3. Cliente Consumidor Final
  const customerPerson = await prisma.person.upsert({
    where: { id: 2 },
    update: {},
    create: {
      id: 2,
      firstName: 'Consumidor',
      lastName: 'Final',
      email: 'consumidor@pos.local',
    },
  });

  const customer = await prisma.customer.upsert({
    where: { id: 2 },
    update: {},
    create: {
      id: 2,
      companyName: 'Particular',
      accountNumber: 'CLI-0001',
      taxable: true,
      discountPercent: 0,
    },
  });

  // 4. Catálogo de Productos y Stock
  const products = [
    { id: 1, itemNumber: '7801001', name: 'Bebida Cola 500ml', costPrice: 700, unitPrice: 1200, qty: 150 },
    { id: 2, itemNumber: '7801002', name: 'Agua Mineral 1.5L', costPrice: 500, unitPrice: 1000, qty: 200 },
    { id: 3, itemNumber: '7801003', name: 'Snack Papas Fritas 150g', costPrice: 850, unitPrice: 1500, qty: 80 },
    { id: 4, itemNumber: '7801004', name: 'Sandwich Jamón Queso', costPrice: 1400, unitPrice: 2800, qty: 45 },
    { id: 5, itemNumber: '7801005', name: 'Café Espresso', costPrice: 600, unitPrice: 1800, qty: 300 },
  ];

  for (const p of products) {
    const item = await prisma.item.upsert({
      where: { id: p.id },
      update: { unitPrice: p.unitPrice, costPrice: p.costPrice },
      create: {
        id: p.id,
        itemNumber: p.itemNumber,
        name: p.name,
        category: 'Abarrotes',
        costPrice: p.costPrice,
        unitPrice: p.unitPrice,
        reorderLevel: 10,
        itemType: 'STANDARD',
      },
    });

    await prisma.itemQuantity.upsert({
      where: {
        itemId_locationId: {
          itemId: item.id,
          locationId: location.id,
        },
      },
      update: { quantity: p.qty },
      create: {
        itemId: item.id,
        locationId: location.id,
        quantity: p.qty,
      },
    });
  }

  // 5. Turno de Caja Abierto (CashUp)
  const cashUp = await prisma.cashUp.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      openEmployeeId: employee.id,
      initialAmount: 50000, // $50.000 saldo inicial en caja
      note: 'Turno mañana apertura automática',
    },
  });

  console.log('Seed completado exitosamente.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
