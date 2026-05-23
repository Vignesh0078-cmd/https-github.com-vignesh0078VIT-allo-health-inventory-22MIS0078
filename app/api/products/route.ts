import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        inventory: {
          include: { warehouse: true },
        },
      },
    });

    // Compute available stock for response
    const formattedProducts = products.map((product: any) => ({
      ...product,
      inventory: product.inventory.map((inv: any) => ({
        ...inv,
        availableStock: inv.totalQuantity - inv.reservedQuantity,
      })),
    }));

    return NextResponse.json(formattedProducts);
  } catch (error: any) {
    console.error('Prisma Error:', error);
    return NextResponse.json({ error: 'Failed to fetch products', details: error.message }, { status: 500 });
  }
}
