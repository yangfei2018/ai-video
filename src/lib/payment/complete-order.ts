import { prisma } from "@/lib/prisma";

/**
 * 完成订单：标记已支付、发放积分、更新订阅计划
 */
export async function completeOrder(orderId: string, transactionId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { product: true },
  });

  if (!order || order.status === "completed") return;

  const product = order.product;
  const creditsAmount =
    (product?.creditsAmount || 0) + (product?.bonusCredits || 0);
  const isSubscription = product?.type === "subscription";
  const source = isSubscription ? "会员订阅" : "积分充值";

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: {
        status: "completed",
        transactionId,
        paidAt: new Date(),
      },
    });

    if (creditsAmount > 0) {
      await tx.userCredits.upsert({
        where: { userId: order.userId },
        create: {
          userId: order.userId,
          balance: creditsAmount,
          totalEarned: creditsAmount,
        },
        update: {
          balance: { increment: creditsAmount },
          totalEarned: { increment: creditsAmount },
        },
      });

      await tx.creditTransaction.create({
        data: {
          userId: order.userId,
          type: "earn",
          amount: creditsAmount,
          source,
          referenceId: orderId,
        },
      });
    }

    if (isSubscription && product?.planKey) {
      const user = await tx.user.findUnique({
        where: { id: order.userId },
        select: { planExpiresAt: true },
      });

      const now = new Date();
      const durationDays = product.durationDays ?? 30;
      const base =
        user?.planExpiresAt && user.planExpiresAt > now
          ? new Date(Math.max(now.getTime(), user.planExpiresAt.getTime()))
          : now;

      const planExpiresAt = new Date(base);
      planExpiresAt.setDate(planExpiresAt.getDate() + durationDays);

      await tx.user.update({
        where: { id: order.userId },
        data: {
          planKey: product.planKey,
          planExpiresAt,
        },
      });
    }
  });
}
