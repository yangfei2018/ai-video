/**
 * 支付宝支付 - 电脑网站支付 & 手机网站支付
 * 需配置: ALIPAY_APP_ID, ALIPAY_PRIVATE_KEY, ALIPAY_PUBLIC_KEY
 */
import crypto from "crypto";

const config = {
  appId: process.env.ALIPAY_APP_ID!,
  privateKey: process.env.ALIPAY_PRIVATE_KEY!,
  publicKey: process.env.ALIPAY_PUBLIC_KEY!,
  notifyUrl: `${process.env.NEXTAUTH_URL}/api/orders/callback`,
  gateway: "https://openapi.alipay.com/gateway.do",
};

/** 电脑网站支付 - 生成支付页面 URL */
export function createAlipayPageUrl(params: {
  orderId: string;
  amount: number; // 单位：元
  subject: string;
  body?: string;
}): string {
  const bizContent = JSON.stringify({
    out_trade_no: params.orderId,
    product_code: "FAST_INSTANT_TRADE_PAY",
    total_amount: (params.amount / 100).toFixed(2),
    subject: params.subject,
    body: params.body || params.subject,
  });

  const requestParams: Record<string, string> = {
    app_id: config.appId,
    method: "alipay.trade.page.pay",
    charset: "utf-8",
    sign_type: "RSA2",
    timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, "+08:00"),
    version: "1.0",
    notify_url: config.notifyUrl,
    biz_content: bizContent,
  };

  const sign = generateSign(requestParams, config.privateKey);
  const queryString = Object.entries({ ...requestParams, sign })
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");

  return `${config.gateway}?${queryString}`;
}

/** 手机网站支付 */
export function createAlipayWapUrl(params: {
  orderId: string;
  amount: number;
  subject: string;
  quitUrl?: string;
}): string {
  const bizContent = JSON.stringify({
    out_trade_no: params.orderId,
    product_code: "QUICK_WAP_WAY",
    total_amount: (params.amount / 100).toFixed(2),
    subject: params.subject,
    quit_url: params.quitUrl || process.env.NEXTAUTH_URL,
  });

  const requestParams: Record<string, string> = {
    app_id: config.appId,
    method: "alipay.trade.wap.pay",
    charset: "utf-8",
    sign_type: "RSA2",
    timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, "+08:00"),
    version: "1.0",
    notify_url: config.notifyUrl,
    biz_content: bizContent,
  };

  const sign = generateSign(requestParams, config.privateKey);
  const queryString = Object.entries({ ...requestParams, sign })
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");

  return `${config.gateway}?${queryString}`;
}

/** 验证支付回调签名 */
export function verifyAlipaySign(data: Record<string, string>): boolean {
  const sign = data.sign;
  const signData = { ...data };
  delete signData.sign;
  delete signData.sign_type;
  return verifySign(signData, sign, config.publicKey);
}

// ========== 工具函数 ==========

function generateSign(params: Record<string, string>, privateKey: string): string {
  const sortedKeys = Object.keys(params).sort();
  const str = sortedKeys.map((k) => `${k}=${params[k]}`).join("&");
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(str);
  return sign.sign(privateKey, "base64");
}

function verifySign(params: Record<string, string>, sign: string, publicKey: string): boolean {
  const sortedKeys = Object.keys(params).sort();
  const str = sortedKeys.map((k) => `${k}=${params[k]}`).join("&");
  const verify = crypto.createVerify("RSA-SHA256");
  verify.update(str);
  return verify.verify(publicKey, sign, "base64");
}
