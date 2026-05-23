import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ReservationStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const orders = await prisma.reservation.findMany({
      where: {
        status: ReservationStatus.CONFIRMED,
      },
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: {
        confirmedAt: 'desc',
      },
    });

    return NextResponse.json({ success: true, orders });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
