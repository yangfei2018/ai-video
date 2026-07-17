/** GET /api/orders/[id] — 轮询订单状态 */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { findDevOrder, useDevDataStore } from "@/lib/dev-store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const { id } = await params;

  if (useDevDataStore()) {
    const order = findDevOrder(id, session.user.id);
    if (!order) return NextResponse.json({ error: "订单不存在" }, { status: 404 });
    const creditsAmount =
      (order.product?.creditsAmount || 0) + (order.product?.bonusCredits || 0);
    return NextResponse.json({
      data: {
        id: order.id,
        status: order.status,
        amount: order.amount,
        paidAt: order.paidAt,
        creditsAmount,
        paymentMethod: order.paymentMethod,
      },
    });
  }

  const { prisma } = await import("@/lib/prisma");
  const order = await prisma.order.findFirst({
    where: { id, userId: session.user.id },
    include: {
      product: {
        select: { creditsAmount: true, bonusCredits: true, name: true },
      },
    },
  });
  if (!order) return NextResponse.json({ error: "订单不存在" }, { status: 404 });

  return NextResponse.json({
    data: {
      id: order.id,
      status: order.status,
      amount: order.amount,
      paidAt: order.paidAt,
      creditsAmount:
        (order.product?.creditsAmount || 0) + (order.product?.bonusCredits || 0),
      paymentMethod: order.paymentMethod,
      productName: order.product?.name,
    },
  });
}
