/**
 * 创建支付订单
 * POST /api/orders/create
 * Body: { productId, paymentMethod: "wechat" | "alipay" | "mock" }
 */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getCatalogProduct } from "@/lib/product-catalog";
import {
  completeDevOrder,
  createDevOrder,
  findDevUserById,
  useDevDataStore,
} from "@/lib/dev-store";

function allowMockPay() {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.ALLOW_MOCK_PAY === "true"
  );
}

function memberDiscount(
  planKey: string | undefined,
  planExpiresAt: Date | null | undefined,
  productType: string,
  price: number
) {
  let amount = price;
  let discountRate = 1;
  if (productType !== "credits") return { amount, discountRate };
  const active =
    planKey &&
    planKey !== "free" &&
    (!planExpiresAt || planExpiresAt > new Date());
  if (!active) return { amount, discountRate };
  if (planKey === "standard") discountRate = 0.9;
  else if (planKey === "pro" || planKey === "enterprise") discountRate = 0.8;
  amount = Math.max(1, Math.round(price * discountRate));
  return { amount, discountRate };
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { productId, paymentMethod } = await req.json();

    if (!["wechat", "alipay", "mock"].includes(paymentMethod)) {
      return NextResponse.json({ error: "不支持的支付方式" }, { status: 400 });
    }

    if (paymentMethod === "mock" && !allowMockPay()) {
      return NextResponse.json({ error: "模拟支付未开启" }, { status: 403 });
    }

    // ── 开发内存模式 ──
    if (useDevDataStore()) {
      const product = getCatalogProduct(productId);
      if (!product) {
        return NextResponse.json({ error: "商品不存在" }, { status: 400 });
      }
      const user = findDevUserById(session.user.id);
      const { amount, discountRate } = memberDiscount(
        user?.planKey,
        user?.planExpiresAt,
        product.type,
        product.price
      );
      const creditsAmount = product.creditsAmount + (product.bonusCredits || 0);
      const order = createDevOrder({
        userId: session.user.id,
        productId: product.id,
        amount,
        paymentMethod,
      });

      if (paymentMethod === "mock") {
        completeDevOrder(order.id, `mock_${Date.now()}`);
        return NextResponse.json({
          orderId: order.id,
          status: "completed",
          amount,
          creditsAmount,
          discountRate,
          mock: true,
        });
      }

      // 开发环境无真实商户时，微信/支付宝也走模拟完成，避免卡死
      if (allowMockPay()) {
        completeDevOrder(order.id, `${paymentMethod}_dev_${Date.now()}`);
        return NextResponse.json({
          orderId: order.id,
          status: "completed",
          amount,
          creditsAmount,
          discountRate,
          mock: true,
          note: "开发环境已自动完成支付（无本地数据库/商户配置）",
        });
      }

      return NextResponse.json(
        { error: "开发环境请使用模拟支付，或配置 ALLOW_MOCK_PAY=true" },
        { status: 400 }
      );
    }

    // ── 生产 / 有数据库 ──
    const { prisma } = await import("@/lib/prisma");
    const { createWechatNativeOrder } = await import("@/lib/payment/wechat");
    const { createAlipayPageUrl } = await import("@/lib/payment/alipay");
    const { completeOrder } = await import("@/lib/payment/complete-order");

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) {
      return NextResponse.json({ error: "商品不存在" }, { status: 400 });
    }

    const creditsAmount =
      (product.creditsAmount || 0) + (product.bonusCredits || 0);

    const buyer = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { planKey: true, planExpiresAt: true },
    });
    const { amount, discountRate } = memberDiscount(
      buyer?.planKey,
      buyer?.planExpiresAt,
      product.type,
      product.price
    );

    const order = await prisma.order.create({
      data: {
        userId: session.user.id,
        productId: product.id,
        amount,
        status: "pending",
        paymentMethod,
      },
    });

    if (paymentMethod === "mock") {
      await completeOrder(order.id, `mock_${Date.now()}`);
      return NextResponse.json({
        orderId: order.id,
        status: "completed",
        amount,
        creditsAmount,
        discountRate,
        mock: true,
      });
    }

    let payUrl: string | null = null;
    let codeUrl: string | null = null;

    try {
      if (paymentMethod === "wechat") {
        const result = await createWechatNativeOrder({
          orderId: order.id,
          amount,
          description: product.name,
        });
        codeUrl = result.codeUrl;
      } else if (paymentMethod === "alipay") {
        payUrl = createAlipayPageUrl({
          orderId: order.id,
          amount,
          subject: product.name,
        });
      }
    } catch (e: unknown) {
      await prisma.order.update({
        where: { id: order.id },
        data: { status: "failed" },
      });
      const msg = e instanceof Error ? e.message : "创建支付失败";
      return NextResponse.json(
        {
          error:
            msg +
            (process.env.NODE_ENV === "development"
              ? "（开发环境可改用模拟支付）"
              : ""),
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      orderId: order.id,
      amount,
      creditsAmount,
      discountRate,
      codeUrl,
      payUrl,
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "下单失败" },
      { status: 500 }
    );
  }
}
