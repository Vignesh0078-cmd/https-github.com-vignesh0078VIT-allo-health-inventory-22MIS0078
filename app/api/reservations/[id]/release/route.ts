import { NextResponse } from 'next/server';
import { ReservationService } from '@/services/reservation.service';

// POST /api/reservations/:id/release
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const released = await ReservationService.releaseReservation(id);

    return NextResponse.json({ success: true, reservation: released });
  } catch (error: any) {
    if (error.message === 'RESERVATION_CANNOT_BE_RELEASED') {
      return NextResponse.json({ error: 'Reservation cannot be released' }, { status: 400 });
    }
    if (error.message === 'RESERVATION_NOT_FOUND') {
      return NextResponse.json({ error: 'Reservation not found' }, { status: 404 });
    }
    console.error(error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
