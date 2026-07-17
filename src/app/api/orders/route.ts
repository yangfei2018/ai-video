/** GET /api/orders — 当前用户付费记录 */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listDevOrders, useDevDataStore } from "@/lib/dev-store";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") || "all";
  const status = req.nextUrl.searchParams.get("status") || undefined;

  if (useDevDataStore()) {
    const rows = listDevOrders(session.user.id, {
      type: type === "all" ? undefined : type,
      status,
    });
    return NextResponse.json({
      data: rows.map((o) => ({
        id: o.id,
        amount: o.amount,
        status: o.status,
        paymentMethod: o.paymentMethod,
        paidAt: o.paidAt,
        createdAt: o.createdAt,
        product: o.product
          ? {
              name: o.product.name,
              creditsAmount: o.product.creditsAmount,
              bonusCredits: o.product.bonusCredits,
              type: o.product.type,
              planKey: o.product.planKey ?? null,
              durationDays: o.product.durationDays ?? null,
            }
          : null,
      })),
    });
  }

  const { prisma } = await import("@/lib/prisma");
  const where: {
    userId: string;
    status?: string;
    product?: { type: string };
  } = { userId: session.user.id };
  if (status) where.status = status;
  if (type === "credits" || type === "subscription") {
    where.product = { type };
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      product: {
        select: {
          name: true,
          creditsAmount: true,
          bonusCredits: true,
          type: true,
          planKey: true,
          durationDays: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ data: orders });
}
