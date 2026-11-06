import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || '';

  try {
    const items = await prisma.item.findMany({
      where: {
        deleted: false,
        OR: [
          { itemNumber: { contains: q } },
          { name: { contains: q } },
          { category: { contains: q } },
        ],
      },
      include: {
        quantities: {
          include: {
            location: true,
          },
        },
      },
      orderBy: { id: 'desc' },
      take: 50,
    });

    return NextResponse.json({ success: true, items });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, itemNumber, category, costPrice, unitPrice, reorderLevel, initialStock = 0 } = body;

    if (!name || !unitPrice) {
      return NextResponse.json(
        { success: false, error: 'Nombre y Precio de Venta son obligatorios' },
        { status: 400 }
      );
    }

    const newItem = await prisma.$transaction(async (tx) => {
      const item = await tx.item.create({
        data: {
          name,
          itemNumber: itemNumber || `ART-${Date.now().toString().slice(-6)}`,
          category: category || 'General',
          costPrice: parseFloat(costPrice) || 0,
          unitPrice: parseFloat(unitPrice) || 0,
          reorderLevel: parseFloat(reorderLevel) || 5,
          itemType: 'STANDARD',
        },
      });

      // Crear stock en bodega principal (id: 1)
      await tx.itemQuantity.create({
        data: {
          itemId: item.id,
          locationId: 1,
          quantity: parseFloat(initialStock) || 0,
        },
      });

      // Si hay stock inicial, asentar en kardex
      if (initialStock > 0) {
        await tx.inventory.create({
          data: {
            itemId: item.id,
            userId: 1,
            locationId: 1,
            transInventory: parseFloat(initialStock),
            transComment: 'Stock Inicial de Creación',
          },
        });
      }

      return item;
    });

    return NextResponse.json({ success: true, item: newItem }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Error creando producto' },
      { status: 500 }
    );
  }
}
