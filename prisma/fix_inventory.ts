import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Fixing inventory for SKU-003 and SKU-004...');

  const productC = await prisma.product.findUnique({ where: { sku: 'SKU-003' } });
  const productD = await prisma.product.findUnique({ where: { sku: 'SKU-004' } });

  if (!productC) {
    console.log('SKU-003 not found — creating...');
    await prisma.product.create({ data: { name: 'Electric Standing Desk', sku: 'SKU-003' } });
  }
  if (!productD) {
    console.log('SKU-004 not found — creating...');
    await prisma.product.create({ data: { name: 'Vertical Ergonomic Mouse', sku: 'SKU-004' } });
  }

  // Re-fetch to get correct IDs
  const pC = await prisma.product.findUnique({ where: { sku: 'SKU-003' } });
  const pD = await prisma.product.findUnique({ where: { sku: 'SKU-004' } });

  const warehouses = await prisma.warehouse.findMany();
  console.log('Warehouses found:', warehouses.map((w: any) => w.name));

  if (warehouses.length === 0) {
    console.log('No warehouses found! Creating...');
    await prisma.warehouse.create({ data: { name: 'Main Fulfillment Center', location: 'New York, US' } });
    await prisma.warehouse.create({ data: { name: 'West Coast Hub', location: 'California, US' } });
  }

  const allWarehouses = await prisma.warehouse.findMany();
  const allProducts = [pC, pD].filter(Boolean);

  for (const product of allProducts) {
    for (const warehouse of allWarehouses) {
      const existing = await prisma.inventory.findUnique({
        where: { productId_warehouseId: { productId: (product as any).id, warehouseId: warehouse.id } }
      });
      if (!existing) {
        await prisma.inventory.create({
          data: {
            productId: (product as any).id,
            warehouseId: warehouse.id,
            totalQuantity: 15,
          }
        });
        console.log(`Created inventory: ${(product as any).sku} @ ${warehouse.name}`);
      } else {
        console.log(`Already exists: ${(product as any).sku} @ ${warehouse.name} (stock: ${existing.totalQuantity})`);
      }
    }
  }

  console.log('Done!');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
