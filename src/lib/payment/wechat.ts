/**
 * 微信支付 JSAPI - 微信内 H5 支付
 * 需配置: WECHAT_PAY_MCH_ID, WECHAT_PAY_API_KEY, WECHAT_APP_ID
 */
import crypto from "crypto";

const config = {
  mchId: process.env.WECHAT_PAY_MCH_ID!,
  apiKey: process.env.WECHAT_PAY_API_KEY!,
  appId: process.env.WECHAT_APP_ID!,
  notifyUrl: `${process.env.NEXTAUTH_URL}/api/orders/callback`,
};

/** 统一下单 - 生成支付参数 */
export async function createWechatOrder(params: {
  orderId: string;
  amount: number; // 单位：分
  description: string;
  openid: string; // 用户微信 openid
}) {
  const nonceStr = generateNonceStr();
  const body = {
    appid: config.appId,
    mch_id: config.mchId,
    nonce_str: nonceStr,
    body: params.description,
    out_trade_no: params.orderId,
    total_fee: params.amount,
    spbill_create_ip: "127.0.0.1",
    notify_url: config.notifyUrl,
    trade_type: "JSAPI",
    openid: params.openid,
  };

  const sign = generateSign(body, config.apiKey);
  const xml = toXml({ ...body, sign });

  const res = await fetch("https://api.mch.weixin.qq.com/pay/unifiedorder", {
    method: "POST",
    body: xml,
  });
  const result = parseXml(await res.text());

  if (result.return_code !== "SUCCESS" || result.result_code !== "SUCCESS") {
    throw new Error(result.err_code_des || "微信支付下单失败");
  }

  // 返回 JSAPI 调起支付所需参数
  const payParams = {
    appId: config.appId,
    timeStamp: String(Math.floor(Date.now() / 1000)),
    nonceStr: generateNonceStr(),
    package: `prepay_id=${result.prepay_id}`,
    signType: "MD5" as const,
  };

  return {
    ...payParams,
    paySign: generateSign(payParams, config.apiKey),
    prepayId: result.prepay_id,
  };
}

/** Native 支付 - 扫码支付（PC 端） */
export async function createWechatNativeOrder(params: {
  orderId: string;
  amount: number;
  description: string;
}) {
  const nonceStr = generateNonceStr();
  const body = {
    appid: config.appId,
    mch_id: config.mchId,
    nonce_str: nonceStr,
    body: params.description,
    out_trade_no: params.orderId,
    total_fee: params.amount,
    spbill_create_ip: "127.0.0.1",
    notify_url: config.notifyUrl,
    trade_type: "NATIVE",
    product_id: params.orderId,
  };

  const sign = generateSign(body, config.apiKey);
  const xml = toXml({ ...body, sign });

  const res = await fetch("https://api.mch.weixin.qq.com/pay/unifiedorder", {
    method: "POST",
    body: xml,
  });
  const result = parseXml(await res.text());

  if (result.return_code !== "SUCCESS" || result.result_code !== "SUCCESS") {
    throw new Error(result.err_code_des || "微信支付下单失败");
  }

  return { codeUrl: result.code_url };
}

/** 验证支付回调签名 */
export function verifyWechatSign(data: Record<string, any>): boolean {
  const sign = data.sign;
  const signData = { ...data };
  delete signData.sign;
  return generateSign(signData, config.apiKey) === sign;
}

// ========== 工具函数 ==========

function generateNonceStr(length = 32): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateSign(data: Record<string, any>, key: string): string {
  const sortedKeys = Object.keys(data)
    .filter((k) => data[k] !== undefined && data[k] !== "" && k !== "sign")
    .sort();

  const str = sortedKeys.map((k) => `${k}=${data[k]}`).join("&") + `&key=${key}`;
  return crypto.createHash("md5").update(str).digest("hex").toUpperCase();
}

function toXml(data: Record<string, any>): string {
  const items = Object.entries(data)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `<${k}><![CDATA[${v}]]></${k}>`);
  return `<xml>${items.join("")}</xml>`;
}

function parseXml(xml: string): Record<string, string> {
  const result: Record<string, string> = {};
  const matches = xml.matchAll(/<(\w+)><!\[CDATA\[(.*?)\]\]><\/\1>/g);
  for (const m of matches) {
    result[m[1]] = m[2];
  }
  return result;
}
