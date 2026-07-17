/**
 * 商品种子（有数据库的环境用）。目录定义见 src/lib/product-catalog.ts
 */
import type { PrismaClient } from "@prisma/client";
import { PRODUCT_CATALOG } from "../src/lib/product-catalog";

export const PRODUCT_SEEDS = PRODUCT_CATALOG.map(
  ({ id: _id, isActive: _a, ...rest }) => rest
);

export async function seedProducts(prisma: PrismaClient) {
  await prisma.product.deleteMany({ where: { orders: { none: {} } } });
  await prisma.product.updateMany({ data: { isActive: false } });
  await prisma.product.createMany({
    data: PRODUCT_CATALOG.map(
      ({
        name,
        description,
        creditsAmount,
        bonusCredits,
        price,
        originalPrice,
        type,
        planKey,
        durationDays,
        sortOrder,
        isActive,
      }) => ({
        name,
        description: description ?? null,
        creditsAmount,
        bonusCredits,
        price,
        originalPrice: originalPrice ?? null,
        type,
        planKey: planKey ?? null,
        durationDays: durationDays ?? null,
        sortOrder,
        isActive,
      })
    ),
  });
  return PRODUCT_CATALOG.length;
}
