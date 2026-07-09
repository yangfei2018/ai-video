/**
 * 创建支付订单
 * POST /api/orders/create
 * Body: { productId, paymentMethod: "wechat" | "alipay" }
 */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createWechatNativeOrder } from "@/lib/payment/wechat";
import { createAlipayPageUrl } from "@/lib/payment/alipay";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { productId, paymentMethod } = await req.json();

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return NextResponse.json({ error: "商品不存在" }, { status: 400 });

    // 创建订单
    const order = await prisma.order.create({
      data: {
        userId: session.user.id,
        productId: product.id,
        amount: product.price,
        status: "pending",
        paymentMethod,
      },
    });

    let payUrl: string | null = null;
    let codeUrl: string | null = null;

    try {
      if (paymentMethod === "wechat") {
        const result = await createWechatNativeOrder({
          orderId: order.id,
          amount: product.price,
          description: product.name,
        });
        codeUrl = result.codeUrl;
      } else if (paymentMethod === "alipay") {
        payUrl = createAlipayPageUrl({
          orderId: order.id,
          amount: product.price,
          subject: product.name,
        });
      }
    } catch (e: any) {
      await prisma.order.update({ where: { id: order.id }, data: { status: "failed" } });
      return NextResponse.json({ error: e.message || "创建支付失败" }, { status: 500 });
    }

    return NextResponse.json({
      orderId: order.id,
      amount: product.price,
      creditsAmount: product.creditsAmount,
      codeUrl,
      payUrl,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
