import { NextResponse } from 'next/server';
import { ReservationService } from '@/services/reservation.service';

// POST /api/reservations/:id/confirm
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params; // Next 15 awaits params
    const body = await req.json().catch(() => ({}));
    const { customerName, address } = body;

    const confirmed = await ReservationService.confirmReservation(id, customerName, address);

    return NextResponse.json({ success: true, reservation: confirmed });
  } catch (error: any) {
    if (error.message === 'RESERVATION_EXPIRED_OR_INVALID') {
      return NextResponse.json({ error: 'Reservation expired or invalid' }, { status: 410 });
    }
    if (error.message === 'RESERVATION_NOT_FOUND') {
      return NextResponse.json({ error: 'Reservation not found' }, { status: 404 });
    }
    console.error(error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
