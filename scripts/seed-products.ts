/**
 * 单独同步计费商品
 * 执行: npx tsx scripts/seed-products.ts
 */
import { PrismaClient } from "@prisma/client";
import { seedProducts } from "./seed-products-data";

const prisma = new PrismaClient();

async function main() {
  console.log("同步计费商品...");
  const n = await seedProducts(prisma);
  console.log(`✓ 已写入 ${n} 个商品`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
