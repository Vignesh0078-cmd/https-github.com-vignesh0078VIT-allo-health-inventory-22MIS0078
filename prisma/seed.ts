import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Fixing inventory for SKU-003 and SKU-004...');

  // Ensure products exist
  const pC = await prisma.product.upsert({
    where: { sku: 'SKU-003' },
    update: {},
    create: { name: 'Electric Standing Desk', sku: 'SKU-003' },
  });

  const pD = await prisma.product.upsert({
    where: { sku: 'SKU-004' },
    update: {},
    create: { name: 'Vertical Ergonomic Mouse', sku: 'SKU-004' },
  });

  // Ensure warehouses exist
  let w1 = await prisma.warehouse.findFirst({ where: { name: 'ALLO Health BANGLORE' } });
  if (!w1) w1 = await prisma.warehouse.create({ data: { name: 'ALLO Health BANGLORE', location: 'Bangalore, India' } });

  let w2 = await prisma.warehouse.findFirst({ where: { name: 'ALLO Health CHENNAI' } });
  if (!w2) w2 = await prisma.warehouse.create({ data: { name: 'ALLO Health CHENNAI', location: 'Chennai, India' } });

  const pairs = [
    { product: pC, warehouse: w1 },
    { product: pC, warehouse: w2 },
    { product: pD, warehouse: w1 },
    { product: pD, warehouse: w2 },
  ];

  for (const { product, warehouse } of pairs) {
    const existing = await prisma.inventory.findUnique({
      where: { productId_warehouseId: { productId: product.id, warehouseId: warehouse.id } }
    });
    if (!existing) {
      await prisma.inventory.create({
        data: { productId: product.id, warehouseId: warehouse.id, totalQuantity: 15 }
      });
      console.log(`Created: ${product.sku} @ ${warehouse.name}`);
    } else {
      console.log(`Already exists: ${product.sku} @ ${warehouse.name} (stock: ${existing.totalQuantity - existing.reservedQuantity})`);
    }
  }

  console.log('Done!');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
