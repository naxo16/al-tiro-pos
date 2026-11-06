import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || '';

  try {
    const customers = await prisma.customer.findMany({
      where: {
        deleted: false,
        OR: [
          { companyName: { contains: q } },
          { accountNumber: { contains: q } },
          { person: { firstName: { contains: q } } },
          { person: { lastName: { contains: q } } },
          { person: { phoneNumber: { contains: q } } },
        ],
      },
      include: {
        person: true,
        _count: {
          select: { sales: true },
        },
      },
      orderBy: { id: 'desc' },
      take: 50,
    });

    return NextResponse.json({ success: true, customers });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { firstName, lastName, email, phoneNumber, companyName, taxId, discountPercent } = body;

    if (!firstName) {
      return NextResponse.json(
        { success: false, error: 'El nombre del cliente es obligatorio' },
        { status: 400 }
      );
    }

    const newCustomer = await prisma.$transaction(async (tx) => {
      const person = await tx.person.create({
        data: {
          firstName,
          lastName: lastName || '',
          email: email || null,
          phoneNumber: phoneNumber || null,
        },
      });

      const customer = await tx.customer.create({
        data: {
          id: person.id,
          companyName: companyName || null,
          accountNumber: `CLI-${Date.now().toString().slice(-5)}`,
          taxId: taxId || null,
          discountPercent: parseFloat(discountPercent) || 0,
        },
        include: {
          person: true,
        },
      });

      return customer;
    });

    return NextResponse.json({ success: true, customer: newCustomer }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Error registrando cliente' },
      { status: 500 }
    );
  }
}
