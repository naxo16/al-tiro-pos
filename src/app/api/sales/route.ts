import { NextRequest, NextResponse } from 'next/server';
import { CheckoutService } from '@/core/domain/CheckoutService';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await CheckoutService.processSale(body);

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
