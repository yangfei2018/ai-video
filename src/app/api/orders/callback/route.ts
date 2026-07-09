/**
 * 支付回调处理
 * POST /api/orders/callback
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWechatSign } from "@/lib/payment/wechat";
import { verifyAlipaySign } from "@/lib/payment/alipay";

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();

    // 判断是微信还是支付宝回调
    if (body.startsWith("<xml>")) {
      return handleWechatCallback(body);
    } else {
      return handleAlipayCallback(body);
    }
  } catch (e: any) {
    console.error("支付回调错误:", e);
    return NextResponse.json({ code: "FAIL", message: e.message }, { status: 500 });
  }
}

/** 微信支付回调 */
async function handleWechatCallback(xml: string) {
  const data = parseXml(xml);

  // 验证签名
  if (!verifyWechatSign(data)) {
    return new NextResponse("<xml><return_code>FAIL</return_code></xml>", {
      headers: { "Content-Type": "application/xml" },
    });
  }

  if (data.result_code === "SUCCESS") {
    await completeOrder(data.out_trade_no, data.transaction_id);
  }

  return new NextResponse("<xml><return_code>SUCCESS</return_code></xml>", {
    headers: { "Content-Type": "application/xml" },
  });
}

/** 支付宝回调 */
async function handleAlipayCallback(body: string) {
  const params = new URLSearchParams(body);
  const data: Record<string, string> = {};
  params.forEach((v, k) => (data[k] = v));

  if (!verifyAlipaySign(data)) {
    return new NextResponse("fail");
  }

  if (data.trade_status === "TRADE_SUCCESS") {
    await completeOrder(data.out_trade_no, data.trade_no);
  }

  return new NextResponse("success");
}

/** 完成订单 - 增加用户积分 */
async function completeOrder(orderId: string, transactionId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { product: true },
  });

  if (!order || order.status === "completed") return;

  await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: {
        status: "completed",
        transactionId,
        paidAt: new Date(),
      },
    }),
    prisma.userCredits.update({
      where: { userId: order.userId },
      data: {
        balance: { increment: order.product?.creditsAmount || 0 },
        totalEarned: { increment: order.product?.creditsAmount || 0 },
      },
    }),
    prisma.creditTransaction.create({
      data: {
        userId: order.userId,
        type: "earn",
        amount: order.product?.creditsAmount || 0,
        source: "积分充值",
        referenceId: orderId,
      },
    }),
  ]);
}

// 微信 XML 解析
function parseXml(xml: string): Record<string, string> {
  const result: Record<string, string> = {};
  const matches = xml.matchAll(/<(\w+)><!\[CDATA\[(.*?)\]\]><\/\1>/g);
  for (const m of matches) result[m[1]] = m[2];
  return result;
}
