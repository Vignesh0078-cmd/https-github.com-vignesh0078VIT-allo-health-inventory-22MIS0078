import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ReservationService } from '@/services/reservation.service';

const CreateReservationSchema = z.object({
  productId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  quantity: z.number().int().positive(),
});

// POST /api/reservations
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = CreateReservationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    const { productId, warehouseId, quantity } = parsed.data;

    const reservation = await ReservationService.reserveStock(
      productId,
      warehouseId,
      quantity
    );

    return NextResponse.json({
      reservationId: reservation.id,
      expiresAt: reservation.expiresAt,
    });
  } catch (error: any) {
    if (error.message === 'INSUFFICIENT_STOCK') {
      return NextResponse.json({ error: 'Insufficient stock' }, { status: 409 });
    }
    if (error.message === 'INVENTORY_NOT_FOUND') {
      return NextResponse.json({ error: 'Inventory not found' }, { status: 404 });
    }
    
    console.error(error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
