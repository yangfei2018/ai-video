/**
 * 支付回调处理
 * POST /api/orders/callback
 */
import { NextRequest, NextResponse } from "next/server";
import { verifyWechatSign } from "@/lib/payment/wechat";
import { verifyAlipaySign } from "@/lib/payment/alipay";
import { completeOrder } from "@/lib/payment/complete-order";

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

// 微信 XML 解析
function parseXml(xml: string): Record<string, string> {
  const result: Record<string, string> = {};
  const matches = xml.matchAll(/<(\w+)><!\[CDATA\[(.*?)\]\]><\/\1>/g);
  for (const m of matches) result[m[1]] = m[2];
  return result;
}
