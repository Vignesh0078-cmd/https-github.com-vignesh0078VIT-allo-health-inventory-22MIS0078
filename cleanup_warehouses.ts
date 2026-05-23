import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const namesToDelete = ['Main Fulfillment Center', 'West Coast Hub'];

  console.log('Cleaning up old warehouses...');

  for (const name of namesToDelete) {
    const warehouse = await prisma.warehouse.findFirst({ where: { name } });
    if (warehouse) {
      console.log(`Found ${name}, deleting...`);
      
      // Delete associated reservations first
      await prisma.reservation.deleteMany({
        where: { warehouseId: warehouse.id },
      });

      // Delete associated inventory
      await prisma.inventory.deleteMany({
        where: { warehouseId: warehouse.id },
      });

      // Delete warehouse
      await prisma.warehouse.delete({
        where: { id: warehouse.id },
      });

      console.log(`Deleted ${name}.`);
    } else {
      console.log(`${name} not found, skipping.`);
    }
  }

  console.log('Cleanup complete.');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
