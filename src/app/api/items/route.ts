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
        ],
      },
      include: {
        quantities: true,
      },
      take: 20,
    });

    return NextResponse.json({ success: true, items });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
