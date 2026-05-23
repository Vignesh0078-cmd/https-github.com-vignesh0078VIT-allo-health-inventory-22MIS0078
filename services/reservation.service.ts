import prisma from '@/lib/prisma';
import { ReservationStatus } from '@prisma/client';

export class ReservationService {
  /**
   * Safe reservation using Row-Level Locking (SELECT ... FOR UPDATE)
   */
  static async reserveStock(productId: string, warehouseId: string, quantity: number) {
    return await prisma.$transaction(async (tx: any) => {
      // 1. Lock the inventory row exactly. We use Raw SQL for FOR UPDATE.
      // We must select it to enforce the lock and get current totals.
      const inventoryRows = await tx.$queryRaw<
        Array<{ id: string; totalQuantity: number; reservedQuantity: number }>
      >`
        SELECT id, "totalQuantity", "reservedQuantity"
        FROM "Inventory"
        WHERE "productId" = ${productId} AND "warehouseId" = ${warehouseId}
        FOR UPDATE;
      `;

      if (inventoryRows.length === 0) {
        throw new Error('INVENTORY_NOT_FOUND');
      }

      const inventory = inventoryRows[0];
      const availableStock = inventory.totalQuantity - inventory.reservedQuantity;

      // 2. Validate stock
      if (availableStock < quantity) {
        throw new Error('INSUFFICIENT_STOCK');
      }

      // 3. Increment reserved quantity
      await tx.inventory.update({
        where: { id: inventory.id },
        data: {
          reservedQuantity: {
            increment: quantity,
          },
        },
      });

      // 4. Create and return reservation (expires in 10 minutes)
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      const reservation = await tx.reservation.create({
        data: {
          productId,
          warehouseId,
          quantity,
          status: ReservationStatus.PENDING,
          expiresAt,
        },
      });

      return reservation;
    });
  }

  /**
   * Confirm reservation
   */
  static async confirmReservation(reservationId: string, customerName?: string, address?: string) {
    return await prisma.$transaction(async (tx: any) => {
      // Lock reservation row
      const revRows = await tx.$queryRaw<
        Array<{ id: string; status: ReservationStatus; quantity: number; productId: string; warehouseId: string; expiresAt: Date }>
      >`
        SELECT id, status, quantity, "productId", "warehouseId", "expiresAt"
        FROM "Reservation"
        WHERE id = ${reservationId}
        FOR UPDATE;
      `;

      if (revRows.length === 0) {
        throw new Error('RESERVATION_NOT_FOUND');
      }

      const rev = revRows[0];

      if (rev.status === ReservationStatus.CONFIRMED) {
        return rev; // Idempotent success
      }

      if (rev.status !== ReservationStatus.PENDING || rev.expiresAt < new Date()) {
        throw new Error('RESERVATION_EXPIRED_OR_INVALID');
      }

      // Decrement both reservedQuantity & totalQuantity in Inventory
      await tx.$executeRaw`
        UPDATE "Inventory"
        SET "totalQuantity" = "totalQuantity" - ${rev.quantity},
            "reservedQuantity" = "reservedQuantity" - ${rev.quantity}
        WHERE "productId" = ${rev.productId} AND "warehouseId" = ${rev.warehouseId};
      `;

      // Update reservation
      const updated = await tx.reservation.update({
        where: { id: reservationId },
        data: {
          status: ReservationStatus.CONFIRMED,
          confirmedAt: new Date(),
          customerName,
          address,
        },
      });

      return updated;
    });
  }

  /**
   * Release reservation early
   */
  static async releaseReservation(reservationId: string) {
    return await prisma.$transaction(async (tx: any) => {
      // Lock reservation row
      const revRows = await tx.$queryRaw<
        Array<{ id: string; status: ReservationStatus; quantity: number; productId: string; warehouseId: string; }>
      >`
        SELECT id, status, quantity, "productId", "warehouseId"
        FROM "Reservation"
        WHERE id = ${reservationId}
        FOR UPDATE;
      `;

      if (revRows.length === 0) {
        throw new Error('RESERVATION_NOT_FOUND');
      }

      const rev = revRows[0];

      if (rev.status === ReservationStatus.RELEASED) {
        return rev; // Idempotent
      }

      if (rev.status !== ReservationStatus.PENDING) {
        throw new Error('RESERVATION_CANNOT_BE_RELEASED');
      }

      // Decrement reservedQuantity in Inventory
      await tx.$executeRaw`
        UPDATE "Inventory"
        SET "reservedQuantity" = "reservedQuantity" - ${rev.quantity}
        WHERE "productId" = ${rev.productId} AND "warehouseId" = ${rev.warehouseId};
      `;

      // Update reservation status
      const updated = await tx.reservation.update({
        where: { id: reservationId },
        data: {
          status: ReservationStatus.RELEASED,
          releasedAt: new Date(),
        },
      });

      return updated;
    });
  }
}
