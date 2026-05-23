import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const warehouses = await prisma.warehouse.findMany();
  console.log("WAREHOUSES IN DB:");
  console.dir(warehouses, { depth: null });
  
  const inv = await prisma.inventory.findMany({ include: { product: true, warehouse: true } });
  console.log("INVENTORY IN DB:");
  console.dir(inv, { depth: null });
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
