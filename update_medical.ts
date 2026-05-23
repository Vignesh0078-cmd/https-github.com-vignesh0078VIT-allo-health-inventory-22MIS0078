import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  await prisma.product.update({
    where: { sku: 'SKU-001' },
    data: { name: 'Medical Examination Table' }
  });
  await prisma.product.update({
    where: { sku: 'SKU-002' },
    data: { name: 'Portable Ultrasound Machine' }
  });
  await prisma.product.update({
    where: { sku: 'SKU-003' },
    data: { name: 'Electronic Blood Pressure Monitor' }
  });
  await prisma.product.update({
    where: { sku: 'SKU-004' },
    data: { name: 'Diagnostic Stethoscope' }
  });
  console.log("Database updated successfully with medical equipment!");
}

main().catch(console.error).finally(() => prisma.$disconnect());
